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
    await p.locator('#view').tap();
    assert.equal(await p.locator('#view').getAttribute('aria-pressed'), 'true');
    await p.locator('#view').tap();
    assert.equal(await p.locator('#view').getAttribute('aria-pressed'), 'false');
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
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).run?.room===2,key);
    assert.equal(await p.locator('[data-do=go]').count(),0);
    await p.locator('#pause').tap();
    const saved = await read(p);
    assert.equal(saved.run.room, 2);
    assert.equal(saved.run.skills.fork, 1);
    assert.equal(saved.best[0], 1);
    assert.equal(saved.gems, 8, 'three enemies, three for clearing, two for taking no damage');
    assert.equal(await p.evaluate(() => Stamps.info('pawarcher').count), 1);
    await p.locator('[data-do=back]').tap();
    assert.match(await p.locator('#start').innerText(), /继续第 2 关/);
  } finally {
    await h.close();
  }
});
test('root URL, chapter choices, equipment, multiple tabs and victory', { timeout: 150000 }, async () => {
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
    for (const zone of C.chapters.keys()) {
      save.zone = zone;
      const s = (save.run = C.start(save, 21));
      s.room = 9;
      s.mode = 'clear';
      C.enter(s);
      s.enemies[0].hp = 1;
      await p.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [key, save]);
      await p.reload();
      await p.locator('#start').tap();
      const last = zone === C.chapters.length - 1;
      if (last) await p.waitForSelector('[data-do=again]', { timeout: 8000 });
      else {
        await p.waitForFunction(([k,z]) => JSON.parse(localStorage.getItem(k)).run?.zone === z + 1,[key,zone],{timeout:8000});
        await p.locator('#pause').tap();
        assert.equal(await p.locator('[data-do=again]').count(),0);
      }
      save = await read(p);
      if (last) assert.equal(save.run, null);
      else assert.equal(save.run.room, 1);
      assert.equal(save.best[zone], 10);
    }
    await p.locator('[data-do=again]').tap();
    assert.match(await p.locator('article p').innerText(), /100 \/ 100/);
    await p.locator('[data-do=zone3]').tap();
    assert.equal(await p.locator('#title').innerText(), '流金沙海');
  } finally {
    await h.close();
  }
});
test('phone atlas, skill book, combo hints and one free reroll per level', { timeout: 70000 }, async () => {
  const h = await setup(),
    p = h.page;
  try {
    await p.setViewportSize({ width: 375, height: 740 });
    await p.goto(h.base + 'games/pawarcher/index.html');
    await p.locator('#atlas').tap();
    assert.equal(await p.locator('.atlas button').count(), 10);
    await p.locator('[data-do=zone9]').tap();
    assert.equal(await p.locator('#title').innerText(), '极光天宫');
    await p.locator('#skills').tap();
    assert.equal(await p.locator('.codex strong').count(), 8);
    const names = [];
    for (const tab of ['attack', 'magic', 'pet', 'guard']) {
      await p.locator('[data-do=' + tab + ']').tap();
      names.push(...(await p.locator('.codex strong').allTextContents()));
      assert(await p.locator('article').evaluate((el) => el.scrollWidth <= el.clientWidth));
    }
    assert.deepEqual(
      names.sort(),
      Object.values(C.cards)
        .map((c) => c[0])
        .sort(),
    );
    await p.locator('[data-do=back]').tap();
    const meta = await read(p);
    const s = (meta.run = C.start(meta, 17));
    s.skills.ice = 1;
    s.mode = 'pick';
    s.choices = ['fork', 'fire', 'power'];
    await p.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [key, meta]);
    await p.reload();
    await p.locator('#start').tap();
    assert.match(await p.locator('[data-do=fire]').innerText(), /冰焰共鸣/);
    await p.locator('[data-do=refresh]').tap();
    const rolled = (await read(p)).run;
    assert(rolled.refreshed);
    assert(rolled.choices.every((k) => !s.choices.includes(k)));
    await p.reload();
    await p.locator('#start').tap();
    assert.equal(await p.locator('[data-do=refresh]').count(), 0);
    assert.deepEqual(
      await p.locator('.choices button').evaluateAll((els) => els.map((el) => el.dataset.do)),
      rolled.choices,
    );
    await p.locator('.choices button').first().tap();
    await p.locator('#pause').tap();
    assert.equal((await read(p)).run.skills[rolled.choices[0]], 1);
    await p.locator('[data-do=skills]').tap();
    await p.locator('[data-do=back]').tap();
    await p.locator('[data-do=resume]').tap();
  } finally {
    await h.close();
  }
});
test(
  'perspective and overhead cameras keep the release halo and arrow tips on the actual rest',
  { timeout: 80000 },
  async (t) => {
    const h = await setup(),
      p = h.page;
    try {
      // Render the actual meshes under a deterministic clock at the instant of release.
      await p.route('**/pawarcher/play.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
      await p.goto(h.base + 'games/pawarcher/index.html');
      await p.evaluate(async () => {
        const { Stage } = await import('./stage.js'),
          { Battle } = await import('./battle.js');
        const view = new Stage(document.querySelector('#world'));
        window.testBattle = new Battle(view, document.querySelector('#labels'));
      });
      let maxError = 0;
      for (const [width, height] of [
        [1024, 650],
        [390, 844],
      ]) {
        await p.setViewportSize({ width, height });
        const report = await p.evaluate(async () => {
          const { Vector3, Matrix4 } = await import('./three.js');
          const b = window.testBattle,
            g = b.stage;
          const result = { samples: 0, max: 0, clipped: 0, worstAim: 0 };
          const meshPosition = (mesh, i) => {
            const m = new Matrix4();
            mesh.getMatrixAt(i, m);
            return new Vector3().setFromMatrixPosition(m);
          };
          for (const weapon of [0, 1, 2]) {
            const meta = Paw.profile();
            meta.weapon = weapon;
            const s = Paw.start(meta, 49);
            s.enemies = s.enemies.slice(0, 1);
            b.load(s);
            for (const overhead of [false, true]) {
              g.overhead = overhead;
              g.setSize();
              for (const x of [-5.6, 5.6])
                for (const z of [-7.1, 7.1]) {
                  const v = new Vector3(x, 1, z).project(g.camera);
                  if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1) result.clipped++;
                }
              for (let i = 0; i < 8; i++) {
                const a = (i * Math.PI) / 4;
                Object.assign(s.p, { x: 0.45, z: -0.47, cool: 0, shot: 0 });
                Object.assign(s.enemies[0], { x: s.p.x + Math.sin(a) * 4, z: s.p.z + Math.cos(a) * 4 });
                s.shots = [];
                s.skills = { fork: 1 };
                s.pet.cool = 3;
                b.effects.bursts = [];
                g.hero.root.rotation.y = a + Math.PI;
                Paw.step(s, 1 / 60, 0, 0, (...args) => b.event(...args));
                b.draw(s, 0);
                const rig = g.hero.rig;
                const rest = rig.rest.getWorldPosition(new Vector3()),
                  cord = rig.nock.getWorldPosition(new Vector3());
                const shaft = b.effects.shaft,
                  halo = b.effects.halo;
                if (shaft.count !== 3 || halo.count !== 1) throw Error('missing shot');
                const dir = new Vector3(s.shots[0].dx, 0, s.shots[0].dz).normalize();
                result.worstAim = Math.max(
                  result.worstAim,
                  dir.distanceTo(rest.clone().sub(cord).normalize()),
                );
                rest.project(g.camera);
                for (const v of [meshPosition(halo, 0), ...[0, 1, 2].map((j) => meshPosition(shaft, j))]) {
                  v.project(g.camera);
                  result.max = Math.max(
                    result.max,
                    Math.hypot(((v.x - rest.x) * innerWidth) / 2, ((v.y - rest.y) * innerHeight) / 2),
                  );
                }
                result.samples++;
              }
            }
          }
          return result;
        });
        assert.equal(report.clipped, 0);
        assert.equal(report.samples, 48);
        assert(report.worstAim < 0.00001);
        maxError = Math.max(maxError, report.max);
      }
      t.diagnostic('96 release poses, largest screen error ' + maxError.toFixed(6) + ' px');
      assert(maxError < 0.01);
    } finally {
      await h.close();
    }
  },
);
