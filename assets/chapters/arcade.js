'use strict';
(() => {
  const {
    add,
    rules,
    clamp,
    dist,
    range,
    grid,
    dirs,
    rand,
    pick,
    shuffle,
    fx,
    note,
    win,
    lose,
    tau,
    ink,
    white,
    gold,
    mint,
    coral,
    blue,
    violet,
    pink,
    colors,
    B,
    O,
    E,
    L,
    P,
    T,
    grad,
    transform,
    star,
    glow,
    tile,
    eye,
    bead,
    pet,
    fish,
    base,
    ctx,
  } = Voyage;
  const arrows = [
      ['L', '←'],
      ['U', '↑'],
      ['D', '↓'],
      ['R', '→'],
    ],
    dir = (k) => 'RDLU'.indexOf(k);

  function plane(x, y, r, col, enemy, t) {
    transform(x, y, enemy ? Math.PI : 0, r / 35, () => {
      for (const d of [-1, 1]) {
        P([d * 16, 18, d * 9, 20, d * 14, 39 + Math.sin(t * 28) * 6, d * 21, 18], gold);
        P([d * 5, -19, d * 36, 14, d * 38, 29, d * 8, 16], col, ink, 2.5);
        L(d * 15, 0, d * 30, 16, white, 3);
        B(d * 20 - 4, -6, 9, 31, 4, '#26385c', col, 2);
      }
      P([0, -40, 12, -9, 8, 18, 0, 25, -8, 18, -12, -9], white, ink, 3);
      E(0, -6, 7, 16, col, ink, 2);
      O(0, -11, 3, white);
    });
  }
  function aim(s, x, y) {
    s.tx = x;
    s.ty = y - 43;
  }
  add('shooter', {
    guide: '拖动战机或按方向键移动，自动射击。拾取金星提升火力，躲开红色炮弹，击破旗舰。',
    buttons: arrows,
    live: true,
    tip: '先收集两颗金星开启扇形射击。旗舰的每波弹幕之间有空隙。',
    init(s) {
      Object.assign(s, {
        x: 360,
        y: 596,
        tx: 360,
        ty: 596,
        hp: 6,
        level: 1,
        foes: [],
        shots: [],
        loot: [],
        spawn: 1,
        cool: 0,
        shield: 0,
        quota: 7 + s.l * 2,
        count: 0,
      });
    },
    tap: aim,
    move: aim,
    step(s, dt, h) {
      let dx = +!!h.R - !!h.L,
        dy = +!!h.D - !!h.U;
      if (dx || dy) {
        s.tx = s.x + dx * dt * 421;
        s.ty = s.y + dy * dt * 421;
      }
      s.x += clamp(s.tx - s.x, -dt * 850, dt * 850);
      s.y += clamp(s.ty - s.y, -dt * 850, dt * 850);
      s.x = clamp(s.x, 34, 686);
      s.y = clamp(s.y, 208, 665);
      s.shield -= dt;
      if ((s.cool -= dt) <= 0) {
        s.cool = 0.155 - s.level * 0.012;
        for (let i = 1 - s.level; i < s.level; i++)
          s.shots.push({ x: s.x + i * 9, y: s.y - 34, vx: i * 68, vy: -680 });
      }
      if ((s.spawn -= dt) <= 0 && s.count <= s.quota) {
        let boss = s.count === s.quota;
        let life = boss ? 45 + 13 * s.l : 1 + Math.floor(s.l / 4);
        s.foes.push({
          boss,
          x: boss ? 360 : 120 + rand(s, 480),
          y: 0,
          age: 0,
          fire: boss ? 1.2 : 1.8,
          hp: life,
          life,
          seed: rand(s) * tau,
        });
        s.spawn = 1.15 - s.l * 0.045;
        s.count++;
      }
      for (const a of s.foes) {
        a.age += dt;
        a.y = a.boss ? Math.min(155, a.age * 86) : a.age * (77 + 5 * s.l);
        a.x = a.boss
          ? 360 + 231 * Math.sin(a.age * (0.59 + s.l * 0.045))
          : a.x + Math.sin(a.age * 2.2 + a.seed) * dt * 113;
        if ((a.fire -= dt) < 0 && a.y < 515) {
          let angle = Math.atan2(s.y - a.y, s.x - a.x),
            fan = a.boss ? 2 + Math.floor(s.l / 3) : 0;
          for (let i = -fan; i <= fan; i++) {
            let theta = angle + i * (0.25 + 0.05 * Math.sin(s.l + a.age)),
              v = 112 + 12 * s.l;
            s.shots.push({
              x: a.x,
              y: a.y + 20,
              vx: Math.cos(theta) * v,
              vy: Math.sin(theta) * v,
              red: true,
            });
          }
          a.fire = a.boss ? 1.48 - 0.073 * s.l : 2.54;
        }
        if (!a.boss && dist(s.x, s.y, a.x, a.y) < 43) {
          a.hp = 0;
          hurt(s);
        }
      }
      for (const b of s.shots) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.red) {
          if (dist(b.x, b.y, s.x, s.y) < 20) {
            b.dead = true;
            hurt(s);
          }
          continue;
        }
        for (let a of s.foes)
          if (a.hp > 0 && dist(a.x, a.y, b.x, b.y) < (a.boss ? 63 : 31)) {
            b.dead = true;
            a.blink = 0.063;
            if (--a.hp === 0) {
              fx(s, a.x, a.y, coral, 'hit');
              s.score++;
              if (a.boss) {
                win(s, '旗舰已坠毁，击落 ' + s.score + ' 艘敌舰');
                return;
              }
              if (s.score % 2 === 1) s.loot.push({ x: a.x, y: a.y });
            }
            break;
          }
      }
      for (let a of s.foes) a.blink = (a.blink || 0) - dt;
      for (let a of s.loot) {
        a.y += 134 * dt;
        if (dist(s.x, s.y, a.x, a.y) < 51) {
          if (s.level < 3) s.level++;
          else s.hp = Math.min(6, s.hp + 1);
          fx(s, a.x, a.y, gold);
          a.y = 900;
        }
      }
      s.loot = s.loot.filter((a) => a.y < 745);
      s.shots = s.shots.filter((b) => !b.dead && b.y > -20 && b.y < 750 && b.x > 0 && b.x < 720);
      s.foes = s.foes.filter((a) => a.hp > 0 && a.y < 750);
    },
    draw(s) {
      s.goal = '击破旗舰　 ·　 护盾 ' + s.hp + ' / 6';
      for (let i = 0; i < 36; i++)
        L(
          (i * 173) % 720,
          (i * 67 + s.t * 190) % 720,
          (i * 173) % 720,
          ((i * 67 + s.t * 190) % 720) + 13,
          '#ffffff55',
          2,
        );
      for (let a of s.foes) {
        plane(a.x, a.y, a.boss ? 64 : 27, a.blink > 0 ? white : a.boss ? violet : coral, true, s.t);
        if (a.boss) {
          B(a.x - 71, a.y - 70, 142, 11, 5, ink);
          B(a.x - 71, a.y - 70, (142 * a.hp) / a.life, 11, 5, coral);
        }
      }
      for (let a of s.loot) {
        glow(a.x, a.y, 38, '#ffcc62b0');
        star(a.x, a.y, 23, gold, s.t * 4);
      }
      for (let b of s.shots)
        if (b.red) {
          O(b.x, b.y, 10, '#ef2f45', white, 2);
          O(b.x, b.y, 4, gold);
        } else L(b.x, b.y, b.x - b.vx * 0.02, b.y + 16, mint, 5);
      if (s.shield > 0) O(s.x, s.y, 46, '#8afaff32', mint, 4);
      plane(s.x, s.y, 33, blue, false, s.t);
      B(18, 14, 684, 53, 22, '#0b193ded');
      T(
        '护盾 ' +
          s.hp +
          '　　火力 ' +
          s.level +
          '　　' +
          (s.count > s.quota ? '旗舰来袭' : '敌机 ' + s.count + ' / ' + s.quota),
        360,
        41,
        26,
      );
    },
  });
  function hurt(s) {
    if (s.shield > 0) return;
    fx(s, s.x, s.y, coral, 'hit');
    s.shield = 1.6;
    if (--s.hp === 0) lose(s, '护盾耗尽了。击落小队收集金星可以修复护盾。');
  }
  const swipe = (x, y, a, b) => (Math.abs(x - a) > Math.abs(y - b) ? (x > a ? 'R' : 'L') : y > b ? 'D' : 'U');
  const garden = grid(15, 15, 40);
  function apple(s) {
    let open = range(225).filter((i) => !s.body.includes(i) && !s.rocks.includes(i) && !s.gates.includes(i));
    s.apple = pick(s, open);
  }
  add('snake', {
    guide: '滑动或点方向键转弯。吃到足够的苹果即可过关。蓝色星门互通，撞石头或边界会受伤。',
    live: true,
    buttons: arrows,
    tip: '第一次操作后蛇才会移动，绕行时给尾巴留一格空间。',
    init(s) {
      Object.assign(s, {
        body: [110, 109, 108],
        face: 0,
        queue: [],
        rocks: [],
        gates: s.l >= 3 ? [32, 192] : [],
        timer: 0.36,
        need: 4 + s.l,
      });
      for (let i of shuffle(
        s,
        range(49, (i) => 16 + (i % 7) * 2 + Math.floor(i / 7) * 30),
      ))
        if (Math.floor(i / 15) !== 7 && s.rocks.length < s.l * 2) s.rocks.push(i);
      apple(s);
    },
    key(s, k) {
      let d = dir(k);
      if (d < 0) return false;
      s.go = true;
      let prev = s.queue.at(-1) ?? s.face;
      if (prev % 2 !== d % 2 && s.queue.length < 2) s.queue.push(d);
    },
    up(s, x, y, a, b) {
      if (dist(x, y, a, b) > 17) this.key(s, swipe(x, y, a, b));
      else {
        let [u, v] = garden.at(s.body[0]);
        this.key(s, swipe(x, y, u, v));
      }
    },
    step(s, d) {
      if (!s.go || (s.timer -= d) > 0) return;
      s.timer = 0.265 - 0.011 * s.l - 0.003 * s.score;
      s.face = s.queue.shift() ?? s.face;
      let next = garden.next(s.body[0], s.face);
      if (s.gates.includes(next)) next = s.gates[1 - s.gates.indexOf(next)];
      if (next < 0 || s.rocks.includes(next) || s.body.slice(0, -1).includes(next))
        return lose(s, '撞到了障碍，试试提前一格拐弯。');
      s.body.unshift(next);
      if (next !== s.apple) s.body.pop();
      else {
        fx(s, ...garden.at(next));
        if (++s.score === s.need) return win(s, '果实收集完毕！');
        apple(s);
      }
    },
    draw(s) {
      s.goal = '收集苹果 ' + s.score + ' / ' + s.need;
      base(s);
      T(s.goal, 360, 38, 27);
      B(56, 56, 608, 608, 13, '#12254dcc', '#7094b8');
      garden.each((i, x, y) => {
        O(x, y, 2, '#7995b378');
        if (s.rocks.includes(i)) tile(x, y, 36, 33, '#7683a0', '×', 23);
        if (s.gates.includes(i)) O(x, y, 18, '#347fee', blue, 5);
      });
      bead(...garden.at(s.apple), 17, coral);
      s.body.forEach((v, i) => {
        if (i) bead(...garden.at(v), 17, mint);
      });
      pet(...garden.at(s.body[0]), 21, gold, 1);
      T(s.go ? '避开石头和边界' : '滑动或按方向键出发', 360, 683, 24);
    },
  });
  const shapes = ['00102030', '00100111', '00102011', '10200111', '00101121', '00011121', '20011121'].map(
    (a) => a.match(/../g).map((b) => [+b[0], +b[1]]),
  );
  const pit = grid(10, 14, 42, 361, 284);
  function piece(s, dx = 0, dy = 0, p = s.piece) {
    return p.map(([x, y]) => pit.index(s.x + x + dx, s.y + y + dy));
  }
  function fits(s, ...args) {
    return piece(s, ...args).every((i) => i >= 0 && !s.board[i]);
  }
  function spawn(s) {
    s.x = 3;
    s.y = 0;
    s.kind = s.next;
    s.piece = shapes[s.kind];
    s.next = rand(s, 7);
    s.timer = 0.78 - s.l * 0.047;
    if (!fits(s)) lose(s, '冰塔太高了，试试在两侧留出空间。');
  }
  function fall(s) {
    if (fits(s, 0, 1)) {
      s.y++;
      return true;
    }
    for (let i of piece(s)) s.board[i] = s.kind + 1;
    for (let y = 13; y >= 0; y--) {
      let row = s.board.slice(y * 10, y * 10 + 10);
      if (!row.every(Boolean)) continue;
      if (row.includes(8)) s.score++;
      fx(s, ...pit.at(y * 10 + 5));
      s.board.splice(y * 10, 10);
      s.board.unshift(...Array(10).fill(0));
      y++;
    }
    if (s.score >= s.need) win(s, '所有冰层已消除');
    else spawn(s);
    return false;
  }
  add('tetris', {
    guide: '左右移动，按上旋转，按下加速，点落下直接落地。补全含有白色冰块的行。',
    tip: '半透明轮廓是着陆位置。优先填上最窄的缺口。',
    live: true,
    buttons: [
      ['L', '←'],
      ['U', '旋转'],
      ['D', '↓'],
      ['R', '→'],
      ['A', '落下'],
    ],
    init(s) {
      s.board = Array(140).fill(0);
      s.next = 0;
      s.need = 1 + Math.floor(s.l / 2);
      let gap = (s.l * 3) % 7;
      for (let i = 0; i < s.need; i++) {
        let holes = s.need === 1 ? 4 : Math.min(4, 1 + i + (s.l % 2));
        if (i) gap = clamp(gap - rand(s, 2), 0, 10 - holes);
        for (let x = 0; x < 10; x++) if (x < gap || x >= gap + holes) s.board[130 - i * 10 + x] = 8;
      }
      spawn(s);
    },
    key(s, k) {
      if (k === 'L' || k === 'R') {
        let dx = k === 'L' ? -1 : 1;
        if (fits(s, dx)) s.x += dx;
      } else if (k === 'U') {
        let a = s.piece.map(([x, y]) => [-y, x]),
          min = Math.min(...a.map((p) => p[0]));
        a.forEach((p) => (p[0] -= min));
        for (let n of [0, -1, 1, -2, 2, -3])
          if (fits(s, n, 0, a)) {
            s.piece = a;
            s.x += n;
            break;
          }
      } else if (k === 'D') fall(s);
      else if (k === 'A') {
        while (fall(s)) {}
      } else return false;
    },
    step(s, d, h) {
      if ((s.timer -= d * (h.D ? 8 : 1)) <= 0) {
        fall(s);
        s.timer = 0.78 - s.l * 0.047;
      }
    },
    draw(s) {
      s.goal = '消除冰层 ' + s.score + ' / ' + s.need;
      base(s);
      B(69, 60, 430, 603, 17, '#0a1b36ce', '#6b9aaa');
      pit.each((i, x, y) =>
        s.board[i]
          ? tile(x, y, 39, 37, colors[s.board[i] - 1], s.board[i] === 8 ? '❄' : '', 19)
          : O(x, y, 2, '#92cef147'),
      );
      let n = 0;
      while (fits(s, 0, n + 1)) n++;
      for (let i of piece(s, 0, n)) {
        let [x, y] = pit.at(i);
        B(x - 18, y - 17, 36, 34, 5, '#ffffff28', white, 2);
      }
      for (let i of piece(s)) tile(...pit.at(i), 39, 37, colors[s.kind]);
      T('下一块', 604, 177, 28);
      for (let [x, y] of shapes[s.next]) tile(558 + x * 31, 246 + y * 31, 29, 27, colors[s.next]);
      T('冰层', 602, 445, 26);
      T(s.score + ' / ' + s.need, 602, 506, 42, gold);
    },
  });

  const forge = grid(4, 4, 143);
  function slide2048(s, d) {
    const out = s.board.slice();
    for (let j = 0; j < 4; j++) {
      let ids = [],
        ns = [];
      function flush() {
        for (let i = 0; i < ns.length - 1; i++)
          if (ns[i] === ns[i + 1]) {
            ns[i] *= 2;
            ns.splice(i + 1, 1);
          }
        ids.forEach((v, i) => (out[v] = ns[i] || 0));
        ids = [];
        ns = [];
      }
      for (let k = 0; k < 4; k++) {
        let a = d < 2 ? 3 - k : k,
          i = d % 2 ? a * 4 + j : j * 4 + a;
        if (s.board[i] === -1) {
          flush();
          continue;
        }
        ids.push(i);
        if (s.board[i]) ns.push(s.board[i]);
      }
      flush();
    }
    return out;
  }
  function sprinkle(s) {
    let i = pick(
      s,
      range(16).filter((i) => s.board[i] === 0),
    );
    if (i !== undefined) s.board[i] = rand(s) < 0.22 ? 4 : 2;
  }
  add('2048', {
    guide: '滑动或按方向键合并相同的数字。灰色格挡住滑动，步数用完前合出目标数字。',
    buttons: arrows,
    tip: '让大数字留在角落，把相邻的小数字先合并，尽量保持空位。',
    init(s) {
      s.need = [16, 32, 32, 64, 64, 64, 128, 128][s.l - 1];
      s.board = Array(16).fill(0);
      for (let i of [[], [5], [8], [2], [9], [1, 14], [7], [4, 11]][s.l - 1]) s.board[i] = -1;
      s.left = 14 + s.need;
      range(4, () => sprinkle(s));
    },
    up(s, x, y, a, b) {
      if (dist(x, y, a, b) > 24) this.key(s, swipe(x, y, a, b));
    },
    tap() {},
    key(s, k) {
      let d = dir(k);
      if (d < 0) return false;
      let next = slide2048(s, d);
      if (next.join() === s.board.join()) return false;
      next.forEach((v, i) => {
        if (v >= 8 && s.board[i] !== v) fx(s, ...forge.at(i), gold);
      });
      s.board = next;
      if (next.includes(s.need)) return win(s, '熔炉合成了 ' + s.need);
      sprinkle(s);
      if (!--s.left || range(4).every((d) => slide2048(s, d).join() === s.board.join()))
        lose(s, '没有可用的步数了，试着留一条空行。');
    },
    draw(s) {
      s.goal = '合成 ' + s.need + '　 ·　 还剩 ' + s.left + ' 步';
      base(s, s.goal, '灰色格不能移动');
      forge.each((i, x, y) => {
        let n = s.board[i];
        tile(
          x,
          y,
          132,
          126,
          n === -1 ? '#4b5875' : n ? colors[Math.log2(n) - 1] : '#10224488',
          n === -1 ? '✕' : n || '',
          52,
        );
      });
    },
  });
  function cut(s, x, y, a = x, b = y) {
    s.trail.push({ x, y, t: s.t });
    for (let f of s.fruit) {
      const dx = x - a,
        dy = y - b,
        t = clamp(((f.x - a) * dx + (f.y - b) * dy) / (dx * dx + dy * dy || 1), 0, 1);
      if (!f.cut && dist(a + dx * t, b + dy * t, f.x, f.y) < f.r + 4) {
        f.cut = true;
        fx(s, f.x, f.y, colors[f.k], 'hit');
        if (f.bomb) {
          s.combo = 0;
          s.hp--;
        } else {
          s.combo++;
          s.score += s.combo > 1 ? 2 : 1;
        }
      }
    }
    if (s.hp <= 0) lose(s, '当心黑色炸弹，水果漏掉也会损失一颗心。');
    else if (s.score >= s.need) win(s, '采摘完成，连切有额外奖励！');
  }
  add('fruitcut', {
    guide: '按住划过水果，一刀切中多颗有额外奖励。避开炸弹，尽量别漏掉水果。',
    live: true,
    tip: '水果在最高处移动最慢，等几颗聚在一起再划过去。',
    init(s) {
      Object.assign(s, { fruit: [], trail: [], need: 12 + s.l * 5, hp: 6, combo: 0, timer: 0.4, batch: 0 });
    },
    tap(s, x, y) {
      s.combo = 0;
      cut(s, x, y);
    },
    move(s, x, y) {
      let a = s.trail.at(-1);
      cut(s, x, y, a?.x ?? x, a?.y ?? y);
    },
    step(s, d) {
      s.trail = s.trail.filter((p) => s.t - p.t < 0.18);
      if ((s.timer -= d) <= 0) {
        let n = 2 + rand(s, 2) + Math.floor(s.l / 4);
        s.batch++;
        for (let i = 0; i < n; i++) {
          let x = 78 + (i * 551) / (n - 1);
          s.fruit.push({
            x,
            y: 784 + rand(s, 77),
            vx: (360 - x) * (0.24 + rand(s) * 0.45),
            vy: -810 - rand(s, 116),
            r: 39 + rand(s, 11),
            k: rand(s, 6),
            bomb: s.batch > 1 && i === s.batch % n && rand(s) < 0.24 + s.l * 0.08,
          });
        }
        s.timer = 2.63 - s.l * 0.097;
      }
      for (let a of s.fruit) {
        a.vy += 680 * d;
        a.x += a.vx * d;
        a.y += a.vy * d;
        if (a.y > 784 && a.vy > 0 && !a.cut) {
          if (!a.bomb && --s.hp <= 0) lose(s, '有几颗落地了，下次试试连切。');
          a.cut = true;
        }
      }
      s.fruit = s.fruit.filter((a) => !a.cut);
    },
    draw(s) {
      s.goal = '采摘 ' + s.score + ' / ' + s.need;
      base(s, s.goal + '　　♥ ' + s.hp);
      for (let a of s.fruit) {
        let { x, y, r, bomb } = a;
        if (bomb) {
          L(x, y - r + 6, x + 14, y - r - 11, gold, 7);
          star(x + 15, y - r - 14, 12, coral);
          bead(x, y, r, ink);
          T('!', x, y, 47, white);
        } else {
          bead(x, y, r, colors[a.k]);
          E(x + 11, y - r, 14, 8, '#399743');
          if (a.k % 2) E(x + 3, y + 3, r * 0.61, r * 0.61, null, '#ffffff66', 3);
        }
      }
      s.trail.forEach((p, i) => {
        let q = s.trail[i - 1];
        if (q) L(q.x, q.y, p.x, p.y, white, 2 + (i * 8) / s.trail.length);
      });
    },
  });
  const radius = (k) => 25 + 10 * k;
  function dropX(s, x) {
    let r = radius(s.next);
    s.x = clamp(x, 81 + r, 639 - r);
  }
  function release(s) {
    if (s.cool > 0) return false;
    let k = s.next;
    s.balls.push({ x: s.x, y: 147, vx: 0, vy: 20, k, r: radius(k), age: 0 });
    s.next = rand(s, 3);
    dropX(s, s.x);
    s.cool = 0.52;
  }
  add('critterdrop', {
    guide: '拖动到合适位置松手，或用左右和投放。相同小动物碰撞会升级。别让小动物堆过警戒线。',
    live: true,
    buttons: [
      ['L', '←'],
      ['A', '投放'],
      ['R', '→'],
    ],
    tip: '大动物放一侧，小动物顺着斜坡滚到同伴旁。',
    init(s) {
      s.balls = [];
      s.x = 360;
      s.cool = 0;
      s.next = rand(s, 3);
      s.need = 3 + Math.ceil(s.l / 2);
      for (let i = 0; i < s.l; i++) {
        let k = rand(s, 3),
          r = radius(k);
        s.balls.push({
          x: 114 + (i % 5) * 110,
          y: 560 - r - 110 * Math.floor(i / 5),
          vx: 0,
          vy: 0,
          k,
          r,
          age: 0,
        });
      }
    },
    tap: dropX,
    move: dropX,
    up(s, x) {
      dropX(s, x);
      release(s);
    },
    key(s, k) {
      if (k === 'A') release(s);
      else if (k === 'L' || k === 'R') dropX(s, s.x + (k === 'L' ? -20 : 20));
      else return false;
    },
    step(s, d, h) {
      s.cool -= d;
      dropX(s, s.x + (+!!h.R - !!h.L) * 330 * d);
      for (let a of s.balls) {
        a.age += d;
        a.vy += 905 * d;
        a.vx *= 0.993;
        a.x += a.vx * d;
        a.y += a.vy * d;
      }
      for (let pass = 0; pass < 4; pass++)
        for (let [i, a] of s.balls.entries()) {
          if (a.dead) continue;
          if (a.y > 649 - a.r) {
            a.y = 649 - a.r;
            a.vy = -Math.abs(a.vy) * 0.23;
            a.vx *= 0.97;
          }
          if (a.x < 80 + a.r || a.x > 640 - a.r) {
            a.x = clamp(a.x, 80 + a.r, 640 - a.r);
            a.vx *= -0.45;
          }
          for (let b of s.balls.slice(i + 1)) {
            if (b.dead) continue;
            let n = dist(a.x, a.y, b.x, b.y) || 0.01,
              over = a.r + b.r - n;
            if (over <= 0) continue;
            if (a.k === b.k) {
              b.dead = true;
              a.k++;
              a.r = radius(a.k);
              a.y = (a.y + b.y) / 2;
              a.x = (a.x + b.x) / 2;
              a.vy = -92;
              a.age = 0;
              fx(s, a.x, a.y, colors[a.k], 'collect', 'Lv.' + (a.k + 1));
              if (a.k >= s.need) win(s, '新伙伴加入了！');
              break;
            }
            let dx = (b.x - a.x) / n,
              dy = (b.y - a.y) / n,
              j = Math.max(0, ((a.vx - b.vx) * dx + (a.vy - b.vy) * dy) * 0.62);
            a.x -= (over * dx) / 2;
            a.y -= (over * dy) / 2;
            b.x += (over * dx) / 2;
            b.y += (over * dy) / 2;
            a.vx -= dx * j;
            a.vy -= dy * j;
            b.vx += dx * j;
            b.vy += dy * j;
          }
        }
      s.balls = s.balls.filter((a) => !a.dead);
      if (s.balls.some((a) => a.y - a.r < 176 && a.age > 1.7)) lose(s, '堆过警戒线了，再试一次。');
    },
    draw(s) {
      s.goal = '合成 ' + (s.need + 1) + ' 级伙伴';
      base(s);
      T(s.goal, 222, 46, 28);
      T('同级相碰会升级', 360, 678, 24);
      B(73, 189, 574, 465, 29, '#10355280', '#b0eaff', 6);
      L(75, 176, 645, 176, coral, 5);
      pet(565, 51, 30, colors[s.need], s.need);
      if (s.cool <= 0) {
        L(s.x, 140, s.x, 615, '#ffffff59', 3);
        pet(s.x, 125, radius(s.next) * 0.8, colors[s.next], s.next);
      }
      for (let a of s.balls) {
        pet(a.x, a.y, a.r, colors[a.k], a.k);
        T(a.k + 1, a.x, a.y + a.r * 0.64, a.r * 0.42, ink);
      }
    },
  });

  const pond = (s) => grid(s.w, s.h, Math.floor(592 / Math.max(s.w, s.h)));
  function link(s, a, b) {
    let g = pond(s);
    let q = [[a, -1, []]],
      seen = new Set();
    for (let [i, last, path] of q) {
      for (let d = 0; d < 4; d++) {
        if (last >= 0 && d % 2 === last % 2) continue;
        for (let j = g.next(i, d); j >= 0; j = g.next(j, d)) {
          if (j === b) return path.concat([i, b]);
          if (s.board[j] >= 0) break;
          if (path.length < 2 && !seen.has(j * 4 + d)) {
            seen.add(j * 4 + d);
            q.push([j, d, path.concat(i)]);
          }
        }
      }
    }
  }
  function pair(s) {
    for (let [i, k] of s.board.entries())
      if (k >= 0)
        for (let j = i + 1; j < s.board.length; j++) if (s.board[j] === k && link(s, i, j)) return [i, j];
  }
  function pack(s) {
    let g = pond(s);
    for (let x = 1; x < s.w - 1; x++) {
      let col = range(s.h - 2, (j) => g.index(x, j + 1)),
        ns = col.map((i) => s.board[i]).filter((i) => i >= 0);
      if (s.l % 2 === 0) col.reverse();
      col.forEach((v, i) => (s.board[v] = ns[i] ?? -1));
    }
  }
  function ensurePair(s) {
    if (pair(s)) return;
    let spots = range(s.board.length).filter((i) => s.board[i] >= 0),
      a = spots[0],
      b = spots[1],
      c = spots.slice(1).find((i) => s.board[i] === s.board[a]);
    [s.board[b], s.board[c]] = [s.board[c], s.board[b]];
    note(s, '海浪送来一对贝壳！');
  }
  add('petlink', {
    guide: '选择一对相同图案，用不穿过其他贝壳、最多转两次弯的线连接。潮水会改变排列。',
    hint(s) {
      const [i, j] = pair(s) || [];
      return (
        '看看第 ' +
        Math.floor(i / s.w) +
        ' 行第 ' +
        (i % s.w) +
        ' 个和第 ' +
        Math.floor(j / s.w) +
        ' 行第 ' +
        (j % s.w) +
        ' 个位置。'
      );
    },
    init(s) {
      s.w = 6 + 2 * Math.floor((s.l - 1) / 3);
      s.h = 6 + Math.floor(s.l / 2);
      s.sel = -1;
      s.board = Array(s.w * s.h).fill(-1);
      let bag = shuffle(
        s,
        range((s.w - 2) * (s.h - 2), (i) => Math.floor(i / 2) % (4 + Math.floor(s.l / 2))),
      );
      pond(s).each((i) => {
        if (i % s.w > 0 && i % s.w < s.w - 1 && i >= s.w && i < s.board.length - s.w) s.board[i] = bag.pop();
      });
      ensurePair(s);
    },
    tap(s, x, y) {
      let i = pond(s).hit(x, y);
      if (s.wait > 0 || i < 0 || s.board[i] < 0) return false;
      if (i === s.sel) {
        s.sel = -1;
        return;
      }
      let a = s.sel;
      s.sel = i;
      if (a < 0 || s.board[a] !== s.board[i]) return;
      let path = link(s, a, i);
      if (!path) {
        note(s, '这条路需要绕太多次弯');
        return;
      }
      s.path = path;
      s.wait = 0.29;
      s.sel = -1;
      fx(s, x, y);
    },
    moving: (s) => s.wait > 0,
    step(s, d) {
      if (!(s.wait > 0) || (s.wait -= d) > 0) return;
      let a = s.path[0],
        b = s.path.at(-1);
      s.board[a] = s.board[b] = -1;
      s.path = null;
      if (s.board.every((v) => v < 0)) return win(s, '沙滩清理完成');
      if (s.l > 1) pack(s);
      ensurePair(s);
    },
    draw(s) {
      let g = pond(s);
      s.goal = '剩余 ' + s.board.filter((k) => k >= 0).length / 2 + ' 对';
      base(
        s,
        s.goal,
        s.l === 1 ? '可以利用边缘空白连线' : s.l % 2 ? '退潮　 ·　 向上靠拢' : '涨潮　 ·　 向下靠拢',
      );
      g.each((i, x, y) => {
        let k = s.board[i];
        if (k < 0) {
          O(x, y, 3, '#b2f5ff59');
          return;
        }
        if (s.sel === i) O(x, y, g.u * 0.52, white);
        bead(x, y, g.u * 0.43, colors[k], '✦●▲♥◆☀✿★'[k]);
      });
      if (s.path) s.path.slice(1).forEach((i, j) => L(...g.at(s.path[j]), ...g.at(i), mint, 7));
    },
  });
  function runs(s) {
    const g = pond(s),
      hits = new Set();
    g.each((i) => {
      for (let d of [0, 1]) {
        const a = g.next(i, d),
          b = a < 0 ? -1 : g.next(a, d);
        if (b >= 0 && s.board[i] === s.board[a] && s.board[a] === s.board[b])
          for (let x of [i, a, b]) hits.add(x);
      }
    });
    return [...hits];
  }
  function swap(s, a, b) {
    [s.board[a], s.board[b]] = [s.board[b], s.board[a]];
  }
  function possible(s) {
    let g = pond(s);
    for (let i = 0; i < s.board.length; i++)
      for (let d of [0, 1]) {
        let j = g.next(i, d);
        if (j < 0) continue;
        swap(s, i, j);
        let n = runs(s);
        swap(s, i, j);
        if (n.length) return [i, j];
      }
  }
  function refill(s, blast) {
    do {
      s.board = range(s.w * s.h, () => rand(s, s.types));
      if (!blast)
        for (let i = 0; i < s.board.length; i++) {
          while (
            (i % s.w > 1 && s.board[i] === s.board[i - 1] && s.board[i] === s.board[i - 2]) ||
            (i >= s.w * 2 && s.board[i] === s.board[i - s.w] && s.board[i] === s.board[i - 2 * s.w])
          )
            s.board[i] = (s.board[i] + 1) % s.types;
        }
    } while (!blast && !possible(s));
  }
  function crush(s, hits) {
    s.hits = hits;
    s.wait = 0.21;
    s.combo++;
    for (let i of hits) {
      s.frost[i] = Math.max(0, s.frost[i] - 1);
      s.score++;
    }
    fx(s, ...pond(s).at(hits[0]), gold, 'collect', s.combo > 1 ? s.combo + ' 连消' : '');
  }
  for (const blast of [false, true])
    add(blast ? 'birdblast' : 'candyland', {
      guide: blast
        ? '按住拖过相同颜色的小鸟，横竖或斜向都行。连起至少三只后松开。长链还会击碎周围的冰。'
        : '点相邻两颗糖果交换，横竖连成三颗或更多会消除。让每个带框格子里的糖果消除，打碎糖霜。',
      hint(s) {
        if (blast) return '连接五只以上可以破除周围的冰层。点洗牌可以更换排列。';
        let a = possible(s);
        return a
          ? '试试交换 ' +
              a
                .map((i) => '第 ' + (1 + Math.floor(i / s.w)) + ' 行第 ' + (1 + (i % s.w)) + ' 列')
                .join(' 和 ') +
              ' 的糖果。'
          : '等一等，连消还在继续。';
      },
      buttons: [['B', '洗牌']],
      init(s) {
        s.w = s.h = 5 + Math.floor(s.l / 3);
        s.types = (blast ? 3 : 4) + Math.floor(s.l / 5);
        s.sel = -1;
        s.path = [];
        s.frost = range(s.w * s.h, () => 0);
        s.left = 19 + 3 * s.l;
        for (let i of shuffle(s, range(s.w * s.h)).slice(0, 3 + s.l * 2))
          s.frost[i] = s.l >= 6 && i % 3 === 0 ? 2 : 1;
        refill(s, blast);
      },
      key(s, k) {
        if (k !== 'B' || s.wait > 0) return false;
        s.sel = -1;
        s.path = [];
        refill(s, blast);
        if (--s.left <= 0) lose(s, '步数耗尽了。');
      },
      tap(s, x, y) {
        let g = pond(s),
          i = g.hit(x, y);
        if (i < 0 || s.wait > 0) return false;
        if (blast) {
          s.path = [i];
          return;
        }
        let j = s.sel;
        s.sel = i;
        if (j < 0 || !range(4).some((d) => g.next(j, d) === i)) return;
        swap(s, i, j);
        let hits = runs(s);
        if (!hits.length) {
          swap(s, i, j);
          note(s, '交换后需要形成三连', 1);
          return;
        }
        s.sel = -1;
        s.combo = 0;
        s.left--;
        crush(s, hits);
      },
      move(s, x, y) {
        if (!blast || !s.path.length) return false;
        let g = pond(s),
          i = g.hit(x, y),
          j = s.path.at(-1);
        if (i < 0 || s.board[i] !== s.board[j]) return false;
        if (i === s.path.at(-2)) s.path.pop();
        else if (!s.path.includes(i) && dist(...g.at(i), ...g.at(j)) < 1.5 * g.u) s.path.push(i);
      },
      cancel(s) {
        s.path = [];
      },
      restore(s) {
        s.path = [];
      },
      up(s) {
        if (!blast || !s.path.length) return false;
        let a = s.path;
        s.path = [];
        if (a.length < 3) return;
        s.left--;
        s.combo = 0;
        if (a.length >= 5) {
          let g = pond(s);
          a = [...new Set(a.flatMap((i) => [i, ...range(4, (d) => g.next(i, d)).filter((j) => j >= 0)]))];
        }
        crush(s, a);
      },
      moving: (s) => s.wait > 0,
      step(s, d) {
        if (!(s.wait > 0) || (s.wait -= d) > 0) return;
        for (let x = 0; x < s.w; x++) {
          let idx = range(s.h, (y) => x + y * s.w).reverse(),
            v = idx.filter((i) => !s.hits.includes(i)).map((i) => s.board[i]);
          idx.forEach((i, j) => (s.board[i] = v[j] ?? rand(s, s.types)));
        }
        s.hits = [];
        if (!s.frost.some(Boolean)) return win(s, '冰层全部破开，收获 ' + s.score + ' 颗！');
        let more = blast ? [] : runs(s);
        if (more.length) return crush(s, more);
        if (!s.left) lose(s, '先集中清除带白边的格子。');
        else if (!blast && !possible(s)) refill(s, false);
      },
      draw(s) {
        const g = pond(s);
        s.goal = '冰层 ' + s.frost.reduce((a, b) => a + b) + '　 ·　 剩余 ' + s.left + ' 步';
        base(s, s.goal, blast ? '同色连线　 ·　 五只以上扩大范围' : '可交换上下、左右相邻的糖果');
        g.each((i, x, y) => {
          let r = g.u * 0.46,
            k = s.board[i],
            sel = s.sel === i || s.path.includes(i);
          B(
            x - r,
            y - r,
            r * 2,
            r * 2,
            14,
            sel ? gold : s.frost[i] ? '#92e9ffb5' : '#0d255c55',
            s.frost[i] ? white : null,
            s.frost[i] * 4,
          );
          if (s.hits?.includes(i)) {
            star(x, y, r);
            return;
          }
          if (blast) pet(x, y, r * 0.78, colors[k], 3);
          else bead(x, y, r * 0.78, colors[k], '♥✦●▲◆'[k]);
        });
        s.path.slice(1).forEach((i, j) => L(...g.at(s.path[j]), ...g.at(i), white, 7));
      },
    });
})();
