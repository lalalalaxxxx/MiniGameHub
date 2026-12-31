'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const { setup, resizeViewport } = require('./helpers/extra-browser.cjs');
const C = require('../games/storm/core.js');
const key = 'childgame.storm.v1';
const snap = (p) => p.evaluate(() => StormGame.snapshot());
async function ready(p) {
  await p.waitForFunction(() => window.StormGame && document.querySelector('#load').hidden);
}
// Playwright's tap API doesn't hold multiple touches. Chromium exposes native
// multitouch events through its browser protocol, including cancellation.
if (process.env.TEST_BROWSER !== 'webkit') {
  test(
    'storm: two fingers can run, aim and fire together, cancellation releases both',
    { timeout: 30000 },
    async () => {
      const h = await setup(),
        p = h.page;
      try {
        await p.goto(h.base + 'games/storm/');
        await ready(p);
        await p.locator('#settings').tap();
        for (const name of ['auto', 'assist']) {
          const button = p.locator('[data-toggle=' + name + ']');
          if ((await button.getAttribute('aria-pressed')) === 'true') await button.tap();
        }
        await p.locator('[data-do=back]').tap();
        await p.locator('#start').tap();
        const client = await p.context().newCDPSession(p);
        const send = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
        const center = async (selector, id) => {
          const r = await p.locator(selector).boundingBox();
          return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), id };
        };
        const stick = await center('#stick', 1),
          fire = await center('#fire', 2);
        await send('touchStart', stick, fire);
        await send('touchMove', { ...stick, y: stick.y - 60 }, { ...fire, x: fire.x + 60 });
        await p.waitForFunction(
          () => {
            const { p, shots } = StormGame.snapshot();
            return p.z < 12 && p.speed > 7 && p.yaw > 0.1 && shots >= 3;
          },
          null,
          { timeout: 5000 },
        );
        await send('touchCancel');
        await p.waitForFunction(() => StormGame.snapshot().p.speed === 0, null, { timeout: 5000 });
        const stopped = await snap(p);
        await p.waitForFunction((t) => StormGame.snapshot().t >= t + 0.3, stopped.t, { timeout: 5000 });
        const after = await snap(p);
        assert.equal(after.shots, stopped.shots);
        assert.equal(after.p.z, stopped.p.z);
      } finally {
        await h.close();
      }
    },
  );
}
test(
  'storm: start from lobby, fire, reload, scope, keyboard movement, pause and restore',
  { timeout: 55000 },
  async () => {
    const h = await setup(),
      p = h.page;
    try {
      await p.goto(h.base);
      await p.locator('#search').fill('fps');
      await p.locator('#grid .card').click();
      await ready(p);
      assert.equal(await p.locator('#route button:disabled').count(), 4);
      await p.locator('#start').click();
      await p.mouse.down();
      await p.waitForFunction(() => StormGame.snapshot()?.kills >= 1);
      await p.mouse.up();
      assert((await snap(p)).p.ammo[0] < 30);
      await p.keyboard.press('r');
      await p.waitForFunction(() => StormGame.snapshot().p.reload > 0);
      await p.keyboard.down('w');
      await p.waitForFunction(() => StormGame.snapshot().p.z < 12);
      await p.keyboard.up('w');
      await p.keyboard.press('3');
      await p.mouse.down({ button: 'right' });
      await p.waitForFunction(() => StormGame.snapshot().p.scoped);
      assert.equal((await snap(p)).p.weapon, 2);
      await p.mouse.up({ button: 'right' });
      await p.keyboard.press('p');
      await p.waitForSelector('[data-do=resume]');
      const saved = await snap(p);
      await p.waitForTimeout(200);
      assert.deepEqual(await snap(p), saved);
      await p.reload();
      await ready(p);
      assert.match(await p.locator('#start').textContent(), /继续任务/);
      await p.locator('#start').tap();
      assert.equal((await snap(p)).p.weapon, 2);
      await p.locator('#game-more').tap();
      await p.locator('#game-tools-close').tap();
      await p.waitForSelector('[data-do=resume]');
      assert.equal(await p.evaluate(() => StormGame.mode()), 'pause');
    } finally {
      await h.close();
    }
  },
);
test(
  'storm: touch controls, pause on blur, shield draft, victory, sticker and unlock persist',
  { timeout: 45000 },
  async () => {
    const h = await setup(),
      p = h.page;
    try {
      await p.goto(new URL('/games/storm/index.html', h.base).href);
      await ready(p);
      for (const [width, height] of [
        [320, 568],
        [667, 375],
        [390, 844],
        [1024, 650],
        [844, 390],
      ]) {
        await resizeViewport(p, { width, height });
        assert(
          await p.evaluate(() =>
            [...document.querySelectorAll('#route button,#game-more,#start,#hard')].every((m) => {
              const r = m.getBoundingClientRect();
              return (
                r.width >= 44 &&
                r.height >= 44 &&
                r.top >= 0 &&
                r.right <= innerWidth &&
                r.bottom <= innerHeight
              );
            }),
          ),
          width + 'x' + height,
        );
      }
      await p.locator('#start').tap();
      await p.locator('#weapon').tap();
      await p.locator('#scope').tap();
      await p.waitForFunction(() => StormGame.snapshot().p.scoped);
      assert.equal((await snap(p)).p.weapon, 1);
      await p.locator('#magnet').tap();
      await p.waitForFunction(() => StormGame.snapshot().p.magnet > 0);
      await p.evaluate(() => dispatchEvent(new Event('blur')));
      await p.waitForSelector('[data-do=resume]');
      await p.locator('[data-do=settings]').tap();
      await p.locator('[data-toggle=assist]').tap();
      assert.equal(await p.locator('[data-toggle=assist]').getAttribute('aria-pressed'), 'false');
      await p.locator('[data-do=back]').tap();
      // A saved draft at the last squad lets us exercise the real result flow.
      const s = C.create(0);
      // Mission from before recoil was simulated must still be playable.
      delete s.p.recoil;
      s.p.kick = 0.021;
      s.squad = 2;
      s.phase = 'pick';
      s.choices = [1, 2, 3];
      await p.goto(h.base);
      await p.evaluate(([k, s]) => localStorage.setItem(k + '.mission', JSON.stringify(s)), [key, s]);
      await p.goto(h.base + 'games/storm/');
      await ready(p);
      await p.locator('#start').tap();
      await p.locator('[data-mod="1"]').tap();
      assert.equal((await snap(p)).p.maxArmor, 95);
      assert(Number.isFinite((await snap(p)).p.recoil.up));
      await p.evaluate(() => dispatchEvent(new Event('blur')));
      const last = C.create(0);
      last.wave = 1;
      last.squad = 2;
      last.units = last.units.filter((e) => e.k === 'g' && e.x === 0);
      await p.goto(h.base);
      await p.evaluate(
        ([k, s]) => {
          localStorage.setItem(k + '.mission', JSON.stringify(s));
          localStorage.setItem(k, JSON.stringify({ assist: true, auto: false, autoSet: true }));
        },
        [key, last],
      );
      await p.goto(h.base + 'games/storm/');
      await ready(p);
      await p.locator('#start').tap();
      const fire = await p.locator('#fire').boundingBox();
      await p.mouse.move(fire.x + 30, fire.y + 30);
      await p.mouse.down();
      await p.waitForFunction(()=>GameUX.transitioning(),null,{timeout:7000});
      assert.equal(await p.locator('[data-do=next]').count(),0);
      await p.mouse.up();
      assert.equal(await p.evaluate(() => Stamps.info('storm').count), 1);
      await p.waitForFunction(()=>!GameUX.transitioning());
      assert.equal((await snap(p)).level, 1);
      await p.reload();
      await ready(p);
      assert.equal(await p.locator('#route button:enabled').count(), 2);
    } finally {
      await h.close();
    }
  },
);

