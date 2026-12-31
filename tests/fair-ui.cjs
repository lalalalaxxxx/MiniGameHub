'use strict';
const sourceEntry = require('./helpers/source-entry.cjs');
const test = require('node:test'),
  assert = require('node:assert/strict');
const { setup } = require('./helpers/extra-browser.cjs');
const solve = require('./helpers/fair-solutions.cjs'),
  A = require('./helpers/fair.cjs');
const games = require('../games/manifest.json').filter((g) => g.collection === 'fair');
test('a drawing stroke undoes together and a win advances only while active', async () => {
  const h = await setup(),
    p = h.page;
  try {
    await p.clock.install({ time: new Date('2030-02-01T00:00:00Z') });
    await p.clock.pauseAt(new Date('2030-02-01T00:00:02Z'));
    await p.goto(h.base + sourceEntry('inkpond'));
    const box = await p.locator('#board').boundingBox();
    const point = ([x, y]) => [box.x + (x * box.width) / 600, box.y + (y * box.height) / 600];
    const points = (await p.evaluate(() => FairGame.snapshot().points)).map(point);
    await p.mouse.move(...points[0]);
    await p.mouse.down();
    await p.mouse.move(...points[1], { steps: 8 });
    await p.mouse.up();
    assert.equal(await p.evaluate(() => FairGame.snapshot().n), 2);
    await p.locator('#undo').tap({ force: true });
    assert.equal(await p.evaluate(() => FairGame.snapshot().n), 0);
    for (const again of [false, true]) {
      for (const pos of points) await p.touchscreen.tap(...pos);
      assert.equal(await p.evaluate(() => GameUX.transitioning()), true);
      if (!again) await p.locator('.ux-next button').tap({ force: true });
      await p.clock.runFor(4200);
      assert.equal(await p.evaluate(() => FairGame.snapshot().l), again ? 2 : 1);
      if (!again) await p.locator('#retry').tap({ force: true });
    }
    assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('childgame.fair.inkpond.v1')).passed), [1]);
    assert.equal(await p.evaluate(() => Stamps.info('inkpond')), null);
  } finally {
    await h.close();
  }
});
test('fair collection filters six groups without losing the original library', async () => {
  const h = await setup(),
    p = h.page;
  try {
    await p.goto(h.base);
    await p.locator('#fair').tap();
    await p.locator('.card').first().waitFor();
    assert.equal(await p.locator('.card').count(), games.length);
    assert.equal(await p.locator('#fair-summary').textContent(), '6 个类别，每款 12 关');
    assert.equal(await p.locator('#filters .chip').count(), 7);
    for (let category of new Set(games.map((g) => g.category))) {
      await p.locator('[data-category="' + category + '"]').tap();
      assert.deepEqual(
        await p.locator('.card').evaluateAll(cards => cards.map(el => el.dataset.game)),
        games.filter(g => g.category === category).map(g => g.id),
      );
    }
    await p.locator('#search').fill('旅店');
    assert.equal(await p.locator('.card').count(), 1);
    await p.locator('#reset').tap();
    assert.equal(await p.locator('.card').count(), require('../games/manifest.json').length);
    await p.goto(h.base + 'index.html#fair');
    await p.waitForFunction(n => document.querySelectorAll('.card').length === n, games.length);
    assert(
      await p.evaluate(async () => {
        const all = [...document.querySelectorAll('.cover img')];
        await Promise.all(all.map((im) => im.decode()));
        return all.every((im) => im.naturalWidth > 0);
      }),
    );
  } finally {
    await h.close();
  }
});
test(
  'all published fair first levels by touchscreen, including timed inputs and stamp awards',
  { timeout: 240000 },
  async (t) => {
    const h = await setup(),
      p = h.page;
    try {
      await p.clock.install({ time: new Date('2030-01-01T00:00:00Z') });
      await p.clock.pauseAt(new Date('2030-01-01T00:00:02Z'));
      for (const [index, g] of games.entries()) {
        const { id } = g,
          actions = [];
        solve(A.fresh(id, 1), actions);
        await p.setViewportSize(index % 2 ? { width: 390, height: 844 } : { width: 1024, height: 650 });
        await p.goto(h.base + g.entry);
        const box = await p.locator('#board').boundingBox();
        assert.ok(box.x >= 0 && box.y >= 0 && box.y + box.height <= 844 && box.width >= 340, id);
        let elapsed = 0;
        for (let [x, y] of actions) {
          if (y == null) {
            elapsed += x;
            continue;
          }
          if (elapsed) {
            await p.clock.runFor(Math.round(elapsed * 1000));
            elapsed = 0;
          }
          await p.touchscreen.tap(box.x + (box.width * x) / 600, box.y + (box.height * y) / 600);
        }
        // Include the first and last animation frames when the last action is a wait.
        if (elapsed) await p.clock.runFor(Math.round(elapsed * 1000) + 64);
        const s = await p.evaluate(() => FairGame.snapshot());
        assert.equal(s.phase, 'won', id + ' ' + JSON.stringify(s));
        assert.equal(await p.evaluate((id) => Stamps.info(id).tier, id), 1);
        assert.equal(await p.locator('#result').isVisible(), true);
        t.diagnostic(id + ' by touch');
      }
    } finally {
      await h.close();
    }
  },
);
test('fair games suspend on menus and blur, undo moves and restore chosen level', async () => {
  const h = await setup(),
    p = h.page;
  try {
    await p.goto(h.base + 'games/minnows/index.html');
    await p.locator('#board').tap();
    await p.waitForFunction(() => FairGame.snapshot().t > 0);
    await p.locator('#game-more').tap();
    const time = await p.evaluate(() => FairGame.snapshot().t);
    await p.waitForTimeout(125);
    assert.equal(await p.evaluate(() => FairGame.snapshot().t), time);
    await p.locator('#game-tools-close').tap();
    await p.waitForFunction((t) => FairGame.snapshot().t > t, time);
    await p.evaluate(() => window.dispatchEvent(new Event('blur')));
    assert(await p.evaluate(() => FairGame.paused()));
    await p.locator('#resume').tap();
    assert.equal(await p.evaluate(() => FairGame.paused()), false);
    await p.goto(h.base + 'games/fourfall/index.html');
    await p.locator('#game-more').tap();
    await p.locator('#levels').selectOption('6');
    await p.reload();
    assert.equal(await p.evaluate(() => FairGame.snapshot().l), 6);
    await p.locator('#board').tap();
    assert.equal(await p.evaluate(() => FairGame.snapshot().board.filter(piece => piece === 1).length), 1);
    await p.locator('#undo').tap();
    assert.equal(await p.evaluate(() => FairGame.snapshot().board.filter(piece => piece === 1).length), 0);
    await p.locator('header a').tap();
    await p.waitForFunction(n => document.querySelectorAll('.card').length === n, games.length);
  } finally {
    await h.close();
  }
});
