import { defaults, themes, stories, limits } from './config.mjs';
import { settings, readWords, wordSearch, line, matchWord, logicPuzzle } from './model.mjs';

const $ = id => document.getElementById(id);
const node = (type, text) => {
  const el = document.createElement(type);
  el.textContent = text;
  return el;
};
const say = message => { $('status').textContent = message; };
const board = $('board');
const matrix = $('matrix');
const custom = $('custom');
const input = $('seed');
let logic, game, cells, items, selection, pressed, showing, hint;
let customWords = null;
const selected = { words: defaults.theme, logic: Object.keys(stories)[0] };
const found = new Map();
const marks = new Map();

input.max = limits.maxSeed;
$('write').hidden = false;
$('write').onclick = () => {
  selected.words = 'custom';
  configure('words');
  custom.focus();
};
$('limits').textContent = 'Enter 1–' + limits.words + ' words, ' + limits.minLetters + '–' + limits.maxLetters +
  ' letters each. Separate with commas or new lines. Use A–Z. The grid drops spaces, accents, apostrophes and hyphens. No list is uploaded.';

function configure(type) {
  logic = type === 'logic';
  $('words').setAttribute('aria-pressed', !logic);
  $('logic').setAttribute('aria-pressed', logic);
  $('level-wrap').hidden = logic;
  const sets = logic ? stories : themes;
  $('theme').replaceChildren(...Object.entries(sets).map(([id, entry]) => new Option(entry.title, id)));
  if (!logic) $('theme').add(new Option('My own words…', 'custom'));
  $('theme').value = selected[type];
  build();
}

function load() {
  const params = settings(location.hash);
  selected[params.type] = params.theme;
  input.value = params.seed;
  $('level').value = params.level;
  configure(params.type);
}

function build() {
  if (!input.checkValidity()) input.value = defaults.seed;
  const seed = Number(input.value);
  const theme = $('theme').value;
  const level = $('level').value;
  const own = theme === 'custom';
  const set = own ? {title: 'My word search'} : (logic ? stories : themes)[theme];
  selected[logic ? 'logic' : 'words'] = theme;
  $('press').hidden = false;
  $('editor').hidden = !own;
  $('issue').hidden = own && !customWords;
  if ($('issue').hidden) return;
  $('title').textContent = set.title;
  $('word-type').hidden = logic;
  $('kind').textContent = logic ? 'Logic grid' : level;
  $('feedback').textContent = '';
  $('issue-no').textContent = 'No. ' + seed;
  board.hidden = logic;
  matrix.hidden = !logic;
  $('check').hidden = !logic;
  $('legend').hidden = logic;
  $('list').hidden = logic;
  $('clues').hidden = !logic;
  $('share').hidden = own;
  if (own) $('link').removeAttribute('href');
  else {
    const params = new URLSearchParams({theme, seed});
    if (logic) params.set('type', 'logic');
    else if (level !== defaults.level) params.set('level', level);
    $('link').href = location.pathname + '#' + params;
  }
  const note = $('note');
  note.hidden = !set.link;
  note.replaceChildren();
  if (set.link) {
    const a = node('a', set.link[0]);
    a.href = 'https://coolcode.ca/' + set.link[1] + '/';
    note.append(set.note + ' ', a, '.');
  }
  if (logic) {
    game = logicPuzzle(set.names, seed);
    drawLogic(set.question);
  } else {
    game = wordSearch(own ? customWords : readWords(set.words.join(',')), seed, level);
    drawWords(level);
  }
  reset();
}

function reset() {
  marks.clear();
  found.clear();
  selection = pressed = hint = null;
  showing = false;
  refresh();
  say(logic ? 'Select a square to mark yes, no or blank.' : 'Drag across a word or tap its two ends.');
}

function position(i) {
  return 'R' + (Math.floor(i / game.side) + 1) + ' C' + (i % game.side + 1);
}

function drawWords(level) {
  $('directions').textContent = level === 'easy' ? 'Find words to the right or down.' :
    'Find words in all eight directions.';
  $('prompt').textContent = 'Ignore spaces and accents. Use any matching straight line.';
  $('bank-title').textContent = 'Find the words';
  board.style.setProperty('--side', game.side);
  const answer = new Set([...game.paths.values()].flat());
  cells = game.grid.map((letter, i) => {
    const cell = node('button', letter);
    cell.dataset.i = i;
    cell.tabIndex = i === 0 ? 0 : -1;
    cell.setAttribute('aria-label', letter + ', row ' + (Math.floor(i / game.side) + 1) + ', column ' + (i % game.side + 1));
    if (answer.has(i)) cell.classList.add('answer');
    return cell;
  });
  board.replaceChildren(...cells);
  items = game.words.map(word => {
    const item = node('li', word);
    const path = game.paths.get(word);
    const coords = node('small', position(path[0]) + ' → ' + position(path.at(-1)));
    coords.className = 'on-key';
    item.append(coords);
    return item;
  });
  $('list').replaceChildren(...items);
}

