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

  // Alternate maps share the physics and renderer of the corresponding classic game.
  Voyage.courses = {
    fireice: [
      ['fi', 225, 70, 395, 72, 310, 0],
      ['ig', 222, 82, 389, 76, 309, 1],
      ['gf', 216, 89, 362, 75, 304, 2],
      ['gi', 256, 95, 409, 92, 322, 3],
      ['ifg', 203, 75, 338, 70, 273, 2],
      ['fgi', 221, 75, 357, 68, 292, 3],
      ['gfi', 210, 84, 334, 92, 312, 2],
      ['igg', 207, 92, 354, 72, 288, 3],
    ].map(([kind, x, w, u, v, s, h], i) => ({
      pools: [
        ...[
          [x, w],
          [u, v],
          [456, 62],
        ]
          .slice(0, kind.length)
          .map(([a, b], j) => [a, b, { i: 'ice', f: 'fire', g: 'green' }[kind[j]]]),
      ],
      gate: i >= 1,
      lift: h === 3,
      shelves:
        h === 0
          ? []
          : h === 1
            ? [[s, 553, 124]]
            : [
                [s, 553, 84],
                [s + 132, 447, 89],
              ],
    })),
    buildracer: [
      [
        [0, 602],
        [300, 602],
        [525, 642],
        [840, 559],
        [1160, 600],
        [1600, 600],
      ],
      [
        [0, 600],
        [318, 600],
        [550, 540],
        [755, 582],
        [950, 510],
        [1350, 566],
        [1720, 566],
      ],
      [
        [0, 611],
        [270, 611],
        [523, 555],
        [760, 617],
        [1090, 515],
        [1430, 608],
        [1860, 608],
      ],
      [
        [0, 570],
        [328, 570],
        [520, 626],
        [731, 556],
        [950, 556],
        [1330, 640],
        [1650, 566],
        [1900, 566],
      ],
      [
        [0, 620],
        [282, 620],
        [603, 531],
        [844, 562],
        [1100, 526],
        [1358, 597],
        [1670, 503],
        [2030, 540],
      ],
      [
        [0, 594],
        [300, 594],
        [477, 635],
        [790, 532],
        [1060, 617],
        [1410, 510],
        [1750, 617],
        [2130, 605],
      ],
      [
        [0, 600],
        [320, 600],
        [650, 524],
        [730, 580],
        [915, 625],
        [1180, 545],
        [1450, 609],
        [1760, 509],
        [2300, 570],
      ],
      [
        [0, 595],
        [260, 595],
        [552, 506],
        [829, 590],
        [1120, 505],
        [1400, 620],
        [1710, 510],
        [2040, 606],
        [2460, 525],
      ],
    ],
    waterworks: [
      [
        [12, 5],
        [15, 18],
        [22, 30],
        [27, 42],
      ],
      [
        [34, 5],
        [24, 19],
        [18, 31],
        [15, 42],
      ],
      [
        [16, 5],
        [27, 16],
        [31, 25],
        [24, 42],
      ],
      [
        [33, 5],
        [17, 16],
        [16, 24],
        [27, 42],
      ],
      [
        [9, 5],
        [31, 17],
        [31, 24],
        [20, 33],
        [20, 42],
      ],
      [
        [37, 5],
        [16, 15],
        [16, 21],
        [28, 28],
        [28, 42],
      ],
      [
        [14, 5],
        [31, 16],
        [31, 22],
        [17, 29],
        [17, 34],
        [25, 42],
      ],
      [
        [34, 5],
        [12, 16],
        [12, 21],
        [32, 28],
        [32, 34],
        [17, 42],
      ],
    ].map((route, i) => ({
      route,
      source: route[0][0],
      tank: route.at(-1)[0],
      rocks: [
        [],
        [[31, 22, 17, 2]],
        [[0, 20, 23, 2]],
        [[22, 19, 26, 3]],
        [
          [0, 20, 25, 2],
          [27, 34, 21, 2],
        ],
        [
          [21, 17, 27, 2],
          [0, 31, 22, 3],
        ],
        [
          [0, 18, 25, 2],
          [22, 31, 26, 2],
        ],
        [
          [18, 18, 30, 2],
          [0, 30, 26, 2],
          [37, 24, 8, 9],
        ],
      ][i],
    })),
  };
  const training = {
    fireice: '按住左右移动，跳过异色池和绿池。一位伙伴踩住左边机关，另一位到达右边拉杆后再换人。',
    buildracer: '点零件，再点车架网格。安装车轮和引擎，点出发。长按加速或刹车调整车身。',
    waterworks: '按住划开泥土，让水向下流入水箱。经过小鸭能得到奖励，点开水开始放水。',
    slingblocks: '从弹丸向左下方拉，松手发射。击倒积木救出小怪。飞行中可以点爆破。',
    zumapath: '按住瞄准，松开发射。三个同色相邻会消除。清空珠链，别让它进入洞口。',
    tripletown: '点空地放置建筑。三个相同的建筑相邻会升级，连锁合并达到积分目标。',
    tankguard: '按住方向键移动，长按发射。拦截敌人的子弹，守住基地。',
    bombergarden: '按住方向移动。放下泡泡后绕到墙后面，避开十字水花，抓住小怪。',
    mushroomwar: '先点蓝岛再点目标派兵，优先占领守军少的岛。消灭所有粉色据点和援军。',
  };
  function customize(s, a) {
    const n = s.l;
    switch (s.id) {
      case 'mushroomwar':
        a.nodes.forEach((b, i) => {
          b.x = clamp(360 + (b.x - 360) * (n % 2 ? -0.93 : 0.88) + Math.sin(n + i) * 23, 71, 649);
          b.y = clamp(b.y + Math.cos(n * 2 + i) * 32, 106, 688);
          if (!b.team) b.troops = 6 + ((n * 3 + i * 7) % 22);
          if (b.team === 1) b.troops += 12;
        });
        break;
      case 'slingblocks':
        for (let b of a.bodies) {
          b.x -= 30 + ((n * 13) % 47);
          if (b.type === 'wood' && b.h > b.w && b.x < 410) {
            b.type = 'glass';
            b.hp = b.maxhp = 18;
          }
        }
        a.burst = 2;
        a.ammo++;
        break;
      case 'zumapath':
        a.chain.forEach((b, i) => {
          b.color =
            (Math.floor(i / 2) + Math.floor((i + n) / 6) + n) % Math.min(5, 3 + Math.floor(a.level / 4));
          b.d -= 170 - 12 * n;
        });
        a.slow = 3;
        a.current = a.chain[0].color;
        a.next = a.chain[2].color;
        break;
      case 'tankguard':
        for (let y of [2, 4, 6, 8])
          for (let x = 1; x < 12; x++)
            a.grid[y * 13 + x] = (n * 2 + x + Math.floor(y / 2) * 3) % 5 < 2 ? (y === 4 ? 3 : 2) : 0;
        a.shields = 3;
        a.player.hp = 4;
        a.baseHp = 6;
        a.total = 5 + 2 * n;
        break;
      case 'bombergarden':
        a.grid.forEach((v, i) => {
          if (v === 2 && (i + 3 * n) % 5 === 0) a.grid[i] = 0;
        });
        a.range = 2 + (n % 2);
        a.hearts = 4;
        break;
      case 'tripletown':
        a.board.fill(0);
        for (let i of shuffle(s, range(36)).slice(0, n + 8))
          a.board[i] = (i + n) % 5 === 0 ? -1 : 1 + ((i + n) % 2);
        a.hammers = 3;
        a.goal = 260 + 82 * n;
        a.current = 1;
        break;
    }
  }
  const controller = {
    left: 'L',
    up: 'U',
    right: 'R',
    down: 'D',
    jump: 'A',
    switch: 'B',
    boost: 'A',
    brake: 'B',
    bomb: 'A',
    shield: 'B',
    fire: 'A',
    burst: 'A',
    slow: 'B',
    swap: 'A',
    water: 'A',
  };
  const labels = {
    left: '←',
    up: '↑',
    right: '→',
    down: '↓',
    jump: '跳跃',
    switch: '换人',
    boost: '加速',
    brake: '刹车',
    'part-erase': '拆除',
    start: '出发',
  };
  function game(s) {
    return globalThis.ExtraGames[s.id];
  }
  function action(s, k) {
    return game(s)
      .controls(s.a)
      .find((b) => (controller[b.id] || b.id) === k);
  }
  function outcome(s, events = []) {
    for (let e of events)
      if (Number.isFinite(e.x) && Number.isFinite(e.y))
        fx(s, e.x * 0.9 + 36, e.y * 0.9, e.color || gold, e.type);
    const a = s.a;
    if (a.phase === 'won') win(s, '挑战完成！积分 ' + Math.floor(a.score));
    if (a.phase === 'lost') lose(s, a.note || '再试试另一种方法。');
  }
  function act(s, k, p) {
    let result = game(s).act(s.a, k, p);
    outcome(s, result.events);
    if (!result.ok && s.a.note) note(s, s.a.note);
    return result.ok;
  }
  function pos(x, y) {
    return { x: clamp((x - 36) / 0.9, 0, 720), y: y / 0.9 };
  }
  for (const [id, guide] of Object.entries(training))
    add(id, {
      extra: true,
      guide,
      live: id !== 'tripletown',
      hint: (s) => game(s).hint(s.a)?.text,
      init(s) {
        s.a = game(s).create(Voyage.courses[id] ? s.l - 1 : 1 + Math.floor((s.l - 1) * 1.65), s.rng);
        customize(s, s.a);
      },
      restore(s) {
        game(s).act(s.a, 'pointercancel');
        s.trace = [];
      },
      buttons(s) {
        return game(s)
          .controls(s.a)
          .map((b) => [
            controller[b.id] || b.id,
            labels[b.id] || b.label.replace('泡泡 ', '泡').replace('护盾 ', '盾').replace('能量爆破', '爆破'),
            b.hold ? undefined : b.active,
          ]);
      },
      key(s, k) {
        let b = action(s, k);
        if (!b || b.disabled) return false;
        return act(s, b.id, { pressed: true });
      },
      release(s, k) {
        let b = action(s, k);
        if (b?.hold) return act(s, b.id, { pressed: false });
        return false;
      },
      tap(s, x, y) {
        s.trace = [pos(x, y)];
      },
      move(s, x, y) {
        if (id === 'waterworks' && s.trace?.length < 599) s.trace.push(pos(x, y));
      },
      up(s, x, y, a, b) {
        const end = pos(x, y),
          path = [...(s.trace || []), end];
        s.trace = [];
        return act(s, 'pointerup', { ...end, start: pos(a, b), path });
      },
      cancel(s) {
        this.restore(s);
      },
      moving: (s) => s.a.anims?.length > 0,
      step(s, d) {
        outcome(s, game(s).step(s.a, d));
      },
      draw(s, drag) {
        let g = game(s),
          a = s.a,
          h = g.hud(a);
        s.goal = h.statLabel + ' ' + h.stat + '　·　' + h.goal;
        transform(36, 0, 0, 0.9, () => {
          let pointer = drag
            ? {
                start: pos(drag.a, drag.b),
                target: pos(drag.x, drag.y),
                path: s.trace,
                ...pos(drag.x, drag.y),
              }
            : null;
          g.draw(ctx(), a, { time: s.t, dt: 0, chapterLevel: s.l, reduced: false, pointer, hint: null });
          if (id === 'waterworks' && drag)
            s.trace.slice(1).forEach((p, i) => L(s.trace[i].x, s.trace[i].y, p.x, p.y, '#fef8ae99', 21));
        });
      },
    });

  const roof = grid(9, 9, 60, 345);
  function group(s, start, floating = false) {
    let out = [start];
    for (let i of out)
      for (let d = 0; d < 4; d++) {
        let j = roof.next(i, d);
        if (j >= 0 && !out.includes(j) && s.board[j] >= 0 && (floating || s.board[j] === s.board[start]))
          out.push(j);
      }
    return out;
  }
  function ammo(s) {
    return pick(
      s,
      s.board.filter((v) => v >= 0),
    );
  }
  function launch(s, x, y) {
    if (!s.shot) s.angle = clamp(Math.atan2(x - 360, 640 - y), -1.19, 1.19);
  }
  function stick(s, b) {
    let i = -1,
      best = Infinity;
    roof.each((j, x, y) => {
      if (s.board[j] >= 0 || (j >= 9 && !range(4).some((d) => s.board[roof.next(j, d)] >= 0))) return;
      let r = dist(x, y, b.x, b.y);
      if (r < best) {
        i = j;
        best = r;
      }
    });
    if (i < 0) return lose(s, '泡泡已经堆满了。');
    s.board[i] = b.k;
    let cluster = group(s, i);
    if (cluster.length >= 3) {
      for (let j of cluster) s.board[j] = -1;
      let keep = new Set();
      for (let j = 0; j < 9; j++)
        if (s.board[j] >= 0 && !keep.has(j)) for (let n of group(s, j, true)) keep.add(n);
      s.board.forEach((k, j) => {
        if (!keep.has(j)) s.board[j] = -1;
      });
      fx(s, ...roof.at(i), colors[b.k]);
    }
    s.shot = null;
    if (s.friends.every((i) => s.board[i] < 0)) return win(s, '所有伙伴都自由了！');
    if (!s.left || s.board.slice(72).some((v) => v >= 0))
      return lose(s, '彩球越积越多，试着切断上面的连接。');
    s.ball = s.board.includes(s.next) ? s.next : ammo(s);
    s.next = ammo(s);
  }
  add('bubblepop', {
    guide: '按住瞄准，松手射出彩球。横竖三颗同色相连会消除，断开的部分会掉落。让所有动物落下。',
    tip: '沿侧壁反弹可以绕过前面的球。试试交换下一颗的颜色。',
    buttons: [['A', '交换颜色']],
    init(s) {
      s.board = Array(81).fill(-1);
      s.friends = [];
      s.angle = 0;
      s.left = 20 + s.l * 4;
      let palette = 2 + Math.ceil(s.l / 3);
      for (let i = 0; i < 9; i++) {
        let h = 2 + Math.floor(s.l / 2) + rand(s, 2);
        for (let j = 0; j < h; j++)
          s.board[i + 9 * j] = (Math.floor(i / 2) + Math.floor((j + s.l) / 2)) % palette;
        if (i % 3 === 1 || (s.l > 5 && i === 6)) s.friends.push(i + 9 * (h - 1));
      }
      s.ball = ammo(s);
      s.next = ammo(s);
    },
    key(s, k) {
      if (k !== 'A' || s.shot) return false;
      [s.ball, s.next] = [s.next, s.ball];
    },
    tap: launch,
    move: launch,
    up(s, x, y) {
      if (s.shot) return false;
      launch(s, x, y);
      s.shot = { x: 360, y: 640, k: s.ball, vx: Math.sin(s.angle) * 800, vy: -Math.cos(s.angle) * 800 };
      s.left--;
    },
    moving: (s) => !!s.shot,
    step(s, d) {
      let b = s.shot;
      if (!b) return;
      b.x += b.vx * d;
      b.y += b.vy * d;
      if (b.x < 120 || b.x > 600) {
        b.x = clamp(b.x, 120, 600);
        b.vx *= -1;
      }
      if (b.y <= 105 || s.board.some((k, i) => k >= 0 && dist(b.x, b.y, ...roof.at(i)) < 55)) stick(s, b);
    },
    draw(s) {
      s.goal = '解救伙伴 ' + s.friends.filter((i) => s.board[i] < 0).length + ' / ' + s.friends.length;
      base(s, s.goal + '　 ·　 还剩 ' + s.left + ' 球');
      B(89, 73, 542, 550, 17, '#0b314670', '#93d7ef', 5);
      roof.each((i, x, y) => {
        let k = s.board[i];
        if (k >= 0) {
          bead(x, y, 29, colors[k]);
          if (s.friends.includes(i)) pet(x, y, 23, colors[k], 1);
        }
      });
      if (!s.shot) {
        for (let j = 1; j < 20; j++) {
          let x = 360 + Math.sin(s.angle) * j * 20;
          O(x < 120 ? 240 - x : x > 600 ? 1200 - x : x, 640 - Math.cos(s.angle) * j * 20, 4, white);
        }
        bead(360, 648, 34, colors[s.ball]);
      } else bead(s.shot.x, s.shot.y, 30, colors[s.shot.k]);
      bead(548, 665, 23, colors[s.next]);
      T('下一颗', 625, 665, 25);
    },
  });
  function paddle(s, x) {
    s.x = clamp(x, 104, 616);
  }
  add('brickball', {
    guide: '拖动挡板或按左右键移动，点发球。碰到挡板边缘可以改变反弹角度，打碎所有晶石。',
    live: true,
    buttons: [
      ['L', '←'],
      ['A', '发球'],
      ['R', '→'],
    ],
    tip: '金色晶石需要多次击中。蓝色晶石可以让球减速。',
    init(s) {
      s.x = 360;
      s.hp = 5;
      s.bricks = [];
      s.v = 307 + s.l * 17;
      for (let y = 0; y < 3 + Math.ceil(s.l / 2); y++)
        for (let x = 0; x < 8; x++)
          if ((2 * x + y + s.l) % 5 !== 0)
            s.bricks.push({
              x: 87 + 78 * x,
              y: 129 + 41 * y,
              hp: s.l >= 3 && (x + y + s.l) % 5 === 1 ? 2 : 1,
              k: (x + y) % 3,
            });
    },
    tap: paddle,
    move: paddle,
    key(s, k) {
      if (k === 'A' && !s.ball) s.ball = { x: s.x, y: 591, vx: 0.39 * s.v, vy: -0.92 * s.v };
      else return false;
    },
    step(s, d, h) {
      paddle(s, s.x + (+!!h.R - !!h.L) * d * 537);
      let a = s.ball;
      if (!a) return;
      let px = a.x,
        py = a.y;
      a.x += a.vx * d;
      a.y += a.vy * d;
      if (a.x < 54 || a.x > 666) {
        a.x = clamp(a.x, 54, 666);
        a.vx *= -1;
      }
      if (a.y < 99) {
        a.y = 99;
        a.vy = Math.abs(a.vy);
      }
      if (a.vy > 0 && py < 600 && a.y >= 600 && Math.abs(s.x - a.x) < 84) {
        let angle = ((a.x - s.x) / 84) * 1.13;
        a.vx = Math.sin(angle) * s.v;
        a.vy = -Math.cos(angle) * s.v;
      }
      if (a.y > 697) {
        s.ball = null;
        if (--s.hp === 0) lose(s, '球用完了。试着用挡板边缘改变球路。');
        return;
      }
      for (let [i, b] of s.bricks.entries())
        if (Math.abs(a.x - b.x) < 47 && Math.abs(a.y - b.y) < 27) {
          if (Math.abs(px - b.x) >= 47) a.vx *= -1;
          else a.vy *= -1;
          a.x = px;
          a.y = py;
          fx(s, b.x, b.y, colors[b.k], 'hit');
          if (!--b.hp) {
            s.bricks.splice(i, 1);
            if (b.k === 1) {
              a.vx *= 0.93;
              a.vy *= 0.93;
            }
          }
          if (!s.bricks.length) win(s, '回廊里的晶石全部收集完成！');
          break;
        }
    },
    draw(s) {
      s.goal = '晶石 ' + s.bricks.length + '　 ·　 ♥ ' + s.hp;
      base(s, s.goal, s.ball ? '接住反弹的球' : '准备好后，点发球');
      B(40, 85, 640, 550, 16, '#0a245582', blue, 5);
      for (let b of s.bricks)
        tile(b.x, b.y, 72, 31, b.hp === 2 ? gold : [mint, blue, violet][b.k], b.hp === 2 ? 'Ⅱ' : '', 21);
      tile(s.x, 623, 149, 22, gold);
      let b = s.ball || { x: s.x, y: 595 };
      glow(b.x, b.y, 31, '#ffedb68a');
      bead(b.x, b.y, 12, white);
    },
  });
  function hook(s) {
    return [360 + Math.sin(s.angle) * s.len, 113 + Math.cos(s.angle) * s.len];
  }
  add('goldminer', {
    guide: '矿爪会来回摆动，点画面或按空格放钩。每次出钩消耗一次机会，抓到所需价值即可收工。',
    tip: '紫晶价值最高，灰石价值最低。钩到石头可以丢弃，节省收线时间。',
    live: true,
    buttons: [
      ['A', '放钩'],
      ['B', '丢弃'],
    ],
    init(s) {
      Object.assign(s, {
        angle: 0,
        len: 47,
        mode: 0,
        left: 7 + Math.floor(s.l / 2),
        need: 240 + s.l * 55,
        ores: [],
      });
      for (let i of shuffle(s, range(24)).slice(0, 15 + s.l)) {
        let k = pick(s, [0, 1, 1, 2]);
        if (s.ores.length < 7) k = (s.ores.length % 2) + 1;
        s.ores.push({
          x: 94 + (i % 6) * 106,
          y: 259 + Math.floor(i / 6) * 111 + rand(s, 29),
          k,
          r: [39, 33, 26][k],
          price: [15, 85, 150][k],
        });
      }
    },
    tap(s) {
      return this.key(s, 'A');
    },
    key(s, k) {
      if (k === 'A' && s.mode === 0) {
        s.mode = 1;
        s.left--;
      } else if (k === 'B' && s.cargo) s.cargo = null;
      else return false;
    },
    step(s, d) {
      if (!s.mode) {
        s.angle = 1.17 * Math.sin(s.t * (1.37 + s.l * 0.068));
        return;
      }
      s.len += d * (s.mode === 1 ? 482 : s.cargo ? [-182, -243, -341][s.cargo.k] : -521);
      let [x, y] = hook(s);
      if (s.mode === 1) {
        let j = s.ores.findIndex((a) => dist(a.x, a.y, x, y) < a.r + 13);
        if (j >= 0) {
          s.cargo = s.ores.splice(j, 1)[0];
          s.mode = 2;
        } else if (x < 47 || x > 673 || y > 655) s.mode = 2;
      }
      if (s.len < 47) {
        s.len = 47;
        s.mode = 0;
        if (s.cargo) {
          s.score += s.cargo.price;
          fx(s, x, y, gold, 'collect', '+' + s.cargo.price);
          s.cargo = null;
        }
        if (s.score >= s.need) win(s, '本次共开采 ' + s.score + ' 金币');
        else if (!s.left) lose(s, '出钩次数用完了，优先瞄准紫晶吧。');
      }
    },
    draw(s) {
      s.goal = '价值 ' + s.score + ' / ' + s.need;
      base(s, s.goal + '　 ·　 余 ' + s.left + ' 钩');
      B(30, 179, 660, 493, 26, grad(179, 493, '#84543f', '#291e3f'));
      for (let i = 0; i < 65; i++)
        O(43 + ((i * 199) % 630), 192 + ((i * 111) % 452), 3 + (i % 7), '#fcc6891f');
      function ore(a, x, y) {
        bead(x, y, a.r, ['#adbacf', gold, violet][a.k]);
        T(a.price, x, y, 22, ink);
      }
      s.ores.forEach((a) => ore(a, a.x, a.y));
      let [x, y] = hook(s);
      if (!s.mode) L(x, y, x + Math.sin(s.angle) * 149, y + Math.cos(s.angle) * 149, '#ffffff4f', 3);
      L(360, 113, x, y, ink, 8);
      L(360, 113, x, y, gold, 3);
      bead(360, 113, 23, coral);
      for (let i of [-1, 1]) L(x, y, x + i * 19, y + 19, white, 8);
      if (s.cargo) ore(s.cargo, x, y);
    },
  });

  function swing(s, t) {
    let a = Math.sin(t * s.rate) * 0.95,
      da = 0.95 * s.rate * Math.cos(t * s.rate);
    return {
      x: 360 + Math.sin(a) * s.r,
      y: 102 + Math.cos(a) * s.r,
      vx: Math.cos(a) * da * s.r,
      vy: -Math.sin(a) * da * s.r,
    };
  }
  function flight(s, p, t) {
    return [p.x + p.vx * t + (s.wind * t * t) / 2, p.y + p.vy * t + 453 * t * t];
  }
  function landing(s, p) {
    let t = (Math.sqrt(p.vy * p.vy + 1812 * (592 - p.y)) - p.vy) / 906;
    return flight(s, p, t)[0];
  }
  add('ropefeast', {
    guide: '划过绳子或点剪断，糖果会沿摆动方向飞出。留意风向，落入小怪嘴里就能过关。',
    tip: '白点是剪断后最初一段轨迹。接近摆动两侧时，糖果水平速度较慢。',
    live: true,
    buttons: [['A', '剪断']],
    init(s) {
      Object.assign(s, {
        r: 180 + s.l * 8,
        rate: 1.41 + s.l * 0.09,
        wind: [0, 0, 74, -95, 146, -177, 212, -256][s.l - 1],
        target: [514, 223, 350, 561, 157, 442, 274, 578][s.l - 1],
        lives: 6,
      });
    },
    key(s, k) {
      if (k !== 'A' || s.drop) return false;
      s.drop = swing(s, s.t);
      s.air = 0;
      fx(s, 360, 112, white, 'hit');
    },
    tap(s, x, y) {
      return this.move(s, x, y);
    },
    move(s, x, y) {
      let a = swing(s, s.t),
        t = clamp(((a.x - 360) * (x - 360) + (a.y - 102) * (y - 102)) / s.r ** 2, 0, 1);
      if (dist(x, y, 360 + t * (a.x - 360), 102 + t * (a.y - 102)) < 29) return this.key(s, 'A');
      return false;
    },
    step(s, d) {
      if (!s.drop) return;
      s.air += d;
      let [x, y] = flight(s, s.drop, s.air);
      if (y > 592) {
        if (Math.abs(landing(s, s.drop) - s.target) < 68 - s.l * 2) return win(s, '接到了！糖果顺利送达。');
        s.drop = null;
        if (!--s.lives) lose(s, '等糖果摆到合适的位置再剪。');
        else note(s, x < s.target ? '落点偏左' : '落点偏右', 0.7);
      }
    },
    draw(s) {
      s.goal =
        '风力 ' +
        (s.wind === 0 ? '无' : (s.wind > 0 ? '→ ' : '← ') + Math.abs(s.wind)) +
        '　 ·　 余 ' +
        s.lives +
        ' 次';
      base(s, s.goal);
      let p = swing(s, s.t),
        [x, y] = s.drop ? flight(s, s.drop, s.air) : [p.x, p.y];
      for (let i = 0; i < 24 && s.wind; i++) {
        let a = (((i * 177 + s.t * s.wind) % 720) + 720) % 720;
        L(a, 152 + i * 16, a + Math.sign(s.wind) * 22, 152 + i * 16, '#ffffff54', 3);
      }
      if (!s.drop) {
        L(360, 102, x, y, ink, 9);
        L(360, 102, x, y, gold, 4);
        for (let i = 1; i < 10; i++) O(...flight(s, p, i * 0.043), 4, white);
      }
      bead(360, 102, 19, gold);
      pet(s.target, 587, 78, mint, s.l % 3);
      E(s.target, 613, 51, 21, ink);
      E(s.target, 621, 26, 10, pink);
      bead(x, y, 31, coral, '✦');
    },
  });
  const surface = (s, i) => 563 - i * 27;
  function gateOpen(s, i) {
    return Math.sin(s.t * (1.36 + s.l * 0.1) + i * 2.08 + s.l) > 0.05;
  }
  add('snailquest', {
    guide: '观察桥梁虚影。变绿后点按架桥，蜗牛会自动前进。错过可以等下一次亮起，红色时不要按。',
    tip: '上方进度条的白点靠近右侧会变为绿色。看准时机再点。',
    live: true,
    buttons: [['A', '架桥']],
    init(s) {
      s.n = 3 + s.l;
      s.hp = 3;
      s.walk = 0;
    },
    tap(s) {
      return this.key(s, 'A');
    },
    key(s, k) {
      if (k !== 'A' || s.walk) return false;
      if (gateOpen(s, s.score)) {
        s.walk = 0.76;
        fx(s, 360, 351, mint);
      } else {
        note(s, '等指针落入绿色区域', 0.64);
        if (!--s.hp) lose(s, '架桥工具用完了。');
      }
    },
    step(s, d) {
      if (s.walk && (s.walk -= d) <= 0) {
        s.walk = 0;
        if (++s.score === s.n) win(s, '蜗牛到家了！');
      }
    },
    draw(s) {
      s.goal = '架桥 ' + s.score + ' / ' + s.n + '　　♥ ' + s.hp;
      base(s, s.goal, '指针进入绿区时架桥');
      let yes = gateOpen(s, s.score),
        frac = s.score + (s.walk ? 1 - s.walk / 0.76 : 0);
      B(119, 101, 482, 38, 18, ink);
      B(375, 103, 222, 34, 16, mint);
      bead(360 + 228 * Math.sin(s.t * (1.36 + s.l * 0.1) + s.score * 2.08 + s.l), 119, 19, gold);
      T(s.walk ? '过桥中' : yes ? '现在架桥！' : '等待桥面亮起', 360, 185, 32, yes ? mint : white);
      for (let i = 0; i <= s.n; i++) {
        let x = 194 + (i - frac) * 253,
          y = surface(s, i) + frac * 27;
        if (i < s.n)
          L(
            x + 37,
            y,
            x + 203,
            y - 27,
            i < s.score || (s.walk && i === s.score) ? gold : i === s.score && yes ? mint : '#ff786574',
            19,
          );
        tile(x, y + 23, 112, 65, '#8a6147');
        tile(x, y - 3, 135, 28, mint);
        if (i === s.n) {
          L(x, y - 10, x, y - 113, white, 6);
          P([x, y - 113, x + 68, y - 93, x, y - 72], coral);
        }
      }
      let y = 525 - Math.sin((s.walk / 0.76) * Math.PI) * 24;
      E(193, y + 13, 58, 18, gold);
      bead(178, y - 12, 39, '#ffa37c', '◎');
      for (let x of [219, 245]) {
        L(232, y + 9, x, y - 26, gold, 7);
        eye(x, y - 26, 10);
      }
    },
  });
})();
