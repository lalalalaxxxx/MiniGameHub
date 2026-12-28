'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const V = (global.Voyage = require('../assets/chapters/engine.js')),
  { chapters } = require('../assets/chapters/catalog');
global.Sudoku = require('../games/sudoku/engine');
require('../assets/chapters/art');
for (let file of new Set(Object.values(chapters).map((c) => c.file))) require('../assets/chapters/' + file);
global.ExtraGames = {};
for (let id in V.rules) if (V.rules[id].extra) ExtraGames[id] = require('../assets/js/extras/' + id);
const { input, tick, grid, range, fresh, rules } = V;
const tap = (s, ...p) => input(s, 'tap', ...p),
  key = (s, k) => input(s, 'key', k);
const point = (s, g, i) => tap(s, ...g.at(i));
test('catalog covers all older titles with eight serializable, playable levels', () => {
  const ids = require('../games/manifest.json')
    .map((g) => g.id)
    .filter((id) => !['pawarcher', 'storm'].includes(id))
    .sort();
  assert.deepEqual(Object.keys(chapters).sort(), ids);
  assert.deepEqual(Object.keys(rules).sort(), ids);
  for (let id of ids) {
    let unique = new Set();
    for (let l = 1; l <= 8; l++) {
      let s = fresh(id, l),
        g = rules[id];
      assert.equal(s.phase, 'play');
      assert.deepEqual(fresh(id, l), s);
      unique.add(JSON.stringify({ ...s, l: null, rng: null }));
      s = JSON.parse(JSON.stringify(s));
      g.restore?.(s);
      if (typeof g.buttons === 'function') g.buttons(s);
      tick(s, 0.2);
      tap(s, 341, 372);
      input(s, 'move', 309, 211, 341, 372);
      input(s, 'up', 309, 211, 341, 372);
      tick(s, 1.6);
      if (s.phase === 'play') g.hint?.(s);
      JSON.stringify(s, (k, v) => {
        if (typeof v === 'number') assert(Number.isFinite(v), id + l + ' ' + k);
        return v;
      });
    }
    assert(unique.size >= 2, id);
  }
});
function route(s, robot) {
  const g = grid(s.w, s.h, 1),
    q = [[s.p, robot ? [] : s.boxes.slice(), []]],
    visited = new Set(),
    all = s.cells.filter((x) => x === '*').length;
  const ok = (i) => i >= 0 && s.cells[i] !== '#';
  for (let [i, b, seq] of q) {
    if (robot ? s.cells[i] === 'E' && b.length === all : b.every((k) => s.cells[k] === 'X')) return seq;
    for (let d of [0, 1, 2, 3]) {
      let j = g.next(i, d);
      if (!ok(j)) continue;
      let next = b.slice();
      if (robot) {
        if (s.cells[j] === '*' && !b.includes(j)) next.push(j);
      } else if (b.includes(j)) {
        let to = g.next(j, d);
        if (!ok(to) || b.includes(to)) continue;
        next[next.indexOf(j)] = to;
      }
      let sig = j + ':' + next.sort().join();
      if (visited.has(sig)) continue;
      visited.add(sig);
      q.push([j, next, seq.concat(d)]);
    }
  }
  throw Error('no route');
}
function solve(s) {
  const square = () => grid(s.n, s.n, Math.min(155, 570 / s.n));
  switch (s.id) {
    case 'firefly':
      for (let i of s.left.slice()) point(s, square(), i);
      break;
    case 'pipes':
      s.solution.forEach((v, i) => {
        for (let k = 0; s.cells[i] !== v && s.phase === 'play' && k < 4; k++) point(s, square(), i);
      });
      break;
    case 'mirrorlight':
      for (let [i, d] of Object.entries(s.solution)) if (s.mirrors[i] !== d) point(s, square(), +i);
      break;
    case 'starpath': {
      let edges = s.edges.slice(),
        path = [];
      function visit(i) {
        let j;
        while ((j = edges.findIndex((e) => e.includes(i))) >= 0)
          visit(edges.splice(j, 1)[0].find((x) => x !== i));
        path.push(i);
      }
      visit(
        s.points.findIndex((p, i) => s.edges.filter((e) => e.includes(i)).length % 2) === -1
          ? 0
          : s.points.findIndex((p, i) => s.edges.filter((e) => e.includes(i)).length % 2),
      );
      path.forEach((i) => tap(s, ...s.points[i]));
      break;
    }
    case 'sudoku':
      for (let i = 0; i < s.n ** 2 && s.selected >= 0; i++)
        point(s, grid(s.n, 1, Math.min(90, 640 / s.n), 647), s.solution[s.selected] - 1);
      break;
    case 'memory':
      for (let i = 0; i < s.cards.length / 2; i++)
        for (let v of [i, i + s.cards.length / 2])
          point(s, grid(s.w, s.h, Math.min(148, 620 / s.w, 543 / s.h)), s.cards.indexOf(v));
      break;
    case 'robot':
    case 'boxtrail':
    case 'twinhike':
      for (let d of s.route || route(s, s.id === 'robot')) key(s, 'RDLU'[d]);
      if (s.code) {
        key(s, 'A');
        tick(s, 18);
      }
      break;
    case 'bridge':
      for (let i = 1; i <= s.budget; i++) tap(s, 42 + (i * s.span * 636) / s.n, 324);
      key(s, 'A');
      tick(s, 8);
      break;
    case 'leapfrog':
      for (let i of s.plan.flat()) point(s, grid(6, 6, 88), i);
      break;
    case 'colorsort':
      for (let i of s.plan.flat()) {
        let w = Math.ceil(s.cups.length / 2);
        tap(s, grid(w, 2, Math.min(135, 633 / w)).at(i)[0], i < w ? 211 : 495);
      }
      break;
    case 'trafficpark':
      for (let [k, dest] of s.plan) {
        let g = grid(6, 6, 95),
          [u, n] = s.cars[k];
        point(s, g, s.pos[k]);
        point(s, g, dest > s.pos[k] ? dest + u * (n - 1) : dest);
      }
      break;
    case 'sheepguard':
      for (let i of s.solution) point(s, grid(s.w, s.h, Math.min(600 / s.w, 505 / s.h, 135)), i);
      key(s, 'A');
      break;
    case 'tangram':
      for (let p of s.parts) {
        for (let k = 0; p.r && k < 4; k++) key(s, 'A');
        point(s, grid(s.n, s.n, 442 / s.n, 271), p.home);
      }
      break;
  }
}
function lesson(s) {
  const button = (n, y, i, u) => point(s, grid(n, 1, u || 600 / n, y), i);
  for (let j = 0; j < 3; j++)
    switch (s.id) {
      case 'hanzi':
        button(s.opts.length, 501, s.opts.indexOf(s.q[0]));
        break;
      case 'mathtrain':
        button(5, 526, s.opts.indexOf(s.eq[s.gap]));
        break;
      case 'wordbuilder':
      case 'sentencepost':
        for (let part of s.answer) {
          let i = s.opts.findIndex((x, i) => x === part && !s.used.includes(i));
          if (s.id === 'wordbuilder') button(4, 520, i, 140);
          else tap(s, 160 + (i % 3) * 200, 458 + Math.floor(i / 3) * 105);
        }
        break;
      case 'bearclock':
        for (let i of [Math.floor(s.target / 60), (s.target % 60) / 5])
          tap(s, 360 + 170 * Math.sin((i * Math.PI) / 6), 380 - 170 * Math.cos((i * Math.PI) / 6));
        key(s, 'A');
        break;
      case 'fairshare':
        for (let i = 0; i < s.n; i++) for (let j = 0; j < s.share; j++) button(s.n, 306, i, 610 / s.n);
        key(s, 'A');
        break;
      case 'englishshop':
      case 'colormix':
        s.ask.forEach((n, i) => {
          while (n-- > 0)
            if (s.id === 'englishshop') point(s, grid(3, 2, 186, 427), i);
            else button(4, 542, i);
        });
        key(s, 'A');
        break;
      case 'market':
        for (let i = 0; i < s.due; i++) button(4, 516, 0);
        key(s, 'A');
        break;
      case 'icecream':
        key(s, 'A');
        for (let i of s.order) button(5, 560, i);
        break;
      case 'quietbook':
        for (let [i, name] of rules.quietbook.hint(s).split('、').entries())
          for (let j = 0; j < s.racks[i].indexOf(name); j++) tap(s, 592, 309 + 127 * i);
        key(s, 'A');
        break;
      case 'aquarium':
        for (let a of s.school)
          for (let f of a.needs.slice()) {
            button(4, 643, f);
            tap(s, a.x, a.y - 12);
          }
        break;
      case 'rhythm':
        tick(s, 8);
        for (let i of s.seq) point(s, grid(2, 2, 230, 383), i);
        break;
    }
}
function verify(id, play) {
  test(id + ' solves all 8 stages', () => {
    for (let l = 1; l <= 8; l++) {
      const s = fresh(id, l);
      try {
        play(s);
        assert.equal(s.phase, 'won', id + ' ' + l + ' ' + s.msg + ' ' + s.note);
      } catch (e) {
        e.message = id + ' ' + l + ' ' + e.message;
        throw e;
      }
    }
  });
}
for (let [id, c] of Object.entries(chapters))
  if (c.file === 'puzzles' || c.file === 'lessons') verify(id, c.file === 'puzzles' ? solve : lesson);
