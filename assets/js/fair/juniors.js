'use strict';
(() => {
  const {
    add,
    score,
    grid,
    pick,
    range,
    random,
    mix,
    dist,
    ink,
    paper,
    red,
    teal,
    gold,
    colors,
    box,
    dot,
    line,
    text,
    local,
    star,
    pet,
    token,
    tile,
    bar,
    flag,
    flower,
    car,
    backdrop,
  } = Arcade;

  add('townblocks', {
    init(s) {
      s.goal = 3 + Math.floor(s.l / 2);
      s.cols = range(s.goal, () => 0);
      s.want = range(s.goal, () => 1 + random(s, 3 + Math.floor(s.l / 2)));
      s.note = '对准每面旗子下方的横线';
    },
    tap(s, x) {
      let i = pick(x, 537, s.goal);
      if (i < 0) return;
      s.cols[i] = (s.cols[i] + 1) % 7;
      s.n = s.cols.filter((v, k) => v === s.want[k]).length;
      if (s.n === s.goal) s.phase = 'won';
    },
    draw(s) {
      backdrop('sky');
      const u = 540 / s.goal;
      s.cols.forEach((v, i) => {
        let x = 30 + u * (i + 0.5),
          y = 524 - s.want[i] * 68;
        box(x - u * 0.45, 112, u * 0.9, 412, 15, '#ffffff44');
        for (let j = 0; j < v; j++) {
          let h = 457 - j * 68;
          box(x - u * 0.45, h, u * 0.9, 66, 10, colors[i], ink, 3);
          for (let k of [-1, 1]) box(x + u * 0.19 * k - 10, h + 17, 20, 25, 5, '#fff4bd', paper, 2);
        }
        line(x - u * 0.44, y, x + u * 0.44, y, ink);
        flag(x, y - 26, 31, v === s.want[i] ? teal : red);
        text(s.want[i], x, 561, 28, paper);
      });
    },
  });
  const teeth = grid(5, 2, 101, 183);
  function brush(s, x, y) {
    const i = teeth.hit(x, y);
    if (i < 0 || !s.plaque[i]) return;
    if (s.prev && dist(x, y, ...s.prev) < 15) return;
    s.prev = [x, y];
    s.plaque[i]--;
    score(s);
    s.note = '刷得真干净';
  }
  add('toothbrush', {
    init(s) {
      s.plaque = range(10, () => 0);
      mix(s, range(10))
        .slice(0, s.l + 4)
        .forEach((i) => (s.plaque[i] = 2 + random(s, s.l + 1)));
      s.goal = s.plaque.reduce((a, b) => a + b);
      s.note = '拖动牙刷，来回刷一刷';
    },
    tap(s, x, y) {
      s.prev = null;
      brush(s, x, y);
    },
    drag: brush,
    draw(s) {
      backdrop('dots', 2);
      box(18, 128, 564, 316, 109, '#9c4160', '#f4959e', 20);
      teeth.each((i, x, y) => {
        box(x - 47, y - 49, 94, 98, 25, paper, '#d4dfea');
        if (s.plaque[i])
          range(s.plaque[i], (j) => dot(x + ((j * 23) % 61) - 27, y + ((j * 43) % 65) - 28, 11, '#b08665'));
        else star(x, y, 22);
      });
      let [x, y] = s.prev || [188, 506];
      local(x, y, 0.9, 0.36, () => {
        box(-30, -19, 77, 41, 6, paper, ink);
        box(-38, 18, 283, 23, 10, '#45c7bb', ink);
        for (let i = 0; i < 6; i++) line(i * 13 - 24, -18, i * 13 - 24, 12, '#90d6dd', 4);
      });
    },
  });
  const phone = grid(3, 4, 99, 174);
  add('dialbell', {
    init(s) {
      s.goal = 2 + s.l;
      s.num = range(s.goal, () => 1 + random(s, 9));
      s.note = '记好号码，点第一位开始';
      s.show = true;
    },
    tap(s, x, y) {
      let k = phone.hit(x, y);
      if (k === 9) {
        s.show = true;
        return;
      }
      if (k === 11) {
        s.n = 0;
        s.show = true;
        return;
      }
      if (k < 0 || k > 8) return;
      s.show = false;
      if (k + 1 === s.num[s.n]) {
        score(s);
        s.note = '继续拨下一位';
      } else {
        s.show = true;
        s.note = '再看一遍就记住啦';
      }
    },
    draw(s) {
      backdrop('dots', 4);
      box(87, 25, 426, 558, 55, teal, paper, 8);
      box(115, 59, 370, 95, 18, paper);
      text(s.num.map((v, i) => (i < s.n || s.show ? v : '·')).join(' '), 300, 108, 36, ink, 350);
      phone.each((i, x, y) => {
        if (i === 10) {
          pet(x, y, 36, 3);
          return;
        }
        tile(x, y, 86, gold);
        if (i === 9) {
          dot(x, y, 28, paper, ink, 3, 19);
          dot(x, y, 12, ink);
        } else text(i === 11 ? '重拨' : i + 1, x, y, i === 11 ? 24 : 36);
      });
    },
  });
  const shelves = grid(4, 3, 119, 45);
  function toy(v, x, y) {
    if (!v) car(x, y, 39);
    else if (v === 1) pet(x, y, 39, 1);
    else if (v === 2) star(x, y, 36);
    else flower(x, y, 36, 4);
  }
  add('tidyroom', {
    init(s) {
      s.kinds = s.l < 3 ? 3 : 4;
      s.goal = 6 + s.l;
      s.sel = -1;
      s.items = mix(
        s,
        range(12, (i) => (i < s.goal ? i % s.kinds : -1)),
      );
      s.note = '按形状分一分';
    },
    tap(s, x, y) {
      const i = shelves.hit(x, y);
      if (s.items[i] >= 0) {
        s.sel = i;
        return;
      }
      const j = pick(x, y, s.kinds, 501, 540, 146);
      if (j < 0 || s.sel < 0) return;
      if (j === s.items[s.sel]) {
        s.items[s.sel] = -1;
        s.sel = -1;
        score(s);
        s.note = '放好啦';
      } else s.note = '看看篮子上的图案';
    },
    draw(s) {
      backdrop('dots', 4);
      shelves.each((i, x, y) => {
        tile(x, y, 109, s.sel === i ? gold : '#fffd');
        if (s.items[i] >= 0) toy(s.items[i], x, y);
      });
      let u = 540 / s.kinds;
      range(s.kinds, (i) => {
        let x = 30 + (i + 0.5) * u;
        box(x - u * 0.45, 449, u * 0.9, 121, 21, colors[i], ink);
        box(x - u * 0.47, 438, u * 0.94, 23, 7, paper, ink);
        dot(x, 512, 44, paper);
        toy(i, x, 512);
      });
    },
  });
  const patterns = [
    '0110100110010110',
    '1001011001101001',
    '0100111010111111',
    '0110111111110110',
    '1001111110010110',
    '0110111101101001',
  ];
  const paint = grid(4, 4, 82, 150);
  function color(s, x, y) {
    const i = paint.hit(x, y);
    if (i < 0) return;
    s.pic[i] = s.sel;
    s.n = s.pic.filter((v, i) => v === s.sample[i]).length;
    if (s.n === s.goal) s.phase = 'won';
  }
  add('tilepaint', {
    init(s) {
      s.goal = 16;
      s.sel = 0;
      s.pic = range(16, () => -1);
      s.kinds = 2 + Math.floor(s.l / 2);
      s.sample = patterns[s.l - 1].split('').map((v, i) => (v === '0' ? 0 : 1 + ((i % 4) % (s.kinds - 1))));
      s.note = '照着小图填满方格';
    },
    tap(s, x, y) {
      let j = pick(x, y, s.kinds);
      if (j >= 0) s.sel = j;
      else color(s, x, y);
    },
    drag: color,
    draw(s) {
      backdrop('dots', 1);
      pet(136, 82, 58, 0);
      pet(463, 82, 58, 1);
      grid(4, 4, 32, 11).each((i, x, y) => tile(x, y, 31, colors[s.sample[i]]));
      paint.each((i, x, y) => tile(x, y, 77, colors[s.pic[i]] || paper));
      bar(
        range(s.kinds, (i) => (x, y) => token(x, y, 32, i)),
        s.sel,
      );
    },
  });
})();
