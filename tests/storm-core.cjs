'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../games/storm/core.js');
const dt = 1 / 90;
function advance(s, t, c = {}, emit) {
  for (let i = 0; i < Math.round(t / dt); i++) C.tick(s, dt, c, emit);
}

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
      p.yaw += C.clamp(C.angle(a.yaw - p.yaw), -0.063, 0.063);
      p.pitch += C.clamp(a.pitch - p.pitch, -0.043, 0.043);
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