const adventure = require('./helpers/extra-adventure'),
  arcade = require('./helpers/extra-arcade');
function solveExistingPhysics(s) {
  let id = s.id,
    a = s.a,
    g = ExtraGames[id];
  if (id === 'waterworks') {
    let path = g.solution(a.level);
    g.act(a, 'pointerup', { path });
    key(s, 'A');
    tick(s, 50);
    return;
  }
  if (id === 'tripletown') {
    for (let i = 0; i < 80 && s.phase === 'play'; i++) {
      let p = g.hint(a).targets?.[0];
      if (!p) break;
      input(s, 'up', 36 + 0.9 * p.x, 0.9 * p.y, 36 + 0.9 * p.x, 0.9 * p.y);
      tick(s, 0.36);
    }
    return;
  }
  if (adventure.games[id]) {
    if (id === 'buildracer') for (let [k, p] of adventure.assembleActions(a.level >= 6)) g.act(a, k, p);
    for (let i = 0; i < (id === 'mushroomwar' ? 420 : 70) * 120 && s.phase === 'play'; i++) {
      let list = [];
      if (id === 'fireice') list = adventure.fireiceActions(g, a);
      if (id === 'mushroomwar' && i % 60 === 0) list = adventure.mushroomActions(g, a);
      if (id === 'buildracer') {
        let pressed = a.car.x > 450 && a.car.x < 1100 && a.car.vx < 130;
        if (pressed !== a.keys.boost) list = [['boost', { pressed }]];
      }
      for (let [k, p] of list) {
        g.act(a, k, p);
        if (k === 'jump') g.act(a, k, { pressed: false });
      }
      tick(s, 1 / 120);
    }
    return;
  }
  const solver = {
    slingblocks: arcade.solveSling,
    bombergarden: arcade.solveBomber,
    tankguard: arcade.solveTank,
    zumapath: arcade.solveZuma,
  }[id];
  if (solver) {
    s.a = solver({ ...g, create: () => a }, a.level, a.seed, s.l === 5 ? 34 : undefined).s;
    tick(s, 0.02);
  }
}
for (let id of [
  'waterworks',
  'fireice',
  'buildracer',
  'mushroomwar',
  'tripletown',
  'zumapath',
  'slingblocks',
  'bombergarden',
  'tankguard',
])
  verify(id, solveExistingPhysics);
