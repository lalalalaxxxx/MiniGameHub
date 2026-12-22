'use strict';
(() => {
  const {
    add,
    score,
    lose,
    grid,
    pick,
    dx,
    dy,
    range,
    random,
    mix,
    ink,
    paper,
    blue,
    colors,
    box,
    dot,
    poly,
    line,
    text,
    face,
    pet,
    token,
    tile,
    gem,
    flower,
    backdrop,
  } = Arcade;

  const board = grid(6, 6, 90),
    dirs = [0, 1, 2, 3];
  function drawBoard(s, draw) {
    backdrop('dots', 2);
    board.each((i, x, y) => {
      tile(x, y, 82, i === s.sel ? '#ffe6a5' : '#fffdf0be', i === s.sel ? '#c88017' : null);
      draw(i, x, y);
    });
  }
  function rays(s, i) {
    return dirs
      .map((d) => {
        let j = i;
        do {
          j = board.next(j, d);
        } while (j >= 0 && s.cells[j] < 0);
        return j;
      })
      .filter((j) => j >= 0);
  }
  add('leafpairs', {
    init(s) {
      s.cells = range(36, () => -1);
      s.goal = (3 + Math.floor(s.l / 2)) * 3;
      s.sel = -1;
      for (let row = 0; row < s.goal / 3; row++) {
        const a = range(3, () => random(s, 3 + Math.floor(s.l / 2)));
        const pairs = [];
        for (let i = 0; i < 3; i++) {
          const j = random(s, 2 * i + 1);
          const v = a[i];
          pairs.splice(j, 0, v, v);
        }
        s.cells.splice(30 - 6 * row, 6, ...pairs);
      }
      s.note = '从最上面一层开始';
    },
    tap(s, x, y) {
      const i = board.hit(x, y);
      if (i < 0 || s.cells[i] < 0) return;
      if (s.sel >= 0 && s.cells[i] === s.cells[s.sel] && rays(s, i).includes(s.sel)) {
        s.cells[i] = s.cells[s.sel] = -1;
        s.sel = -1;
        score(s);
        s.note = '一对好朋友！';
        for (let k = 35; k >= 6; k--)
          if (s.cells[k] < 0)
            for (let j = k - 6; j >= 0; j -= 6)
              if (s.cells[j] >= 0) {
                s.cells[k] = s.cells[j];
                s.cells[j] = -1;
                break;
              }
        if (s.phase === 'play' && !s.cells.some((v, k) => v >= 0 && rays(s, k).some((j) => s.cells[j] === v)))
          lose(s, '没有相邻的伙伴了');
      } else {
        s.sel = i;
        s.note = '找同一行或列的伙伴';
      }
    },
    draw(s) {
      drawBoard(s, (i, x, y) => {
        if (s.cells[i] >= 0) {
          dot(x, y, 36, '#bfe397');
          pet(x, y + 4, 32, s.cells[i]);
        }
      });
    },
  });
  function dig(s, x, y) {
    const i = board.hit(x, y),
      j = s.path.at(-1);
    if (i < 0 || s.rocks.includes(i) || ![0, 2, 3].some((d) => board.next(j, d) === i)) return;
    if (s.path.includes(i)) return;
    if (i === s.finish && s.n !== s.goal - 1) {
      s.note = '先收齐水珠';
      return;
    }
    if (s.drops.includes(i) && i !== s.drops[s.n]) return;
    s.path.push(i);
    if (s.drops[s.n] === i || s.finish === i) score(s);
    s.note = '水只能往低处流';
  }
  add('raincut', {
    init(s) {
      const col = range(6, () => random(s, 6));
      s.path = [col[0]];
      s.finish = 30 + col[5];
      s.drops = col.slice(1, 1 + Math.min(4, s.l)).map((x, i) => 6 * (i + 1) + x);
      s.goal = 1 + s.drops.length;
      const ok = range(36).filter((i) => {
        let r = Math.floor(i / 6),
          a = col[Math.max(0, r - 1)],
          b = col[r];
        return ((i % 6) - a) * ((i % 6) - b) > 0;
      });
      s.rocks = mix(s, ok).slice(0, 4 + s.l);
      s.note = '从蓝色水滴开始';
    },
    tap: dig,
    drag: dig,
    draw(s) {
      drawBoard(s, (i, x, y) => {
        tile(x, y, 82, s.rocks.includes(i) ? '#696774' : '#e4a470');
        if (s.rocks.includes(i)) gem(x, y, 28, '#8292a4');
        else if (i === s.finish) flower(x, y, 37, 0);
        else if (s.drops.includes(i)) {
          dot(x, y, 29, blue, paper);
          text(s.drops.indexOf(i) + 1, x, y, 28, paper);
        } else dot(x, y, 4, '#b87550');
      });
      poly(
        s.path.flatMap((i) => board.at(i)),
        null,
        '#63d9fa',
        32,
      );
      dot(...board.at(s.path.at(-1)), 31, blue, paper);
      face(...board.at(s.path.at(-1)), 30);
    },
  });
  add('softland', {
    init(s) {
      s.goal = 3;
      s.cols = range(3, (i) => range(5 + Math.floor(s.l / 3), (j) => (j + i + s.l + random(s, 2)) % 4));
      s.targets = s.cols.map((a) => 1 + random(s, 3));
      // The foundation and the removable layers always use separate patterns.
      s.cols.forEach((a, i) => a.forEach((v, j) => (a[j] = j < s.targets[i] ? v % 2 : 2 + (v % 2))));
      s.note = '让小熊脚底对齐虚线';
    },
    tap(s, x, y) {
      const i = pick(x, 537, 3),
        j = Math.floor((546 - y) / 59);
      if (i < 0 || s.cols[i][j] == null) return;
      const v = s.cols[i][j],
        q = [[i, j]],
        seen = new Set();
      for (let [a, b] of q) {
        const k = a * 10 + b;
        if (seen.has(k) || s.cols[a]?.[b] !== v) continue;
        seen.add(k);
        for (let d = 0; d < 4; d++) q.push([a + dx[d], b + dy[d]]);
      }
      s.cols = s.cols.map((a, k) => a.filter((_, b) => !seen.has(k * 10 + b)));
      s.n = s.cols.filter((a, k) => a.length === s.targets[k]).length;
      if (s.n === 3) s.phase = 'won';
      else if (s.cols.some((a, k) => a.length < s.targets[k])) lose(s, '熊熊落得太低了');
    },
    draw(s) {
      backdrop('sky', 4);
      s.cols.forEach((a, i) => {
        let x = 120 + i * 180;
        a.forEach((v, j) => {
          let y = 515 - j * 59;
          box(x - 84, y - 27, 168, 55, 9, colors[v], ink, 2);
          token(x, y, 20, v);
        });
        pet(x, 491 - a.length * 59, 58, [1, 4, 1][i]);
        for (let j = 0; j < 6; j++)
          line(x - 86 + j * 30, 546 - s.targets[i] * 59, x - 68 + j * 30, 546 - s.targets[i] * 59, ink, 7);
      });
    },
  });
  function lines(s) {
    let gone = new Set();
    board.each((i) => {
      if (s.cells[i] < 0) return;
      for (let [a, b] of [
        [1, 0],
        [0, 1],
        [1, 1],
        [-1, 1],
      ]) {
        let group = range(4, (j) => board.index((i % 6) + a * j, Math.floor(i / 6) + j * b));
        if (group.every((j) => s.cells[j] === s.cells[i])) group.forEach((j) => gone.add(j));
      }
    });
    gone.forEach((i) => (s.cells[i] = -1));
    if (gone.size) score(s, gone.size);
    return gone.size;
  }
  add('beadline', {
    init(s) {
      s.goal = 4 * Math.ceil(s.l / 2);
      s.sel = -1;
      s.cells = range(36, () => -1);
      mix(s, range(36))
        .slice(0, 11)
        .forEach((i, k) => (s.cells[i] = k % 3));
      s.note = '四颗相同的珠子连成线';
    },
    tap(s, x, y) {
      const i = board.hit(x, y);
      if (i < 0) return;
      if (s.cells[i] >= 0) {
        s.sel = i;
        return;
      }
      if (s.sel < 0) return;
      let open = new Set([s.sel]);
      for (let k of open)
        for (let d of dirs) {
          let j = board.next(k, d);
          if (s.cells[j] === -1) open.add(j);
        }
      if (!open.has(i)) {
        s.note = '这里被挡住了';
        return;
      }
      s.cells[i] = s.cells[s.sel];
      s.cells[s.sel] = -1;
      s.sel = -1;
      if (!lines(s)) {
        const free = mix(
          s,
          range(36).filter((k) => s.cells[k] < 0),
        );
        free.slice(0, s.l > 3 ? 2 : 1).forEach((k) => (s.cells[k] = random(s, s.l > 4 ? 4 : 3)));
        lines(s);
        s.note = '棋盘添了新珠子';
      } else s.note = '连成一线！';
      if (!s.cells.includes(-1)) lose(s, '棋盘放满了');
    },
    draw(s) {
      drawBoard(s, (i, x, y) => {
        if (s.cells[i] >= 0) token(x, y, 33, s.cells[i]);
      });
    },
  });
  function beans(s, i) {
    const near = rays(s, i);
    return near.filter((j) => near.some((k) => j !== k && s.cells[k] === s.cells[j]));
  }
  add('raybeans', {
    init(s) {
      s.cells = range(36, () => -1);
      s.note = '点两颗豆子之间的空格';
      // Insert pairs in reverse removal order. Keep the centre of each cross free.
      for (let t = 0; t < 180; t++) {
        let i = random(s, 36);
        if (s.cells[i] >= 0) continue;
        const free = dirs.map((d) => board.next(i, d)).filter((j) => s.cells[j] === -1);
        if (free.length < 2) continue;
        const [a, b] = mix(s, free),
          colors = rays(s, i).map((j) => s.cells[j]);
        const v = mix(s, range(5)).find((v) => !colors.includes(v));
        if (new Set(colors).size !== colors.length) continue;
        s.cells[a] = s.cells[b] = v;
        if (s.cells.filter((v) => v >= 0).length >= 8 + s.l * 2) break;
      }
      s.goal = s.cells.filter((v) => v >= 0).length;
    },
    tap(s, x, y) {
      const i = board.hit(x, y);
      if (i < 0 || s.cells[i] >= 0) return;
      const a = beans(s, i);
      s.sel = i;
      if (!a.length) {
        s.note = '试试横竖交叉的位置';
        return;
      }
      a.forEach((j) => (s.cells[j] = -1));
      score(s, a.length);
      s.note = '收到了 ' + a.length + ' 颗';
      if (s.phase === 'play' && !s.cells.some((v, k) => v < 0 && beans(s, k).length))
        lose(s, '剩下的豆子配不上了');
    },
    draw(s) {
      drawBoard(s, (i, x, y) => {
        if (s.cells[i] >= 0) token(x, y, 34, s.cells[i]);
        else text('+', x, y, 32, '#579084');
      });
    },
  });
})();
