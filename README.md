# Puzzle Press

[Open Puzzle Press](https://coolcode.ca/puzzlepress/) · By Jeffrey Dyer

Play a word search or solve a four-position logic grid. Make your own word search with a class, family or club. Print a clean worksheet and a separate solution on Letter or A4 paper. No installation or API keys are needed.

<!-- coolcode:guide -->
In Observatory towns, issue 1997 on Classic, drag from the H in row 8, column 9 to the X in row 2, column 9 to find HALIFAX. Print puzzle gives a clean sheet even after you solve it. Use Print key for a separate copy with each word’s start and end.
<!-- /coolcode:guide -->

## Try an issue

- [Observatory towns](https://coolcode.ca/puzzlepress/#theme=sky&seed=1997) uses eight Canadian communities from [Observatory Atlas](https://coolcode.ca/observatoryatlas/). Other themes include Atlantic Canada, Canadian wildlife, ballpark terms, [the midway](https://coolcode.ca/puzzlepress/#theme=midway&seed=1997) and [circuits](https://coolcode.ca/puzzlepress/#theme=circuits&seed=1997).
- [Last train home](https://coolcode.ca/puzzlepress/#theme=trains&seed=1997&type=logic) asks who sits where. For a different setting, try the festival lineup or canoe race.
- Use Shuffle for another issue, or type a number from 1 through 999999. Changing settings clears the current play. Use Copy link to share a fresh copy of the selected built-in puzzle. A link records the theme, issue number and any non-default mode or difficulty.

## Solve and print

**Word search.** Drag, or tap each end. Tab into the grid, use arrow keys to move and press Enter or Space to pick each end. Home and End jump to the edges of a row. Escape cancels a selection. On Easy, placed words run right or down. Classic also allows diagonals and reversals. You may select either end first. The key shows one placement per word, with rows and columns numbered from the top left. An accidental second spelling in a straight line counts too.

**Custom words.** Choose “bring your own words” or select “My own words…” in Theme. Paste 1 to 14 entries separated by commas, semicolons or new lines, then choose Make puzzle. Each needs 3 to 14 letters after conversion to uppercase A–Z. Spaces, hyphens, apostrophes and combining accents drop out, so Montréal becomes MONTREAL. For other alphabets or punctuation, use an A–Z transliteration. Equal and reversed duplicates are rejected because either end is playable. The board grows to accommodate the longest word and list size, starting at 10 × 10. The generator retries crowded layouts and can use separate rows to guarantee a fit.

**Logic grid.** Each row needs one check and each column needs one check. Select a square to cycle through yes, no and blank. Check tests the marks you have made. Crosses are optional. The generator starts with a shuffled order, selects true clues that eliminate other possibilities, removes redundant clues and verifies that exactly one of the 24 orders works.

**Print.** Print puzzle ignores hints, guesses and the answer overlay. Print key shows the intended solutions on a separate sheet. Choose portrait orientation, then select your printer or the browser’s PDF option. With randomly generated filler letters, unintended words can occur. Review a sheet before handing it out.

**Privacy.** The app generates everything in memory. It never puts custom words or guesses in links, local storage or network requests. Reloading clears play. For a custom puzzle, keep the word list, its order, difficulty and issue number to regenerate it. Only give printed sheets and PDFs to intended recipients. CoolCode’s site counter can record an aggregate visit. Source links open when followed.

## Expand or customize

1. Edit [web/config.mjs](web/config.mjs). Add a new property inside `themes` using a unique lowercase ID such as `winter` and an object such as `{ title: 'Winter', words: ['Skate', 'Snow', 'Ice', 'Ski'] }`. Leave existing IDs and word order intact so shared issues stay reproducible. Optional `note` and `link: ['Tool name', 'toolslug']` identify a related CoolCode page. Use a new ID for a revised list.
2. For a logic story, add a property in `stories` with a short `title`, a `question` that defines the order of four positions, and `names` containing four distinct short labels. The matrix has four columns. Test new names on phones and on paper.
3. Review `limits` and `defaults` there for word limits, minimum grid size, issue range and starting theme. Keep practical print and touch sizes in mind. Update tests if a limit changes. The app generates puzzles locally on demand. No external data refresh, scheduled job, key or backend is needed.
4. Run the checks below. Rebuild after edits and reload the local site. Verify a new link such as `#theme=winter&seed=99`, both paper outputs and mobile play. Edit [tool.json](tool.json) and the marked guide above if the catalogue description or instructions change.
5. Commit reviewed source and tests. Leave `dist/` and `browser-checks/` out of Git. Push to the project’s `main` branch for the Pages workflow, then check the generated puzzle and its key at the [public site](https://coolcode.ca/puzzlepress/). Follow the [CoolCode lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) for the hub entry, guide import, build, deployment and live checks.

## Build and test

Node 24 and Python 3.12 run the model and builder tests. The build uses the Python standard library and works offline.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

Visit [localhost](http://localhost:8000/). The browser check starts its own local server under the project path. Playwright and Chromium are test-only dependencies.

```sh
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
```

Set `CHROMIUM_BIN` to an existing Chromium executable if needed. The test writes phone and desktop screenshots plus Letter and A4 samples under `browser-checks/`. The build adds search metadata and retains the public site’s common navigation through the metrics bundle.