function solveTimingAndEconomy(s) {
  const id = s.id;
  if (id === 'snailquest') {
    for (let i = 0; i < 800 && s.phase === 'play'; i++) {
      if (!s.walk && Math.sin(s.t * (1.36 + s.l * 0.1) + s.score * 2.08 + s.l) > 0.4) key(s, 'A');
      tick(s, 0.05);
    }
    return;
  }
  if (id === 'ropefeast') {
    for (let i = 0; i < 450; i++) {
      let c = structuredClone(s);
      key(c, 'A');
      tick(c, 2);
      if (c.phase === 'won') {
        key(s, 'A');
        tick(s, 2);
        break;
      }
      tick(s, 0.02);
    }
    return;
  }
  if (id === 'goldminer') {
    for (let i = 0; i < 15000 && s.phase === 'play'; i++) {
      if (!s.mode) {
        let c = structuredClone(s);
        key(c, 'A');
        tick(c, 1.65);
        if (c.cargo?.price >= 85 || c.score > s.score + 50 || c.phase === 'won') key(s, 'A');
      }
      tick(s, 0.026);
    }
    return;
  }
  if (id === 'campfire') {
    let g = grid(2, 2, 214, 425);
    for (let i = 0; i < 30 && s.phase === 'play'; i++) {
      let j =
        s.food <= 1 && s.wood > 0
          ? 2
          : s.camps < s.need && s.wood >= 3 && s.food && s.weather[s.day]
            ? 3
            : s.camps < s.need && s.wood >= 3 && s.food && s.wood >= s.logs
              ? 3
              : 0;
      tap(s, ...g.at(j));
    }
    return;
  }
  if (id === 'mooninn') {
    for (let i = 0; i < 10 && s.phase === 'play'; i++) {
      for (let [k, r] of s.rooms.entries())
        if (!r.guest) {
          let a = s.line
            .map((a, j) => ({ j, v: a ? a.rate + (a.k === r.k ? 2 : 0) : -1 }))
            .sort((a, b) => b.v - a.v)[0];
          tap(s, 122 + a.j * 159, 510);
          tap(s, ...grid(s.rooms.length, 1, 615 / s.rooms.length, 236).at(k));
        }
      key(s, 'A');
    }
    return;
  }
  if (['toydefense', 'pvz'].includes(id)) {
    let garden = id === 'pvz',
      g = grid(7, garden ? 5 : 6, 88),
      spots = garden
        ? [...new Set(s.waves)].map((i) => i * 7 + 1)
        : range(42)
            .filter((i) => !s.paths.flat().includes(i))
            .map((i) => [i, s.paths.flat().filter((j) => V.dist(...g.at(i), ...g.at(j)) <= 170).length])
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
            .map((a) => a[0]);
    key(s, 'A');
    for (let t = 0; t < 1200 && s.phase === 'play'; t++) {
      if (s.dew.length) tap(s, s.dew[0].x, s.dew[0].y);
      let i = spots.find((i) => !s.towers.some((t) => t.i === i));
      if (i === undefined)
        i = spots
          .filter((i) => s.towers.find((t) => t.i === i).lv < 3)
          .sort((a, b) => s.towers.find((t) => t.i === a).lv - s.towers.find((t) => t.i === b).lv)[0];
      if (i !== undefined && s.money >= 3) tap(s, ...g.at(i));
      tick(s, 0.1);
    }
    return;
  }
  if (id === 'fruitcut') {
    for (let j = 0; j < 750 && s.phase === 'play'; j++) {
      for (let a of s.fruit)
        if (!a.bomb && !a.cut && a.y < 625 && !s.fruit.some((b) => b.bomb && V.dist(b.x, b.y, a.x, a.y) < 64))
          tap(s, a.x, a.y);
      tick(s, 0.08);
    }
    return;
  }
  if (id === 'brickball') {
    key(s, 'A');
    for (let i = 0; i < 5600 && s.phase === 'play'; i++) {
      if (!s.ball) key(s, 'A');
      tap(s, s.ball.x + 48 * Math.sin(i / 37));
      tick(s, 0.05);
    }
    return;
  }
  if (id === 'petlink') {
    for (let i = 0; i < 45 && s.phase === 'play'; i++) {
      let [y, x, b, a] = V.rules.petlink.hint(s).match(/\d+/g).map(Number);
      let g = grid(s.w, s.h, Math.floor(592 / Math.max(s.w, s.h)));
      tap(s, ...g.at(y * s.w + x));
      tap(s, ...g.at(b * s.w + a));
      tick(s, 0.35);
    }
    return;
  }
}
for (let id of [
  'ropefeast',
  'snailquest',
  'campfire',
  'mooninn',
  'pvz',
  'toydefense',
  'brickball',
  'goldminer',
  'fruitcut',
  'petlink',
])
  verify(id, solveTimingAndEconomy);
