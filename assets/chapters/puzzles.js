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

  const square = (s) => grid(s.n, s.n, Math.min(155, 570 / s.n));
  const pad = (x, y, u, tone = '#294466') =>
    B(x - u * 0.47, y - u * 0.47, u * 0.94, u * 0.94, Math.min(18, u * 0.16), tone, '#d7faff22', 2);
  const name = (g, i) => '第 ' + (Math.floor(i / g.w) + 1) + ' 行第 ' + ((i % g.w) + 1) + ' 格';
  function target(s, i) {
    fx(s, ...square(s).at(i), gold, 'clear');
    win(s);
  }
  // Toggle masks change between islands. Scrambling from all lit guarantees an inverse.
  function influence(s, i) {
    const n = s.n;
    return range(n * n).filter((j) => {
      const x = Math.abs((i % n) - (j % n)),
        y = Math.abs(Math.floor(i / n) - Math.floor(j / n));
      return (
        i === j || (s.mode === 0 ? x + y === 1 : s.mode === 1 ? x === 1 && y === 1 : Math.max(x, y) === 1)
      );
    });
  }
  function flip(s, i) {
    for (const j of influence(s, i)) s.cells[j] = !s.cells[j];
    s.left = s.left.includes(i) ? s.left.filter((j) => j !== i) : s.left.concat(i);
  }
  add('firefly', {
    guide: '点一朵花会同时切换周围的灯，花瓣标明影响方向。让所有灯亮起。',
    hint: (s) => '试试' + name(square(s), s.left[0]) + '。同一个位置点两次会抵消。',
    init(s) {
      s.n = 3 + Math.floor(s.l / 3);
      s.mode = (s.l - 1) % 3;
      s.cells = range(s.n ** 2, () => true);
      s.left = [];
      for (const i of shuffle(s, range(s.cells.length)).slice(0, s.l + 1)) flip(s, i);
      if (s.cells.every(Boolean)) flip(s, 0);
    },
    tap(s, x, y) {
      const g = square(s),
        i = g.hit(x, y);
      if (i < 0) return false;
      flip(s, i);
      fx(s, x, y, mint, 'rotate');
      if (s.cells.every(Boolean)) win(s);
    },
    draw(s) {
      const g = square(s);
      s.goal = '亮灯 ' + s.cells.filter(Boolean).length + ' / ' + s.cells.length;
      base(s, ['十字花', '斜角花', '八瓣花'][s.mode], '轻点花心　·　点亮所有萤火');
      g.each((i, x, y) => {
        const on = s.cells[i],
          r = g.u * 0.32;
        pad(x, y, g.u, on ? '#176468' : '#172b4d');
        if (on) glow(x, y, g.u * 0.6, '#87f7ae75');
        for (const j of influence(s, i))
          if (j !== i) {
            const [a, b] = g.at(j);
            transform(x, y, Math.atan2(b - y, a - x), 1, () =>
              E(r * 0.88, 0, r * 0.38, r * 0.17, on ? mint : '#6885ac'),
            );
          }
        bead(x, y, r * 0.58, on ? gold : '#5d76a8');
        if (on) star(x, y, r * 0.3, white);
      });
    },
  });
  function water(s) {
    const g = square(s),
      wet = [0];
    for (const i of wet)
      for (let d = 0; d < 4; d++) {
        const j = g.next(i, d);
        if (j >= 0 && (s.cells[i] >> d) & 1 && (s.cells[j] >> (d ^ 2)) & 1 && !wet.includes(j)) wet.push(j);
      }
    return wet;
  }
  const turn = (n) => ((n << 1) & 15) | (n >> 3);
  add('pipes', {
    guide: '转动弯管和三通，从左上角泵站给整张管网供水。封口也要接上。',
    hint: (s) => '沿水流检查未连接的管口，先从边角和三个出口的管件入手。',
    init(s) {
      s.n = 3 + Math.floor((s.l - 1) / 2);
      const g = square(s);
      s.cells = range(s.n ** 2, () => 0);
      const joined = [0];
      while (joined.length < s.cells.length) {
        const i = pick(s, joined),
          d = rand(s, 4),
          j = g.next(i, d);
        if (j < 0 || joined.includes(j)) continue;
        s.cells[i] |= 1 << d;
        s.cells[j] |= 1 << (d ^ 2);
        joined.push(j);
      }
      s.solution = s.cells.slice();
      s.cells = s.cells.map((a) => {
        for (let n = rand(s, 4); n; n--) a = turn(a);
        return a;
      });
      if (water(s).length === s.cells.length) s.cells[0] = turn(s.cells[0]);
    },
    tap(s, x, y) {
      const i = square(s).hit(x, y);
      if (i < 0) return false;
      s.cells[i] = turn(s.cells[i]);
      fx(s, x, y, blue, 'rotate');
      if (water(s).length === s.cells.length) win(s);
    },
    draw(s) {
      const g = square(s),
        wet = water(s);
      s.goal = '供水 ' + wet.length + ' / ' + s.cells.length;
      base(s, '深海泵站', '左上角为水源　·　顺时针转动');
      g.each((i, x, y) => {
        pad(x, y, g.u);
        const col = wet.includes(i) ? mint : '#8194b3';
        for (const [d, [a, b]] of dirs.entries())
          if ((s.cells[i] >> d) & 1) {
            for (const [w, c] of [
              [0.31, '#102743'],
              [0.24, col],
              [0.06, '#ffffff65'],
            ])
              L(x, y, x + (a * g.u) / 2, y + (b * g.u) / 2, c, g.u * w);
          }
        bead(x, y, g.u * 0.153, i ? col : gold);
        if (!i) star(x, y, g.u * 0.1, white);
      });
    },
  });
  const tracks = [
    [4, 0, [[2, 3]], 3],
    [
      4,
      3,
      [
        [1, 0],
        [3, 2],
      ],
      2,
    ],
    [
      5,
      1,
      [
        [1, 4],
        [3, 0],
      ],
      0,
    ],
    [
      5,
      4,
      [
        [0, 0],
        [2, 3],
        [4, 1],
      ],
      1,
    ],
    [
      6,
      2,
      [
        [1, 5],
        [3, 1],
        [4, 4],
      ],
      4,
    ],
    [
      6,
      5,
      [
        [0, 1],
        [1, 4],
        [3, 0],
        [5, 2],
      ],
      2,
    ],
    [
      7,
      3,
      [
        [0, 6],
        [2, 0],
        [3, 5],
        [5, 1],
      ],
      1,
    ],
    [
      7,
      6,
      [
        [0, 0],
        [2, 4],
        [3, 1],
        [5, 5],
        [6, 2],
      ],
      2,
    ],
  ];
  function beam(s) {
    const g = square(s),
      u = g.u,
      at = (i) => g.at(i);
    let i = s.start * s.n,
      d = 0;
    const pts = [[at(i)[0] - u * 0.72, at(i)[1]]],
      used = new Set();
    while (i >= 0 && !used.has(i * 4 + d)) {
      used.add(i * 4 + d);
      const [x, y] = at(i);
      pts.push([x, y]);
      if (s.mirrors[i] !== undefined) d ^= s.mirrors[i] ? 1 : 3;
      const j = g.next(i, d);
      if (j < 0) {
        pts.push([x + dirs[d][0] * u * 0.7, y + dirs[d][1] * u * 0.7]);
        return { pts, ok: d === 0 && i === s.end * s.n + s.n - 1 };
      }
      i = j;
    }
    return { pts, ok: false };
  }
  add('mirrorlight', {
    guide: '轻点银镜改变反射方向。将金色光束送进右侧的星星灯塔。',
    hint(s) {
      const i = Object.keys(s.solution).find((i) => s.solution[i] !== s.mirrors[i]);
      return '检查' + name(square(s), +i) + '的银镜。光线碰到斜面后会转弯。';
    },
    init(s) {
      let [n, row, path, end] = tracks[s.l - 1];
      Object.assign(s, { n, start: row, end, mirrors: {} });
      for (const [x, to] of path) {
        s.mirrors[row * n + x] = s.mirrors[to * n + x] = Number(to > row);
        row = to;
      }
      s.solution = { ...s.mirrors };
      Object.keys(s.mirrors).forEach((i, k) => {
        if (!k || rand(s) < 0.72) s.mirrors[i] ^= 1;
      });
    },
    tap(s, x, y) {
      let i = square(s).hit(x, y);
      if (!(i in s.mirrors)) return false;
      s.mirrors[i] ^= 1;
      fx(s, x, y, mint, 'rotate');
      if (beam(s).ok) win(s);
    },
    draw(s) {
      let g = square(s),
        { pts } = beam(s);
      s.goal = '让光束抵达星星';
      base(s, '极光中继站', Object.keys(s.mirrors).length + ' 面镜子　·　已转动 ' + s.moves + ' 次');
      g.each((i, x, y) => pad(x, y, g.u, i in s.mirrors ? '#35547a' : '#152b4a99'));
      for (let i = 1; i < pts.length; i++) {
        L(...pts[i - 1], ...pts[i], '#ffb72847', 20);
        L(...pts[i - 1], ...pts[i], gold, 6);
        L(...pts[i - 1], ...pts[i], white, 2);
      }
      const u = g.u * 0.31;
      for (const i in s.mirrors) {
        const [x, y] = g.at(+i),
          d = s.mirrors[i] ? 1 : -1;
        L(x - u, y - d * u, x + u, y + d * u, ink, 20);
        L(x - u, y - d * u, x + u, y + d * u, blue, 14);
        L(x - u, y - d * u - 3, x + u, y + d * u - 3, white, 5);
      }
      bead(...pts[0], 17, gold);
      star(680, g.at(s.end * s.n)[1], 25, gold);
    },
  });
  function nodeAt(s, x, y) {
    return s.points.findIndex(([a, b]) => dist(x, y, a, b) < 36);
  }
  function edgeIndex(s, a, b) {
    return s.edges.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a));
  }
  function visit(s, i) {
    if (i < 0 || s.path.at(-1) === i) return false;
    if (s.path.length) {
      let k = edgeIndex(s, s.path.at(-1), i);
      if (k < 0 || s.used.includes(k)) return false;
      s.used.push(k);
    }
    s.path.push(i);
    fx(s, ...s.points[i], blue, 'collect');
    if (s.used.length === s.edges.length) win(s);
    else if (!s.edges.some(([a, b], k) => (a === i || b === i) && !s.used.includes(k)))
      note(s, '这条路走尽了，撤销一步试试');
  }
  add('starpath', {
    guide: '点选或拖动相邻星星，所有线都要经过，不能重复走线。可多次经过同一颗星。',
    tip: '先数每颗星连着几条线。遇到两颗连线数为奇数的星，就从其中一颗开始。',
    init(s) {
      const n = 3 + s.l;
      s.points = range(n, (i) => [
        360 + 251 * Math.cos((tau * i) / n - 1.57),
        360 + 251 * Math.sin((tau * i) / n - 1.57),
      ]);
      s.edges = range(n, (i) => [i, (i + 1) % n]);
      s.path = [];
      s.used = [];
      if (s.l % 2 === 0) s.edges.pop();
      if (s.l >= 3) {
        s.points.push([360, 360]);
        for (let i = 1; i < n - 1; i += 2) {
          s.edges.push([i, n], [n, i + 1]);
          s.edges.splice(edgeIndex(s, i, i + 1), 1);
        }
      }
      if (s.l >= 5) {
        s.points.push([416, 224]);
        s.edges.push([0, n + 1], [n + 1, n], [n, 0]);
      }
    },
    tap(s, x, y) {
      return visit(s, nodeAt(s, x, y));
    },
    move(s, x, y) {
      return visit(s, nodeAt(s, x, y));
    },
    draw(s) {
      s.goal = '已连接 ' + s.used.length + ' / ' + s.edges.length + ' 段';
      base(s, '星轨航图', '沿星轨移动　·　每条线只走一次');
      s.edges.forEach(([a, b], i) => {
        const done = s.used.includes(i);
        L(...s.points[a], ...s.points[b], done ? '#58e4ff50' : '#182942', 17);
        L(...s.points[a], ...s.points[b], done ? mint : '#8991cb', done ? 6 : 4);
      });
      s.points.forEach(([x, y], i) => {
        const here = i === s.path.at(-1);
        if (here) glow(x, y, 83, '#ffe888aa');
        bead(x, y, here ? 32 : 25, here ? gold : s.path.includes(i) ? mint : '#7975cf');
        star(x, y, 17, white);
      });
    },
  });

  const numberMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
  const numberFeedback=new WeakMap();
  add('sudoku', {
    guide: '点空格，再点下方数字。同一行、列和粗框内的数字不能重复。金色格是下一处空位。',
    hint(s) {
      let next = Sudoku.next(s.cells, s.n);
      if(next)numberFeedback.set(s,{...next,kind:'hint',start:s.t});
      return next
        ? name(square(s), next.index) + ' 可以用' + next.kind + '推理填入 ' + next.value + '。'
        : '找一找还差一个数的行。';
    },
    init(s) {
      const n = (s.n = s.l <= 3 ? 4 : s.l <= 6 ? 6 : 8),
        w = n / 2;
      const symbols = shuffle(
        s,
        range(n, (i) => i + 1),
      );
      s.solution = range(
        n * n,
        (i) => symbols[((Math.floor(i / n) % 2) * w + Math.floor(i / (2 * n)) + (i % n)) % n],
      );
      s.cells = s.solution.slice();
      let holes = [6, 8, 10, 14, 18, 22, 30, 37][s.l - 1];
      for (let i of shuffle(s, range(n * n))) {
        let temp = s.cells[i];
        s.cells[i] = 0;
        if (!Sudoku.logical(s.cells, n)) s.cells[i] = temp;
        else if (!--holes) break;
      }
      s.selected = s.cells.indexOf(0);
    },
    tap(s, x, y) {
      const g = grid(s.n, s.n, 540 / s.n, 306),
        i = g.hit(x, y);
      if (i >= 0 && !s.cells[i]) {
        numberFeedback.delete(s);
        s.selected = i;
      }
      else if (y > 596) {
        const v = grid(s.n, 1, Math.min(90, 640 / s.n), 647).hit(x, y) + 1;
        if (!v) return false;
        const hint=numberFeedback.get(s);
        if(hint?.kind==='hint')s.selected=hint.index;
        if (v !== s.solution[s.selected]) {
          numberFeedback.set(s,{kind:'wrong',index:s.selected,value:v,start:s.t});
          note(s, '再看看这一行和这一列');
          return false;
        }
        numberFeedback.set(s,{kind:'placed',index:s.selected,value:v,start:s.t});
        s.cells[s.selected] = v;
        fx(s, ...g.at(s.selected));
        s.selected = s.cells.indexOf(0);
        if (s.selected < 0) win(s);
      } else return false;
    },
    moving:s=>!numberMotion.matches&&s.t-(numberFeedback.get(s)?.start??-1)<.3,
    draw(s) {
      const g = grid(s.n, s.n, 540 / s.n, 306),
        u = g.u;
      const pose=numberFeedback.get(s),age=s.t-(pose?.start??-1);
      const hint=pose?.kind==='hint',selected=hint?pose.index:s.selected;
      const peers=selected<0?[]:Sudoku.peers(selected,s.n);
      const allowed=selected<0?[]:Sudoku.candidates(s.cells,selected,s.n);
      const wrong=pose?.kind==='wrong'&&age<.88;
      const t=numberMotion.matches?1:clamp(age/.238,0,1);
      s.goal = '还差 ' + s.cells.filter((v) => !v).length + ' 个数字';
      B(82, 28, 556, 556, 20, '#101f39');
      g.each((i, x, y) => {
        const dx = (i % s.n) % (s.n / 2),
          dy = Math.floor(i / s.n) % 2;
        const active = i === selected,related=peers.includes(i);
        const conflict=wrong&&(active||related&&pose.value===s.cells[i]);
        B(
          x - u * 0.48 + (dx === 0 ? 3 : 0),
          y - u * 0.48 + (dy ? 0 : 3),
          u * 0.94 - 2,
          u * 0.94 - 2,
          8,
          conflict?'#ffafa1':active?gold:s.cells[i]?related?'#beebe5':'#d8eaf5':related?'#42699a':'#385277',
        );
        const bounce=i===pose?.index&&pose.kind==='placed'?Math.sin(t*Math.PI*2)*(1-t):0;
        const shake=conflict?Math.sin(t*4*Math.PI)*(1-t)*6:0;
        const label=s.cells[i]||(active?(hint?pose.value:wrong?'!':'?'):'');
        T(label,x+shake,y-7*bounce,Math.min(52,u*.58)*(1+.19*bounce),active&&hint?'#90520a':ink);
      });
      grid(s.n, 1, Math.min(90, 640 / s.n), 647).each((i, x, y) => {
        const match=pose?.value===i+1;
        const color=match&&hint?gold:match&&wrong?coral:allowed.includes(i+1)?mint:'#a6b9ce';
        tile(x,y,Math.min(78,596/s.n),68,color,i+1,35);
      });
    },
  });
  const memoryGrid = (s) => grid(s.w, s.h, Math.min(148, 620 / s.w, 543 / s.h));
  add('memory', {
    guide: '按图案找朋友。前几关配对相同的小动物，后几关要把算式和正确的答案配成对。',
    tip: '先记住四个角，尽量每次翻一张新牌和一张熟悉的牌。',
    init(s) {
      [s.w, s.h] = [
        [3, 2],
        [4, 2],
        [4, 3],
        [4, 4],
        [4, 3],
        [4, 4],
        [5, 4],
        [6, 4],
      ][s.l - 1];
      s.cards = shuffle(s, range(s.w * s.h));
      s.up = [];
      s.done = [];
      s.wait = 0;
    },
    tap(s, x, y) {
      const g = memoryGrid(s),
        i = g.hit(x, y),
        n = s.cards.length / 2;
      if (i < 0 || s.wait || s.up.includes(i) || s.done.includes(i)) return false;
      s.up.push(i);
      if (s.up.length === 2) {
        if (s.cards[s.up[0]] % n === s.cards[i] % n) {
          s.done.push(...s.up);
          s.up = [];
          fx(s, x, y, mint);
          if (s.done.length === n * 2) win(s);
        } else s.wait = 0.89;
      }
    },
    moving: (s) => s.wait > 0,
    step(s, d) {
      if (s.wait > 0 && (s.wait -= d) <= 0) {
        s.wait = 0;
        s.up = [];
      }
    },
    draw(s) {
      const g = memoryGrid(s),
        n = s.cards.length / 2;
      s.goal = '配对 ' + s.done.length / 2 + ' / ' + n;
      base(s, s.l > 4 ? '算式找答案' : '寻找双胞胎', '已翻开 ' + s.moves + ' 次');
      g.each((i, x, y) => {
        const done = s.done.includes(i),
          open = done || s.up.includes(i),
          v = s.cards[i] % n;
        tile(x, y, g.u * 0.87, g.u * 0.9, done ? '#76d6be' : open ? white : '#5552a2');
        if (!open) {
          O(x, y, g.u * 0.26, null, '#928edf', 3);
          star(x, y, g.u * 0.2, '#cebdff');
        } else if (s.l < 5) pet(x, y, g.u * 0.32, colors[v % 8], v);
        else {
          const a = 2 + (v % (s.l - 1)),
            total = s.l + v + 3;
          T(s.cards[i] < n ? a + '+' + (total - a) : total, x, y, 32, ink, g.u * 0.8);
        }
      });
    },
  });
  const routeMaps = [
    ['S..#', '##*.', '###E'],
    ['S#..E', '.#.##', '..*..'],
    ['S.#.*', '..#.#', '#...#', '..#E#'],
    ['S..#E', '##.#.', '*...*', '..##.'],
    ['S..*#.', '.#.#..', '.#.#.#', '*#...E', '...###'],
    ['E..#..', '##.#*.', '...##.', '.#...S', '*..##.'],
    ['S..#..*', '.##..#.', '*...##.', '##.##..', '...*..E'],
    ['...#..*', '.#.#.#.', '*#...#.', '##.#.#.', 'S..#*#E', '...#...'],
  ];
  const board = (s) => grid(s.w, s.h, Math.min(600 / s.w, 505 / s.h, 135));
  function map(s, rows) {
    s.cells = rows.join('').split('');
    s.w = rows[0].length;
    s.h = rows.length;
  }
  add('robot', {
    guide: '用箭头编排路线，点执行让机器人依次移动。拿齐电池后停在舱门。点退格可以修改最后一步。',
    buttons: [...arrows, ['B', '退格'], ['A', '执行']],
    hint: (s) =>
      '电池在 ' +
      s.cells
        .map((v, i) => (v === '*' ? name(board(s), i) : ''))
        .filter(Boolean)
        .join('、') +
      '。经过同一格多次也可以。',
    init(s) {
      map(s, routeMaps[s.l - 1]);
      s.code = [];
      s.p = s.cells.indexOf('S');
      s.got = [];
      s.run = false;
    },
    key(s, k) {
      if (s.run) return false;
      if (k === 'B') s.code.pop();
      else if (k === 'A' && s.code.length) {
        s.got = [];
        s.p = s.cells.indexOf('S');
        s.run = true;
        s.next = 0;
        s.i = 0;
      } else if (dir(k) >= 0 && s.code.length < 48) s.code.push(dir(k));
      else return false;
    },
    moving: (s) => s.run,
    step(s, d) {
      if (!s.run || (s.next -= d) > 0) return;
      s.next = 0.22;
      const i = board(s).next(s.p, s.code[s.i++]);
      if (i < 0 || s.cells[i] === '#') {
        s.run = false;
        note(s, '第 ' + s.i + ' 步遇到岩石');
        return;
      }
      s.p = i;
      if (s.cells[i] === '*' && !s.got.includes(i)) {
        s.got.push(i);
        fx(s, ...board(s).at(i));
      }
      if (s.i === s.code.length) {
        s.run = false;
        if (s.cells[i] === 'E' && s.got.length === s.cells.filter((v) => v === '*').length) win(s);
        else note(s, '修改队列，收集电池再到舱门');
      }
    },
    draw(s) {
      const g = board(s);
      s.goal = '指令 ' + s.code.length + ' / 48　·　电池 ' + s.got.length;
      base(s, '月面指令');
      g.each((i, x, y) => {
        const a = s.cells[i],
          u = g.u;
        pad(x, y, u, a === '#' ? '#111930' : '#354d71');
        if (a === '#') T('◆', x, y, u * 0.62, '#61728d');
        if (a === '*' && !s.got.includes(i)) star(x, y, u * 0.29, gold);
        if (a === 'E') tile(x, y, u * 0.7, u * 0.7, mint, '终');
        if (a === 'S') T('起', x, y, 28, white);
        if (i === s.p && !Voyage.toy?.('robot', x, y, u * .43, blue)) {
          tile(x, y, u * 0.65, u * 0.52, blue);
          B(x - u * 0.24, y - u * 0.16, u * 0.48, u * 0.26, 9, ink);
          for (let d of [-1, 1]) O(x + d * u * 0.12, y - u * 0.03, 5, mint);
        }
      });
      for (let i = 0; i < 2; i++)
        T(
          s.code
            .slice(i * 24, (i + 1) * 24)
            .map((j) => '→↓←↑'[j])
            .join(''),
          360,
          636 + i * 36,
          31,
          mint,
          650,
        );
    },
  });
  // A gap is safe only if both supports can carry its span. Generated from a valid pier plan.
  add('bridge', {
    guide: '在虚线桩位点按架设桥墩。每一跨的长度不能超过本关上限，深水区不能施工。完成后点试车。',
    buttons: [['A', '试车']],
    tip: '数一数相邻桥墩之间的小段，先处理跨不过去的深水区。',
    init(s) {
      s.span = 2 + (s.l % 2);
      s.budget = 2 + Math.floor((s.l - 1) / 2);
      s.n = s.span * (s.budget + 1) - 1;
      s.piers = [0, s.n];
      s.closed = [];
      for (let i = 2; i < s.n; i++) if (i % s.span && rand(s) < 0.52) s.closed.push(i);
      s.car = 0;
    },
    tap(s, x, y) {
      if (s.car || y < 220 || y > 543) return false;
      const i = Math.round(((x - 42) * s.n) / 636);
      if (i <= 0 || i >= s.n || s.closed.includes(i)) return false;
      if (s.piers.includes(i)) s.piers.splice(s.piers.indexOf(i), 1);
      else if (s.piers.length < s.budget + 2) s.piers.push(i);
      else {
        note(s, '桥墩已用完，点旧桥墩收回');
        return false;
      }
    },
    key(s, k) {
      if (k !== 'A' || s.car) return false;
      const a = s.piers.slice().sort((a, b) => a - b);
      let i = a.findIndex((v, i) => i && v - a[i - 1] > s.span);
      if (i >= 0) {
        note(s, '第 ' + a[i - 1] + ' 到 ' + a[i] + ' 号桩之间太长');
        return false;
      }
      s.car = 0.001;
    },
    moving: (s) => s.car > 0,
    step(s, d) {
      if (s.car && (s.car += d * 0.57) >= 1) win(s);
    },
    draw(s) {
      base(s, '每跨最多 ' + s.span + ' 段', '浅色虚线可施工　·　红叉是深水');
      s.goal = '剩余桥墩 ' + (s.budget + 2 - s.piers.length) + ' / ' + s.budget;
      B(20, 492, 680, 126, 18, grad(492, 126, '#32b5d9', '#235087'));
      for (let i = 0; i < 46; i++)
        L(
          33 + ((i * 128) % 609),
          509 + (i % 7) * 14,
          58 + ((i * 128) % 609),
          509 + (i % 7) * 14,
          '#b8f6ff6a',
          4,
        );
      const u = 636 / s.n;
      for (let i = 0; i <= s.n; i++) {
        const x = 42 + u * i;
        if (s.piers.includes(i)) {
          tile(x, 415, 31, 198, '#ffce83');
          tile(x, 491, 42, 30, '#d49767');
        } else if (s.closed.includes(i)) T('×', x, 443, 36, coral);
        else for (let y = 363; y < 488; y += 22) O(x, y, 5, '#dcfbff88');
        if (i < s.n) tile(x + u * 0.5, 309, u - 2, 31, '#ffd488');
        T(i, x, 354, 18, white);
        O(x, 309, 5, ink);
      }
      const x = 57 + 605 * s.car;
      if (Voyage.toy?.('car', x, 272, 49, coral)) return;
      tile(x, 270, 86, 30, coral);
      tile(x, 246, 48, 29, blue);
      for (let d of [-1, 1]) bead(x + d * 26, 284, 11, ink);
    },
  });

  function taps(s, x, y) {
    const g = board(s),
      i = g.hit(x, y);
    if (i < 0) return false;
    const d = dirs.findIndex((_, k) => g.next(s.p, k) === i);
    return d < 0 ? false : rules[s.id].key(s, 'RDLU'[d]);
  }
  function ground(s) {
    const g = board(s);
    g.each((i, x, y) => {
      pad(x, y, g.u, s.cells[i] === '#' ? '#15283c' : '#4ba18f');
      if (s.cells[i] === '#') {
        if (Voyage.toy?.('rock', x, y, g.u * .46, '#54728e')) return;
        tile(x, y, g.u * 0.9, g.u * 0.83, '#445c73');
        L(x - 12, y - 7, x + 5, y - 11, '#768b94', 4);
      }
    });
    return g;
  }
  const warehouses = [
    ['......', '.S.B.X', '......', '......'],
    ['..X...', '..B...', '..#...', '..S...', '......'],
    ['..X..', '...#.', '..B..', '.S..X', '...B.', '.....'],
    ['......', '.XS#..', '..B...', '...B..', '.X....', '......'],
    ['..#...', '.B.X..', '..S.#.', '..B.X.', '.X.B..', '......'],
    ['.X..X.', '..B...', '.#.B..', '..S#..', '..B.X.', '......'],
    ['...#...', '.XB..X.', '...B.#.', '.#.S...', '..B.B..', '.X..X..', '.......'],
    ['...#...', '.X...X.', '..B.B..', '.#.S.#.', '..B.B..', '.X...X.', '...#...'],
  ];
  add('boxtrail', {
    guide: '滑动、点箭头或相邻格移动，把所有蜂蜜箱推上花朵。一次只能推一箱，卡住了可以撤销。',
    buttons: arrows,
    tip: '先检查箱子背后有没有站立的位置，别把未归位的箱子推到角落。',
    init(s) {
      map(s, warehouses[s.l - 1]);
      s.p = s.cells.indexOf('S');
      s.boxes = range(s.cells.length).filter((i) => s.cells[i] === 'B');
    },
    swipe: true,
    tap: taps,
    key(s, k) {
      const d = dir(k);
      if (d < 0) return false;
      const g = board(s),
        i = g.next(s.p, d);
      if (i < 0 || s.cells[i] === '#') return false;
      if (s.boxes.includes(i)) {
        const j = g.next(i, d);
        if (j < 0 || s.cells[j] === '#' || s.boxes.includes(j)) return false;
        s.boxes[s.boxes.indexOf(i)] = j;
        if (s.cells[j] === 'X') fx(s, ...g.at(j));
      }
      s.p = i;
      if (s.boxes.every((b) => s.cells[b] === 'X')) win(s);
    },
    draw(s) {
      s.goal = '归位 ' + s.boxes.filter((b) => s.cells[b] === 'X').length + ' / ' + s.boxes.length;
      base(s, '蜂蜜搬运站', '已走 ' + s.moves + ' 步');
      const g = ground(s);
      g.each((i, x, y) => {
        if (s.cells[i] === 'X') {
          for (let k = 0; k < 6; k++)
            O(
              x + Math.sin((k * tau) / 6) * g.u * 0.22,
              y + Math.cos((k * tau) / 6) * g.u * 0.22,
              g.u * 0.105,
              white,
            );
          O(x, y, g.u * 0.14, gold);
        }
        if (s.boxes.includes(i) && Voyage.toy?.('crate', x, y, g.u * .42, s.cells[i] === 'X' ? mint : gold))
          T(s.cells[i] === 'X' ? '✓' : '蜜', x, y - 4, g.u * .29, ink);
        else if (s.boxes.includes(i))
          tile(
            x,
            y,
            g.u * 0.78,
            g.u * 0.75,
            s.cells[i] === 'X' ? mint : gold,
            s.cells[i] === 'X' ? '✓' : '蜜',
            g.u * 0.35,
          );
        if (s.p === i) pet(x, y, g.u * 0.35, '#f6b275');
      });
    },
  });
  // Two mirrored walkers, with independently blocking terrain.
  function twins(s, p, q, d) {
    const g = board(s),
      move = (a, j) => {
        const b = g.next(a, j);
        return b < 0 || s.cells[b] === '#' ? a : b;
      };
    return [move(p, d), move(q, d % 2 ? d : d ^ 2)];
  }
  add('twinhike', {
    buttons: arrows,
    guide: '滑动或点箭头移动左兔，右边的兔子左右相反。利用石头让一只停下，分别踩到同色圆环。',
    hint(s) {
      return (
        '石头可以用来调整间距。开局试试 ' +
        s.route
          .slice(0, 4)
          .map((d) => '→↓←↑'[d])
          .join('') +
        '。'
      );
    },
    init(s) {
      const n = 4 + Math.floor((s.l - 1) / 2);
      for (let attempt = 0; attempt < 200; attempt++) {
        s.w = n * 2 + 1;
        s.h = n + 1;
        s.cells = range(s.w * s.h, (i) => (i % s.w === n || rand(s) < 0.21 ? '#' : '.'));
        s.p = (s.h - 1) * s.w;
        s.q = s.cells.length - 1;
        s.cells[s.p] = s.cells[s.q] = '.';
        const queue = [[s.p, s.q, []]],
          seen = new Set();
        for (let a = 0; a < queue.length; a++) {
          let [p, q, path] = queue[a];
          if (path.length >= 4 + s.l && p !== s.p && q !== s.q && p % s.w !== s.w - 1 - (q % s.w)) {
            s.a = p;
            s.b = q;
            s.route = path;
            return;
          }
          for (let d = 0; d < 4; d++) {
            const [x, y] = twins(s, p, q, d),
              k = x * 1000 + y;
            if (seen.has(k)) continue;
            seen.add(k);
            queue.push([x, y, [...path, d]]);
          }
        }
      }
      throw Error('twins');
    },
    swipe: true,
    tap: taps,
    key(s, k) {
      if (dir(k) < 0) return false;
      const g = board(s);
      const [p,q] = twins(s,s.p,s.q,dir(k));
      if(p!==s.p) Voyage.depart?.(s,'gold',g.at(s.p));
      if(q!==s.q) Voyage.depart?.(s,'pink',g.at(s.q));
      s.p=p;
      s.q=q;
      if (s.p === s.a && s.q === s.b) win(s);
    },
    draw(s) {
      s.goal = '两只小兔同时到家';
      base(s, '左侧跟随　·　右侧镜像', '移动 ' + s.moves + ' 次');
      const g = ground(s);
      O(...g.at(s.a), g.u * 0.37, null, gold, 6);
      O(...g.at(s.b), g.u * 0.37, null, pink, 6);
      Voyage.place(s,'gold',...g.at(s.p),(x,y)=>pet(x,y,g.u*.35,gold,2));
      Voyage.place(s,'pink',...g.at(s.q),(x,y)=>pet(x,y,g.u*.35,pink,2));
    },
  });
  const frogGrid = (s) => grid(6, 6, 88);
  function jumps(s) {
    const g = frogGrid(s),
      a = [];
    for (let i of s.frogs)
      for (let d = 0; d < 4; d++) {
        const j = g.next(i, d),
          k = j < 0 ? -1 : g.next(j, d);
        if (k >= 0 && s.frogs.includes(j) && !s.frogs.includes(k)) a.push([i, j, k]);
      }
    return a;
  }
  add('leapfrog', {
    drop: s => s.focus >= 0 && ((x, y) => !s.frogs.includes(frogGrid(s).hit(x, y))),
    guide: '拖青蛙到发光的荷叶，也可以分两次点。只能横竖跳过一只青蛙，被跳过的离开，最后留一只。',
    hint(s) {
      const a = jumps(s)[0];
      return a
        ? '可以从' + name(frogGrid(s), a[0]) + '跳到' + name(frogGrid(s), a[2]) + '。'
        : '没有可跳的路线，请撤销。';
    },
    init(s) {
      const g = frogGrid(s);
      do {
        s.frogs = [pick(s, [14, 15, 20, 21])];
        s.plan = [];
        s.focus = -1;
        for (let n = 0; n < s.l + 3; n++) {
          const moves = [];
          for (const i of s.frogs)
            for (let d = 0; d < 4; d++) {
              const j = g.next(i, d),
                k = j < 0 ? -1 : g.next(j, d);
              if (k >= 0 && !s.frogs.includes(j) && !s.frogs.includes(k)) moves.push([i, j, k]);
            }
          if (!moves.length) break;
          const [i, j, k] = pick(s, moves);
          s.frogs.splice(s.frogs.indexOf(i), 1, j, k);
          s.plan.unshift([k, i]);
        }
      } while (s.plan.length < s.l + 3);
    },
    tap(s, x, y) {
      const i = frogGrid(s).hit(x, y);
      if (s.frogs.includes(i)) {
        s.focus = i;
        return;
      }
      let a = jumps(s).find((a) => a[0] === s.focus && a[2] === i);
      if (!a) return false;
      Voyage.depart?.(s,i,frogGrid(s).at(a[0]),63,.29);
      s.frogs = s.frogs.filter((n) => n !== a[0] && n !== a[1]).concat(i);
      s.focus = -1;
      fx(s, x, y, mint);
      if (s.frogs.length === 1) win(s);
      else if (!jumps(s).length) note(s, '无路可跳，试试撤销');
    },
    draw(s) {
      base(s, '荷叶跳跳', '选青蛙，再选亮起的荷叶');
      s.goal = '还剩 ' + s.frogs.length + ' 只青蛙';
      const moves = jumps(s);
      frogGrid(s).each((i, x, y) => {
        const hot = moves.some((a) => a[0] === s.focus && a[2] === i);
        E(x, y + 6, 39, 31, '#133b57');
        E(x, y, 39, 31, hot ? gold : '#237667', s.focus === i ? gold : '#549b83', 3);
        if (s.frogs.includes(i)) Voyage.place(s,i,x,y,(a,b)=>pet(a,b-4,30,mint,4));
        else if (hot) star(x, y, 14, white);
      });
    },
  });
  const sortGrid = (s) =>
    grid(Math.ceil(s.cups.length / 2), 2, Math.min(135, 633 / Math.ceil(s.cups.length / 2)), 360);
  function bottle(s, i) {
    const g = sortGrid(s),
      [x, y] = g.at(i);
    return [x, i < g.w ? 211 : 495];
  }
  function sorted(a) {
    return !a.length || (a.length === 4 && a.every((x) => x === a[0]));
  }
  add('colorsort', {
    drop: s => s.focus >= 0 && ((x, y) => {
      const [a, b] = bottle(s, s.focus);
      return Math.abs(x - a) >= 56 || Math.abs(y - b) >= 113;
    }),
    guide: '拖到空瓶或顶层同色瓶，也可以依次点两瓶。每次倒出连续的同色果汁，直到每瓶只剩一种颜色。',
    tip: '优先把顶部同色液体合在一起，留一个空瓶周转。每瓶最多装四层。',
    init(s) {
      s.focus = -1;
      const n = 3 + Math.floor(s.l / 2);
      s.cups = range(n, (i) => range(4, () => i)).concat([[], []]);
      s.plan = [];
      // Reverse only pours whose source retains its colour, so every shuffle has a legal way back.
      for (let k = 0; k < s.l * 3 + 6; k++) {
        let a = [];
        s.cups.forEach((p, i) => {
          if (!p.length) return;
          let run = 1;
          while (p.at(-run - 1) === p.at(-1)) run++;
          s.cups.forEach((q, j) => {
            if (p.at(-1) === q.at(-1) || q.length === 4) return;
            for (let r = 1; r <= Math.min(4 - q.length, run); r++)
              if ((r < run || r === p.length) && !(r === p.length && q.length === 0)) a.push([i, j, r]);
          });
        });
        if (!a.length) break;
        const [i, j, r] = pick(s, a);
        s.cups[j].push(...s.cups[i].splice(-r));
        s.plan.unshift([j, i]);
      }
    },
    tap(s, x, y) {
      const i = s.cups.findIndex((_, i) => {
        const [u, v] = bottle(s, i);
        return Math.abs(x - u) < 56 && Math.abs(y - v) < 113;
      });
      if (i < 0) return false;
      const b = s.cups[i],
        a = s.cups[s.focus];
      if (!a || s.focus === i || b.length === 4 || (b.length && a.at(-1) !== b.at(-1))) {
        s.focus = b.length && s.focus !== i ? i : -1;
        return;
      }
      const color = a.at(-1);
      while (a.at(-1) === color && b.length < 4) b.push(a.pop());
      s.focus = -1;
      fx(s, x, y, colors[color], 'drop');
      if (s.cups.every(sorted)) win(s);
    },
    draw(s) {
      s.goal =
        '分好 ' + s.cups.filter((a) => a.length && sorted(a)).length + ' / ' + (s.cups.length - 2) + ' 瓶';
      base(s, '果汁实验室', '不同颜色有不同标记');
      s.cups.forEach((a, i) => {
        const [x, b] = bottle(s, i),
          y = b - (s.focus === i ? 22 : 0),
          u = sortGrid(s).u * 0.63;
        B(
          x - u / 2,
          y - 93,
          u,
          201,
          20,
          '#193556a6',
          i === s.focus ? gold : a.length && sorted(a) ? mint : '#bad9f1',
          4,
        );
        a.forEach((n, k) => {
          tile(x, y + 80 - k * 46, u - 7, 44, colors[n], '●▲◆■♥✦⬟'[n], 20);
        });
        B(x - u * 0.32, y - 74, 6, 153, 3, '#ffffff52');
        B(x - u * 0.58, y - 103, u * 1.16, 15, 7, '#c4e8fd');
      });
    },
  });

  // Sliding blocks. Solve each harbour before offering it, then keep its shortest route for hints.
  function vehicles(s, pos = s.pos) {
    const used = Array(36).fill(-1);
    pos.forEach((p, i) => {
      const [step, len] = s.cars[i];
      for (let t = 0; t < len; t++) used[p + step * t] = i;
    });
    return used;
  }
  function slides(s, p) {
    const a = vehicles(s, p),
      out = [];
    p.forEach((k, i) => {
      const [u, n] = s.cars[i];
      for (const d of [-1, 1])
        for (let j = 1; j < 6; j++) {
          const q = k + u * (d < 0 ? -j : n - 1 + j);
          if (q < 0 || q >= 36 || a[q] !== -1 || (u === 1 && Math.floor(q / 6) !== Math.floor(k / 6))) break;
          out.push([i, k + u * d * j]);
        }
    });
    return out;
  }
  function parking(s) {
    const q = [[s.pos, []]],
      seen = new Set([s.pos.join()]);
    for (let i = 0; i < q.length && i < 950; i++) {
      const [p, path] = q[i];
      if (p[0] === 16) return path;
      for (const m of slides(s, p)) {
        const v = p.slice();
        v[m[0]] = m[1];
        const k = v.join();
        if (!seen.has(k)) {
          seen.add(k);
          q.push([v, path.concat([m])]);
        }
      }
    }
  }
  add('trafficpark', {
    drop: s => s.focus >= 0 && ((x, y) => vehicles(s)[grid(6, 6, 95).hit(x, y)] === -1),
    guide: '拖车到亮格，或点车再点亮格。车辆只能沿自身方向滑动，红车到达右侧出口就能通关。',
    hint(s) {
      const m = parking(s)?.[0];
      return m
        ? '把 ' + (m[0] + 1) + ' 号车移到' + name(grid(6, 6, 90), m[1]) + '。'
        : '试试撤销，把长车挪到边缘。';
    },
    init(s) {
      s.focus = -1;
      for (let tries = 0; tries < 450; tries++) {
        s.pos = [12, 9];
        s.cars = [
          [1, 2],
          [6, 2],
        ];
        for (let j = 0; j < 68 && s.pos.length < 6 + s.l; j++) {
          const q = rand(s, 36),
            u = pick(s, [1, 6]),
            n = pick(s, [2, 2, 3]),
            a = vehicles(s);
          if (u === 1 && ((q % 6) + n > 6 || Math.floor(q / 6) === 2)) continue;
          if (range(n, (k) => a[q + u * k]).every((i) => i === -1)) {
            s.cars.push([u, n]);
            s.pos.push(q);
          }
        }
        s.plan = parking(s);
        if (s.plan && s.plan.length >= Math.max(2, 2 + Math.floor(s.l / 2) - Math.floor(tries / 160))) break;
      }
      if (!s.plan) throw Error('parking');
    },
    tap(s, x, y) {
      const g = grid(6, 6, 95),
        i = g.hit(x, y);
      if (i < 0) return false;
      const a = vehicles(s)[i];
      if (a >= 0) {
        s.focus = a;
        return;
      }
      const j = s.focus;
      if (j < 0) return false;
      const [step, n] = s.cars[j],
        dest = i < s.pos[j] ? i : i - (n - 1) * step;
      if (!slides(s, s.pos).some(([k, v]) => k === j && v === dest)) return false;
      s.pos[j] = dest;
      s.focus = -1;
      fx(s, x, y, blue, 'move');
      if (s.pos[0] === 16) win(s);
    },
    draw(s) {
      s.goal = '红车开到右侧出口';
      base(s, '海湾停车场', '最少 ' + s.plan.length + ' 步可驶出');
      const g = grid(6, 6, 95);
      g.each((i, x, y) => pad(x, y, 95));
      T('➜', 684, g.at(12)[1], 43, gold);
      for (let [k, v] of slides(s, s.pos))
        if (k === s.focus) {
          let i = v < s.pos[k] ? v : v + s.cars[k][0] * (s.cars[k][1] - 1);
          bead(...g.at(i), 15, mint);
        }
      s.pos.forEach((p, i) => {
        const [x, y] = g.at(p),
          [step, n] = s.cars[i],
          len = n * 95 - 12;
        transform(x, y, step === 6 ? tau / 4 : 0, 1, () => {
          const a = (n - 1) * 47.5;
          if (Voyage.toy?.(n === 2 ? 'car' : 'bus', a, 0, len / (n === 2 ? 2 : 2.44), i ? colors[((i - 1) % 5) + 1] : coral)) {
            if (s.focus === i) B(a - len / 2, -40, len, 80, 18, null, white, 5);
            T(i + 1, a, -5, 27, ink);
            return;
          }
          for (let d of [-1, 1])
            for (let j of [-1, 1]) B(a + d * (len / 2 - 33) - 12, j * 40 - 5, 25, 11, 5, ink);
          tile(a, 0, len, 74, i ? colors[((i - 1) % 5) + 1] : coral);
          for (let d of [-1, 1]) B(a + d * (len / 2 - 33) - 14, -28, 28, 56, 8, '#1b4061');
          if (s.focus === i) B(a - len / 2, -37, len, 74, 18, null, white, 5);
          T(i + 1, a, 0, 29, ink);
          for (let d of [-1, 1]) O(a + len / 2 - 6, d * 19, 5, white);
        });
      });
    },
  });
  function wolfPath(s) {
    const g = board(s),
      q = [[s.p]],
      seen = new Set([s.p]);
    for (const path of q) {
      let k = path.at(-1);
      if (k === s.end) return path;
      for (let d = 0; d < 4; d++) {
        let i = g.next(k, d);
        if (i < 0 || seen.has(i) || s.cells[i] === '#' || s.fences.includes(i)) continue;
        seen.add(i);
        q.push(path.concat(i));
      }
    }
  }
  add('sheepguard', {
    guide: '在浅色格放围栏，堵住狼到小羊的所有路线。点围栏可收回，点检查能看见漏网路线。',
    buttons: [['A', '检查路线']],
    hint(s) {
      return '先看从上到下哪一列的树木最多。围栏要放在浅色草地，不能紧贴角色。';
    },
    init(s) {
      s.w = 6 + Math.floor(s.l / 3);
      s.h = 5 + Math.floor(s.l / 3);
      s.p = s.w * Math.floor(s.h / 2);
      s.end = s.p + s.w - 1;
      s.fences = [];
      s.budget = 1 + Math.floor(s.l / 2);
      const gate = 2 + rand(s, s.w - 4),
        open = shuffle(s, range(s.h)).slice(0, s.budget);
      s.solution = open.map((j) => j * s.w + gate);
      do {
        s.cells = range(s.w * s.h, (i) =>
          i % s.w === gate
            ? open.includes(Math.floor(i / s.w))
              ? '.'
              : '#'
            : i === s.p || i === s.end
              ? '.'
              : rand(s) < 0.22
                ? '#'
                : '.',
        );
      } while (!wolfPath(s));
    },
    tap(s, x, y) {
      const g = board(s),
        i = g.hit(x, y);
      if (i < 0 || s.cells[i] === '#' || i % g.w === 0 || i % g.w === g.w - 1) return false;
      s.path = [];
      if (s.fences.includes(i)) s.fences.splice(s.fences.indexOf(i), 1);
      else if (s.fences.length < s.budget) {
        s.fences.push(i);
        Voyage.depart?.(s,i,[g.at(i)[0],g.at(i)[1]-34],-1,.14);
      }
      else {
        note(s, '点一下旧围栏就能收回');
        return false;
      }
      fx(s, x, y, gold, 'drop');
      if (!wolfPath(s)) win(s);
    },
    key(s, k) {
      if (k !== 'A') return false;
      s.path = wolfPath(s);
      if (!s.path) win(s);
      else note(s, '橙线是狼能通过的路');
    },
    draw(s) {
      s.goal = '可用围栏 ' + (s.budget - s.fences.length) + ' / ' + s.budget;
      base(s, '围住林间缺口', '在浅色草地放置木栅栏');
      const g = board(s);
      g.each((i, x, y) => {
        const u = g.u;
        pad(x, y, u, i % g.w === 0 || i % g.w === g.w - 1 ? '#356787' : '#53a586');
        if (s.cells[i] === '#' && !Voyage.toy?.('pine', x, y, u * .47)) {
          P([x - u * 0.37, y + u * 0.29, x, y - u * 0.46, x + u * 0.37, y + u * 0.29], '#125751');
          P([x - u * 0.28, y + u * 0.03, x, y - u * 0.44, x + u * 0.28, y + u * 0.03], mint);
        }
        if (s.fences.includes(i)) Voyage.place(s,i,x,y,(a,b)=>{
          for (let d of [-1, 0, 1]) tile(a + d*u*.24, b, u*.19, u*.69, gold);
          L(a-u*.35,b,a+u*.35,b,'#b96543',7);
          for(const d of [-1,1]) O(a+d*u*.24,b,2.7,white);
        });
      });
      (s.path || []).forEach((i, k) => {
        if (k) L(...g.at(s.path[k - 1]), ...g.at(i), coral, 8);
      });
      pet(...g.at(s.p), g.u * 0.37, '#8b9cb2', 5);
      pet(...g.at(s.end), g.u * 0.36, '#ffd09b', 3);
    },
  });
  function shape(points) {
    const x = Math.min(...points.map((q) => q[0])),
      y = Math.min(...points.map((q) => q[1]));
    return points.map(([i, j]) => [i - x, j - y]);
  }
  function rotate(a) {
    return shape(a.map(([i, j]) => [-j, i]));
  }
  const tray = (s) => grid(s.n, s.n, 442 / s.n, 271);
  add('tangram', {
    drop: (s, x, y) => y > 514 && ((x, y) => y < 514 && s.cells[tray(s).hit(x, y)] === -1),
    guide: '拖拼块进轮廓，或点选、旋转后放下。点击棋盘时对齐拼块的白点。点已放好的拼块可以取回。',
    buttons: [['A', '旋转']],
    tip: '先放面积大的拼块。白点标出第一格，旋转时它也会移动。',
    init(s) {
      const n = (s.n = s.l <= 3 ? 4 : s.l <= 6 ? 5 : 6);
      s.cells = range(n * n, () => -1);
      s.focus = 0;
      s.parts = [];
      const g = tray(s),
        left = shuffle(s, range(n * n));
      while (left.length) {
        const a = [left.pop()];
        while (a.length < 3 + Math.floor(s.l / 3)) {
          const options = a.flatMap((i) => dirs.map((_, d) => g.next(i, d))).filter((i) => left.includes(i));
          if (!options.length) break;
          const k = pick(s, options);
          a.push(k);
          left.splice(left.indexOf(k), 1);
        }
        if (a.length < 2 || s.parts.length >= 8) {
          for (const i of a) s.cells[i] = -2;
          continue;
        }
        let piece = shape(a.map((i) => [i % n, Math.floor(i / n)])),
          r = rand(s, 4);
        for (let j = 0; j < r; j++) piece = rotate(piece);
        s.parts.push({ piece, r, home: a[0] });
      }
    },
    key(s, k) {
      if (k !== 'A' || s.focus < 0) return false;
      const p = s.parts[s.focus];
      p.piece = rotate(p.piece);
      p.r = (p.r + 1) % 4;
    },
    tap(s, x, y) {
      if (y > 514) {
        const i = grid(4, 2, 91, 616).hit(x, y);
        if (i < 0 || !s.parts[i] || s.cells.includes(i)) return false;
        s.focus = i;
        return;
      }
      const g = tray(s),
        i = g.hit(x, y);
      if (i < 0) return false;
      if (s.cells[i] >= 0) {
        s.focus = s.cells[i];
        s.cells = s.cells.map((k) => (k === s.focus ? -1 : k));
        return;
      }
      if (s.focus < 0) return false;
      const a = s.parts[s.focus].piece,
        [ax, ay] = a[0],
        indices = a.map(([dx, dy]) => g.index((i % g.w) + dx - ax, Math.floor(i / g.w) + dy - ay));
      if (indices.some((k) => s.cells[k] !== -1)) {
        note(s, '这里放不下，旋转或换一块试试');
        return false;
      }
      for (const j of indices) s.cells[j] = s.focus;
      fx(s, x, y);
      s.focus = s.parts.findIndex((_, i) => !s.cells.includes(i));
      if (s.focus < 0) win(s);
    },
    draw(s) {
      s.goal =
        '拼好 ' + s.parts.filter((_, i) => s.cells.includes(i)).length + ' / ' + s.parts.length + ' 块';
      const g = tray(s);
      g.each((i, x, y) => {
        const n = s.cells[i];
        if (n === -1) pad(x, y, g.u, '#baf0fa55');
        else if (n >= 0) tile(x, y, g.u * 0.94, g.u * 0.94, colors[n]);
      });
      T('选拼块　·　对准白点放下', 360, 516, 24);
      grid(4, 2, 91, 616).each((i, x, y) => {
        if (!s.parts[i] || s.cells.includes(i)) return;
        pad(x, y, 89, i === s.focus ? '#7363be' : '#182d51');
        const a = s.parts[i].piece,
          w = Math.max(...a.map((p) => p[0])),
          h = Math.max(...a.map((p) => p[1])),
          u = 68 / (1 + Math.max(w, h));
        a.forEach(([dx, dy], k) => {
          const l = x + u * (dx - w / 2),
            b = y + u * (dy - h / 2);
          B(l - u * 0.47, b - u * 0.47, u * 0.94, u * 0.94, 4, colors[i]);
          if (k === 0) O(l, b, u * 0.21, white, ink, 2);
        });
      });
    },
  });
})();
