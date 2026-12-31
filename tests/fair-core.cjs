'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const A = require('./helpers/fair.cjs'),
  solve = require('./helpers/fair-solutions.cjs'),
  catalog = require('../tools/fair-catalog.json');
const entries = require('../games/manifest.json').filter((g) => g.collection === 'fair');
const retired = require('../tools/retired-games.json');
test('the fair publishes only the eight selected games in six categories', () => {
  assert.equal(entries.length, 8);
  assert.equal(new Set(entries.map((g) => g.id)).size, entries.length);
  assert.equal(new Set(entries.map((g) => g.category)).size, 6);
  assert.equal(Object.keys(A.games).length, 50);
  for (const g of catalog) {
    const ids = entries.filter((e) => e.category === g.category).map((e) => e.id);
    assert(ids.length <= 5);
    assert.deepEqual(
      ids,
      g.games.map((r) => r[2]).filter(id => !Object.hasOwn(retired, id)),
    );
    assert.equal(new Set(ids.map((id) => A.games[id].tap)).size, ids.length);
  }
});
// Keep testing the archived rules in the shared engines too.
for (const id of Object.keys(A.games))
  test(id + ' clears all stages using legal touch input', () => {
    const failures = [];
    for (let l = 1; l <= (entries.some(g => g.id===id) ? 12 : 6); l++) {
      const s = A.fresh(id, l);
      assert.equal(s.phase, 'play');
      assert(s.goal > 0);
      solve(s);
      if (s.phase !== 'won') failures.push([l, s.n, s.note]);
      const end = JSON.stringify(s);
      A.play(s, 10, 10);
      A.advance(s, 0.1);
      assert.equal(JSON.stringify(s), end);
    }
    assert.deepEqual(failures, [], id + ' ' + JSON.stringify(failures));
  });