function solveArcade(s) {
  const id = s.id;
  if (id === 'shooter') {
    for (let i = 0; i < 1800 && s.phase === 'play'; i++) {
      let foe = s.foes.find((a) => a.boss) || s.foes[0],
        target = s.loot[0] || foe;
      if (target) tap(s, target.x, 611);
      tick(s, 0.06);
    }
    return;
  }
  if (id === 'minnows') {
    for (let i = 0; i < 1600 && s.phase === 'play'; i++) {
      let d = (a) => V.dist(a.x, a.y, s.x, s.y);
      let fish = s.shoal.filter((a) => a.rank <= s.level).sort((a, b) => d(a) - d(b))[0];
      let risk = s.shoal.find((a) => a.rank > s.level && d(a) < 118);
      if (risk) tap(s, s.x, s.y > risk.y ? 676 : 86);
      else if (fish) tap(s, fish.x, fish.y);
      tick(s, 0.08);
    }
    return;
  }
  if (id === 'snake') {
    let g = grid(15, 15, 40);
    for (let j = 0; j < 600 && s.phase === 'play'; j++) {
      let q = [[s.body[0], []]],
        seen = new Set();
      for (let [i, path] of q) {
        if (i === s.apple) {
          key(s, 'RDLU'[path[0]]);
          break;
        }
        for (let d = 0; d < 4; d++) {
          let k = g.next(i, d);
          if (s.gates.includes(k)) k = s.gates[1 - s.gates.indexOf(k)];
          if (k < 0 || s.body.includes(k) || s.rocks.includes(k) || seen.has(k)) continue;
          seen.add(k);
          q.push([k, path.concat(d)]);
        }
      }
      if (!s.go) break;
      tick(s, s.timer + 0.001);
    }
    return;
  }
  if (id === 'critterdrop') {
    for (let i = 0; i < 60 && s.phase === 'play'; i++) {
      let same = s.balls.filter((a) => a.k === s.next).sort((a, b) => a.y - b.y)[0],
        x = same?.x ?? 150 + 170 * s.next;
      input(s, 'up', x, 352, x, 352);
      tick(s, 1.38);
    }
    return;
  }
  if (id === 'bubblepop') {
    for (let j = 0; j < 45 && s.phase === 'play'; j++) {
      let best = -Infinity,
        target;
      for (let k of [0, 1])
        for (let i = -15; i <= 15; i++) {
          let x = 360 + i * 23,
            y = 440,
            a = structuredClone(s);
          if (k) key(a, 'A');
          input(a, 'up', x, y, x, y);
          tick(a, 2.2);
          let v =
            a.phase === 'won'
              ? 1000
              : a.phase === 'lost'
                ? -1000
                : a.board.filter((x) => x < 0).length - 3 * a.friends.filter((i) => a.board[i] >= 0).length;
          if (v > best) {
            best = v;
            target = [k, x, y];
          }
          if (v === 1000) break;
        }
      let [k, x, y] = target;
      if (k) key(s, 'A');
      input(s, 'up', x, y, x, y);
      tick(s, 2.2);
    }
    return;
  }
  if (id === 'candyland' || id === 'birdblast') {
    let g = grid(s.w, s.h, Math.floor(592 / s.w));
    function make(a, path) {
      tap(a, ...g.at(path[0]));
      for (let i of path.slice(1)) input(a, id === 'candyland' ? 'tap' : 'move', ...g.at(i));
      if (id === 'birdblast') input(a, 'up');
      if (a.wait > 0) tick(a, 2);
    }
    for (let t = 0; t < 50 && s.phase === 'play'; t++) {
      let best = -Infinity,
        bestPath;
      function check(path) {
        let a = structuredClone(s);
        make(a, path);
        if (a.left === s.left) return;
        let v = a.score * 0.01 - a.frost.reduce((a, b) => a + b);
        if (v > best) {
          best = v;
          bestPath = path;
        }
      }
      g.each((i) => {
        if (id === 'candyland') {
          for (let d = 0; d < 2; d++) if (g.next(i, d) >= 0) check([i, g.next(i, d)]);
        } else {
          let path = [i];
          for (let j = 0; j < 6; j++) {
            let v = s.board.findIndex(
              (k, m) =>
                s.board[i] === k && !path.includes(m) && V.dist(...g.at(m), ...g.at(path.at(-1))) < 1.5 * g.u,
            );
            if (v < 0) break;
            path.push(v);
          }
          if (path.length >= 3) check(path);
        }
      });
      if (!bestPath || best < -s.frost.reduce((a, b) => a + b) + 0.3) key(s, 'B');
      else make(s, bestPath);
    }
    return;
  }
}
for (let id of ['shooter', 'minnows', 'snake', 'critterdrop', 'bubblepop', 'candyland', 'birdblast'])
  verify(id, solveArcade);
