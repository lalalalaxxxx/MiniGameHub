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
  // The campaign loader runs this file before registering each extra. Only
  // request the chase camera once the selected game's API is available.
  const models = typeof window === 'object'
    ? import('../js/extra-3d.js').catch(() => null)
    : null;
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let layersReady = false;
  function prepareModels(id) {
    if (!models || layersReady) return;
    layersReady = true;
    models.then(async (loaded) => {
      if (!loaded) return;
      if (id === 'buildracer') {
        await import('../js/extra-racer.js').catch(() => null);
        return;
      }
      // A chapter displays only one board at a time. Keep its static plate
      // separately from changing characters, shots, previews and effects.
      const plate = document.createElement('canvas');
      plate.width = 1080;
      plate.height = 1200;
      const layer = plate.getContext('2d');
      let last;
      globalThis.ExtraRender = {
        layer(c, key, paint) {
          if (key !== last) {
            layer.save();
            layer.setTransform(1.5, 0, 0, 1.5, 0, 0);
            paint(layer);
            layer.restore();
            last = key;
          }
          c.drawImage(plate, 0, 0, 720, 800);
          return true;
        },
      };
    });
  }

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
    fireice: '按住左右走，点空处跳跃，点伙伴换人。踩机关开门，再让另一位伙伴拉下对岸的拉杆。',
    buildracer: '点样车就能组装，也可以选零件自己搭。点出发，长按加速或刹车调整车速。',
    waterworks: '划开泥土，把蓝色水阀和水箱连起来。点阀门放水，顺路收集小鸭。',
    slingblocks: '向左下拉弹丸，松手推倒积木，救出小怪。飞行时再点一下就能爆破。',
    zumapath: '按住瞄准，松开发射。三个同色相邻就会消除。点青蛙下方的备用珠换色。',
    tripletown: '按住空地预览合并，松手放下。相邻三座相同建筑会升级。点暂存格交换。',
    tankguard: '点画面转向开炮，或按住发射连射。方向键移动，红箭头指向来敌。',
    bombergarden: '滑动或按方向移动。点自己放泡泡，跑到拐角躲开亮起的十字水花。',
    mushroomwar: '从蓝岛拖向目标岛，松手派兵。对照两边兵力，先夺取守军少的岛。',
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
    'part-frame': '车框',
    'part-wheel': '轮子',
    'part-motor': '引擎',
    'part-rocket': '火箭',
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
    const a = s.a;
    for (let e of events) {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) continue;
      let {x, y} = e;
      if (a.car && game(s).project) {
        const wx = e.type === 'collect' ? x + Math.max(0, a.car.x - 220)
          : e.type === 'hit' ? x + a.car.x - 180 : a.car.x;
        ({x, y} = game(s).project(a, wx, y));
      }
      fx(s, x * 0.9 + 36, y * 0.9, e.color || gold, e.type);
    }
    if (a.phase === 'won') win(s, '挑战完成！积分 ' + Math.floor(a.score));
    if (a.phase === 'lost') lose(s, a.note || '再试试另一种方法。');
  }
  function act(s, k, p) {
    let result = game(s).act(s.a, k, p);
    outcome(s, result.events);
    if ((!result.ok || (s.id === 'buildracer' && k === 'start' && !s.a.car)) && s.a.note)
      note(s, s.a.note);
    return result.ok;
  }
  function pos(x, y) {
    return { x: clamp((x - 36) / 0.9, 0, 720), y: y / 0.9 };
  }
  const routes = new WeakMap();
  for (const [id, guide] of Object.entries(training))
    add(id, {
      extra: true,
      guide,
      live: id !== 'tripletown',
      hint(s) {
        const hint = game(s).hint(s.a);
        if (id === 'waterworks') {
          // Temporary guidance should not be serialized with a level.
          routes.set(s.a, { hint, until: s.t + 6 });
        }
        return hint?.text;
      },
      init(s) {
        prepareModels(id);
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
          .filter((b) => !['store', 'swap', 'water'].includes(b.id) && !(b.disabled && b.id === 'slow'))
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
        s.goal = id === 'tripletown' ? '小镇积分 ' + a.score + ' / ' + a.goal
          : id === 'buildracer' && !a.car ? '已装 ' + h.stat + ' 件 · 轮子 ' + a.parts.filter(p => p === 'wheel').length + ' / 3'
          : id === 'buildracer' && a.car ? '行进 ' + h.stat + ' · 沿山坡冲过终点旗'
          : h.statLabel + ' ' + h.stat + '　·　' + h.goal;
        transform(36, 0, 0, 0.9, () => {
          let pointer = drag
            ? {
                start: pos(drag.a, drag.b),
                target: pos(drag.x, drag.y),
                path: s.trace,
                ...pos(drag.x, drag.y),
              }
            : null;
          const route = routes.get(a);
          g.draw(ctx(), a, {
            time: s.t, dt: 0, chapterLevel: s.l, reduced: !!reduced?.matches, pointer,
            hint: route && s.t < route.until ? route.hint : null,
          });
          if (id === 'waterworks' && drag)
            s.trace.slice(1).forEach((p, i) => L(s.trace[i].x, s.trace[i].y, p.x, p.y, '#fef8ae99', 21));
        });
      },
    });

  function orb(x, y, radius, color) {
    const art = globalThis.Extra3D;
    if (!art) return bead(x, y, radius, color);
    art.model(ctx(), 'field-orb-' + color, x, y, 70, 70, [],
      m => m.ball(0, 0, 0, 32, 32, 32, color), radius / 32);
  }
  function marble(x, y, radius, k, friend = false) {
    const color = colors[k];
    orb(x, y, radius, color);
    if (friend) {
      if (globalThis.Extra3D) Extra3D.animal(ctx(), x, y, '#fff4d0', 'bear', 2, radius / 30);
      else pet(x, y, radius * .76, color, 1);
    } else {
      T(['♥', '◆', '★', '✚', '●'][k], x, y + 1, radius * .8, '#132e50b8');
    }
    O(x, y, radius, null, friend ? '#fff2a5' : '#eaffff85', friend ? 3 : 1.5);
  }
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
  function fly(s, b, d) {
    b.x += b.vx * d;
    b.y += b.vy * d;
    if (b.x < 120 || b.x > 600) {
      b.x = clamp(b.x, 120, 600);
      b.vx *= -1;
    }
    return b.y <= 105 || s.board.some((k, i) => k >= 0 && dist(b.x, b.y, ...roof.at(i)) < 55);
  }
  function shot(s) {
    return { x: 360, y: 640, k: s.ball, vx: Math.sin(s.angle) * 800, vy: -Math.cos(s.angle) * 800 };
  }
  function seat(s, b) {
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
    return i;
  }
  function stick(s, b) {
    const i = seat(s, b);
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
    guide: '按住看反弹路线，松手发射。横竖三颗同色相连会消除。解救所有小熊，点右下角换球。',
    tip: '沿侧壁反弹可以绕过前面的球。试试交换下一颗的颜色。',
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
    up(s, x, y, a = x, b = y) {
      if (s.shot) return false;
      if (x > 490 && y > 618 && dist(x, y, a, b) < 25) {
        s.angle = 0;
        return this.key(s, 'A');
      }
      launch(s, x, y);
      s.shot = shot(s);
      s.left--;
    },
    moving: (s) => !!s.shot,
    step(s, d) {
      if (s.shot && fly(s, s.shot, d)) stick(s, s.shot);
    },
    draw(s) {
      s.goal = '解救伙伴 ' + s.friends.filter((i) => s.board[i] < 0).length + ' / ' + s.friends.length;
      base(s, s.goal + '　 ·　 还剩 ' + s.left + ' 球');
      B(89, 77, 542, 540, 18, grad(77, 540, '#091841ef', '#2655858c'), '#7cddff', 5);
      for (let i = 0; i < 9; i++) {
        const x = 120 + i * 60;
        B(x - 29, 82, 58, 530, 15, i % 2 ? '#b6f4ff08' : '#b6f4ff13');
        B(x - 25, 84, 50, 5, 3, '#8cc6ff70');
      }
      roof.each((i, x, y) => {
        const k = s.board[i];
        if (k >= 0) marble(x, y, 28, k, s.friends.includes(i));
      });
      const art = globalThis.Extra3D;
      B(287, 633, 146, 50, 24, '#13244388', '#9fcffea0');
      if (art) {
        const recoil = s.shot && !reduced?.matches ? Math.max(0, 1 - dist(360, 640, s.shot.x, s.shot.y) / 116) : 0;
        art.model(ctx(), 'launcher', 360, 665, 160, 82, [-.37], m => {
          m.box(0, 4, 0, 133, 37, 49, '#19477b', 14);
          for (const d of [-1, 1]) {
            m.cylinder(d * 52, 2, 15, 17, 14, '#78c8ca');
            m.cylinder(d * 52, 2, 23, 12, 6, '#205288');
            m.cylinder(d * 52, 2, 29, 7, 6, gold);
          }
        });
        art.pivot(ctx(), 360, 651, s.angle, () => {
          art.model(ctx(), 'fork', 0, -14 + recoil * 16, 127, 118, [-.17], m => {
            m.ball(0, 11, -6, 48, 40, 35, '#3a84bb');
            m.ball(0, 10, 18, 36, 33, 17, '#0a3056');
            for (const d of [-1, 1]) {
              m.box(d * 37, -10, 16, 15, 54, 23, gold, 6);
              m.box(d * 37, -34, 16, 19, 11, 27, '#f58050', 3);
            }
          });
        });
      }
      if (!s.shot) {
        // Reuse the real wall/collision rules and mark the actual landing cell.
        const b = shot(s);
        for (let j = 0; j < 180; j++) {
          if (fly(s, b, 1 / 90)) break;
          if (j % 3 === 1) O(b.x, b.y, 4, '#f4ffffee');
        }
        const i = seat(s, b);
        if (i >= 0) {
          const [x, y] = roof.at(i);
          const board = s.board.slice();
          board[i] = s.ball;
          const linked = group({board}, i);
          O(x, y, 27, colors[s.ball] + '74', white, 3);
          if (linked.length >= 3) for (let j of linked) O(...roof.at(j), 29, null, gold, 4);
        }
        marble(360, 648, 34, s.ball);
      } else {
        const b = s.shot;
        const squeeze = reduced?.matches ? 0 : Math.max(0, 1 - Math.min(b.x - 120, 600 - b.x) / 22);
        const turn = reduced?.matches ? 0 : (b.x - 360) / 28;
        ctx().save();
        ctx().translate(b.x, b.y);
        ctx().scale(1 - squeeze * .15, 1 + squeeze * .12);
        ctx().rotate(turn);
        marble(0, 0, 28, b.k);
        ctx().restore();
      }
      B(500, 627, 180, 65, 31, '#11315fdd', '#8baaea', 2);
      marble(539, 659, 25, s.next);
      T('换球', 615, 660, 27);
    },
  });
  const ballMotion = new WeakMap();
  function paddle(s, x) {
    s.x = clamp(x, 104, 616);
  }
  add('brickball', {
    guide: '拖动挡板，松手发球。碰到挡板边缘可以改变球路，打碎所有晶石。',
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
    up(s, x) {
      if (s.ball) return false;
      paddle(s, x);
      return this.key(s, 'A');
    },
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
      let motion = ballMotion.get(a);
      if (!motion) {
        motion = { trail: [], hit: -1, offset: 0, roll: 0 };
        ballMotion.set(a, motion);
      }
      if (!reduced?.matches) {
        motion.roll += a.vx * d / 12;
        motion.trail.push([px, py]);
        if (motion.trail.length > 7) motion.trail.shift();
      }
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
        motion.hit = s.t;
        motion.offset = (a.x - s.x) / 84;
        let angle = motion.offset * 1.13;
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
      base(s, s.goal, s.ball ? '拖动接球  ·  击中蓝晶石会减速' : '移动挡板，松手发球');
      B(40, 85, 640, 550, 16, '#0a245582', blue, 5);
      const art = globalThis.Extra3D;
      for (let i = 0; i < 8; i++)
        B(51 + i * 78, 96, 72, 530, 16, i % 2 ? '#95edff0b' : '#95edff17');
      for (const b of s.bricks) {
        const color = b.hp === 2 ? gold : [mint, blue, violet][b.k];
        const label = b.hp === 2 ? 'Ⅱ' : b.k === 1 ? '❄' : '';
        if (art) {
          art.model(ctx(), 'brick-' + color, b.x, b.y, 77, 41, [-.27], m => {
            m.box(0, 0, 0, 72, 29, 24, color, 6);
            m.box(0, -8, 12, 54, 3, 1, '#f3ffff', 1);
            for (const d of [-1, 1]) {
              m.box(27 * d, 2, 12, 7, 12, 3, '#ffffff', 2, [0, 0, d * .5]);
              m.box(20 * d, 2, 12, 3, 10, 3, '#b0e9ed', 1, [0, 0, d * .5]);
            }
          });
          if (label) T(label, b.x, b.y + 3, 21, ink);
        } else tile(b.x, b.y, 72, 31, color, label, 21);
      }
      const b = s.ball || { x: s.x, y: 592 };
      const motion = !reduced?.matches && ballMotion.get(b);
      if (s.ball) {
        if (motion) motion.trail.forEach(([u, v], i) => O(u, v, i + 3, '#aee6ff62'));
      } else {
        for (let i = 1; i < 8; i++) {
          const x = b.x + i * .39 * 27;
          O(x > 666 ? 1332 - x : x, b.y - i * .92 * 27, 4, white);
        }
      }
      if (art) {
        const age = motion ? clamp((s.t - motion.hit) / .19, 0, 1) : 1;
        const kick = Math.sin(age * Math.PI * 2) * (1 - age);
        const offset = motion ? motion.offset : 0;
        const track = art.follow(s, 'carriage', s.x, s.t, 22, reduced?.matches);
        const travel = clamp(track - s.x, -23, 23);
        art.pivot(ctx(), s.x, 623 + kick * 7, kick * offset * .16, () => {
          art.model(ctx(), 'paddle', 0, 0, 166, 48, [-.4], m => {
            m.box(0, 0, 0, 150, 23, 34, '#eff6fb', 8);
            for (let i of [-1, 1]) m.box(i * 60, 0, 0, 31, 26, 36, coral, 8);
            m.box(0, 0, 16, 83, 12, 6, '#3874af', 3);
          });
          for (const i of [-1, 0, 1]) B(i * 11 - 3 + travel, 3, 6, 8, 2, gold);
          for (const d of [-1, 1]) {
            const depth = kick * (1 + offset * d) * 4;
            B(59 * d - 9, -6 - depth, 18, 5, 2, '#ffe4bb');
            B(59 * d - 9, 3 - depth, 18, 4, 2, '#c9364f');
          }
        });
      } else tile(s.x, 623, 149, 22, gold);
      glow(b.x, b.y, 31, '#ffedb68a');
      orb(b.x, b.y, 12, white);
      if (motion) {
        const a = motion.roll;
        O(b.x + Math.cos(a) * 6, b.y + Math.sin(a) * 6, 3.7, '#468ad5');
      }
    },
  });
  function hook(s) {
    return [360 + Math.sin(s.angle) * s.len, 113 + Math.cos(s.angle) * s.len];
  }
  add('goldminer', {
    guide: '虚线指向能抓住的矿石。点画面放钩，累计到目标价值就能收工。',
    tip: '紫晶价值最高，灰石价值最低。钩到石头可以丢弃，节省收线时间。',
    live: true,
    buttons: (s) => s.cargo ? [['B', '丢弃 ' + s.cargo.price]] : [],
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
        s.swingTime ??= s.t;
        s.mode = 1;
        s.left--;
      } else if (k === 'B' && s.cargo) s.cargo = null;
      else return false;
    },
    step(s, d) {
      if (!s.mode) {
        s.swingTime = (s.swingTime ?? s.t - d) + d;
        s.angle = 1.17 * Math.sin(s.swingTime * (1.37 + s.l * 0.068));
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
      base(s);
      T(s.goal + '　 ·　 余 ' + s.left + ' 钩', 360, 43, 29, white, 635);
      B(30, 179, 660, 493, 26, grad(179, 493, '#84543f', '#291e3f'));
      for (let i = 0; i < 65; i++)
        O(43 + ((i * 199) % 630), 192 + ((i * 111) % 452), 3 + (i % 7), '#fcc6891f');
      for (let i = 0; i < 9; i++) {
        B(33 + i * 73, 175, 70, 22, 6, '#a96844', '#663f40', 3);
        O(49 + i * 73, 186, 4, '#452f46');
      }
      if (!s.mode) {
        const dx = Math.sin(s.angle), dy = Math.cos(s.angle);
        const reach = Math.min(313 / (Math.abs(dx) || 1e-6), 542 / dy);
        let mark;
        // Sweep along the same ray as the hook and stop at the first ore.
        for (let r = 60; r < reach; r += 3) {
          const a = 360 + dx * r, b = 113 + dy * r;
          mark = s.ores.find(o => dist(o.x, o.y, a, b) < o.r + 13);
          if (mark) break;
          if (!(r % 18)) O(a, b, 3, '#fffceaaf');
        }
        if (mark) {
          const color = mark.k ? '#fff49a' : '#ff9d8e';
          O(mark.x, mark.y, mark.r + 10, color + '41', color, 4);
        }
      }
      for (const a of s.ores) {
        MinerRig.ore(ctx(), ['stone','gold','violet'][a.k], a.x, a.y, a.r, reduced.matches ? 0 : s.t, a.y);
        B(a.x-24, a.y+a.r-9, 48, 23, 10, '#171f3fe8');
        T(a.price, a.x, a.y+a.r+2, 19, white);
      }
      MinerRig.draw(ctx(), s, true, reduced.matches);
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
    guide: '点糖果或划过绳子剪断。参考白点和风向，落进小怪嘴里就能过关。',
    tip: '虚线是剪断后的轨迹。小怪的耳朵亮起来时，立刻剪断就能接住。',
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
        let a = (((i * 177 + (reduced?.matches ? 0 : s.t) * s.wind) % 720) + 720) % 720;
        L(a, 152 + i * 16, a + Math.sign(s.wind) * 22, 152 + i * 16, '#ffffff54', 3);
      }
      const art = globalThis.Extra3D;
      const linedUp = !s.drop && Math.abs(landing(s, p) - s.target) < 68 - s.l * 2;
      if (!s.drop) {
        L(360, 102, x, y, '#6e3828', 10);
        L(360, 102, x, y, gold, 6);
        for (let i = 0; i < 20; i++) {
          const [a, b] = flight(s, p, i * .041);
          if (b > 547) break;
          O(a, b, 5 - i * .09, linedUp ? gold : '#fffeeecc');
        }
      }
      orb(360, 102, 19, gold);
      B(s.target - 87, 651, 174, 21, 11, '#13345ba3');
      if (linedUp) glow(s.target, 550, 148, '#fff986f4');
      const appetite = reduced?.matches ? +linedUp : clamp(1 - Math.abs(landing(s, s.drop || p) - s.target) / 100, 0, 1);
      const opening = appetite * (s.drop ? 1 + clamp((y - 410) / 200, 0, 1) : 1);
      if (art) {
        art.model(ctx(), 'taster' + linedUp + (s.l % 3), s.target, 582, 194, 167, [-.06], m => {
          const body = [mint, blue, violet][s.l % 3];
          m.ball(0, 0, -4, 77, 67, 57, body);
          for (const dir of [-1, 1]) {
            m.ball(dir * 29, -27, 42, 24, 25, 23, '#fff9e6');
            m.ball(dir * 54, 5, 38, 11, 5, 5, '#ff8c99');
            m.ball(dir * 40, 58, 2, 24, 12, 19, body);
          }
        });
        for (const d of [-1, 1]) {
          const gx = s.target + d * 29, gy = 558, body = [mint, blue, violet][s.l % 3];
          const gaze = Math.atan2(y - gy, x - gx);
          const px = gx + (reduced?.matches ? 0 : Math.cos(gaze) * 10);
          const py = gy + (reduced?.matches ? -6 : Math.sin(gaze) * 9);
          E(px, py, 10, 13, ink);
          O(px - 3, py - 5, 4, white);
          art.pivot(ctx(), s.target + d * 49, 541, d * (.86 - appetite * .62), () => {
            art.model(ctx(), 'ear-' + body + linedUp, 0, -12, 47, 62, [-.16], m => {
              m.ball(0, 0, 0, 17, 24, 14, linedUp ? gold : body);
              m.ball(0, -3, 10, 9, 14, 5, linedUp ? '#fffba9' : pink);
            });
          });
        }
      } else pet(s.target, 587, 78, mint, s.l % 3);
      E(s.target, 613, 47 + appetite * 5, 17 + opening * 10, ink);
      E(s.target, 620 + opening * 5, 25 + opening * 3, 8 + opening * 2, pink);
      for (const d of [-1, 1]) E(s.target + d * 24, 602 - opening * 8, 6, 5, white);
      if (art) {
        const spin = s.drop ? -.24 + (s.drop.x - 360) * .003 + s.air * s.drop.vx / 70 : -.24 + (x - 360) * .003;
        transform(x, y, reduced?.matches ? 0 : spin, 1, () => {
          for (const d of [-1, 1]) {
            const flutter = reduced?.matches ? 0 : Math.sin(s.t * 16 + d) * .14 + (s.drop ? s.drop.vx : p.vx) * .0006;
            art.pivot(ctx(), 30 * d, 0, flutter, () => {
              art.model(ctx(), 'wrapper-' + d, 15 * d, 0, 41, 54, [-.17], m => {
                m.cylinder(0, 0, 0, 6, 26, '#ffd45b', [0, d * Math.PI / 2], 3.1, 8);
                m.cylinder(10 * d, 0, 0, 17, 4, '#fb9663', [0, d * Math.PI / 2], 1.06, 8);
              });
            });
          }
          art.model(ctx(), 'wrapped', 0, 0, 128, 78, [-.1], m => {
            m.ball(0, 0, 0, 34, 29, 30, coral);
            for (const i of [-1, 1]) {
              m.ball(i * 32, 0, 0, 7, 12, 11, '#fb7986');
            }
            m.cylinder(0, 0, 28, 14, 8, '#fff0c9');
          });
          star(0, 2, 13, '#eb5470');
        });
      } else bead(x, y, 31, coral, '✦');
    },
  });
  const surface = (s, i) => 563 - i * 27;
  function gateOpen(s, i) {
    return Math.sin(s.t * (1.36 + s.l * 0.1) + i * 2.08 + s.l) > 0.05;
  }
  add('snailquest', {
    guide: '指针进入绿色区域，点画面架桥。蜗牛会自动前进，错过可以等下一次。',
    tip: '上方进度条的白点靠近右侧会变为绿色。看准时机再点。',
    live: true,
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
        progress = s.walk ? 1 - s.walk / .76 : 0,
        walking = s.walk && !reduced?.matches,
        frac = s.score + (walking ? progress * progress * (3 - 2 * progress) : progress);
      const art = globalThis.Extra3D;
      const ready = yes && !s.walk;
      B(119, 101, 482, 38, 18, ink);
      B(372, 103, 226, 34, 16, mint);
      for (let i = 0; i < 13; i++)
        L(145 + i * 36, 111, 145 + i * 36, 127, '#07558363', 3);
      const turn = s.t * (1.36 + s.l * 0.1) + s.score * 2.08 + s.l;
      orb(360 + 228 * Math.sin(turn), 119, 19, gold);
      B(227, 157, 266, 53, 25, ready ? mint : '#1c355cc7');
      T(s.walk ? '过桥中' : yes ? '点一下架桥！' : '等待桥面亮起', 360, 185, 28, ready ? ink : white);
      // Stagger the cloud banks for parallax as each island scrolls past.
      for (let i = 0; i < 7; i++) {
        const x = ((i * 351 - frac * (31 + (i % 3) * 11) + 950) % 950) - 110;
        const y = 260 + (i * 153) % 427;
        for (let k = -1; k <= 1; k++)
          E(x + k * 38, y - (k ? 0 : 10), 44, k ? 15 : 25, '#ddf8ff4d');
      }
      for (let i = 0; i <= s.n; i++) {
        let x = 194 + (i - frac) * 253,
          y = surface(s, i) + frac * 27;
        if (x < -284 || x > 812) continue;
        if (i < s.n) {
          const crossed = i < s.score || (s.walk && i === s.score);
          const lit = i === s.score && yes;
          if (crossed || lit) {
            if (lit && !crossed) glow(x + 129, y - 20, 120, '#6bffbf73');
            for (let height of [0, 9])
              L(x + 42, y + height, x + 210, y + height - 27, '#513c3f', 7);
            for (let t = 0; t < 8; t++) {
              const built = walking && i === s.score ? clamp((progress - t * .034) * 10, 0, 1) : 1;
              const a = x + 57 + 20 * t;
              const sag = walking && i === s.score ? Math.max(0, 1 - Math.abs(a - 194) / 92) * 4 : 0;
              const b = y - 3 - t * 3.2 + sag + Math.sin(built * Math.PI) * 9;
              const color = crossed && built > .5 ? '#ffcc6b' : mint;
              if (art) {
                art.model(ctx(), 'plank-' + color, a, b, 25, 49, [-.48, 0, -.16], m => {
                  m.box(0, 0, 0, 18, 11, 50, color, 3);
                  for (const end of [-1, 1]) m.cylinder(0, -6, end * 16, 2.4, 3, '#885635', [Math.PI / 2]);
                  m.box(-3, -6, 0, 1, 1, 22, '#ba7935');
                });
              } else tile(a, b, 18, 27, color);
            }
          } else {
            for (let k = 0; k < 8; k++)
              B(x + 52 + k * 20, y - 7 - k * 3.2, 14, 12, 6, '#ffe1e388');
          }
        }
        if (art) {
          art.model(ctx(), 'isle' + (i % 2), x, y + 28, 160, 158, [-.32], m => {
            m.cylinder(0, 15, 0, 56, 66, '#965b49', [Math.PI / 2], .64, 11);
            m.cylinder(0, -13, 0, 62, 22, '#ffc477', [Math.PI / 2], .92, 16);
            m.cylinder(0, -23, 0, 66, 17, '#78d489', [Math.PI / 2], 1, 20);
            for (let k = -1; k < 2; k++) {
              m.ball(k * 22, -9, 52, 15, 12, 8, '#5bb978');
              m.ball(k * 22, -15, 62, 4, 4, 3, i % 2 ? gold : pink);
            }
          });
        } else {
          tile(x, y + 23, 112, 65, '#8a6147');
          tile(x, y - 3, 135, 28, mint);
        }
        if (i === s.n) {
          L(x, y - 10, x, y - 113, white, 6);
          P([x, y - 113, x + 68, y - 93, x, y - 72], coral);
          star(x + 18, y - 94, 10);
        }
      }
      const step = walking ? Math.sin(progress * Math.PI) : 0;
      const phase = progress * Math.PI * 6;
      const push = step * Math.sin(phase);
      const y = 528 + step * 3;
      if (art) {
        art.shadow(ctx(), 197, 561, 65, 15);
        for (let i = 0; i < 10; i++) {
          const wave = step * Math.sin(phase - i * .95);
          E(143 + i * 11 + wave * 3, y + 23 - wave * 3, 14, 9, '#e99944');
          E(143 + i * 11 + wave * 3, y + 19 - wave * 3, 14, 8, gold);
        }
        art.model(ctx(), 'snail-foot', 193, y + 12, 154, 55, [-.16, -.12], m => {
          m.ball(1, 1, 0, 63, 17, 25, gold);
          for (let j = -2; j <= 2; j++) m.ball(j * 18, 7, 21, 6, 3, 3, '#ffbd50');
        });
        art.pivot(ctx(), 179 + push * 3, y - 13 - push * 3, push * .14, () => {
          art.model(ctx(), 'snail-shell', 0, 0, 112, 112, [-.16, -.12], m => {
            m.ball(0, 0, 0, 43, 43, 30, '#ed725f');
            m.cylinder(0, 0, 23, 34, 11, '#ffb367', [], .94, 40);
            for (let j = 0; j < 18; j++) {
              const a = j * Math.PI / 9;
              m.ball(36 * Math.cos(a), 36 * Math.sin(a), 21, 3, 3, 3, '#ffed89');
            }
          });
          for (let i = 1; i < 55; i++) {
            const a = i * .167, r = i * .49;
            O(-3 + r * Math.cos(a), 4 + r * Math.sin(a), 3.1, '#c3463d');
          }
        });
        art.model(ctx(), 'snail-head', 235 + push * 5, y - push * 3, 64, 70, [-.16], m => {
          m.ball(0, 0, 0, 22, 28, 20, gold);
          for (const i of [-1, 1]) m.ball(i * 12, 0, 17, 5, 3, 3, coral);
        });
        E(235 + push * 5, y + 5 - push * 3, 5, 3, '#7c4039');
      } else {
        E(193, y + 13, 58, 18, gold);
        bead(178, y - 12, 39, '#ffa37c', '◎');
      }
      for (let x of [219, 245]) {
        const bend = reduced?.matches ? 0 : Math.sin(s.t * 4 + x) * 2 - push * 5;
        const height = y - 35 + bend * .55 - (ready && !reduced?.matches ? 4 : 0);
        L(232 + push * 5, y - 8, x + bend, height, gold, 8);
        orb(x + bend, height, 12, white);
        eye(x + bend + (ready ? 4 : 1), height - (s.walk ? 0 : 3), 7);
      }
    },
  });
})();
