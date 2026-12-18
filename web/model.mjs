import { defaults, limits, themes, stories } from './config.mjs';

export function settings(hash) {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const type = params.get('type') === 'logic' ? 'logic' : 'words';
  const sets = type === 'logic' ? stories : themes;
  const theme = params.get('theme');
  const seed = Number(params.get('seed'));
  return {
    type,
    theme: Object.hasOwn(sets, theme) ? theme : type === 'logic' ? Object.keys(sets)[0] : defaults.theme,
    seed: Number.isInteger(seed) && seed >= 1 && seed <= limits.maxSeed ? seed : defaults.seed,
    level: params.get('level') === 'easy' ? 'easy' : defaults.level
  };
}

export function readWords(text) {
  const list = text.split(/[,;\r\n]/).map(w => w.trim()).filter(Boolean);
  if (!list.length || list.length > limits.words) throw Error('Enter 1 to ' + limits.words + ' words.');
  const seen = new Set();
  return list.map((label, i) => {
    const word = label.normalize('NFD').replace(/[\u0300-\u036f\s'’-]/g, '').toUpperCase();
    const prefix = 'Entry ' + (i + 1) + ' ';
    if (!/^[A-Z]+$/.test(word)) throw Error(prefix + 'needs A–Z letters. Spaces, hyphens, apostrophes and accents are OK.');
    if (word.length < limits.minLetters || word.length > limits.maxLetters)
      throw Error(prefix + 'needs ' + limits.minLetters + ' to ' + limits.maxLetters + ' letters.');
    if (seen.has(word)) throw Error(prefix + 'matches another word, forwards or backwards. Keep just one.');
    seen.add(word);
    seen.add([...word].reverse().join(''));
    return word;
  });
}

// One reproducible 32-bit stream per puzzle. Do not use a random sort comparator.
function randomFor(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let n = Math.imul(seed ^ seed >>> 15, 1 | seed);
    n = (n + Math.imul(n ^ n >>> 7, 61 | n)) ^ n;
    return ((n ^ n >>> 14) >>> 0) / 4294967296;
  };
}

function shuffle(items, random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const directions = [[0, 1], [1, 0], [1, 1], [1, -1], [0, -1], [-1, 0], [-1, -1], [-1, 1]];
const range = length => Array.from({length}, (_, i) => i);

export function line(side, from, to) {
  const dy = Math.floor(to / side) - Math.floor(from / side);
  const dx = to % side - from % side;
  if (dx && dy && Math.abs(dx) !== Math.abs(dy)) return [];
  return range(Math.max(Math.abs(dx), Math.abs(dy)) + 1)
    .map(i => from + i * (Math.sign(dx) + side * Math.sign(dy)));
}

function place(grid, side, word, moves, random) {
  for (const start of shuffle(range(grid.length), random)) {
    for (const [dy, dx] of shuffle(moves, random)) {
      const y = Math.floor(start / side) + dy * (word.length - 1);
      const x = start % side + dx * (word.length - 1);
      if (x < 0 || x >= side || y < 0 || y >= side) continue;
      const path = line(side, start, y * side + x);
      if (path.every((pos, i) => !grid[pos] || grid[pos] === word[i])) return path;
    }
  }
  return null;
}

export function wordSearch(words, seed, level) {
  const random = randomFor(seed);
  const side = Math.max(limits.minSide, words.length, ...words.map(w => w.length));
  const ordered = [...words].sort((a,b) => b.length - a.length);
  const moves = level === 'easy' ? directions.slice(0, 2) : directions;
  for (let attempt = 0; ; attempt++) {
    const grid = Array(side * side).fill('');
    const paths = new Map();
    // A dense list can block later placements. One distinct row per word always fits.
    const rows = attempt === 6 ? shuffle(range(side), random) : null;
    for (const word of ordered) {
      let path;
      if (rows) {
        const start = rows.pop() * side + Math.floor(random() * (side + 1 - word.length));
        path = line(side, start, start + word.length - 1);
      } else path = place(grid, side, word, moves, random);
      if (!path) break;
      paths.set(word, path);
      path.forEach((pos, i) => { grid[pos] = word[i]; });
    }
    if (rows || paths.size === words.length) {
      return { words, side, paths, grid: grid.map(c => c || String.fromCharCode(65 + Math.floor(random() * 26))) };
    }
  }
}

// Accept valid incidental occurrences as well as the placement printed on the key.
export function matchWord(game, path) {
  const text = path.map(pos => game.grid[pos]).join('');
  const reverse = [...text].reverse().join('');
  return game.words.find(w => text === w || reverse === w);
}

function permutations(names) {
  if (!names.length) return [[]];
  return names.flatMap(n => permutations(names.filter(v => v !== n)).map(rest => [n, ...rest]));
}
export function solutions(names, clues) {
  return permutations(names).filter(order => clues.every(c => c.test(order)));
}

function candidates(names) {
  const result = [];
  for (const a of names) {
    names.forEach((_, i) => result.push({
      text: a + ' is not in position ' + (i + 1) + '.', test: o => o[i] !== a
    }));
    for (const b of names) {
      if (a === b) continue;
      const gap = o => o.indexOf(b) - o.indexOf(a);
      result.push({text: a + ' comes before ' + b + '.', test: o => gap(o) > 0});
      if (a > b) continue;
      result.push({text: a + ' and ' + b + ' are next to each other.', test: o => Math.abs(gap(o)) === 1});
      result.push({text: 'Exactly one position separates ' + a + ' and ' + b + '.', test: o => Math.abs(gap(o)) === 2});
    }
  }
  return result;
}

export function logicPuzzle(names, seed) {
  const random = randomFor(seed);
  const answer = shuffle(names, random);
  const trueClues = candidates(names).filter(c => c.test(answer));
  let clues = [];
  let possible = permutations(names);
  for (const clue of shuffle(trueClues, random)) {
    const next = possible.filter(clue.test);
    if (next.length === possible.length) continue;
    clues.push(clue);
    possible = next;
    if (possible.length === 1) break;
  }
  // Discard any redundant early clues after establishing uniqueness.
  for (const clue of [...clues]) {
    const rest = clues.filter(c => c !== clue);
    if (solutions(names, rest).length === 1) clues = rest;
  }
  if (solutions(names, clues).length !== 1) throw Error('This puzzle needs a unique answer.');
  return { names, clues, answer };
}