function solveBoard(s) {
  const id = s.id;
  if (id === 'cushion') {
    const holes = [
      [68, 146],
      [652, 146],
      [68, 360],
      [652, 360],
      [68, 574],
      [652, 574],
    ];
    for (let i = 0; i < 31 && s.phase === 'play'; i++) {
      let best = -Infinity,
        shot;
      const a = s.balls[0];
      for (let b of s.balls)
        if (!b.gone && b.k)
          for (let [x, y] of holes) {
            let d = V.dist(b.x, b.y, x, y);
            let u = b.x + ((b.x - x) * 38) / d,
              v = b.y + ((b.y - y) * 38) / d;
            let r = V.dist(a.x, a.y, u, v),
              dx = (a.x - u) / r,
              dy = (a.y - v) / r;
            for (let power of [153, 105, 186]) {
              let k = structuredClone(s),
                p = [a.x + dx * power, a.y + dy * power];
              if (p.some((n) => n < 0 || n >= 720)) continue;
              input(k, 'up', ...p);
              tick(k, 7);
              let m =
                k.phase === 'won'
                  ? 1e6
                  : (s.remaining - k.remaining) * 1e4 +
                    k.left * 900 +
                    (d - V.dist(k.balls[b.k].x, k.balls[b.k].y, x, y));
              if (m > best) {
                best = m;
                shot = p;
              }
            }
          }
      if (!shot) break;
      input(s, 'up', ...shot);
      tick(s, 7);
    }
    return;
  }
  if (id === 'fourfall') {
    let g = grid(7, 6, 90),
      play = (s, x) => {
        tap(s, ...g.at(x));
        tick(s, 0.43);
      };
    function path(a, n) {
      let best = [];
      for (let x of [3, 2, 4, 1, 5, 0, 6])
        if (!a.board[x]) {
          let b = structuredClone(a);
          play(b, x);
          if (b.phase === 'won') return [x];
          if (b.phase === 'play') best.push([b, x]);
        }
      if (n > 0)
        for (let [b, x] of best) {
          let p = path(b, n - 1);
          if (p) return [x].concat(p);
        }
    }
    let solution = path(s, 6) || [];
    for (let x of solution) play(s, x);
    return;
  }
  if (id === 'den') {
    let g = grid(6, 7, 79),
      play = (a, i, j) => {
        tap(a, ...g.at(i));
        tap(a, ...g.at(j));
        tick(a, 0.45);
      };
    for (let n = 0; n < 35 && s.phase === 'play'; n++) {
      let best = -Infinity,
        move;
      s.board.forEach((v, i) => {
        if (v <= 0) return;
        for (let d = 0; d < 4; d++) {
          let j = g.next(i, d);
          if (j < 0 || s.board[j] > 0) continue;
          let a = structuredClone(s);
          play(a, i, j);
          if (a.board[i]) continue;
          let m =
            a.phase === 'won'
              ? 1000
              : a.phase === 'lost'
                ? -1000
                : a.board.reduce((a, v) => a + v, 0) * 4 +
                  Math.floor(i / 6) -
                  Math.floor(j / 6) -
                  Math.abs((j % 6) - 2) -
                  Math.floor(j / 6) +
                  Math.cos(n + j) * 1.2;
          if (m > best) {
            best = m;
            move = [i, j];
          }
        }
      });
      if (!move) break;
      play(s, ...move);
    }
    return;
  }
  if (id === '2048') {
    function metric(a) {
      let m = a.board.filter((x) => x === 0).length * 8;
      for (let i = 0; i < 16; i++) m += Math.log2(Math.max(1, a.board[i])) * ((i % 4) + Math.floor(i / 4));
      return m;
    }
    function best(a, n) {
      let v = -Infinity,
        k;
      for (let d of 'RDLU') {
        let b = structuredClone(a);
        if (!key(b, d) || b.phase === 'lost') continue;
        let m = b.phase === 'won' ? 100000 : metric(b) + (n ? best(b, n - 1).v * 0.8 : 0);
        if (m > v) {
          v = m;
          k = d;
        }
      }
      return { k, v };
    }
    for (let i = 0; i < 150 && s.phase === 'play'; i++) {
      let k = best(s, 2).k;
      if (!k) break;
      key(s, k);
    }
    return;
  }
  if (id === 'tetris') {
    for (let n = 0; n < 95 && s.phase === 'play'; n++) {
      let best = -Infinity,
        seq;
      for (let r = 0; r < 4; r++)
        for (let x = -3; x <= 6; x++) {
          let a = structuredClone(s),
            p = 'U'.repeat(r) + (x < 0 ? 'L' : 'R').repeat(Math.abs(x)) + 'A';
          for (let k of p) key(a, k);
          let holes = 0,
            heights = range(10, (i) => {
              let h = 0;
              for (let y = 0; y < 14; y++)
                if (a.board[i + 10 * y]) h = h || 14 - y;
                else if (h) holes++;
              return h;
            });
          let v =
            a.phase === 'lost'
              ? -100000
              : a.score * 29 -
                holes * 15 -
                heights.reduce((n, h, i) => n + h + Math.abs(h - (heights[i - 1] ?? h)) * 1.3, 0) -
                Math.max(...heights) * 2;
          if (v > best) {
            best = v;
            seq = p;
          }
        }
      for (let k of seq) key(s, k);
    }
    return;
  }
}
for (let id of ['fourfall', 'den', '2048', 'tetris', 'cushion']) verify(id, solveBoard);
