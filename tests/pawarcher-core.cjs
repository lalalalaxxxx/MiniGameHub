'use strict';
const C = require('../games/pawarcher/core.js'),
  test = require('node:test'),
  assert = require('node:assert/strict');
function plan(s) {
  const p = s.p;
  const bullets = s.shots.filter((b) => b.kind === 2);
  const risk = (x, z) => {
    const outside =
      Math.abs(x) > 5.55 || Math.abs(z) > 7 || s.stones.some((o) => C.dist(o, { x, z }) < o.r + 0.411);
    if (outside) return 100;
    let loss = 0;
    for (const e of s.enemies) {
      const d = Math.hypot(e.x - x, e.z - z) - e.r;
      if (d < 1.15) loss += 5 * (1.16 - d);
      if (e.wind > 0 || e.dash > 0) {
        for (let i = 1; i < 5; i++)
          if (Math.hypot(e.x + i * Math.sin(e.a) - x, e.z + i * Math.cos(e.a) - z) < 1.14) loss += 2;
      }
    }
    for (const b of bullets) {
      for (const t of [0.15, 0.3, 0.42]) {
        const d = Math.hypot(b.x + b.dx * t - x, b.z + b.dz * t - z);
        if (d < 0.78) loss += 3 * (0.8 - d);
      }
    }
    for (const a of s.warnings) if (a.life < 0.885 && C.dist({ x, z }, a) < a.r + 0.48) loss += 6;
    return loss;
  };
  if (!C.nearest(s, p)) return [Math.sin(s.age * 1.32), Math.cos(s.age * 0.91)];
  if (risk(p.x, p.z) < 0.1 || p.inv > 0.25) return [0, 0];
  const options = [];
  for (let i = 0; i < 12; i++) {
    const dx = Math.sin((Math.PI * i) / 6),
      dz = Math.cos((Math.PI * i) / 6);
    const x = p.x + dx,
      z = p.z + dz;
    options.push({ dx, dz, score: risk(x, z) + Math.hypot(x, z - 3) * 0.012 });
  }
  const best = options.sort((a, b) => a.score - b.score)[0];
  return [best.dx, best.dz];
}
function adventure(zone, seed, easy = true, rank = 0) {
  const s = C.start({ ...C.profile(), zone, easy, rank }, seed);
  let move;
  let rooms = [];
  for (let i = 0; i < 60 * 280; i++) {
    if (s.mode === 'pick') {
      const preferred = [
        'repeat',
        'power',
        'poison',
        'mark',
        'phoenix',
        'quick',
        'critical',
        'fire',
        'spirit',
        'storm',
        'rhythm',
        'far',
        'ice',
        'drain',
        'fork',
        'guard',
        'heart',
      ];
      if (!preferred.slice(0, 9).some((k) => s.choices.includes(k))) {
        const old = s.choices;
        assert(C.refresh(s));
        assert(!s.choices.some((k) => old.includes(k)));
      }
      const key = preferred.find((k) => s.choices.includes(k)) || s.choices[0];
      assert.equal(new Set(s.choices).size, 3);
      assert(C.choose(s, key));
    }
    if (s.mode === 'clear') {
      rooms.push(s.p.hp);
      C.enter(s);
    }
    if (s.mode !== 'play') break;
    if (i % 10 === 0) move = plan(s);
    C.step(s, 1 / 60, ...move);
  }
  assert.equal(rooms.length, 9, [zone, seed, easy, s.mode, s.room].join('/'));
  return s;
}

