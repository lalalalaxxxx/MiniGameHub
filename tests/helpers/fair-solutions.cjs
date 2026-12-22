'use strict';
const assert = require('node:assert/strict');
const A = require('./fair.cjs'),
  fixtures = require('../fair-routes.json');
const { grid, range, dist } = A;
const flat = grid(6, 6, 90);
function solve(s, actions = []) {
  let steps = 0;
  const tap = (x = 300, y = 300) => {
    assert.ok(++steps < 2000 && x >= 0 && x < 600 && y >= 0 && y < 600);
    actions.push([x, y]);
    A.play(s, x, y);
  };
  const bar = (k, n, y = 537) => tap(30 + ((k + 0.5) * 540) / n, y);
  const run = (fn, limit = 1500) => {
    while (s.phase === 'play' && limit-- > 0) fn();
  };
  const wait = (t) => {
    actions.push([t]);
    A.advance(s, t);
  };
  const saved = fixtures[s.id]?.[s.l - 1];
  if (saved) {
    for (const move of saved) tap(...move);
    return;
  }
  switch (s.id) {
    case 'feather':
      tap();
      run(() => {
        wait(0.05);
        if (s.v > 0 && s.f > 0.83) tap();
      });
      break;
    case 'looprace':
      tap();
      run(() => {
        const o = s.road.find((o) => !o.done);
        if (o && o.lane === s.lane) tap();
        wait(0.04);
      });
      break;
    case 'hoop':
      run(() => {
        tap(81 + (s.cx - 81) / (1 + Math.sqrt((s.rim - 90) / (487 - 90))), 90);
        wait(2);
      }, 10);
      break;
    case 'cushion':
      run(() => {
        const [a, b] = s.balls;
        const candidates = [62, 538]
          .map((x) => [x, 62])
          .map(([x, y]) => {
            let d = dist(b.x, b.y, x, y),
              nx = (x - b.x) / d,
              ny = (y - b.y) / d;
            let u = b.x - 44 * nx - a.x,
              v = b.y - 44 * ny - a.y;
            return { u, v, align: (u * nx + v * ny) / Math.hypot(u, v) };
          })
          .sort((a, b) => b.align - a.align);
        let { u, v } = candidates[0],
          k = Math.min(409 / -v, 285 / Math.abs(u));
        tap(a.x + u * k, a.y + v * k);
        wait(4);
      }, 20);
      break;
    case 'skydots':
      run(() => {
        let i = s.n % 4,
          a = s.t * (0.66 + 0.11 * s.l) + s.n;
        tap(300 + 202 * Math.sin(a + i * 2), 82 + 144 * i + 17 * Math.cos(a * 2 + i));
        wait(0.1);
      }, 20);
      break;
    case 'bankshot':
      run(() => {
        const [x, y] = s.crystal;
        tap(25, 501 + ((y - 501) * 275) / (x + 250));
        wait(2);
      }, 10);
      break;
    case 'outpost':
      run(() => {
        const b = s.balloons[0];
        if (b) {
          let y = b.y;
          for (let i = 0; i < 5; i++) y = b.y + (b.v * dist(b.x, y, 300, 547)) / 700;
          tap(b.x, y);
        }
        wait(0.7);
      }, 40);
      break;
    case 'woolshot':
      run(
        () =>
          bar(
            s.lanes.findIndex((a) => a.at(-1) === s.color),
            4,
          ),
        40,
      );
      break;
    case 'breeze':
      run(() => tap(s.x - s.wind * 40, s.y), 12);
      break;
    case 'leafpairs':
      run(() => {
        let i = s.cells.findIndex((v) => v >= 0);
        while (i < 36) {
          let j = s.cells.findIndex((v, k) => k > i && v >= 0);
          if (s.cells[j] === s.cells[i]) {
            tap(...flat.at(i));
            tap(...flat.at(j));
            return;
          }
          if (j < 0) break;
          i = j;
        }
      }, 25);
      break;
    case 'softland':
      run(() => {
        let i = s.cols.findIndex((a, k) => a.length > s.targets[k]);
        tap(120 + i * 180, 515 - s.targets[i] * 59);
      }, 30);
      break;
    case 'petals':
      for (let i = 0; i < s.goal; i++) {
        const c = (k) => bar(k, s.goal + 2);
        const length = s.max - s.cols[i].indexOf(1);
        for (let j = 0; j < length; j++) {
          c(i);
          c(s.goal);
        }
        c(s.goal);
        c(i);
      }
      break;
    case 'bendfort':
      run(() => {
        if (s.money >= 2)
          tap(
            ...grid(6, 5, 89, 22).at([7, 19, 15, 9][Object.values(s.towers).reduce((a, b) => a + b, 0) % 4]),
          );
        else tap(300, 530);
      }, 100);
      break;
    case 'flagduel':
      run(() => bar((s.queue[0] + 1) % 3, 3), 14);
      break;
    case 'portmap':
      tap(250, 459);
      run(() => {
        tap(104, 301);
        tap(250, 459);
        tap(250, 459);
        tap(500, 449);
      }, 8);
      break;
    case 'minnows':
      run(() => {
        const near = (b) => dist(s.x, s.y, b.x, b.y);
        const danger = s.school.find((b) => b.bad && near(b) < 125 && !(s.safe > s.t));
        const b = s.school.filter((b) => !b.bad).sort((a, b) => near(a) - near(b))[0];
        if (danger) tap(s.x < danger.x ? 40 : 560, s.y < danger.y ? 40 : 560);
        else if (b) tap(A.clamp(b.x, 10, 590), b.y);
        else tap();
        wait(0.05);
      });
      break;
    case 'pinwheel': {
      const w = [
        [152, 414],
        [443, 377],
        [311, 141],
      ];
      tap();
      run(() => {
        wait(0.05);
        let [x, y] = w[s.n % 3],
          [u, v] = w[(s.n + 1) % 3];
        if (Math.cos(s.a - Math.atan2(v - y, u - x)) > 0.97) tap();
      });
      break;
    }
    case 'hillrun':
      tap();
      run(() => {
        if (s.x < 120 + 0.5 * (210 + s.l * 31) && s.x > 120 && s.jumps === 0) tap();
        else if (s.x > 100 && s.jumps === 1 && s.v > -220) tap();
        wait(0.03);
      });
      break;
    case 'tintgate':
      run(() => {
        bar(s.seq[0], 4);
        wait(0.2);
      });
      break;
    case 'pondline':
      tap();
      run(() => {
        wait(s.wait + 0.1);
        tap();
      }, 12);
      break;
    case 'beeplot': {
      const m = grid(s.w, s.h, Math.min(134, 540 / s.w));
      m.each((i) => {
        let r = Math.floor(i / s.w);
        tap(...m.at(r * s.w + (r % 2 ? s.w - 1 - (i % s.w) : i % s.w)));
      });
      break;
    }
    case 'creamart':
      s.want.forEach((v, i) => {
        bar(v, s.palette);
        tap(...grid(4, 4, 82, 76).at(Math.floor(i / 2) * 4 + 3 - (i % 2)));
      });
      break;
    case 'gemdrill': {
      function route(i) {
        if (!s.gems[i]) return;
        if (i >= 36) return [i];
        for (let j of [i + 5, i + 6, i + 7])
          if (Math.abs((i % 6) - (j % 6)) < 2) {
            let rest = route(j);
            if (rest) return [i, ...rest];
          }
      }
      for (let i of range(6).map(route).find(Boolean)) tap(...grid(6, 7, 80).at(i));
      break;
    }
    case 'inkpond':
      s.points.forEach((p) => tap(...p));
      break;
    case 'seashow':
      tap();
      run(() => {
        if (s.y > s.ry + 44 && s.v > 0) tap();
        wait(0.03);
      });
      break;
    case 'townblocks':
      s.want.forEach((v, i) => {
        for (let j = 0; j < v; j++) bar(i, s.goal);
      });
      break;
    case 'toothbrush':
      s.plaque.forEach((v, i) => {
        for (let j = 0; j < v; j++) tap(...grid(5, 2, 101, 183).at(i));
      });
      break;
    case 'dialbell':
      s.num.forEach((v) => tap(...grid(3, 4, 99, 174).at(v - 1)));
      break;
    case 'tidyroom':
      s.items.forEach((v, i) => {
        if (v >= 0) {
          tap(...grid(4, 3, 119, 45).at(i));
          bar(v, s.kinds, 501);
        }
      });
      break;
    case 'tilepaint':
      s.sample.forEach((v, i) => {
        bar(v, s.kinds);
        tap(...grid(4, 4, 82, 150).at(i));
      });
      break;
    case 'bunshop':
      run(() => {
        s.order.forEach((v) => bar(v, 4));
        bar(1, 2, 415);
      }, 6);
      break;
    case 'toastbay':
      run(() => {
        tap();
        for (let i = 0; i < 2; i++) {
          wait(0.78 / (0.31 + 0.034 * s.l));
          tap();
        }
      }, 10);
      break;
    case 'sproutshop':
      s.need.forEach((v, i) => {
        bar(i, 3);
        for (let j = 0; j < v * (3 + i); j++) tap(...grid(3, 2, 158, 134).at(0));
      });
      break;
    default:
      throw Error('missing solution ' + s.id);
  }
}
module.exports = solve;