function drawLogic(question) {
  $('directions').textContent = question;
  $('bank-title').textContent = 'Clues';
  $('prompt').textContent = 'One ✓ per row and column. Mark ruled-out spots with ×.';
  $('clues').replaceChildren(...game.clues.map(c => node('li', c.text)));
  cells = [];
  const rows = game.names.map(name => {
    const row = node('tr', '');
    const label = node('th', name);
    label.scope = 'row';
    row.append(label);
    game.answer.forEach((answer, pos) => {
      const cell = node('td', '');
      const button = node('button', '');
      const index = cells.length;
      button.dataset.label = name + ', position ' + (pos + 1);
      if (name === answer) button.classList.add('answer');
      button.addEventListener('click', () => {
        if (showing) return;
        hint = null;
        const next = ((marks.get(index) || 0) + 1) % 3;
        if (next) marks.set(index, next);
        else marks.delete(index);
        refresh();
        say(solvedLogic() ? 'Perfect! All four positions are correct.' : button.getAttribute('aria-label'));
      });
      cells.push(button);
      cell.append(button);
      row.append(cell);
    });
    return row;
  });
  matrix.tBodies[0].replaceChildren(...rows);
}

function solvedLogic() {
  return cells.every((cell, i) => cell.classList.contains('answer') === (marks.get(i) === 1));
}

function refresh() {
  $('issue').classList.toggle('reveal', showing);
  $('solution').textContent = showing ? 'Back to play' : 'Show answer';
  $('solution').setAttribute('aria-pressed', showing);
  $('hint').disabled = $('check').disabled = showing;
  if (logic) {
    const yes = [...marks.values()].filter(v => v === 1).length;
    $('progress').textContent = showing ? 'Key' : yes + ' ✓';
    cells.forEach((button, i) => {
      const mark = showing ? Number(button.classList.contains('answer')) : marks.get(i) || 0;
      button.classList.toggle('hint', i === hint);
      button.classList.toggle('yes', mark === 1);
      button.textContent = ['', '✓', '×'][mark];
      button.setAttribute('aria-label', button.dataset.label + ', ' + ['blank','yes','no'][mark]);
    });
    return;
  }
  const positions = new Set([...found.values()].flat());
  $('progress').textContent = showing ? 'Key' : found.size + ' of ' + game.words.length;
  cells.forEach((button, i) => {
    button.classList.toggle('found', !showing && positions.has(i));
    button.classList.toggle('hint', i === hint);
    button.classList.toggle('selected', i === selection);
    button.classList.remove('preview');
    button.setAttribute('aria-pressed', i === selection);
  });
  items.forEach((item, i) => item.classList.toggle('done', !showing && found.has(game.words[i])));
}

function choose(index) {
  if (showing || logic) return;
  hint = null;
  if (selection === null) {
    selection = index;
    say(game.grid[index] + ' at ' + position(index) + '. Pick the other end.');
  } else {
    const path = line(game.side, selection, index);
    const word = matchWord(game, path);
    if (selection === index) say('Selection cleared.');
    else if (!word) say('No match. Try another pair of letters.');
    else if (found.has(word)) say('You already found ' + word + '.');
    else {
      found.set(word, path);
      say(found.size === game.words.length ? 'You found every word! Shuffle for another puzzle.' : 'You found ' + word + '!');
    }
    selection = null;
  }
  refresh();
}

function locate(element) {
  return element?.parentNode === board ? Number(element.dataset.i) : null;
}
function focusCell(i) {
  board.querySelector('[tabindex="0"]').tabIndex = -1;
  cells[i].tabIndex = 0;
  cells[i].focus({preventScroll: true});
}
board.addEventListener('keydown', e => {
  const i = locate(e.target);
  if (i === null) return;
  const side = game.side;
  if (e.key === 'Escape') {
    selection = hint = null;
    refresh();
    say(showing ? 'Answer key shown.' : 'Selection cleared.');
    return;
  }
  const steps = {
    ArrowLeft: i % side ? -1 : 0, ArrowRight: i % side < side - 1 ? 1 : 0,
    ArrowUp: -side, ArrowDown: side, Home: -(i % side), End: side - 1 - i % side
  };
  if (!Object.hasOwn(steps, e.key)) return;
  e.preventDefault();
  const next = i + steps[e.key];
  if (cells[next]) {
    focusCell(next);
    cells[next].scrollIntoView({block: 'nearest'});
  }
});