test(
  'storm: boss clear is durable before the celebration ends, corrupted saves recover',
  { timeout: 40000 },
  async () => {
    const h = await setup(),
      p = h.page;
    try {
      await p.goto(h.base);
      const s = C.create(4);
      s.units.find((e) => e.k === 'b').hp = 1;
      Object.assign(
        s.p,
        C.aim(
          s.p,
          s.units.find((e) => e.k === 'b'),
        ),
      );
      await p.evaluate(
        ([k, s]) => {
          localStorage.setItem(
            k,
            JSON.stringify({ done: [0, 1, 2, 3], chosen: 4, auto: true, autoSet: true }),
          );
          localStorage.setItem(k + '.mission', JSON.stringify(s));
        },
        [key, s],
      );
      await p.emulateMedia({ reducedMotion: 'no-preference' });
      await p.goto(h.base + 'games/storm/');
      await ready(p);
      await p.locator('#start').tap();
      const record = await p.waitForFunction(
        (k) =>
          StormGame.mode() === 'celebrate' && [
            JSON.parse(localStorage.getItem(k)).done,
            localStorage.getItem(k + '.mission'),
            document.querySelector('header').hidden,
          ],
        key,
        { timeout: 6000 },
      );
      assert.deepEqual(await record.jsonValue(), [[0, 1, 2, 3, 4], null, true]);
      await p.reload();
      await ready(p);
      assert.equal(await p.locator('#route .cleared').count(), 5);
      await p.evaluate((k) => {
        localStorage.setItem(k, '{');
        localStorage.setItem(k + '.mission', '{"level":0}');
      }, key);
      await p.reload();
      await ready(p);
      await p.locator('#start').tap();
      assert.equal(await p.evaluate((k) => JSON.parse(localStorage.getItem(k + '.mission')).level, key), 0);
    } finally {
      await h.close();
    }
  },
);

