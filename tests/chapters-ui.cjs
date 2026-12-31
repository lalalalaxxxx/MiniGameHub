'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const { setup, resizeViewport } = require('./helpers/extra-browser.cjs');
const { chapters } = require('../assets/chapters/catalog.js');
async function ready(page) {
  await page.waitForFunction(
    () => window.ChapterGame || document.getElementById('loading')?.textContent.includes('未能'),
    undefined,
    { timeout: 12000 },
  );
  assert(await page.evaluate(() => !!window.ChapterGame), page.url());
}
test('all chapters launch, render, take input and pause at tablet size', { timeout: 330000 }, async (t) => {
  const h = await setup(),
    p = h.page;
  try {
    for (let id of Object.keys(chapters)) {
      await p.goto(h.base + 'assets/chapters/play.html?id=' + id);
      await ready(p);
      // Render all eight maps in the browser, including late game art and controls.
      await p.evaluate((id) => {
        let board = document.createElement('canvas');
        board.width = board.height = 720;
        const g = Voyage.rules[id];
        Voyage.use(board.getContext('2d'));
        try {
          for (let l = 1; l <= 8; l++) {
            const s = Voyage.fresh(id, l);
            g.restore?.(s);
            Voyage.scene(s, ChapterCatalog.chapters[id].zone);
            g.draw(s, null);
            Voyage.tick(s, 0.22);
            g.draw(s, { x: 191, y: 271, a: 122, b: 245 });
          }
        } finally {
          Voyage.use(document.querySelector('#scene').getContext('2d'));
        }
      }, id);
      assert.equal(await p.locator('#classic').getAttribute('href'), '../../games/' + id + '/index.html');
      await p.locator('.actions .primary').tap();
      const a = await p.locator('#scene').boundingBox();
      assert(a.width >= 400 && a.x >= 0 && a.y >= 0 && a.y + a.height <= 651, id + ' ' + JSON.stringify(a));
      await p.touchscreen.tap(a.x + a.width * 0.46, a.y + a.height * 0.58);
      await p.evaluate(
        () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))),
      );
      assert.equal(await p.evaluate(() => ChapterGame.snapshot().id), id);
      await p.locator('#pause').tap({ timeout: 2400 });
      assert.equal(await p.evaluate(() => ChapterGame.status()), 'pause', id);
    }
  } finally {
    await h.close();
  }
});
test(
  'lobby, classic menu, touch, progress, retry, background, storage, and free level selection',
  { timeout: 95000 },
  async () => {
    const h = await setup(),
      p = h.page;
    try {
      await p.goto(h.base);
      await p.waitForSelector('.chapter-link');
      assert.equal(await p.locator('.chapter-link').count(), 59);
      await p.fill('#search', '夜空配对');
      await p.locator('.chapter-link').tap();
      await ready(p);
      await p.locator('.primary').tap();
      const tap = async (x, y) => {
        let b = await p.locator('#scene').boundingBox();
        await p.touchscreen.tap(b.x + (x * b.width) / 720, b.y + (y * b.height) / 720);
      };
      const state = () => p.evaluate(() => ChapterGame.snapshot());
      const { cards } = await state();
      const flip = async (n) => {
        let i = cards.indexOf(n);
        await tap(212 + (i % 3) * 148, 286 + Math.floor(i / 3) * 148);
      };
      await flip(0);
      await p.locator('#undo').tap();
      assert.deepEqual((await state()).up, []);
      await flip(0);
      await flip(3);
      await p.reload();
      await ready(p);
      assert.equal((await state()).done.length, 2);
      await p.locator('.primary').tap();
      for (let i of [1, 4, 2, 5]) await flip(i);
      await p.waitForFunction(() => ChapterGame.snapshot().l === 2, undefined, { timeout: 1200 });
      assert.deepEqual(await p.evaluate(() => ChapterGame.won()), [1]);
      assert.equal(await p.locator('dialog[open]').count(), 0);
      assert.equal((await state()).l, 2);
      await p.locator('#map').tap();
      await p.locator('#extra button').last().tap();
      assert.equal((await state()).l, 8);
      await p.evaluate(() => window.dispatchEvent(new Event('blur')));
      assert.equal(await p.evaluate(() => ChapterGame.status()), 'pause');
      await p.locator('.primary').tap();
      await p.locator('#classic').tap();
      await p.locator('#game-more').tap();
      await p.locator('.ux-chapter').tap();
      await ready(p);
      assert.equal((await state()).l, 8);
      await p.locator('.primary').tap();
      await p.locator('#home').tap();
      await p.waitForSelector('.chapter-link');
      assert.match(await p.locator('[data-stars=memory]').innerText(), /1 \/ 8/);
      assert.match(
        await p.locator('.recent-game[data-game=memory]').getAttribute('href'),
        /chapters\/play\.html\?id=memory/,
      );
      assert.match(await p.locator('.hero .lead').textContent(), /1 \/ 472/);
      await p.evaluate(() => localStorage.setItem('childgame.chapter.memory.save', 'broken'));
      await p.locator('.chapter-link[data-game=memory]').tap();
      await ready(p);
      assert.deepEqual(await p.evaluate(() => ChapterGame.won()), [1]);
    } finally {
      await h.close();
    }
  },
);
test('compact touch controls stay inside phone and iPad screens', { timeout: 60000 }, async () => {
  const h = await setup(),
    p = h.page;
  try {
    for (let id of ['buildracer', 'tankguard', 'sudoku', 'pvz', 'shooter']) {
      await p.goto(h.base + 'assets/chapters/play.html?id=' + id);
      await ready(p);
      await p.locator('.primary').tap();
      for (let [width, height] of [
        [390, 844],
        [844, 390],
        [768, 1024],
        [1180, 820],
        [375, 667],
      ]) {
        await resizeViewport(p, { width, height });
        let metrics = await p.evaluate(() => {
          let e = document.querySelector('aside'),
            a = document.querySelector('#scene').getBoundingClientRect(),
            b = document.querySelector('#controls').getBoundingClientRect();
          return {
            canvas: a.width,
            top: a.top,
            controls: b.bottom,
            sw: document.documentElement.scrollWidth,
            aside: e.scrollWidth - e.clientWidth,
            scroll: e.scrollHeight - e.clientHeight,
          };
        });
        assert(
          metrics.canvas > 235 &&
            metrics.top >= 0 &&
            metrics.sw <= width &&
            metrics.aside < 3 &&
            metrics.controls <= height + 1,
          id + ' ' + width + ' ' + JSON.stringify(metrics),
        );
      }
    }
  } finally {
    await h.close();
  }
});
