'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../games/storm/core.js');
const dt = 1 / 90;
function advance(s, t, c = {}, emit) {
  for (let i = 0; i < Math.round(t / dt); i++) C.tick(s, dt, c, emit);
}

function shot(weapon, input = {}, step = dt) {
  const s = C.create(0);
  s.p.weapon = weapon;
  const beams = [];
  C.tick(s, step, { ...input, fire: true }, (k, point) => {
    if (k === 'beam') beams.push(point);
  });
  let peak = 0,
    recovery = 0;
  for (let f = 1; f <= 1.2 / step; f++) {
    C.tick(s, step, input);
    peak = Math.max(peak, s.p.pitch);
    if (s.p.pitch > peak * 0.1) recovery = f * step;
  }
  assert.equal(s.shots, 1);
  return { peak, recovery, beams, p: s.p };
}

test('storm: first shot precedes recoil, with a single impulse per shell and distinct weapon profiles', () => {
  const first = C.trace(C.create(), C.direction(0)).end;
  const series = C.guns.map((_, i) => shot(i));
  for (const [i, { peak, recovery, beams, p }] of series.entries()) {
    assert.deepEqual(beams[0], first);
    assert.equal(beams.length, i === 1 ? 9 : 1);
    assert(Math.abs((peak * 180) / Math.PI - C.guns[i].recoil.lift) < 0.05);
    assert(peak > 0.01 && recovery > 0.2 && recovery < 0.7);
    assert(Math.abs(p.pitch) < 0.001 && Math.abs(p.yaw) < 0.001);
    const scoped = shot(i, { scope: true });
    assert(scoped.peak < peak);
    assert.deepEqual(scoped.beams[0], first);
    assert(shot(i, { x: 1 }).peak > peak);
    assert(shot(i, { jump: true }).peak > peak);
    assert(Math.abs(shot(i, {}, 1 / 144).peak - peak) < 0.0005);
  }
  const [rifle, shotgun, sniper, pistol] = series;
  assert(sniper.peak > shotgun.peak && shotgun.peak > pistol.peak && pistol.peak > rifle.peak);
  assert(pistol.recovery < rifle.recovery && sniper.recovery > shotgun.recovery);
});

test('storm: sustained bursts lift the actual impacts and drift sideways; short bursts reset', () => {
  function pattern(scope, compensate) {
    const s = C.create(0),
      p = s.p,
      hits = [];
    // Face a clear wall, with no targets between the muzzle and the backstop.
    p.yaw = Math.PI;
    for (let f = 0; f < 112; f++) {
      if (compensate) C.look(p, -p.recoil.side, -p.recoil.up);
      C.tick(s, dt, { fire: true, scope }, (k, end) => {
        if (k === 'beam') hits.push(end);
      });
    }
    assert(C.spread(p) > 0);
    advance(s, 2.1);
    assert.equal(C.spread(p), 0);
    assert.equal(p.recoil.burst, 0);
    assert(Math.abs(p.pitch) < 1e-8 && Math.abs(C.angle(p.yaw - Math.PI)) < 1e-8);
    return hits;
  }
  const hip = pattern(false, false),
    ads = pattern(true, false),
    controlled = pattern(false, true);
  assert.deepEqual(hip, pattern(false, false));
  assert(hip[9].y > hip[0].y + 0.18);
  assert(hip.some((h) => h.x > 0.01) && hip.some((h) => h.x < -0.01));
  assert(ads[9].y < hip[9].y && controlled[9].y < hip[9].y);
});

test('storm: counter-steering does not pull the camera below aim, dry fire and swaps add no kick', () => {
  const s = C.create(),
    p = s.p;
  p.pitch = 1.309;
  C.tick(s, dt, { fire: true });
  advance(s, 0.06);
  assert(p.pitch <= 1.31 && p.pitch > 1.309);
  C.look(p, -p.yaw, -p.pitch);
  C.swap(s, 3);
  advance(s, 0.4);
  assert.equal(p.pitch, 0);
  assert.equal(p.yaw, 0);
  p.ammo[3] = 0;
  advance(s, 0.4, { fire: true, autoReload: false });
  assert.equal(p.recoil.strength, 0);
  assert.equal(s.shots, 1);
  advance(s, 0.4, { fire: true, reload: true });
  assert.equal(p.recoil.burst, 0);
});

