'use strict';
(() => {
  const {
    add,
    score,
    lose,
    miss,
    grid,
    pick,
    range,
    random,
    dist,
    clamp,
    ink,
    paper,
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
    face,
    pet,
    tile,
    bar,
    gem,
    flower,
    backdrop,
  } = Arcade;

  function plot(s) {
    return grid(s.w, s.h, Math.min(134, 540 / s.w));
  }
  function visit(s, x, y) {
    const m = plot(s),
      i = m.hit(x, y),
      j = s.path.at(-1);
    if (i < 0 || s.path.includes(i)) return;
    if (j != null && (s.flowers[i] === s.flowers[j] || !range(4, (d) => m.next(j, d)).includes(i))) {
      s.note = '找相邻的不同颜色';
      return;
    }
    s.path.push(i);
    score(s);
    if (
      s.phase === 'play' &&
      !range(4, (d) => m.next(i, d)).some(
        (k) => k >= 0 && !s.path.includes(k) && s.flowers[k] !== s.flowers[i],
      )
    )
      lose(s, '蜜蜂走进了死胡同');
  }
  add('beeplot', {
    init(s) {
      s.w = 3 + Math.floor(s.l / 2);
      s.h = 3 + Math.floor((s.l - 1) / 2);
      s.goal = s.w * s.h;
      s.path = [];
      s.flowers = [];
      s.note = '任选一朵花出发';
      let v = 0;
      for (let i = 0; i < s.goal; i++) {
        const row = Math.floor(i / s.w);
        v = (v + 1 + random(s, 3)) % 4;
        s.flowers[row * s.w + (row % 2 ? s.w - 1 - (i % s.w) : i % s.w)] = v;
      }
    },
    tap: visit,
    drag: visit,
    draw(s) {
      const m = plot(s);
      backdrop('dots', 2);
      poly(
        s.path.flatMap((i) => m.at(i)),
        null,
        teal,
        14,
      );
      m.each((i, x, y) => {
        if (s.path.includes(i)) dot(x, y, 15, gold, teal);
        else flower(x, y, m.u * 0.42, s.flowers[i]);
      });
      if (s.path.length) {
        const [x, y] = m.at(s.path.at(-1));
        dot(x - 20, y - 23, 14, paper);
        dot(x + 20, y - 23, 14, paper);
        dot(x, y, 30, gold, ink);
        face(x, y, 31);
      }
    },
  });
  const cake = grid(4, 4, 82, 76);
  add('creamart', {
    init(s) {
      s.palette = 2 + Math.floor(s.l / 2);
      s.sel = 0;
      s.want = range(8, () => random(s, s.palette));
      s.put = range(8, () => -1);
      s.goal = 8;
      s.note = '左右摆成一样';
    },
    tap(s, x, y) {
      const j = pick(x, y, s.palette);
      if (j >= 0) {
        s.sel = j;
        return;
      }
      const i = cake.hit(x, y);
      if (i < 0 || i % 4 < 2) return;
      let p = Math.floor(i / 4) * 2 + 3 - (i % 4);
      s.put[p] = s.sel;
      s.n = s.put.filter((v, i) => v === s.want[i]).length;
      if (s.n === 8) s.phase = 'won';
    },
    draw(s) {
      backdrop('dots', 1);
      dot(300, 252, 229, '#c76b58', paper, 6);
      dot(300, 240, 226, '#fff0d5', '#ff99b9', 9);
      for (let i = 0; i < 36; i++)
        dot(
          300 + 212 * Math.cos((i * Math.PI) / 18),
          240 + 212 * Math.sin((i * Math.PI) / 18),
          13,
          paper,
          '#efae9c',
          2,
        );
      line(300, 50, 300, 430, '#ddab83', 3);
      cake.each((i, x, y) => {
        const j = Math.floor(i / 4) * 2 + (i % 4 < 2 ? i % 4 : 3 - (i % 4)),
          v = i % 4 < 2 ? s.want[j] : s.put[j];
        if (v < 0) dot(x, y, 29, '#f0c7b3', paper);
        else flower(x, y, 37, v);
      });
      bar(
        range(s.palette, (i) => (x, y) => flower(x, y, 33, i)),
        s.sel,
      );
    },
  });
  const mine = grid(6, 7, 80);
  add('gemdrill', {
    init(s) {
      s.pos = -1;
      s.goal = 3 + Math.floor(s.l / 2);
      s.gems = range(42, () => random(s, 4) === 0);
      let j = random(s, 6);
      for (let k = 0; k < 7; k++) {
        j = clamp(j + random(s, 3) - 1, 0, 5);
        s.gems[6 * k + j] = true;
      }
      s.note = '先点第一排的宝石';
    },
    tap(s, x, y) {
      const i = mine.hit(x, y);
      if (
        i < 0 ||
        Math.floor(i / 6) !== Math.floor(s.pos / 6) + 1 ||
        (s.pos >= 0 && Math.abs((s.pos % 6) - (i % 6)) > 1)
      )
        return;
      s.pos = i;
      if (s.gems[i]) s.n++;
      if (i >= 36) {
        if (s.n >= s.goal) s.phase = 'won';
        else lose(s, '还差 ' + (s.goal - s.n) + ' 颗宝石');
      }
    },
    draw(s) {
      box(0, 0, 600, 600, 0, '#784936');
      mine.each((i, x, y) => {
        const row = Math.floor(i / 6),
          r = Math.floor(s.pos / 6);
        if (row <= r) return;
        const active = row === r + 1 && (s.pos < 0 || Math.abs((s.pos % 6) - (i % 6)) < 2);
        tile(x, y, 73, active ? '#ffe49b' : '#bf8364', active ? paper : null);
        if (s.gems[i]) gem(x, y, 28, '#00b9bf');
        else dot(x - 9, y + 4, 6, '#8d5c46');
      });
      if (s.pos >= 0) {
        const [x, y] = mine.at(s.pos);
        poly([x - 26, y + 8, x + 26, y + 8, x, y + 43], gold, ink);
        pet(x, y - 8, 31, 1);
      }
    },
  });
  const constellations = [
    [
      [98, 298],
      [300, 92],
      [502, 298],
      [502, 504],
      [98, 504],
      [98, 298],
      [502, 298],
    ],
    [
      [80, 300],
      [300, 60],
      [520, 300],
      [300, 485],
      [80, 300],
      [300, 245],
      [520, 300],
    ],
    [
      [300, 67],
      [370, 219],
      [545, 233],
      [410, 344],
      [454, 521],
      [300, 422],
      [141, 521],
      [190, 344],
      [57, 233],
      [230, 219],
      [300, 67],
    ],
    [
      [300, 507],
      [63, 250],
      [119, 95],
      [238, 106],
      [300, 196],
      [362, 106],
      [481, 95],
      [537, 250],
      [300, 507],
    ],
    [
      [77, 419],
      [77, 144],
      [210, 246],
      [300, 75],
      [390, 246],
      [523, 144],
      [523, 419],
      [77, 419],
      [163, 508],
      [437, 508],
      [523, 419],
    ],
    [
      [76, 325],
      [189, 180],
      [383, 180],
      [520, 304],
      [383, 445],
      [189, 445],
      [76, 325],
      [76, 113],
      [189, 180],
      [383, 445],
      [504, 529],
      [520, 304],
    ],
  ];
  function touch(s, x, y) {
    if (dist(x, y, ...s.points[s.n]) < 46) {
      score(s);
      s.note = '继续点发光的星星';
    }
  }
  add('inkpond', {
    init(s) {
      s.points = constellations[s.l - 1];
      s.goal = s.points.length;
      s.note = '点亮第一颗星';
    },
    tap: touch,
    drag: touch,
    draw(s) {
      box(0, 0, 600, 600, 0, '#233258');
      range(69, (i) => dot((59 * i) % 601, (i * 137) % 600, 1 + (i % 4), '#d0c4ff99'));
      poly(s.points.slice(0, s.n).flat(), null, '#83d5f5', 9);
      for (let i = s.goal - 1; i >= 0; i--) {
        let p = s.points[i];
        if (i < s.n) star(...p, 20);
        else {
          dot(...p, i === s.n ? 41 : 29, i === s.n ? gold : ink, paper);
          text(i + 1, ...p, 28, i === s.n ? ink : paper);
        }
      }
      if (s.n)
        for (let i = s.n; i < s.goal; i++)
          if (s.points.slice(0, s.n).some((p) => p[0] === s.points[i][0] && p[1] === s.points[i][1])) {
            dot(...s.points[i], 34, i === s.n ? gold : ink, paper);
            text(i + 1, ...s.points[i]);
          }
    },
  });
  add('seashow', {
    init(s) {
      s.y = 335;
      s.v = 0;
      s.x = 536;
      s.ry = 296;
      s.goal = s.l + 3;
      s.note = '点一下让小海豚跃起';
    },
    tap(s) {
      s.v = -268;
      s.note = '连续轻点保持高度';
    },
    step(s, d) {
      s.v += 612 * d;
      s.y += s.v * d;
      if (s.y < 48 || s.y > 553) {
        s.y = clamp(s.y, 48, 553);
        s.v = 0;
      }
      s.x -= d * (164 + 18 * s.l);
      if (s.x < 137) {
        if (Math.abs(s.y - s.ry) < 116 - 7 * s.l) score(s);
        else miss(s, '从金环中间穿过');
        s.x = 650;
        s.ry = 160 + random(s, 270);
      }
    },
    draw(s) {
      backdrop('sea');
      dot(s.x, s.ry, 41, null, gold, 16, 125 - 7 * s.l);
      star(s.x, s.ry, 20);
      local(137, s.y, 1, clamp(s.v * 0.0015, -0.6, 0.6), () => {
        poly([-28, 0, -72, -17, -61, 0, -71, 28], blue, ink);
        poly([-27, -15, -19, -44, 7, -17], blue, ink);
        dot(0, 0, 47, blue, ink, 3, 28);
        dot(34, 6, 29, blue, null, 0, 11);
        dot(3, 17, 31, paper, null, 0, 10);
        dot(22, -6, 6, ink);
      });
    },
  });
})();
