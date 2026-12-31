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
    mix,
    ink,
    paper,
    red,
    teal,
    gold,
    colors,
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
    flower,
    backdrop,
  } = Arcade;

  const filling = ['#a85938', '#6ebf63', '#ffd451', '#ee5b4e', '#f9be65'];
  function meal(s) {
    s.order = range(2 + Math.floor(s.l / 2), () => random(s, 4));
    s.stack = [];
    s.note = '从下往上读小票';
  }
  function layer(v, x, y, r) {
    local(x, y, r, 0, () => {
      box(-94, -15, 188, 30, 15, filling[v], ink, 3);
      if (v === 1) for (let k = 0; k < 6; k++) dot(k * 28 - 69, 7, 13, filling[v]);
      if (v === 2) poly([-87, 0, -40, 28, 40, 0], filling[v]);
      range(4, (i) => dot(i * 36 - 58, -3, 5, '#fffdc299', null, 0, 3));
    });
  }
  add('bunshop', {
    init(s) {
      s.goal = 1 + Math.ceil(s.l / 2);
      meal(s);
    },
    tap(s, x, y) {
      let i = pick(x, y, 4);
      if (i >= 0 && s.stack.length < s.order.length) s.stack.push(i);
      const j = pick(x, y, 2, 415);
      if (j === 0) s.stack.pop();
      if (j === 1) {
        if (s.stack.join() === s.order.join()) {
          score(s);
          meal(s);
        } else s.note = '核对小票，退回放错的层';
      }
    },
    draw(s) {
      backdrop('dots', 4);
      box(29, 31, 222, 320, 22, paper);
      text('点餐单', 140, 79, 28);
      s.order.forEach((v, i) => layer(v, 140, 302 - 42 * i, 0.84));
      dot(422, 306, 135, paper, null, 0, 28);
      layer(4, 423, 286, 1.17);
      s.stack.forEach((v, i) => layer(v, 423, 251 - i * 33, 1.1));
      if (s.stack.length === s.order.length) {
        let y = 206 - s.stack.length * 33;
        dot(422, y + 10, 106, filling[4], ink, 3, 41);
        face(425, y, 66);
      }
      bar(['退回', '出餐'], -1, 415);
      bar(range(4, (i) => (x, y) => layer(i, x, y, 0.61)));
    },
  });
  const grill = grid(3, 1, 170, 180);
  add('toastbay', {
    moving: (s) => s.racks.some(Boolean),
    init(s) {
      s.goal = 2 + s.l;
      s.racks = range(3, () => null);
      s.note = '点空烤架放串';
    },
    tap(s, x, y) {
      if (y < 100 || y > 528) return;
      const k = pick(x, 537, 3, 537, 510);
      if (k < 0) return;
      const a = s.racks[k];
      if (!a) s.racks[k] = { t: 0, side: 1 };
      else if (a.t < 0.64) s.note = '还要再烤一下';
      else if (a.side === 1) {
        a.t = 0;
        a.side = 2;
        s.note = '翻面啦，再烤另一面';
      } else {
        s.racks[k] = null;
        score(s);
        s.note = '香喷喷，出餐啦';
      }
    },
    step(s, d) {
      s.racks.forEach((a, i) => {
        if (a && (a.t += d * (0.31 + 0.034 * s.l)) > 1) {
          s.racks[i] = null;
          miss(s, '烤过头了');
        }
      });
    },
    draw(s) {
      backdrop('dots', 4);
      text('绿区翻面或装盘', 300, 56, 31);
      box(26, 106, 548, 415, 33, ink, paper, 8);
      range(12, (i) => line(43, 128 + i * 33, 557, 128 + i * 33, '#566279', 8));
      grill.each((i, x) => {
        const a = s.racks[i];
        if (a) {
          line(x, 136, x, 425, '#f9c980', 17);
          range(5, (j) =>
            box(x - 40, 144 + j * 50, 80, 41, 10, j % 2 ? gold : a.t < 0.64 ? '#ffb8a2' : '#d46d38', paper),
          );
          box(x - 69, 444, 138, 32, 9, paper);
          box(x + 19, 444, 50, 32, 7, '#56dca2');
          line(x - 69 + 138 * a.t, 436, x - 69 + 138 * a.t, 486, red, 8);
        } else {
          dot(x, 285, 52, '#ffffff44', paper);
          text('+', x, 285, 54, paper);
        }
        text(a ? (a.side === 1 ? '翻面' : '装盘') : '放一串', x, 556, 27);
      });
    },
  });
  const tickets = grid(3, 3, 106, 31);
  add('ribbon', {
    init(s) {
      s.goal = s.l + 3;
      s.sel = -1;
      s.orders = mix(
        s,
        range(s.goal, (i) => 2 + random(s, 5)),
      );
      s.rolls = [0, 0, 0];
      s.orders.forEach((v, i) => (s.rolls[i % 3] += v));
      s.note = '布料刚刚好，别浪费';
    },
    tap(s, x, y) {
      let j = pick(x, y, 3, 472, 540, 179);
      if (j >= 0) {
        s.sel = j;
        return;
      }
      const i = tickets.hit(x, y),
        v = s.orders[i];
      if (s.sel < 0 || !v) return;
      if (s.rolls[s.sel] < v) {
        s.note = '这卷不够长';
        return;
      }
      s.rolls[s.sel] -= v;
      s.orders[i] = 0;
      s.sel = -1;
      score(s);
      s.note = '裁好一单';
      if (s.orders.some((n) => n > Math.max(...s.rolls))) lose(s, '剩余的布太短了');
    },
    draw(s) {
      backdrop('dots', 3);
      tickets.each((i, x, y) => {
        if (i >= s.goal) return;
        tile(x, y, 93, s.orders[i] ? paper : '#b2edcf');
        if (s.orders[i]) {
          text('订单', x, y - 21, 20);
          text(s.orders[i] + ' 米', x, y + 16, 29);
        } else text('✓', x, y, 40, teal);
      });
      bar(
        s.rolls.map((n, i) => (x, y) => {
          box(x - 52, y - 60, 104, 69, 10, colors[i]);
          dot(x, y - 56, 52, paper, colors[i], 7, 17);
          dot(x, y - 56, 17, ink, null, 0, 7);
          text(n + ' 米', x, y + 44, 31);
        }),
        s.sel,
        472,
        540,
        178,
      );
    },
  });
  add('mooninn', {
    init(s) {
      s.goal = 5 + s.l;
      s.busy = [0, 0, 0];
      s.visitors = [null,null,null];
      s.guests = [];
      s.note = '一天一队，尽量留大房间';
      let occupied = [0, 0, 0];
      for (let j = 0; j < s.goal; j++) {
        const k = mix(s, range(3)).find((i) => occupied[i] <= j),
          days = 1 + random(s, Math.min(3, s.l + 1));
        occupied[k] = j + days;
        s.guests.push({ size: k + 1 - random(s, 2) * (k > 0 ? 1 : 0), days });
      }
    },
    tap(s, x, y) {
      if (y < 252) return;
      const i = pick(x, 537, 3);
      if (i < 0) return;
      const g = s.guests[s.n];
      if (s.busy[i] || i + 1 < g.size) {
        s.note = s.busy[i] ? '客人还没退房' : '床位不够';
        return;
      }
      s.note = '安排好第 ' + (s.n+1) + ' 队客人了';
      s.visitors[i] = s.n;
      s.busy[i] = g.days;
      s.busy = s.busy.map((n) => Math.max(0, n - 1));
      score(s);
      if (s.n < s.goal && !s.busy.some((n, i) => !n && i + 1 >= s.guests[s.n].size))
        lose(s, '没有合适的房间了');
    },
    draw(s) {
      backdrop('sky', 3);
      s.guests.slice(s.n, s.n + 2).forEach((g, i) => {
        let x = 164 + i * 272;
        box(x - 125, 30, 250, 197, 30, paper);
        text(i ? '明天' : '今天', x, 68);
        range(g.size, (j) => pet(x + (j - (g.size - 1) / 2) * 67, 131, 34, (s.n+j+i)%3));
        text(g.size + ' 人住 ' + g.days + ' 晚', x, 195, 25);
      });
      bar(
        s.busy.map((n, i) => (x, y) => {
          text(i + 1 + ' 床房', x, y - 93, 28);
          box(x - 61, y - 59, 122, 113, 12, n ? '#f4b27e' : '#96d9de', ink);
          if (n) {
            const guest = s.visitors[i], size = s.guests[guest].size;
            range(size,j=>pet(x+(j-(size-1)/2)*37,y,Math.min(41,57/size),(guest+j)%3));
          }
          else star(x, y, 34);
          text(n ? '还住 ' + n + ' 晚' : '入住', x, y + 99, 27, n ? ink : teal);
        }),
        -1,
        409,
        540,
        289,
      );
    },
  });
  const fields = grid(3, 2, 158, 134);
  add('sproutshop', {
    init(s) {
      s.need = [1 + random(s, 2), 1 + Math.floor(s.l / 3), 1 + Math.floor(s.l / 2)];
      s.goal = s.need.reduce((a, b) => a + b);
      s.water = s.need.reduce((a, b, i) => a + (i + 1) * b, 0);
      s.plots = range(6, () => null);
      s.sel = 0;
      s.note = '可用水量 ' + s.water;
    },
    tap(s, x, y) {
      let i = pick(x, y, 3);
      if (i >= 0) {
        s.sel = i;
        return;
      }
      const j = fields.hit(x, y);
      if (j < 0) return;
      let a = s.plots[j];
      if (!a) {
        if (!s.need[s.sel]) {
          s.note = '这种花已经够了';
          return;
        }
        s.plots[j] = { v: s.sel, n: 0 };
      } else if (a.n <= a.v) {
        if (!s.water) return lose(s, '水用完了');
        a.n++;
        s.water--;
      } else {
        if (s.need[a.v] > 0) {
          s.need[a.v]--;
          score(s);
        }
        s.plots[j] = null;
      }
      s.note = '可用水量 ' + s.water;
    },
    draw(s) {
      backdrop('dots', 2);
      box(32, 23, 536, 87, 23, paper);
      s.need.forEach((v, i) => {
        flower(95 + i * 175, 66, 27, i);
        text('× ' + v, 161 + i * 175, 66, 27);
      });
      fields.each((i, x, y) => {
        tile(x, y, 145, '#975938');
        const a = s.plots[i];
        if (!a) text('+', x, y, 50, paper);
        else if (a.n > a.v) {
          flower(x, y - 10, 46, a.v);
          text('采摘', x, y + 48, 23, paper);
        } else {
          line(x, y + 19, x, y - 13, '#99d98d', 12);
          dot(x + 10, y - 17, 15, colors[a.v], paper);
          text('浇水 ' + (a.v - a.n + 1), x, y + 44, 24, paper);
        }
      });
      bar(
        range(3, (i) => (x, y) => flower(x, y, 33, i)),
        s.sel,
      );
    },
  });
})();