test('all chapters can be cleared using only joystick moves and offered skills', () => {
  for (const zone of C.chapters.keys())
    for (const easy of [true, false])
      for (let seed = 1; seed <= 6; seed++) {
        const s = adventure(zone, seed, easy);
        assert.equal(s.mode, 'won', [zone, seed, easy].join('/'));
        assert(s.gems >= 90 && s.room === 10 && s.level >= 6);
      }
});
test('run snapshot includes projectiles, timers and random skill choices', () => {
  const meta = C.profile(),
    s = (meta.run = C.start(meta, 415));
  for (let i = 0; i < 31; i++) C.step(s, 1 / 60);
  assert(s.shots.length);
  const next = C.decode(JSON.stringify(meta)).run;
  for (let i = 0; i < 800; i++) {
    C.step(s, 1 / 60);
    C.step(next, 1 / 60);
  }
  assert.deepEqual(next, s);
  assert.equal(s.mode, 'pick');
  const frozen = JSON.stringify(s);
  assert.equal(C.choose(s, 'not-offered'), false);
  C.step(s, 1 / 60, 1, 1);
  assert.equal(JSON.stringify(s), frozen);
  assert(C.choose(s, 'fork'));
  assert.equal(s.mode, 'clear');
  C.enter(s);
  assert.equal(s.room, 2);
  for (let i = 0; i < 23; i++) C.step(s, 1 / 60);
  assert.equal(s.shots.filter((b) => b.kind === 0).length, 3);
});
test('moving stops volleys, walls stop movement, and cover blocks aiming', () => {
  const s = C.start(C.profile(), 200);
  for (let i = 0; i < 85; i++) C.step(s, 1 / 60, 1, 0);
  assert.equal(s.p.x, 5.6);
  assert(!s.shots.some((b) => !b.kind));
  C.step(s, 1 / 60);
  assert(s.shots.some((b) => !b.kind));
  const p = s.p;
  p.x = 0;
  p.z = 2;
  s.stones = [{ x: 0, z: 0, r: 1 }];
  s.enemies = [s.enemies[0]];
  Object.assign(s.enemies[0], { x: 0, z: -2 });
  assert.equal(C.nearest(s, p), null);
  for (let i = 0; i < 9; i++) C.step(s, 1 / 60, 0, -1);
  assert.equal(p.z, 1.4);
  p.x = 4;
  assert.equal(C.nearest(s, p), s.enemies[0]);
});
test('shield, invulnerability and death resolve in order without extra rewards', () => {
  const s = C.start(C.profile(), 3);
  s.p.shield = 1;
  s.p.inv = 0;
  s.p.hp = 1;
  const warn = () => {
    s.warnings.push({ x: s.p.x, z: s.p.z, r: 1, life: 0.01, span: 1 });
    C.step(s, 1 / 60);
  };
  warn();
  assert.equal(s.p.shield, 0);
  assert.equal(s.p.hp, 1);
  warn();
  assert.equal(s.p.hp, 1);
  s.p.inv = 0;
  warn();
  assert.equal(s.mode, 'lost');
  const snapshot = JSON.stringify(s);
  C.enter(s);
  C.step(s, 1 / 60);
  assert.equal(JSON.stringify(s), snapshot);
});
test('fork, rear shot and pet bolt keep distinct launch sockets when the archer turns', () => {
  const s = C.start(C.profile(), 43);
  Object.assign(s.skills, { fork: 1, volley: 1 });
  s.p.cool = s.pet.cool = 0;
  const events = [];
  C.step(s, 1 / 60, 0, 0, (type, o) => events.push([type, o]));
  const [main, left, right, back, pet] = s.shots;
  const origin = events.find(([type]) => type === 'shoot')[1];
  const xyz = ({ x, y, z }) => ({ x, y, z });
  assert.deepEqual(C.bowPose(s).rest, origin);
  for (const arrow of [main, left, right]) assert.deepEqual(xyz(arrow), origin);
  assert(C.dist(s.p, main) > 1);
  assert.deepEqual(xyz(back), events.find(([type]) => type === 'spark')[1]);
  assert(back.dz > 0 && back.z > s.p.z);
  assert.equal(pet.kind, 1);
  assert(Math.abs(pet.y - C.petHeight(s.t) + 0.026) < 1e-6);
  assert.deepEqual(xyz(pet), events.find(([type]) => type === 'petShot')[1]);
  const saved = { ...origin };
  C.step(s, 1 / 60, 1, 0);
  assert.deepEqual(origin, saved);
  assert(Math.abs(main.x - saved.x) < 1e-9);
  assert(main.z < saved.z);
});
test('a fast tip hits a grazing target between ticks, or reflects from closer cover at the contact point', () => {
  const s = C.start(C.profile(), 11);
  const enemy = s.enemies[0];
  Object.assign(enemy, { x: 0.55, z: 0, hp: 90, wind: 1 });
  s.enemies = [enemy];
  s.p.cool = 10;
  s.pet.cool = 10;
  const makeShot = () => ({
    id: 101,
    x: 0,
    y: 0.8,
    z: 2,
    a: Math.PI,
    dx: 0,
    dz: -23,
    kind: 0,
    r: 0.105,
    life: 2,
    dmg: 17,
    travel: 0,
    range: 3,
    startY: 0.8,
    endY: 0.8,
    bounces: 1,
    hits: [],
  });
  const impacts = [];
  const capture = (type, o) => {
    if (type === 'impact') impacts.push(o);
  };
  s.shots = [makeShot()];
  s.stones = [{ x: 0, z: 0.8, r: 0.4 }];
  C.step(s, 0.15, 0, 0, capture);
  assert.equal(enemy.hp, 90);
  assert(s.shots[0].dz > 0);
  assert(Math.abs(impacts[0].z - 1.305) < 1e-6);
  s.stones = [];
  s.shots = [makeShot()];
  C.step(s, 0.15, 0, 0, capture);
  assert(enemy.hp < 90);
  assert.equal(impacts.length, 2);
  assert(Math.abs(C.dist(enemy, impacts[1]) - enemy.r - 0.105) < 1e-6);
});
test('an old mid-flight snapshot remains playable', () => {
  const data = C.profile(),
    s = (data.run = C.start(data, 271));
  s.p.cool = 0;
  C.step(s, 1 / 60);
  for (const name of ['y', 'range', 'startY', 'endY', 'travel']) delete s.shots[0][name];
  const restored = C.decode(JSON.stringify(data)).run;
  C.step(restored, 1 / 60);
  assert(Number.isFinite(restored.shots[0].y));
  assert(restored.shots[0].travel > 0);
});