test('storm: automatic fire rate and climb stay consistent at different refresh rates', () => {
  const heights = [];
  for (const hz of [30, 60, 75, 90, 120, 144, 165, 240]) {
    const s = C.create();
    for (let f = 0; f < Math.round(hz * 1.5); f++) {
      for (let left = 1 / hz; left > 1e-7; left -= dt) {
        C.tick(s, Math.min(dt, left), { fire: true }, (k) => {
          if (k === 'fire' && s.shots === 12) heights.push(s.p.pitch);
        });
      }
    }
    assert.equal(s.shots, 14);
  }
  assert(Math.max(...heights) - Math.min(...heights) < 0.004);
});

test('storm: eye rays stop at cover, movement slides, low cover can be vaulted', () => {
  const s = C.create(1),
    p = s.p;
  assert.equal(C.trace(s, C.direction(0)).unit, null);
  assert.equal(C.trace(s, C.direction(0)).end.z, 7.25);
  advance(s, 1.5, { z: 1 });
  assert(p.z >= 7.61 && p.z < 7.7);
  advance(s, 0.2, { x: 1 });
  assert(p.x > 1);
  const run = C.create(0);
  advance(run, 1.12, { x: 1 });
  advance(run, 1, { z: 1 });
  assert(run.p.z >= 7.86);
  C.tick(run, dt, { jump: true });
  advance(run, 0.51, { z: 1 });
  assert(run.p.y > 2.7 && run.p.z < 7.86);
});
test('storm: rate limits, reload accounting, swap interrupt and unlimited sidearm reserves', () => {
  const s = C.create(),
    p = s.p;
  advance(s, 0.38, { fire: true });
  assert.equal(s.shots, 4);
  assert.equal(p.ammo[0], 26);
  C.tick(s, dt, { reload: true });
  assert(p.reload);
  advance(s, 1.5);
  assert.equal(p.ammo[0], 30);
  assert.equal(p.stock[0], 146);
  C.tick(s, dt, { fire: true });
  C.tick(s, dt, { reload: true });
  C.swap(s, 1);
  assert.equal(p.reload, 0);
  assert.equal(p.ammo[0], 29);
  let count = 0;
  advance(s, 0.44, { fire: true }, (k) => {
    if (k === 'beam') count++;
  });
  assert.equal(count, 9);
  C.swap(s, 3);
  advance(s, 0.4, { fire: true });
  C.tick(s, dt, { reload: true });
  advance(s, 1.15);
  assert.equal(p.stock[3], Infinity);
  assert.equal(p.ammo[3], 12);
});
test('storm: ignoring the defense objective loses, while the end state is frozen', () => {
  const s = C.create(2);
  advance(s, 40);
  assert.equal(s.phase, 'lost');
  assert.equal(s.tower.hp, 0);
  const end = JSON.stringify(s);
  advance(s, 3, { fire: true, z: 1 });
  assert.equal(JSON.stringify(s), end);
});

