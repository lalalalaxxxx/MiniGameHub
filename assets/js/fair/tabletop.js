'use strict';
(() => {
  const {
    add,
    score,
    lose,
    grid,
    pick,
    range,
    random,
    mix,
    ink,
    paper,
    red,
    teal,
    blue,
    gold,
    box,
    dot,
    line,
    text,
    local,
    star,
    face,
    pet,
    token,
    tile,
    bar,
    flag,
    flower,
    backdrop,
  } = Arcade;

  const woods = grid(5, 5, 106);
  function moves(s, i) {
    let a = s.board[i];
    return range(4, (d) => woods.next(i, d)).filter((j) => {
      if (j < 0) return false;
      const b = s.board[j];
      return (
        !b ||
        (a * b < 0 &&
          (Math.abs(a * b) === 4 && Math.abs(a + b) === 3 ? Math.abs(a) === 1 : Math.abs(a) >= Math.abs(b)))
      );
    });
  }
  function move(s, i, j) {
    s.board[j] = s.board[i];
    s.board[i] = 0;
    s.sel = -1;
    if ((j === 2 && s.board[j] > 0) || s.board.every((v) => v >= 0)) score(s);
    if ((j === 22 && s.board[j] < 0) || s.board.every((v) => v <= 0)) lose(s, '红队先夺旗了');
  }
  add('den', {
    targets: s => s.sel < 0 ? [] : moves(s, s.sel),
    init(s) {
      s.board = range(25, () => 0);
      s.sel = -1;
      mix(s, [1, 2, 3, 4]).forEach((v, i) => (s.board[[20, 21, 23, 24][i]] = v));
      mix(s, [-1, -2, -3, -4])
        .slice(0, Math.min(4, 2 + Math.floor(s.l / 2)))
        .forEach((v, i) => (s.board[[0, 4, 1, 3][i]] = v));
      s.note = '蓝队向上，去红旗格';
    },
    tap(s, x, y) {
      const i = woods.hit(x, y);
      if (i < 0) return;
      if (s.board[i] > 0) {
        s.sel = i;
        return;
      }
      if (s.sel < 0 || !moves(s, s.sel).includes(i)) return;
      move(s, s.sel, i);
      if (s.phase !== 'play') return;
      const options = [];
      s.board.forEach((v, k) => {
        if (v < 0)
          for (const j of moves(s, k)) {
            const priority =
              (j === 22 ? 100 : 0) +
              s.board[j] * s.l +
              Math.floor(j / 5) * 3 -
              Math.abs((j % 5) - 2) +
              random(s, Math.max(1,9 - s.l));
            options.push({ k, j, priority });
          }
      });
      if (options.length) {
        const { k, j } = options.sort((a, b) => b.priority - a.priority)[0];
        move(s, k, j);
        s.last = j;
      }
      if (s.phase === 'play' && !s.board.some((v, i) => v > 0 && moves(s, i).length)) lose(s, '没有退路啦');
    },
    draw(s) {
      backdrop('dots', 4);
      let open = s.sel < 0 ? [] : moves(s, s.sel);
      woods.each((i, x, y) => {
        tile(
          x,
          y,
          99,
          open.includes(i) ? '#a1e8cd' : i === s.sel ? '#ffe385' : paper,
          i === s.last ? red : null,
        );
        if (i === 2 || i === 22) flag(x, y, 40, i === 2 ? red : blue);
        const v = s.board[i];
        if (!v) return;
        dot(x, y, 42, v > 0 ? blue : red, ink);
        pet(x - 5, y, 30, Math.abs(v));
        dot(x + 25, y + 25, 21, paper, ink);
        text(Math.abs(v), x + 25, y + 25);
      });
    },
  });
  const slot = grid(7, 6, 80);
  function run(a, i, v) {
    let best = 1;
    for (let [x, y] of [
      [1, 1],
      [1, 0],
      [0, 1],
      [1, -1],
    ]) {
      let n = 1;
      for (let k of [-1, 1])
        for (let j = 1; j < 4; j++) {
          let p = slot.index((i % 7) + x * j * k, Math.floor(i / 7) + y * j * k);
          if (a[p] !== v) break;
          n++;
        }
      best = Math.max(n, best);
    }
    return best;
  }
  function drops(s) {
    return range(7, (i) => {
      while (i < 35 && !s.board[i + 7]) i += 7;
      return i;
    }).filter((i) => !s.board[i]);
  }
  add('fourfall', {
    init(s) {
      s.board = range(42, () => 0);
      s.note = '你是粉色，先连成四个';
      if (s.l > 6) {
        const opening = [[2,3,4,3],[3,3,1,2,1,2],[4,1,4,4,1,2],[0,3,3,3,1,2],[1,2,4,2,2,3,3,4],[5,3,2,3,3,5,2,1]][s.l-7];
        opening.forEach((col,k) => {s.board[drops(s).find(i => i%7===col)] = 1+k%2;});
        return;
      }
      if (s.l % 2 === 0) s.board[38] = 2;
    },
    tap(s, x) {
      const i = drops(s).find((i) => i % 7 === Math.floor((x - 20) / 80));
      if (i == null) return;
      s.board[i] = 1;
      if (run(s.board, i, 1) >= 4) return score(s);
      const a = drops(s);
      if (!a.length) return lose(s, '和棋，再来一盘');
      function rate(i) {
        const atk = run(s.board, i, 2),
          def = run(s.board, i, 1);
        return (
          (atk >= 4 ? 1000 : atk * 6) +
          (def >= 4 ? 65 * s.l : def * 3) -
          Math.abs((i % 7) - 3) +
          random(s, Math.max(1,38 - 6 * s.l))
        );
      }
      let [j] = a.map((i) => [i, rate(i)]).sort((a, b) => b[1] - a[1])[0];
      s.board[j] = 2;
      s.last = j;
      if (run(s.board, j, 2) >= 4) lose(s, '蓝色先连成四个');
      else if (!drops(s).length) lose(s, '和棋，再来一盘');
    },
    draw(s) {
      backdrop('dots', 1);
      box(11, 50, 578, 500, 24, ink);
      slot.each((i, x, y) => {
        dot(x, y, 33, [paper, red, blue][s.board[i]], s.last === i ? gold : null, 5);
        if (s.board[i]) face(x, y, 33);
      });
      drops(s).forEach((i) => text('↓', slot.at(i)[0], 26, 27));
    },
  });
  function tail(a) {
    let i = a.length - 1;
    while (i > 0 && a[i - 1] === a[i] + 1) i--;
    return i;
  }
  add('petals', {
    init(s) {
      s.goal = 2 + Math.floor((s.l - 1) / 2);
      s.max = 3 + s.l;
      s.sel = -1;
      // Interleave ascending packets above the descending foundations.
      // The two spare columns allow one packet to be rebuilt at a time.
      s.cols = range(s.goal, (k) => {
        const split = 2 + Math.floor(s.l / 2) - (k % 2);
        const length = Math.max(2, split);
        return range(s.max - length, (i) => s.max - i).concat(range(length, (i) => i + 1));
      });
      s.cols.push([], []);
      s.note = '点一列选中连续尾牌';
    },
    tap(s, x, y) {
      const i = pick(x, 537, s.cols.length);
      if (i < 0) return;
      const a = s.cols[i];
      if (s.sel < 0 || i === s.sel) {
        s.sel = a.length && s.sel !== i ? i : -1;
        return;
      }
      const b = s.cols[s.sel],
        pos = tail(b);
      if (a.length && a.at(-1) !== b[pos] + 1) {
        s.sel = i;
        s.note = '要接在大一的牌下面';
        return;
      }
      a.push(...b.splice(pos));
      s.sel = -1;
      s.note = '从 ' + s.max + ' 排到 1';
      if (a.at(-1) === 1 && a.length - tail(a) === s.max) {
        a.splice(-s.max);
        score(s);
      }
    },
    draw(s) {
      backdrop('dots', 2);
      let u = 540 / s.cols.length;
      s.cols.forEach((a, i) => {
        let x = 30 + (i + 0.5) * u;
        box(x - u / 2 + 6, 29, u - 12, 545, 13, '#115e6850');
        a.forEach((v, j) => {
          const y = 38 + j * Math.min(58, 416 / Math.max(1, a.length - 1));
          box(x - u / 2 + 7, y, u - 14, 110, 13, s.sel === i && j >= tail(a) ? '#ffda79' : paper, ink);
          text(v, x, y + 21, 29);
          flower(x, y + 70, 26, v % 5);
        });
      });
    },
  });
  const track = grid(5, 5, 106);
  function position(p) {
    let row = Math.floor(p / 5);
    return track.at(20 - row * 5 + (row % 2 ? 4 - (p % 5) : p % 5));
  }
  function flight(s, p, k) {
    p += k;
    return p + (s.stars.includes(p) ? 3 : s.storms.includes(p) ? -2 : 0);
  }
  add('airpost', {
    init(s) {
      s.goal = 24;
      s.rival = 0;
      s.hand = [1, 3, 4];
      s.stars = mix(s, [2, 4, 8, 11, 12, 15, 18, 21]).slice(0, 5);
      s.storms = mix(s, [3, 6, 7, 9, 13, 16, 19, 22]).slice(0, 2 + Math.floor(s.l / 2));
      s.note = '蓝色是你，点步数牌';
    },
    tap(s, x, y) {
      const i = pick(x, y, 3, 548);
      if (i < 0) return;
      s.n = flight(s, s.n, s.hand[i]);
      s.hand[i] = 1 + random(s, 5);
      if (s.n >= 24) {
        s.phase = 'won';
        return;
      }
      s.rival = flight(s, s.rival, 1 + random(s, 2 + Math.floor(s.l / 2)));
      if (s.rival >= 24) lose(s, '红队送到了');
      else s.note = '红队在第 ' + s.rival + ' 格';
    },
    draw(s) {
      backdrop('sky');
      local(60, -5, 0.8, 0, () => {
        for (let i = 0; i < 24; i++) line(...position(i), ...position(i + 1), teal, 16);
        for (let i = 0; i <= 24; i++) {
          const [x, y] = position(i);
          tile(x, y, 86);
          if (s.stars.includes(i)) star(x, y, 29);
          else if (s.storms.includes(i)) {
            dot(x, y, 35, ink);
            text('−2', x, y, 28, paper);
          } else if (i === 24) flag(x, y, 40);
          else text(i, x, y, 32);
          if (s.n === i) token(x - 14, y + 6, 30, 1);
          if (s.rival === i) token(x + 18, y - 7, 30, 0);
        }
      });
      bar(s.hand, -1, 548);
    },
  });
  function jumps(s, reverse) {
    const opts = [];
    for (let i of s.frogs)
      for (let d = 0; d < 4; d++) {
        const m = woods.next(i, d);
        if (m < 0 || s.frogs.includes(m) === reverse) continue;
        let j = woods.next(m, d);
        if (j >= 0 && !s.frogs.includes(j)) opts.push([i, m, j]);
      }
    return opts;
  }
  add('leapfrog', {
    targets: s => jumps(s,false).filter(([i]) => i === s.sel).map(v => v[2]),
    init(s) {
      s.goal = 3 + s.l;
      s.sel = -1;
      s.note = '跳过同伴，留下一个';
      do {
        s.frogs = [12];
        while (s.frogs.length <= s.goal) {
          let a = jumps(s, true);
          if (!a.length) break;
          const [i, m, j] = a[random(s, a.length)];
          s.frogs = s.frogs.filter((k) => k !== i).concat(m, j);
        }
      } while (s.frogs.length <= s.goal);
    },
    tap(s, x, y) {
      const j = woods.hit(x, y);
      if (s.frogs.includes(j)) {
        s.sel = j;
        return;
      }
      const opt = jumps(s, false).find(([a, , b]) => a === s.sel && b === j);
      if (!opt) return;
      s.frogs = s.frogs.filter((i) => !opt.includes(i)).concat(j);
      s.sel = -1;
      score(s);
      if (s.phase === 'play' && !jumps(s, false).length) lose(s, '没有可跳的荷叶了');
    },
    draw(s) {
      backdrop('sea');
      const a = jumps(s, false).filter((v) => v[0] === s.sel);
      woods.each((i, x, y) => {
        dot(x, y, 47, i === s.sel ? gold : teal, a.some((v) => v[2] === i) ? gold : paper, 5);
        if (s.frogs.includes(i)) pet(x, y + 4, 38, 3);
      });
    },
  });
})();