test('every chapter has safe spawns, a fifth-room elite and a distinct guardian attack', () => {
  assert.equal(C.chapters.length, 10);
  const added = new Set(),
    patterns = new Set();
  for (const zone of C.chapters.keys()) {
    const s = C.start({ ...C.profile(), zone }, 118);
    for (let room = 1; room <= 10; room++) {
      if (room > 1) {
        s.mode = 'clear';
        C.enter(s);
      }
      assert.equal(s.room, room);
      assert.equal(s.enemies.filter((e) => e.boss).length, Number(room === 10));
      assert.equal(s.enemies.filter((e) => e.elite).length, Number(room === 5));
      const bodies = [s.p, ...s.stones, ...s.enemies];
      for (const [j, b] of bodies.entries()) {
        assert(Number.isFinite(b.r) && Math.abs(b.x) + b.r <= 6 && Math.abs(b.z) + b.r <= 7.5);
        for (const o of bodies.slice(j + 1)) assert(C.dist(o, b) >= o.r + b.r - 1e-7);
      }
      if (zone >= 3 && room < 10) added.add(JSON.stringify([s.stones, s.enemies.map((e) => e.type)]));
    }
    const boss = s.enemies[0];
    boss.pattern = 2 - (zone % 3);
    boss.cool = 0;
    C.step(s, 1 / 60);
    const shots = s.shots.filter((b) => b.kind === 2).map((b) => [b.x, b.z, b.a, b.dx, b.dz]);
    assert(shots.length || s.warnings.length);
    patterns.add(JSON.stringify([shots, s.warnings]));
  }
  assert.equal(added.size, 63);
  assert.equal(patterns.size, 10);
});
test('a three-chapter save migrates once and a refreshed hand cannot be refreshed after reloading', () => {
  const m = {
    ...C.profile(),
    gems: 73,
    rank: 2,
    best: [10, 8, 6],
    zone: 2,
    weapon: 1,
    owned: [true, true, false],
  };
  const s = (m.run = C.start(m, 25));
  s.p.cool = 0;
  C.step(s, 1 / 60);
  assert(s.shots.length);
  const data = C.decode(JSON.stringify(m));
  assert.deepEqual(data, { ...m, best: [10, 8, 6, 0, 0, 0, 0, 0, 0, 0] });
  s.mode = 'pick';
  s.choices = ['power', 'repeat', 'critical'];
  const original = s.choices;
  assert(C.refresh(s));
  assert.equal(new Set(s.choices).size, 3);
  assert(!s.choices.some((k) => original.includes(k)));
  assert.equal(C.partner(s.skills, 'fire')[2], '冰焰共鸣');
  assert(s.choices.includes('fire'));
  const loaded = C.decode(JSON.stringify(m)).run;
  assert.deepEqual(loaded, s);
  assert(!C.refresh(loaded));
  assert(C.choose(loaded, 'fire'));
  assert.equal(loaded.skills.fire, 1);
});

