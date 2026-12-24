'use strict';
const { setup } = require('./helpers/extra-browser.cjs');
const assert = require('node:assert/strict'),
  test = require('node:test'),
  C = require('../games/pawarcher/core.js');
const key = 'childgame.pawarcher.v1';
const read = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
test('lobby, touch, joystick, pause, resume and first level reward', { timeout: 60000 }, async () => {
  const h = await setup(),
    p = h.page;
  try {
    await p.goto(h.base);
    const card = p.locator('[data-game=pawarcher].card');
    await card.locator('img').evaluate((el) => el.decode());
    await card.tap();
    await p.waitForSelector('#load', { state: 'hidden' });
    await p.locator('#next').tap();
    assert.equal(await p.locator('#title').innerText(), '雪晶峡谷');
    await p.locator('#prev').tap();
    await p.locator('#guide').tap();
    await p.locator('[data-do=ok]').tap();
    await p.locator('#start').tap();
    await p.mouse.move(333, 399);
    await p.mouse.down();
    await p.mouse.move(417, 399);
    await p.waitForSelector('#stick:visible');
    await p.waitForTimeout(300);
    await p.mouse.up();
    await p.locator('#game-more').tap();
    const a = await read(p);
    assert(a.run.p.x > 0);
    await p.waitForTimeout(250);
    await p.evaluate(() => dispatchEvent(new Event('blur')));
    await p.waitForSelector('[data-do=resume]');
    assert.equal((await read(p)).run.t, a.run.t);
    await p.reload();
    assert.match(await p.locator('#start').innerText(), /继续第 1 关/);
    await p.locator('#start').tap();
    await p.waitForSelector('.card', { timeout: 18000 });
    assert.equal(await p.locator('.card').count(), 3);
    assert.equal((await read(p)).run.mode, 'pick');
    await p.locator('.card').first().tap();
    await p.locator('[data-do=go]').tap();
    await p.locator('#pause').tap();
    const saved = await read(p);
    assert.equal(saved.run.room, 2);
    assert.equal(saved.run.skills.fork, 1);
    assert.equal(saved.best[0], 1);
    assert.equal(saved.gems, 6);
    assert.equal(await p.evaluate(() => Stamps.info('pawarcher').count), 1);
    await p.locator('[data-do=back]').tap();
    assert.match(await p.locator('#start').innerText(), /继续第 2 关/);
  } finally {
    await h.close();
  }
});
test('root URL, chapter choices, equipment, multiple tabs and victory', { timeout: 60000 }, async () => {
  const h = await setup(),
    p = h.page;
  try {
    const url = new URL('/games/pawarcher/', h.base).href;
    await p.goto(url);
    const data = { ...C.profile(), gems: 110 };
    await p.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [key, data]);
    await p.reload();
    await p.locator('#gear').tap();
    await p.locator('[data-do=set1]').tap();
    await p.locator('[data-do=train]').tap();
    await p.locator('[data-do=back]').tap();
    let save = await read(p);
    assert.equal(save.gems, 21);
    assert.equal(save.rank, 1);
    assert.equal(save.weapon, 1);
    await p.locator('#start').tap();
    await p.locator('#pause').tap();
    save = await read(p);
    assert.equal(save.run.skills.ice, 1);
    for (const zone of [0, 1, 2]) {
      save.zone = zone;
      const s = (save.run = C.start(save, 21));
      s.room = 9;
      s.mode = 'clear';
      C.enter(s);
      s.enemies[0].hp = 1;
      await p.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [key, save]);
      await p.reload();
      await p.locator('#start').tap();
      await p.waitForSelector('[data-do=again]', { timeout: 8000 });
      save = await read(p);
      assert.equal(save.run, null);
      assert.equal(save.best[zone], 10);
    }
  } finally {
    await h.close();
  }
});