// These routes use ordinary movement input, bounded turning, firing and skill
// choices. No teleportation, enemy edits or damage shortcuts.
function campaign(level, seed, hard = false) {
  const s = C.create(level, seed, hard),
    p = s.p;
  const path =
    level === 1
      ? [
          [-13, 12],
          [-14, -13],
          [0, -11],
          [14, -13],
          [14, 2],
        ]
      : level === 2
        ? [
            [2, 10],
            [2, 6],
            [0, 4],
          ]
        : level === 3
          ? [
              [-12, 13],
              [-12, 6],
              [-14, 6],
              [-14, -14],
              [0, -14],
              [14, -14],
              [14, 6],
              [12, 6],
              [12, 13],
              [0, 13],
            ]
          : [];
  let idx = 0,
    catches = 0,
    reflects = 0;
  const phases = [];
  const emit = (name, n) => {
    if (name === 'catch') catches++;
    if (name === 'return') reflects++;
    if (name === 'phase') phases.push(n);
  };
  for (let f = 0; f < 90 * 85; f++) {
    if (s.phase === 'pick') {
      assert.equal(new Set(s.choices).size, 3);
      assert(!s.mods.some((m) => s.choices.includes(m)));
      const before = JSON.stringify(s);
      C.tick(s, dt, { fire: true });
      C.choose(s, -1);
      assert.equal(JSON.stringify(s), before);
      C.choose(s, s.choices[0]);
      continue;
    }
    if (s.phase !== 'play') break;
    const input = {},
      target = path[idx];
    if (target) {
      const [x, z] = target,
        dx = x - p.x,
        dz = z - p.z;
      if (Math.hypot(dx, dz) < 0.3) idx++;
      else {
        const a = Math.atan2(dx, -dz) - p.yaw;
        input.x = Math.sin(a);
        input.z = Math.cos(a);
      }
    }
    const rank = (e) => (e.k === 't' ? -1 : 1) * C.dist(p, e);
    const list = s.units.filter((e) => e.k !== 'o' && C.visible(s, p, e)).sort((a, b) => rank(a) - rank(b));
    if (list.length) {
      const a = C.aim(p, list[0]);
      C.look(p, C.clamp(C.angle(a.yaw - p.yaw), -0.063, 0.063), C.clamp(a.pitch - p.pitch, -0.043, 0.043));
      input.fire = !!C.trace(s, C.direction(p.yaw, p.pitch)).unit;
    }
    if (p.held || s.bullets.some((b) => b.rocket && C.dist(b, p) < 10)) input.pulse = true;
    if (!p.ammo[0] && !p.stock[0]) C.swap(s, 3);
    if (level === 4 && hard) {
      const strafe = (s.t + 0.9) % 3.6 < 1.8 ? 1 : -1;
      input.x = Math.cos(p.yaw) * strafe;
      input.z = Math.sin(p.yaw) * strafe;
    }
    C.tick(s, dt, input, emit);
  }
  assert.equal(s.phase, 'won', C.missions[level].name + ' seed ' + seed);
  if (level === 0) assert.equal(s.wave, 1);
  if (level === 1 || level === 3) assert.equal(s.progress, 3);
  if (level === 2) assert(s.tower.hp > 0 && s.wave === 2);
  if (level === 3) assert(C.dist(s.exit, p) < 2.15);
  if (level === 4) {
    assert.deepEqual(phases, [2, 3]);
    assert(catches > 0);
    assert.equal(catches, reflects);
  }
  return s;
}
for (const [i, m] of C.missions.entries())
  test('storm: ' + m.name + ' can be finished by normal gameplay', () => {
    for (const seed of [0, 1]) campaign(i, seed);
  });
test('storm: challenge difficulty and extra arrivals are playable', () => {
  for (let i = 0; i < 5; i++) campaign(i, 2, true);
});

test('storm: missile prompt and magnetic capture use the same range and cover', () => {
  const s = C.create(4);
  const rocket = { rocket: true, x: 0, y: 1.62, z: -1, spd: 6, v: C.direction(Math.PI), life: 4 };
  s.bullets.push(rocket);
  assert.equal(C.catchable(s), undefined);
  s.mods.push(2);
  assert.equal(C.catchable(s), rocket);
  s.boxes.push({ x: 0, z: 3, w: 2, d: 1, h: 3 });
  assert.equal(C.catchable(s), undefined);
  s.boxes.pop();
  C.tick(s, dt, { pulse: true });
  assert.equal(s.p.held, true);
  assert.equal(s.bullets.length, 0);
  C.tick(s, dt, { pulse: true });
  assert.equal(s.p.held, false);
  assert(s.p.magnet > 0);
});