test('skill pairs change projectile counts, timing, damage and the archer’s aim sockets', () => {
  assert.equal(Object.keys(C.cards).length, 40);
  assert.equal(C.pairs.length, 8);
  const s = C.start(C.profile(), 60);
  s.skills = { fork: 1, repeat: 1, compass: 1, flutter: 1, twin: 1, pal: 1, feet: 1, charge: 1, rhythm: 1 };
  s.pet.cool = 2;
  for (let i = 0; i < 24; i++) C.step(s, 1 / 60, 1, 0);
  assert.equal(s.p.energy, 1);
  s.p.rounds = 2;
  s.p.cool = s.pet.cool = 0;
  C.step(s, 1 / 60);
  assert.equal(s.shots.filter((b) => b.kind === 1).length, 4);
  assert.equal(s.shots.filter((b) => !b.kind).length, 5);
  assert.equal(s.shots[0].dmg, 64);
  assert.equal(s.p.energy, 0);
  assert(Math.abs(s.pet.cool - 0.72) < 1e-8);
  for (let i = 0; i < 9; i++) C.step(s, 1 / 60);
  assert.equal(s.shots.filter((b) => !b.kind && !b.travel).length, 7);
});

test('area spells, burning, venom and marks apply at their actual targets', () => {
  const s = C.start(C.profile(), 36);
  s.skills = { nova: 1, storm: 1, comet: 1, bloom: 1, ripple: 1, ice: 1, fire: 1 };
  Object.assign(s.p, { nova: 0, comet: 0, ripple: 0, bloom: 0, hp: 51, cool: 2 });
  const [a, b, c] = s.enemies;
  for (const e of s.enemies) e.hp = 100;
  a.hp = 200;
  b.burn = 1;
  s.shots = [{ kind: 2, x: 0, z: 4 }];
  C.step(s, 1 / 60);
  assert.deepEqual([a.hp, b.hp, c.hp, s.p.hp, s.shots.length], [128, 63, 74, 57, 0]);
  assert(s.enemies.every((e) => e.chill > 0));
  s.skills = { poison: 1, mark: 1 };
  s.enemies = [a];
  a.wind = 2;
  const hits = [];
  for (let i = 0; i < 3; i++) {
    s.p.cool = 0;
    C.step(s, 1 / 60);
    const arrow = s.shots[0];
    arrow.dz = -600;
    arrow.dx = 0;
    C.step(s, 1 / 60, 0, 0, (type, o, n) => {
      if (type === 'hit') hits.push(n);
    });
  }
  assert(hits.includes(92));
  assert.equal(a.layers, 0);
  assert.equal(a.marks, 0);
});

test('thorns trigger through a shield and phoenix is spent once per adventure', () => {
  const s = C.start(C.profile(), 12);
  s.skills = { thorns: 1, phoenix: 1, shell: 1 };
  s.p.shield = 1;
  function warning() {
    s.p.inv = 0;
    s.warnings.push({ x: s.p.x, z: s.p.z, r: 1, span: 1, life: 0 });
    C.step(s, 1 / 60, 1, 0);
  }
  const target = s.enemies[0];
  warning();
  assert.equal(target.hp, target.max - 22);
  assert.equal(s.p.hp, s.p.max);
  s.skills.thorns = 0;
  warning();
  assert.equal(s.p.hp, s.p.max - 10);
  s.p.hp = 1;
  warning();
  assert.equal(s.p.hp, s.p.max / 2);
  s.mode = 'clear';
  C.enter(s);
  s.p.hp = 1;
  warning();
  assert.equal(s.mode, 'lost');
});
