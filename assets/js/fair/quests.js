'use strict';
(() => {
  const {
    add,
    score,
    lose,
    grid,
    pick,
    range,
    mix,
    ink,
    paper,
    red,
    teal,
    blue,
    box,
    dot,
    line,
    text,
    star,
    face,
    pet,
    tile,
    bar,
    arrows,
    flag,
    gem,
    backdrop,
  } = Arcade;

  const map = grid(6, 5, 89, 22);
  function walk(init, move, extras) {
    return {
      init(s) {
        s.pos = 24;
        s.walls = [];
        s.items = [];
        s.exit = -1;
        s.note = '用箭头走一走';
        init(s);
      },
      directions: true,
      tap(s, x, y) {
        let d = pick(x, y, 4);
        if (d < 0) {
          const i = map.hit(x, y);
          if (i < 0) return;
          d = range(4).findIndex((k) => map.next(s.pos, k) === i);
        }
        if (d >= 0) move(s, d, go(s, s.pos, d));
      },
      draw(s) {
        const night = s.id === 'nightwalk',
          ice = s.id === 'jellycave',
          river = s.id === 'raftwood';
        if (night) box(0, 0, 600, 600, 0, '#202e52');
        else backdrop(river ? 'sea' : 'dots', ice ? 0 : 2);
        map.each((i, x, y) => {
          const plain = night ? '#394878' : ice ? '#e1f8ff' : river ? '#d2f2a3' : '#fff9df';
          tile(x, y, 82, s.walls.includes(i) ? (ice ? '#83abdc' : '#689888') : plain);
          if (s.walls.includes(i)) gem(x, y, 27, ice ? '#71d3ee' : '#466f76');
          if (night && s.items.includes(i)) {
            dot(x, y + 5, 23, red, paper);
            line(x, y - 10, x + 7, y - 27, teal, 6);
            dot(x + 11, y - 19, 12, '#99dc66', null, 0, 6);
            dot(x - 8, y, 6, paper);
          } else if (s.items.includes(i)) star(x, y, 29);
          if (i === s.exit) flag(x, y, 34, blue);
          extras?.(s, i, x, y);
        });
        const [px, py] = map.at(s.pos);
        if (ice) {
          box(px - 31, py - 28, 62, 59, 22, '#a18bf3', ink);
          dot(px - 10, py - 17, 9, '#fff9', null, 0, 4);
          face(px, py + 5, 37);
        } else pet(px - (s.b === s.pos ? 16 : 0), py, 35, river ? 1 : 0);
        bar(arrows);
      },
    };
  }
  function go(s, p, d) {
    const j = map.next(p, d);
    return j < 0 || s.walls.includes(j) ? p : j;
  }
  add(
    'twinhike',
    walk(
      (s) => {
        s.b = 29;
        s.exit = 0;
        s.second = 5;
        s.walls = [
          [12, 17],
          [6, 17, 8],
          [18, 11, 14, 9],
          [12, 16, 7, 23, 9],
          [18, 17, 8, 15, 20, 4],
          [6, 17, 20, 10, 22, 13],
          [2, 3, 4, 7, 13, 19, 22, 23, 26],
          [1, 7, 10, 11, 15, 17, 25],
          [2, 8, 10, 12, 16, 21, 23],
          [4, 7, 12, 14, 26, 27],
          [9, 14, 15, 16, 20, 21, 22, 23],
          [8, 11, 13, 14, 15, 18, 19],
        ][s.l - 1];
        s.note = '滑动棋盘，两只兔子一起走';
      },
      (s, d, p) => {
        s.pos = p;
        s.b = go(s, s.b, d === 0 || d === 3 ? 3 - d : d);
        if (s.b === s.second && p === s.exit) score(s);
      },
      (s, i, x, y) => {
        if (i === s.second) flag(x, y, 34, red);
        if (i === s.b) pet(x + (s.b === s.pos ? 20 : 0), y, 36, 3);
      },
    ),
  );
  function slide(s, p, d) {
    while (go(s, p, d) !== p) p = go(s, p, d);
    return p;
  }
  add(
    'jellycave',
    walk(
      (s) => {
        s.walls = mix(
          s,
          range(22, (i) => i + 1),
        ).slice(0, 4 + s.l);
        // Follow a valid slide route to place the pickups and final flag.
        let p = s.pos,
          route = [];
        for (let i = 0; i < 14 + s.l; i++) {
          const stops = mix(s, range(4))
            .map((d) => slide(s, p, d))
            .filter((j) => p !== j);
          p = stops.find((j) => !route.includes(j)) ?? stops[0];
          if (!route.includes(p)) route.push(p);
        }
        s.exit = route.pop();
        s.items = route.filter((i) => i !== 24).slice(0, s.l + 1);
        s.goal = s.items.length + 1;
        s.note = '停在星星上才能收集';
      },
      (s, d) => {
        s.pos = slide(s, s.pos, d);
        if (s.items.includes(s.pos)) {
          s.items.splice(s.items.indexOf(s.pos), 1);
          score(s);
        }
        if (!s.items.length && s.pos === s.exit) score(s);
      },
    ),
  );
  const cycle = [7, 8, 9, 10, 16, 22, 21, 20, 19, 13];
  add(
    'nightwalk',
    walk(
      (s) => {
        s.bugs = [s.l];
        if (s.l >= 4) s.bugs.push(s.l - 4);
        s.items = mix(s, [0, 1, 2, 3, 4, 5, 6, 11, 12, 14, 15, 17, 18, 23, 25, 26, 27, 28, 29]).slice(
          0,
          3 + s.l,
        );
        s.walls = [];
        s.goal = s.items.length;
        s.note = '小虫沿蓝点巡逻';
      },
      (s, d, p) => {
        if (s.bugs.some((k) => cycle[k] === p)) return lose(s, '小虫在这里');
        s.pos = p;
        s.bugs = s.bugs.map((k) => (k + 1) % 10);
        if (s.bugs.some((k) => cycle[k] === p)) return lose(s, '小虫追来了');
        if (s.items.includes(p)) {
          s.items.splice(s.items.indexOf(p), 1);
          score(s);
        }
      },
      (s, i, x, y) => {
        if (cycle.includes(i)) dot(x, y, 7, '#77cbff');
        if (s.bugs.some((k) => cycle[k] === i)) {
          dot(x, y, 31, red, ink);
          face(x, y, 30);
        }
      },
    ),
  );
  const hop = grid(6, 6, 91);
  function valid(s, i) {
    const a = Math.abs((i % 6) - (s.pos % 6)),
      b = Math.abs(Math.floor(i / 6) - Math.floor(s.pos / 6));
    return i >= 0 && a * b === 2 && !s.walls.includes(i);
  }
  add('starhop', {
    init(s) {
      s.pos = 30;
      s.walls = mix(
        s,
        range(30).filter((i) => i !== 19),
      ).slice(0, 2 * s.l);
      const reachable = new Set([30]);
      for (const i of reachable) {
        s.pos = i;
        hop.each((j) => {
          if (valid(s, j)) reachable.add(j);
        });
      }
      s.pos = 30;
      s.items = mix(s, [...reachable].slice(1)).slice(0, s.l + 2);
      s.goal = s.items.length;
      s.note = '横二竖一，或横一竖二';
    },
    tap(s, x, y) {
      const i = hop.hit(x, y);
      if (!valid(s, i)) return;
      s.pos = i;
      if (s.items.includes(i)) {
        s.items.splice(s.items.indexOf(i), 1);
        score(s);
      }
    },
    draw(s) {
      backdrop('sky', 3);
      hop.each((i, x, y) => {
        tile(x, y, 81, valid(s, i) ? '#ffed8d' : paper, valid(s, i) ? '#dc9737' : null);
        if (s.items.includes(i)) star(x, y, 28);
        if (s.walls.includes(i)) gem(x, y, 27, '#818696');
        if (i === s.pos) pet(x, y, 35, 1);
      });
    },
  });
  add(
    'raftwood',
    walk(
      (s) => {
        s.exit = 5;
        s.wood = 0;
        s.water = range(30).filter((i) => [2, 3, ...(s.l >= 4 ? [4] : [])].includes(i % 6));
        s.trees = mix(s, [0, 1, 6, 7, 12, 13, 18, 19, 25]).slice(0, s.l < 4 ? 3 : 4);
        s.walls = s.l % 2 ? [8, 15, 20] : [3, 14, 21, 9];
        s.water = s.water.filter((i) => !s.walls.includes(i));
        s.note = '收集木头再过河';
      },
      (s, d, p) => {
        if (s.water.includes(p)) {
          if (!s.wood) {
            s.note = '先去树旁收木头';
            return;
          }
          s.wood--;
          s.water.splice(s.water.indexOf(p), 1);
        }
        if (s.trees.includes(p)) {
          s.wood++;
          s.trees.splice(s.trees.indexOf(p), 1);
        }
        s.pos = p;
        s.note = '木头 × ' + s.wood;
        if (p === s.exit) score(s);
      },
      (s, i, x, y) => {
        if (s.water.includes(i)) {
          tile(x, y, 81, '#6dcbe4');
          text('≈', x, y, 45, paper);
        }
        if (s.trees.includes(i)) {
          line(x, y, x, y + 28, '#915337', 13);
          dot(x, y - 9, 27, teal);
          dot(x - 7, y - 16, 10, '#ffffff66');
        }
      },
    ),
  );
})();
