'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { setup } = require('./helpers/extra-browser.cjs');
const games = require('../games/manifest.json');
const retired = require('../tools/retired-games.json');
const active = new Map(games.map(g => [g.id, g]));
const root = path.resolve(__dirname, '..');

test('the release contains only selected games and small bookmark notices', () => {
  assert.equal(active.size, 61);
  assert.equal(new Set(games.map(g => g.category)).size, 19);
  assert.equal(active.size, games.length);
  assert.equal(Object.keys(retired).length, 55);
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const files = JSON.parse(sw.match(/^const ASSETS = (.+);$/m)[1]).map(f => f.path);
  assert(!files.some(f => f.startsWith('archive/')));
  const directories = new Set(files.filter(f => f.startsWith('games/') && f.endsWith('/index.html')).map(f => f.split('/')[1]));
  assert.deepEqual(directories, new Set([...active.keys(), ...Object.keys(retired)]));
  for (const { key, games: rows } of require('../tools/fair-catalog.json')) {
    const needed = rows.some(([, , id]) => active.has(id));
    assert.equal(files.includes('assets/js/fair/' + key + '.js'), needed, key);
  }
  for (const [id, { banks }] of Object.entries(require('../assets/js/academy-data.js'))) {
    for (const q of banks.flat()) for (const type of ['prompt', 'hint', 'explain']) {
      const clip = 'assets/audio/academy/' + q.id + '-' + type + '.mp3';
      assert.equal(files.includes(clip), active.has(id), clip);
    }
  }
  for (const game of games) {
    assert.equal(game.entry, 'games/' + game.id + '/index.html');
    assert(files.includes(game.entry) && files.includes(game.cover), game.id);
    if (game.cover.endsWith('.webp')) assert(!files.includes('games/' + game.id + '/cover.svg'), game.id);
  }
  for (const [id, { alternative, title }] of Object.entries(retired)) {
    assert(!active.has(id) && active.has(alternative), id);
    const prefix = 'games/' + id + '/';
    assert(!files.some(f => f.startsWith('assets/audio/' + id + '/') || f === 'assets/audio/' + id + '.mp3'));
    assert.deepEqual(files.filter(f => f.startsWith(prefix)), [prefix + 'index.html']);
    const html = fs.readFileSync(path.join(root, prefix, 'index.html'), 'utf8');
    assert(html.includes(title) && !/<script|<canvas/.test(html));
    assert(html.includes('href="../../' + active.get(alternative).entry + '"'));
    assert(html.includes('src="../../' + active.get(alternative).cover + '"'));
    assert(fs.existsSync(path.join(root, 'archive', id, 'index.html')));
  }
});

test('retired entries disappear from discovery, recents and stickers without clearing local saves', async () => {
  const h = await setup(), p = h.page;
  try {
    await p.goto(h.base);
    await p.evaluate(() => {
      localStorage.setItem('childgame.lobby.recent.v1', JSON.stringify(['feather','sudoku','whack','pawarcher','townblocks','watermelon']));
      localStorage.setItem('childgame.stamps.v1.feather', '["1","2","3"]');
      localStorage.setItem('childgame.fair.feather.v1', '{"level":4}');
      localStorage.setItem('childgame.stamps.v1.pawarcher', '["0:1"]');
    });
    await p.reload();
    await p.waitForSelector('.recent-game');
    const ids = selector => p.locator(selector).evaluateAll(els => els.map(e => e.dataset.game));
    assert.deepEqual(await ids('.recent-game'), ['sudoku','pawarcher']);
    assert.deepEqual(await ids('#grid .card'), [...active.keys()]);
    assert.deepEqual(new Set(await ids('#album-grid a')), new Set(active.keys()));
    assert.match(await p.locator('#album-open').innerText(), /1 \/ 183/);
    assert(await p.evaluate(list => list.every(id => Stamps.info(id) === null), Object.keys(retired)));
    for (const { title } of Object.values(retired)) {
      await p.locator('#search').fill(title);
      assert.equal(await p.locator('#grid a').count(), 0, title);
    }
    await p.goto(h.base + 'games/feather/?v=old');
    assert.match(await p.locator('h1').innerText(), /已下架/);
    await p.locator('a.game').tap();
    await p.waitForURL('**/games/goldminer/index.html');
    assert.equal(await p.evaluate(() => localStorage.getItem('childgame.stamps.v1.feather')), '["1","2","3"]');
    assert.equal(await p.evaluate(() => localStorage.getItem('childgame.fair.feather.v1')), '{"level":4}');
  } finally { await h.close(); }
});