test(
  'storm: world tracers, ejected cases and reflected missiles match hand camera sockets',
  { timeout: 35000 },
  async () => {
    const h = await setup(),
      p = h.page;
    try {
      await p.goto(h.base + 'games/storm/');
      await ready(p);
      const error = await p.evaluate(async () => {
        const { View } = await import('./view.js');
        const v = new View(document.createElement('canvas'));
        let err = 0;
        for (const aspect of [16 / 9, 4 / 3, 390 / 844]) {
          for (const c of [v.eye, v.lens]) {
            c.aspect = aspect;
            c.updateProjectionMatrix();
          }
          for (const weapon of [0, 1, 2, 3])
            for (const ads of [0, 0.6, 1])
              for (const yaw of [-2.4, 0.7, 2.35]) {
                const s = Storm.create();
                Object.assign(s.p, { weapon, yaw, pitch: yaw * 0.38, walk: 1.7 });
                Storm.tick(s, 1 / 90, { fire: true, scope: ads > 0 });
                Storm.tick(s, 1 / 90, { scope: ads > 0 });
                v.ads = ads;
                v.pose(s, 0);
                const gun = v.weapons[weapon];
                const ray = Storm.direction(s.p.yaw, s.p.pitch);
                const center = v.project(Storm.at(s.p, ray, 10));
                err = Math.max(err, Math.hypot(center.x - v.w / 2, center.y - v.h / 2));
                if (weapon === 3 && !(gun.slide.position.z > 0)) throw Error('pistol slide did not cycle');
                for (const [socket, origin] of [
                  [gun.muzzle, v.muzzle],
                  [gun.port, v.port],
                  [v.ball, v.orb],
                ]) {
                  const hand = socket.getWorldPosition(origin.clone()).project(v.lens);
                  const world = origin.clone().project(v.eye);
                  err = Math.max(err, Math.hypot((hand.x - world.x) * v.w, (hand.y - world.y) * v.h) / 2);
                }
              }
        }
        v.r.dispose();
        return err;
      });
      assert(error < 0.01, 'offset in pixels: ' + error);
    } finally {
      await h.close();
    }
  },
);