// Native click covers keyboard activation and assistive technology. Pointer
// capture handles both tap-tap and drags, including releases outside the board.
board.addEventListener('click', e => {
  const i = locate(e.target);
  if (!e.detail && i !== null) choose(i);
});
board.addEventListener('pointerdown', e => {
  const i = locate(e.target);
  if (showing || pressed || !e.isPrimary || e.button !== 0 || i === null) return;
  pressed = { id: e.pointerId, start: i };
  board.setPointerCapture(e.pointerId);
  focusCell(i);
  cells[i].classList.add('preview');
});
function hit(e) {
  return locate(document.elementFromPoint(e.clientX, e.clientY));
}
board.addEventListener('pointermove', e => {
  if (pressed?.id !== e.pointerId) return;
  const end = hit(e);
  const path = end === null ? [] : line(game.side, pressed.start, end);
  cells.forEach((cell, i) => cell.classList.toggle('preview', path.includes(i)));
});
board.addEventListener('pointerup', e => {
  if (pressed?.id !== e.pointerId) return;
  const start = pressed.start;
  pressed = null;
  const end = hit(e);
  if (end === null) return refresh();
  if (end !== start) selection = start;
  focusCell(end);
  choose(end);
});
board.addEventListener('lostpointercapture', e => {
  if (pressed?.id === e.pointerId) {
    pressed = null;
    refresh();
  }
});

// On a narrow phone the playback controls can be a full screen below the result.
function showFeedback() {
  const status = $('status');
  if (status.getBoundingClientRect().top < 0) status.scrollIntoView({block: 'start'});
}

$('hint').onclick = () => {
  showFeedback();
  selection = null;
  if (!logic) {
    const word = game.words.find(w => !found.has(w));
    if (!word) return say('Every word is already found!');
    hint = game.paths.get(word)[0];
    say(word + ' starts at ' + position(hint) + '.');
  } else {
    hint = cells.findIndex((button, i) => button.classList.contains('answer') && marks.get(i) !== 1);
    say(hint < 0 ? 'All four positions are marked. Remove any extra checks.' : cells[hint].dataset.label + ' is a yes.');
  }
  refresh();
};
$('check').onclick = () => {
  showFeedback();
  const errors = [...marks].filter(([i, v]) => (v === 1) !== cells[i].classList.contains('answer')).length;
  say(solvedLogic() ? 'Perfect! All four positions are correct.' : errors ? 'Revisit ' + errors + (errors === 1 ? ' mark.' : ' marks.') :
    marks.size ? 'Correct so far. Keep going!' : 'Make a choice first.');
};
$('solution').onclick = () => {
  showFeedback();
  showing = !showing;
  hint = selection = null;
  refresh();
  say(showing ? 'Answer key shown. Your play is paused.' : 'Back to your puzzle.');
};
$('reset').onclick = () => {
  reset();
  showFeedback();
};
$('logic').onclick = () => { if (!logic) configure('logic'); };
$('words').onclick = () => { if (logic) configure('words'); };
$('theme').onchange = () => {
  build();
  if ($('theme').value === 'custom') custom.focus();
};
$('level').onchange = build;
input.onchange = () => {
  if (!input.reportValidity()) {
    input.value = defaults.seed;
    say('Choose an issue number from 1 to ' + limits.maxSeed + '.');
  }
  build();
};
input.onkeydown = e => { if (e.key === 'Enter') input.blur(); };
$('shuffle').onclick = () => {
  input.value = (Number(input.value) + Math.floor(Math.random() * (limits.maxSeed - 1))) % limits.maxSeed + 1;
  build();
};
custom.oninput = () => {
  customWords = null;
  $('error').textContent = '';
  $('issue').hidden = true;
};
$('make').onclick = () => {
  try { customWords = readWords(custom.value); }
  catch (err) {
    $('error').textContent = err.message;
    custom.focus();
    return;
  }
  $('error').textContent = '';
  build();
};
$('copy').onclick = async () => {
  if ($('share').hidden) return;
  try {
    await navigator.clipboard.writeText($('link').href);
    $('feedback').textContent = 'Link copied. Your friend starts at the beginning.';
  } catch {
    $('feedback').textContent = 'Use “Link to this issue” to open or copy the link.';
  }
};
function printPuzzle(which) {
  document.body.dataset.print = which;
  window.print();
}
$('sheet').onclick = () => printPuzzle('sheet');
$('answers').onclick = () => printPuzzle('key');
window.addEventListener('afterprint', () => { delete document.body.dataset.print; });
$('midway').onclick = () => {
  if (location.hash === $('midway').hash) load();
  $('press').scrollIntoView({block: 'start'});
};
window.addEventListener('hashchange', () => { if (location.hash.includes('theme=')) load(); });
load();
