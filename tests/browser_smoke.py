"""Play the built app under its real subpath with Chromium, including touch and print."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import re
import shutil
import tempfile
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "browser-checks"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def fit(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def print_check(page, mode, name):
    page.click("#answers" if mode == "key" else "#sheet")
    assert page.evaluate("window.printMode") == mode
    page.emulate_media(media="print")
    assert page.locator(".paper-label .on-key").is_visible() == (mode == "key")
    assert page.locator(".on-sheet").is_visible() == (mode == "sheet")
    assert page.locator(".controls").is_hidden()
    assert page.locator("#status").is_hidden()
    assert page.locator("#editor").is_hidden()
    if page.locator("#board").is_visible():
        assert page.locator("#list .on-key").first.is_visible() == (mode == "key")
    else:
        content = page.locator("#matrix .answer").first.evaluate("el => getComputedStyle(el,'::after').content")
        assert ("✓" in content) == (mode == "key")
    for fmt in ("Letter", "A4"):
        pdf = page.pdf(path=SHOTS / f"{name}-{mode}-{fmt}.pdf", format=fmt)
        assert len(re.findall(rb"/Type\s*/Page\b", pdf)) == 1, (mode, name, fmt)
        page.evaluate("mode => document.body.dataset.print = mode", mode)
    page.emulate_media(media="screen")
    page.evaluate("dispatchEvent(new Event('afterprint'))")
    assert page.evaluate("document.body.dataset.print === undefined")


def desktop(page, url):
    page.goto(url)
    assert page.inner_text("#title") == "Observatory towns"
    assert page.inner_text("#progress") == "0 of 8"
    fit(page)
    page.screenshot(path=SHOTS / "desktop.png", full_page=True)
    letters = page.locator("#board button")
    assert letters.count() == 100
    page.click("#hint")
    assert "HALIFAX starts at R8 C9" in page.inner_text("#status")
    assert page.locator("#board .hint").count() == 1
    letters.nth(78).drag_to(letters.nth(18))
    assert page.inner_text("#progress") == "1 of 8"
    assert page.locator("#board .found").count() == 7
    letters.nth(0).focus()
    page.keyboard.press("Enter")
    page.keyboard.press("Escape")
    assert not page.locator("#board .selected").count()
    page.keyboard.press("Space")
    for _ in range(7):
        page.keyboard.press("ArrowRight")
    page.keyboard.press("Enter")
    assert page.inner_text("#progress") == "2 of 8"
    page.click("#solution")
    assert "Answer key" in page.inner_text("#status")
    print_check(page, "sheet", "word")
    print_check(page, "key", "word")
    page.click("#solution")
    assert page.inner_text("#progress") == "2 of 8"
    page.click("#reset")
    assert page.inner_text("#progress") == "0 of 8"
    page.select_option("#level", "easy")
    page.fill("#seed", "310")
    page.press("#seed", "Enter")
    link = page.locator("#link").evaluate("el => el.href")
    assert "seed=310" in link and "level=easy" in link
    text = page.inner_text("#board")
    page.click("#shuffle")
    assert page.inner_text("#board") != text
    page.goto(link)
    assert page.inner_text("#board") == text
    page.goto(url + "#theme=circuits&seed=1997")
    assert "RESISTOR" in page.inner_text("#list")
    page.click("#logic")
    assert page.locator("#matrix button").count() == 16
    page.click("#matrix button")
    page.click("#check")
    assert "Revisit 1 mark." == page.inner_text("#status")
    page.click("#matrix button")
    page.click("#check")
    assert "Correct so far" in page.inner_text("#status")
    for index in [3, 4, 10, 13]:
        page.locator("#matrix button").nth(index).click()
    assert "Perfect!" in page.inner_text("#status")
    page.click("#solution")
    assert page.locator("#matrix .yes").count() == 4
    print_check(page, "sheet", "logic")
    print_check(page, "key", "logic")
    page.click("#solution")
    assert page.locator("#matrix button").first.inner_text() == "×"
    page.select_option("#theme", "race")
    assert page.locator("#matrix .yes").count() == 0
    assert "type=logic" in page.get_attribute("#link", "href")
    sent = []
    page.on("request", lambda request: sent.append(request.url))
    page.click("#write")
    page.fill("#custom", "<img src=x onerror=alert(1)>")
    page.click("#make")
    assert page.inner_text("#error") and page.locator("#issue").is_hidden()
    assert not page.locator("img").count()
    page.fill("#custom", "Mercredi, Montréal, Saint-Malo")
    page.click("#make")
    assert "SAINTMALO" in page.inner_text("#list")
    assert "MONTREAL" in page.inner_text("#list")
    assert page.locator("#share").is_hidden()
    assert "mercredi" not in page.url.lower()
    assert page.evaluate("!localStorage.length && !sessionStorage.length")
    assert not sent, sent
    page.fill("#custom", ", ".join(chr(65+i)*14 for i in range(14)))
    page.click("#make")
    assert letters.count() == 196
    print_check(page, "key", "long")
    page.reload()
    assert page.input_value("#custom") == ""


def phone(page, url):
    page.goto(url + "#theme=midway&seed=1997")
    assert "CAROUSEL" in page.inner_text("#list")
    page.goto(url + "#theme=sky&seed=1997")
    fit(page)
    page.screenshot(path=SHOTS / "mobile.png", full_page=True)
    cells = page.locator("#board button")
    cells.nth(0).tap()
    cells.nth(7).tap()
    assert page.inner_text("#progress") == "1 of 8"
    page.tap("#logic")
    page.tap("#hint")
    assert page.locator("#matrix .hint").count() == 1
    page.screenshot(path=SHOTS / "logic.png", full_page=True)
    for width in [320, 375, 768, 790, 950]:
        page.set_viewport_size({"width": width, "height": 780})
        fit(page)
        page.click("#words")
        fit(page)
        page.click("#logic")


def main():
    SHOTS.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "puzzlepress")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/puzzlepress/"
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"))
                errors = []
                for check, width in [(desktop, 1280), (phone, 390)]:
                    page = browser.new_page(viewport={"width": width, "height": 844}, has_touch=check == phone)
                    page.set_default_timeout(5000)
                    page.on("pageerror", lambda error: errors.append(str(error)))
                    page.add_init_script("window.print = () => { window.printMode = document.body.dataset.print }")
                    check(page, url)
                    page.close()
                assert not errors, errors
                browser.close()
            print("Passed drag, keyboard, touch, logic, private maker, seed links and single-page print checks")
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    main()
