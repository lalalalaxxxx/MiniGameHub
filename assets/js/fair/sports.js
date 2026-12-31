'use strict';
(() => {
  const {
    add,
    score,
    lose,
    miss,
    grid,
    pick,
    dx,
    dy,
    range,
    random,
    mix,
    dist,
    clamp,
    ink,
    paper,
    red,
    teal,
    blue,
    gold,
    box,
    dot,
    poly,
    line,
    text,
    local,
    star,
    pet,
    tile,
    bar,
    arrows,
    car,
    backdrop,
  } = Arcade;

  const tau = Math.PI * 2;
  add('feather', {
    init(s) {
      s.f = 0;
      s.v = 1;
      s.goal = 3 + s.l;
      s.note = '轻点发球';
    },
    tap(s) {
      if (s.v === 1 && s.f > 0.72 && s.f < 1.09) {
        s.v = -1;
        s.note = '好球！';
        score(s);
      } else s.note = '看准左边的绿圈';
    },
    step(s, d) {
      s.f += s.v * d * (0.49 + s.l * 0.065);
      if (s.f > 1.09) {
        s.f = 0;
        miss(s, '漏接了，再试一次');
      }
      if (s.f < 0) {
        s.f = 0;
        s.v = 1;
        s.note = '准备接球';
      }
    },
    draw(s) {
      backdrop('sky');
      box(0, 459, 600, 150, 0, teal);
      line(0, 510, 600, 510, paper, 6);
      line(298, 243, 298, 528, ink, 13);
      for (let i = 0; i < 9; i++) line(269, 259 + i * 12, 328, 267 + i * 12, paper, 4);
      pet(506, 267, 62, 2);
      pet(77, 471, 62, 0);
      dot(134, 350, 67, '#42c8a976', '#147967', 6, 119);
      local(125, 398, 1, s.v < 0 ? 1 : 0.42, () => {
        line(0, 0, 0, 70, ink, 10);
        dot(0, 0, 29, '#ffffff99', red, 6, 37);
      });
      const f = s.f,
        x = 485 - 380 * f,
        y = 218 + 201 * f - 770 * f * (1 - f);
      poly([x, y, x - 19, y - 42, x + 22, y - 40], paper, ink, 3);
      dot(x, y, 13, gold, ink);
      if (s.f > 0.72 && s.v === 1) text('挥拍！', 136, 186, 32, teal);
    },
  });
  const orbit = (f, l) => [
    300 + Math.sin(f * tau) * (l ? 228 : 149),
    300 - Math.cos(f * tau) * (l ? 228 : 149),
  ];
  add('looprace', {
    init(s) {
      s.goal = 1 + Math.ceil(s.l / 2);
      s.f = 0;
      s.lane = 0;
      s.road = range(3 + Math.ceil(s.l / 2), (i) => ({
        f: (i + 1) / (4 + Math.ceil(s.l / 2)),
        lane: random(s, 2),
      }));
      s.note = '点一下出发，再点换道';
    },
    tap(s) {
      if (s.t > 0) s.lane = 1 - s.lane;
      s.note = '避开红色路障';
    },
    step(s, d) {
      s.f += d * (0.115 + s.l * 0.014);
      for (const o of s.road)
        if (!o.done && s.f >= o.f) {
          o.done = true;
          if (o.lane === s.lane) miss(s, '撞到路障');
          else s.note = '顺利通过！';
        }
      if (s.f >= 1) {
        s.f--;
        score(s);
        s.road.forEach((o) => {
          o.done = false;
          o.lane = random(s, 2);
        });
      }
    },
    draw(s) {
      backdrop('dots', 2);
      dot(300, 300, 275, ink, paper, 7);
      dot(300, 300, 187, null, '#ffffff80');
      dot(300, 300, 104, '#9bdfba', paper, 6);
      for (let i = 0; i < 8; i++) box(282 + (i % 2) * 17, 29 + i * 20, 17, 20, 0, paper);
      for (let o of s.road)
        if (!o.done) {
          const p = orbit(o.f, o.lane);
          dot(...p, 25, red, paper);
          text('×', ...p, 39, paper);
          star(...orbit(o.f, 1 - o.lane), 21);
        }
      car(...orbit(s.f, s.lane), 38, s.f * tau, gold);
      pet(300, 285, 52, 1);
      text(s.n + 1 + ' 圈', 300, 355);
    },
  });
  const lot = grid(6, 5, 88, 28);
  const turns = [1, 3, 0, 2];
  add('busbay', {
    init(s) {
      s.pos = 24;
      s.dir = 3;
      s.exit = [5, 11, 4, 17, 3, 10][s.l - 1];
      s.end = s.l % 4;
      s.fuel = 18 + s.l;
      s.blocks = mix(s, [7, 8, 9, 13, 15, 16, 19, 20, 21, 22]).slice(0, s.l + 2);
      s.note = '剩余 ' + s.fuel + ' 步';
    },
    tap(s, x, y) {
      let k = pick(x, y, 4);
      if (k < 0) return;
      if (k === 0 || k === 3) s.dir = k === 3 ? turns[s.dir] : 3 - turns[s.dir];
      else {
        const p = lot.next(s.pos, k === 1 ? s.dir : 3 - s.dir);
        if (p < 0 || s.blocks.includes(p)) {
          s.note = '前面没有路';
          return;
        }
        s.pos = p;
      }
      s.note = '剩余 ' + --s.fuel + ' 步';
      if (s.pos === s.exit && s.dir === s.end) score(s);
      else if (!s.fuel) lose(s, '步数用完了');
    },
    draw(s) {
      backdrop('dots', 2);
      lot.each((i, x, y) => {
        tile(x, y, 81, i === s.exit ? blue : '#56677d');
        if (s.blocks.includes(i)) car(x, y, 36, ((i % 2) * Math.PI) / 2, '#b3bcc8');
        if (i === s.exit) text(arrows[s.end], x, y, 50, paper);
        if (i === s.pos) {
          car(x, y, 41, Math.atan2(dy[s.dir], dx[s.dir]), gold);
          text(arrows[s.dir], x, y, 29, ink);
        }
      });
      bar(['左转', '前进', '倒车', '右转']);
      text('目标 ' + arrows[s.end], 300, 477, 22);
    },
  });
  function hoop(s) {
    s.rim = 211 + random(s, 149);
    s.cx = 390 + random(s, 107);
    s.f = -1;
    s.note = '点左上方，试投一次';
  }
  function arc(s, f) {
    return [81 + (s.tx - 81) * f, s.ty + (487 - s.ty) * (f - 1) ** 2];
  }
  add('hoop', {
    moving: (s) => s.f >= 0,
    init(s) {
      s.goal = 2 + Math.ceil(s.l / 2);
      hoop(s);
    },
    tap(s, x, y) {
      if (s.f >= 0) return;
      s.f = 0;
      s.tx = clamp(x, 135, 519);
      s.ty = clamp(y, 40, 455);
      s.note = '看球路调整最高点';
    },
    step(s, d) {
      if (s.f < 0) return;
      const prev = arc(s, s.f);
      s.f += d * 1.55;
      const [x, y] = arc(s, s.f);
      if (prev[1] < s.rim && y >= s.rim && Math.abs(x - s.cx) <= 54 - 3 * s.l) {
        score(s);
        hoop(s);
        s.note = '空心入网！';
      } else if (y > 610 || x > 643) {
        s.f = -1;
        miss(s, x < s.cx ? '再往右一点' : '再往左一点');
      }
    },
    draw(s) {
      backdrop('sky', 1);
      const { cx: x, rim: y } = s,
        w = 75 - 3 * s.l;
      line(x + w + 10, y - 78, x + w + 10, 539, ink, 14);
      box(x + w - 4, y - 97, 23, 123, 6, paper, red);
      for (let j = 0; j <= 6; j++) {
        let xx = -w + (2 * w * j) / 6;
        line(x + xx, y, x + xx * 0.63, y + 78, paper, 5);
      }
      line(x - w, y, x + w, y, red, 12);
      line(x - w * 0.63, y + 78, x + w * 0.63, y + 78, paper, 4);
      pet(80, 539, 60, 1);
      if (s.tx) for (let j = 0; j < 28; j++) dot(...arc(s, j / 13), 4, '#354f787d');
      local(...(s.f >= 0 ? arc(s, s.f) : [81, 487]), 1, s.f * 5, () => {
        dot(0, 0, 24, '#fa914c', ink, 4);
        line(-23, 0, 23, 0, ink, 3);
        dot(0, 0, 11, null, ink, 3, 23);
      });
    },
  });
  const tableHoles = [
    [62, 62],
    [538, 62],
    [62, 538],
    [538, 538],
  ];
  function poolRack(s) {
    const x = 300 + (random(s, 2) ? 1 : -1) * (66 + random(s, 61));
    s.balls = [
      { x: 300, y: 425 },
      { x, y: 180 + random(s, 66) },
    ].map((b) => ({ ...b, vx: 0, vy: 0 }));
    s.rolling = false;
    s.note = '按住瞄准，松手击球。越远越用力';
  }
  add('cushion', {
    moving: (s) => s.rolling,
    maxStep: 1 / 600,
    init(s) {
      s.goal = 1 + Math.floor(s.l / 2);
      s.shots = 5 * s.goal + 3;
      poolRack(s);
    },
    tap(s, x, y) {
      if (s.rolling) return;
      let b = s.balls[0];
      if (dist(x, y, b.x, b.y) < 12) return;
      b.vx = (x - b.x) * 2.65;
      b.vy = (y - b.y) * 2.65;
      s.rolling = true;
      s.note = '还可击球 ' + --s.shots + ' 次';
    },
    step(s, d) {
      if (!s.rolling) return;
      const [a, b] = s.balls;
      for (let p of s.balls) {
        if (p.sunk) continue;
        for (let k of ['x', 'y']) {
          p[k] += p['v' + k] * d;
          p['v' + k] *= Math.exp(-1.55 * d);
          if (p[k] < 65 || p[k] > 535) {
            p[k] = clamp(p[k], 65, 535);
            p['v' + k] *= -0.87;
          }
        }
        if (tableHoles.some(([x, y]) => dist(p.x, p.y, x, y) < 40 - s.l * 1.5)) p.sunk = true;
      }
      const m = dist(a.x, a.y, b.x, b.y);
      if (!a.sunk && !b.sunk && m < 44 && m > 0) {
        let x = (b.x - a.x) / m,
          y = (b.y - a.y) / m,
          imp = (a.vx - b.vx) * x + (a.vy - b.vy) * y;
        if (imp > 0) {
          a.vx -= x * imp;
          a.vy -= y * imp;
          b.vx += x * imp;
          b.vy += y * imp;
        }
      }
      if (a.sunk) {
        poolRack(s);
        miss(s, '白球落袋了');
      } else if (s.balls.every((p) => p.sunk || Math.hypot(p.vx, p.vy) < 12)) {
        s.rolling = false;
        if (b.sunk) {
          score(s);
          poolRack(s);
        }
      }
      if (!s.rolling && !s.shots && s.phase === 'play') lose(s, '本轮球杆用完了');
    },
    draw(s) {
      box(0, 0, 600, 600, 0, '#915337');
      box(34, 34, 532, 532, 25, teal, '#edc289', 13);
      tableHoles.forEach((p) => dot(...p, 40 - s.l * 1.5, ink, '#ffda81', 5));
      const [a, b] = s.balls;
      if (!s.rolling) {
        for (let i = 0; i < 18; i++) {
          let k = i / 18;
          dot(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, 3, '#fff9');
        }
      }
      s.balls.forEach((p, i) => {
        if (!p.sunk) {
          dot(p.x, p.y + 5, 23, '#1235');
          dot(p.x, p.y, 22, i ? red : paper, ink, 2);
          dot(p.x - 7, p.y - 7, 6, '#fffd');
        }
      });
    },
  });
})();
