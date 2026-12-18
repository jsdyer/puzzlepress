import { test } from 'node:test';
import assert from 'node:assert/strict';
import { themes, stories, limits } from '../web/config.mjs';
import { settings, readWords, wordSearch, line, matchWord, logicPuzzle, solutions } from '../web/model.mjs';

test('preset links accept only known themes and bounded positive issue numbers', () => {
  assert.deepEqual(settings('#theme=circuits&seed=1997'), {type:'words', theme:'circuits', seed:1997, level:'classic'});
  assert.deepEqual(settings('#type=logic&theme=race&seed=8127'), {type:'logic', theme:'race', seed:8127, level:'classic'});
  for (const theme of ['custom','__proto__','toString','%3Cscript%3E']) {
    assert.deepEqual(settings('#theme=' + theme + '&seed=0'), settings(''));
  }
  for (const seed of ['-2','abc','1.4',String(limits.maxSeed+1)]) {
    assert.equal(settings('#seed=' + seed).seed, settings('').seed);
  }
});

test('custom list handles accents, CRLF, punctuation, unsafe text and ambiguous duplicates', () => {
  assert.deepEqual(readWords("  Québec, Montréal ;   \r\n Baie-Comeau; St John’s,,"),
    ['QUEBEC','MONTREAL','BAIECOMEAU','STJOHNS']);
  for (const text of [' ', 'a', '123', '<img>', 'A'.repeat(15), 'Québec,quebec', 'bat,tab', 'Lynx,'.repeat(15)]) {
    assert.throws(() => readWords(text));
  }
});

test('every puzzle has straight non-wrapping solutions with both ends selectable', () => {
  for (const {words} of Object.values(themes)) {
    for (const seed of [1, 8, 2026, 1997, 506, 38417, 999999]) {
      for (const level of ['easy','classic']) {
        const game = wordSearch(readWords(words.join(',')), seed, level);
        assert.equal(game.paths.size, words.length);
        assert.match(game.grid.join(''), /^[A-Z]+$/);
        assert.equal(game.grid.length, game.side ** 2);
        for (const [word, path] of game.paths) {
          assert.equal(path.map(i => game.grid[i]).join(''), word);
          assert.deepEqual(path, line(game.side, path[0], path.at(-1)));
          assert.equal(matchWord(game, path), word);
          assert.equal(matchWord(game, [...path].reverse()), word);
          if (level === 'easy') assert.ok([1,game.side].includes(path[1]-path[0]));
          for (let i = 1; i < path.length; i++) {
            assert.ok(Math.abs(path[i]%game.side - path[i-1]%game.side) <= 1);
          }
        }
      }
    }
  }
  assert.deepEqual(line(10,9,10), []);
  assert.deepEqual(line(10,0,12), []);
  assert.deepEqual(line(10,22,4), [22,13,4]);
});

test('published issue is reproducible and a new seed changes the letters', () => {
  const words = readWords(themes.sky.words.join(','));
  const first = wordSearch(words, 1997, 'classic');
  assert.deepEqual(first, wordSearch(words, 1997, 'classic'));
  assert.equal(first.grid.slice(0,10).join(''), 'GEPINNIWVA');
  assert.deepEqual(first.paths.get('HALIFAX'), [78,68,58,48,38,28,18]);
  assert.notDeepEqual(first.grid, wordSearch(words, 1998, 'classic').grid);
});

test('an extra theme and a maximal custom list use the actual word count', () => {
  const words = readWords([...themes.sky.words, 'Toronto'].join(','));
  assert.equal(wordSearch(words, 4, 'easy').paths.size, words.length);
  const dense = Array.from({length: limits.words}, (_, i) => String.fromCharCode(65+i).repeat(limits.maxLetters));
  const {grid, paths} = wordSearch(dense, 12, 'classic');
  for (const word of dense) assert.equal(paths.get(word).map(i=>grid[i]).join(''), word);
});

test('each generated clue set has one solution and requires every clue', () => {
  for (const story of Object.values(stories)) {
    const { names } = story;
    assert.equal(new Set(names).size, 4);
    assert.equal(solutions(names, []).length, 24);
    for (let seed = 1; seed <= 120; seed++) {
      const {answer, clues} = logicPuzzle(names, seed);
      assert.deepEqual(solutions(names, clues), [answer]);
      assert.ok(clues.length >= 2);
      assert.equal(new Set(clues.map(c => c.text)).size, clues.length);
      for (const clue of clues) {
        assert.ok(solutions(names, clues.filter(c => c !== clue)).length > 1);
      }
    }
  }
  assert.deepEqual(logicPuzzle(stories.trains.names, 1997).answer, ['Jules','Roy','Mina','Alex']);
});
