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
    dist,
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
    face,
    pet,
    token,
    tile,
    bar,
    flag,
    flower,
    backdrop,
  } = Arcade;

  function tower(x, y, n) {
    box(x - 28, y - 20, 56, 52, 12, ink);
    dot(x, y - 14, 32, blue, paper, 4);
    text(n, x, y - 14, 29, paper);
  }
  add('dewguard', {
    init(s) {
      s.goal = 5 + s.l * 2;
      s.towers = [0, s.l >= 5 ? 1 : 0, 0];
      s.waiting = s.goal;
      s.bugs = [];
      s.note = '点一行种下水滴塔';
      for (let j = 0; j < 3; j++) spawn(s, j);
    },
    tap(s, x, y) {
      const i = Math.floor((y - 54) / 166);
      if (i < 0 || i > 2) return;
      s.towers[i] = Math.min(4, s.towers[i] + 1);
      for (let k = 0; k < 3; k++) {
        const b = s.bugs.find((b) => b.lane === k);
        if (b) b.hp -= s.towers[k];
      }
      s.bugs = s.bugs.filter((b) => {
        if (b.hp <= 0) {
          score(s);
          return false;
        }
        if (--b.pos < 1) {
          lose(s, '小虫碰到花苗了');
          return false;
        }
        return true;
      });
      if (s.waiting) spawn(s, random(s, 3));
      if (s.phase === 'play') s.note = '小虫头上的数字是体力';
    },
    draw(s) {
      backdrop('dots', 2);
      for (let i = 0; i < 3; i++) {
        let y = 137 + i * 166;
        box(16, y - 74, 568, 148, 25, '#ecffc6', paper);
        flower(58, y, 34, i);
        if (s.towers[i]) tower(128, y, s.towers[i]);
        else text('+', 128, y, 52, teal);
        for (let j = 1; j <= 5; j++) dot(140 + j * 78, y, 8, '#9bd893');
        s.bugs
          .filter((b) => b.lane === i)
          .forEach((b) => {
            let x = 140 + b.pos * 78;
            for (let d of [-1, 1]) {
              line(x, y + 5, x + d * 17, y - 22, ink, 3);
              dot(x + d * 17, y - 22, 5, ink);
            }
            dot(x, y + 14, 31, '#e98c87', ink, 3, 29);
            face(x, y + 14, 34);
            text(b.hp, x, y - 43, 25);
          });
      }
    },
  });
  function spawn(s, lane) {
    s.waiting--;
    s.bugs.push({ lane, pos: 5, hp: 2 + Math.floor((s.l - 1) / 2) + random(s, 2) });
  }
  const delta = grid(6, 5, 89, 22),
    river = [0, 1, 2, 8, 14, 13, 12, 18, 24, 25, 26, 27, 28, 22, 16, 10, 4, 5];
  add('bendfort', {
    init(s) {
      s.money = 6;
      s.goal = 4 + s.l;
      s.turn = 0;
      s.ships = [{ i: 0, hp: 9 + s.l }];
      s.towers = {};
      s.note = '木材 6，建造花 2';
    },
    tap(s, x, y) {
      const k = delta.hit(x, y);
      if (k >= 0 && !river.includes(k)) {
        if (s.money < 2) {
          s.note = '点放行收集木材';
          return;
        }
        s.towers[k] = (s.towers[k] || 0) + 1;
        s.money -= 2;
      } else if (pick(x, y, 1) >= 0) {
        s.turn++;
        for (let k of Object.keys(s.towers)) {
          let boat = s.ships.find((b) => b.hp > 0 && dist(...delta.at(+k), ...delta.at(river[b.i])) <= 131);
          if (boat) boat.hp -= s.towers[k];
        }
        s.ships = s.ships.filter((b) => {
          if (b.hp <= 0) {
            score(s);
            s.money++;
            return false;
          }
          if (++b.i >= river.length) {
            lose(s, '小船驶出河湾');
            return false;
          }
          return true;
        });
        if (s.turn % 3 === 0 && s.n + s.ships.length < s.goal) s.ships.push({ i: 0, hp: 9 + s.l + s.n * 2 });
        if (s.turn % 4 === 0) s.money++;
      }
      if (s.phase === 'play') s.note = '木材 ' + s.money + '  ·  造塔或升级花 2';
    },
    draw(s) {
      backdrop('dots', 2);
      delta.each((i, x, y) => {
        tile(x, y, 82, river.includes(i) ? '#64b8e1' : '#fff8d9');
        if (s.towers[i]) tower(x, y, s.towers[i]);
        else if (!river.includes(i)) text('+', x, y, 37, teal);
      });
      poly(
        river.flatMap((i) => delta.at(i)),
        null,
        '#fff8',
        9,
      );
      flag(...delta.at(5), 30);
      s.ships.forEach((b) => {
        const [x, y] = delta.at(river[b.i]);
        poly([x - 36, y + 9, x + 36, y + 9, x + 20, y + 31, x - 23, y + 31], ink);
        dot(x, y - 7, 27, paper);
        text(b.hp, x, y - 7, 27);
      });
      bar(['放行一步']);
    },
  });
  const names = ['火', '水', '叶'];
  add('flagduel', {
    init(s) {
      s.goal = 4 + s.l;
      s.queue = [random(s, 3)];
      s.rest = -1;
      for (let j = 1; j < s.goal; j++) s.queue.push((s.queue[j - 1] + 1 + random(s, 2)) % 3);
      s.note = '选克制对面的小队';
    },
    tap(s, x, y) {
      let i = pick(x, y, 3);
      if (i < 0) return;
      if (s.rest === i) {
        s.note = '这个小队还在休息';
        return;
      }
      const v = s.queue[0];
      if (i === (v + 1) % 3) {
        s.queue.shift();
        s.rest = i;
        s.note = names[i] + '队获胜';
        score(s);
      } else if (i === v) {
        s.note = '平手，再选一次';
      } else miss(s, '试一试' + names[(v + 1) % 3] + '队');
    },
    draw(s) {
      backdrop('sky', 4);
      text('对面的小队', 300, 58, 30);
      if (s.queue.length) {
        pet(300, 169, 88, s.queue[0]);
        token(300, 253, 53, s.queue[0]);
        text(names[s.queue[0]], 300, 334, 36);
      }
      s.queue.slice(1, 4).forEach((v, i) => token(518, 89 + i * 70, 26, v));
      box(45, 390, 510, 69, 23, paper);
      text('火 胜 叶       叶 胜 水       水 胜 火', 300, 425);
      bar(
        names.map((a, i) => (x, y) => {
          token(x - 42, y, 27, i);
          text(s.rest === i ? '休息' : a + '队', x + 30, y, 27);
        }),
      );
    },
  });
  const islands = [
    [104, 301],
    [241, 108],
    [250, 459],
    [373, 269],
    [493, 113],
    [500, 449],
  ];
  const edges = [
    [0, 1],
    [0, 2],
    [1, 3],
    [1, 4],
    [2, 3],
    [2, 5],
    [3, 4],
    [3, 5],
    [4, 5],
  ];
  add('portmap', {
    init(s) {
      s.count = [18, 3, 4, 2, 4, 5 + s.l];
      s.own = [1, 0, 0, 0, 0, -1];
      s.sel = 0;
      s.turn = 0;
      s.note = '从蓝岛出发';
    },
    tap(s, x, y) {
      const i = islands.findIndex((p) => dist(x, y, ...p) < 66);
      if (i < 0) return;
      const a = s.sel;
      if (a < 0 || i === a || !edges.some((e) => e.includes(i) && e.includes(a))) {
        s.sel = s.own[i] === 1 ? i : -1;
        s.note = '选择蓝岛，再点相邻岛';
        return;
      }
      let n = Math.floor(s.count[a] / 2);
      if (!n) {
        s.sel = -1;
        return;
      }
      s.count[a] -= n;
      if (s.own[i] === 1) s.count[i] += n;
      else if (n > s.count[i]) {
        s.own[i] = 1;
        s.count[i] = n - s.count[i];
      } else s.count[i] -= n;
      if (i === 5 && s.own[i] === 1) return score(s);
      s.turn++;
      s.sel = -1;
      s.count = s.count.map(
        (v, k) => v + (s.own[k] === 1 ? 2 : k === 5 && s.turn % (s.l > 4 ? 2 : 3) === 0 ? 1 : 0),
      );
      s.note = '蓝岛每轮增加 2 人';
      if (s.turn >= 15) lose(s, '船队休息了');
    },
    draw(s) {
      backdrop('sea');
      box(0, 0, 600, 600, 0, '#58c1d9ac');
      edges.forEach(([a, b]) => line(...islands[a], ...islands[b], paper, 7));
      islands.forEach(([x, y], i) => {
        dot(x, y + 15, 65, '#246395', null, 0, 51);
        dot(x, y, 62, [red, '#af8956', blue][s.own[i] + 1], s.sel === i ? gold : paper, 7);
        text(s.count[i], x, y + 10, 40, paper);
        flag(x, y - 50, 34, paper);
      });
      text('剩余 ' + (15 - s.turn) + ' 轮', 300, 565);
    },
  });
  add('campfire', {
    init(s) {
      s.food = 3;
      s.wood = 4;
      s.tent = 0;
      s.goal = 5 + s.l;
      s.rain = mix(s, range(s.goal)).slice(0, s.l);
      s.note = '帐篷需要搭建两次';
    },
    tap(s, x, y) {
      const i = pick(x, y, 3);
      if (i < 0) return;
      if (i === 0) s.food += 4;
      if (i === 1) s.wood += 4;
      if (i === 2) {
        if (s.tent >= 2) {s.note='帐篷已完成，补给食物或木柴吧';return;}
        s.tent++;
      }
      s.wood -= s.rain.includes(s.n) ? 2 : 1;
      s.note = s.wood < 2 ? '该捡柴了' : s.food <= 1 ? '要补充食物了' : '还要坚持 ' + (s.goal - s.n - 1) + ' 晚';
      s.food--;
      if (s.wood < 0 || s.food < 0) return lose(s, s.wood < 0 ? '木柴不够了' : '食物不够了');
      if (s.n === s.goal - 1 && s.tent < 2) return lose(s, '帐篷还没搭好');
      score(s);
    },
    draw(s) {
      backdrop('sky', s.rain.includes(s.n) ? 3 : 0);
      box(30, 28, 540, 78, 29, paper);
      text('食物 ' + s.food + '     木柴 ' + s.wood + '     帐篷 ' + s.tent + '/2', 300, 67, 30);
      text(s.rain.includes(s.n) ? '今晚有雨 · 用两根柴' : '晴夜 · 用一根柴', 300, 164);
      poly([223, 398, 362, 216, 547, 398], ['#ffffff77', '#ffc28c', '#ffc85c'][s.tent], ink, 6);
      if (s.tent === 2) poly([341, 398, 380, 299, 431, 398], ink);
      pet(153, 339, 90, 1);
      range(s.goal, (k) =>
        dot(
          300 + (k - (s.goal - 1) / 2) * 46,
          452,
          15,
          s.rain.includes(k) ? blue : gold,
          k === s.n ? ink : paper,
          4,
        ),
      );
      bar(['找食物 +4', '捡柴 +4', '搭帐篷']);
    },
  });
})();
