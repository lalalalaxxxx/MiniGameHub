'use strict';
(() => {
  const {
    add,
    score,
    lose,
    miss,
    pick,
    range,
    random,
    dist,
    clamp,
    ink,
    paper,
    red,
    blue,
    gold,
    lilac,
    box,
    dot,
    poly,
    line,
    text,
    local,
    star,
    pet,
    token,
    gem,
    target,
    backdrop,
  } = Arcade;

  function marks(s) {
    let a = s.t * (0.66 + 0.11 * s.l) + s.n;
    return range(4, (i) => [300 + 202 * Math.sin(a + i * 2), 82 + 144 * i + 17 * Math.cos(a * 2 + i)]);
  }
  const radius = (s) => 59 - s.l * 3 - s.age * 5;
  add('skydots', {
    init(s) {
      s.goal = 6 + s.l;
      s.age = 0;
      s.note = '点星星开始';
    },
    tap(s, x, y) {
      const i = marks(s).findIndex((p) => dist(x, y, ...p) < radius(s) + 7);
      if (i === s.n % 4) {
        score(s);
        s.note = '命中！';
        s.age = 0;
      } else if (i >= 0) miss(s, '注意避开红叉');
    },
    step(s, d) {
      s.age += d;
      if (s.age > 5 - s.l * 0.35) {
        miss(s, '星靶溜走了');
        s.age = 0;
      }
    },
    draw(s) {
      backdrop('sky');
      marks(s).forEach(([x, y], i) => {
        const good = i === s.n % 4,
          r = radius(s);
        dot(x, y, r, good ? blue : red, paper, 6);
        if (good) star(x, y, r * 0.8);
        else text('×', x, y, 1.5 * r, paper);
      });
    },
  });
  const reset = (s) => {
    s.p = null;
    s.crystal = [125 + random(s, 350), 97 + random(s, 180)];
  };
  function bounce(x, y) {
    let vx = x - 300,
      vy = y - 501;
    const length = Math.hypot(vx, vy) || 1;
    return { x: 300, y: 501, vx: (vx * 680) / length, vy: (vy * 680) / length, hits: 0, path: [[300, 501]] };
  }
  add('bankshot', {
    moving: (s) => !!s.p,
    init(s) {
      s.goal = 2 + Math.floor(s.l / 2);
      s.tries = s.goal * 5;
      reset(s);
      s.note = '先瞄准左右两侧墙壁';
    },
    tap(s, x, y) {
      if (!s.p && dist(x, y, 300, 501) > 15) {
        s.p = bounce(x, y);
        s.note = '剩余 ' + --s.tries + ' 发';
      }
    },
    step(s, d) {
      const p = s.p;
      if (!p) return;
      for (let k of ['x', 'y']) {
        p[k] += p['v' + k] * d;
        if (p[k] < 25 || p[k] > 575) {
          p[k] = clamp(p[k], 25, 575);
          p['v' + k] *= -1;
          p.hits++;
          p.path.push([p.x, p.y]);
        }
      }
      if (p.hits && dist(p.x, p.y, ...s.crystal) < 60 - s.l * 4) {
        score(s);
        reset(s);
      } else if (p.hits > 2) {
        s.last = p.path;
        s.p = null;
      }
      if (!s.p && !s.tries && s.phase === 'play') lose(s, '弹珠用完了');
    },
    draw(s) {
      backdrop('dots', 3);
      box(12, 12, 576, 576, 23, '#324775', paper, 9);
      for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) dot(48 + i * 56, 48 + j * 56, 3, '#8590bc');
      gem(...s.crystal, 55 - s.l * 4, gold);
      if (s.last) poly(s.last.flat(), null, '#ffffff42', 4);
      box(254, 470, 92, 62, 19, '#72c6a3', ink);
      pet(300, 497, 39, 3);
      if (s.p) {
        let { x, y, path, hits } = s.p;
        poly([...path.flat(), x, y], null, paper, 3);
        dot(x, y, 12, hits ? gold : red);
      }
    },
  });
  const balloon = (s, y = 25) => ({ x: 60 + random(s, 480), y, v: 59 + s.l * 13 + random(s, 32) });
  add('outpost', {
    init(s) {
      s.goal = 6 + s.l;
      s.balloons = [balloon(s, 210), balloon(s, 76)];
      s.shots = [];
      s.timer = 1;
      s.note = '点气球下方一点';
    },
    tap(s, x, y) {
      if (y > 495 || s.shots.length >= 4) return;
      const t = dist(x, y, 300, 547) / 700;
      s.shots.push({ x: 300, y: 547, vx: (x - 300) / t, vy: (y - 547) / t });
    },
    step(s, d) {
      if ((s.timer -= d) <= 0) {
        s.balloons.push(balloon(s));
        s.timer = 1.8 - s.l * 0.14;
      }
      for (let p of s.shots) {
        p.x += d * p.vx;
        p.y += d * p.vy;
      }
      s.balloons = s.balloons.filter((b) => {
        b.y += b.v * d;
        let hit = s.shots.find((p) => !p.hit && dist(p.x, p.y, b.x, b.y) < 43);
        if (hit) {
          hit.hit = true;
          score(s);
          return false;
        }
        if (b.y > 497) {
          miss(s, '气球越线了');
          return false;
        }
        return true;
      });
      s.shots = s.shots.filter((p) => !p.hit && p.y > 0 && p.x > 0 && p.x < 600);
    },
    draw(s) {
      backdrop('sky', 1);
      line(0, 500, 600, 500, red, 6);
      pet(300, 552, 50, 0);
      for (let b of s.balloons) {
        line(b.x, b.y, b.x, b.y + 61, ink, 3);
        dot(b.x, b.y, 36, lilac, paper, 4, 41);
        star(b.x, b.y, 21);
      }
      for (let p of s.shots)
        local(p.x, p.y, 1, Math.atan2(p.vy, p.vx), () => {
          line(0, 0, -40, 0, ink, 6);
          poly([9, 0, -10, -9, -10, 9], gold, ink, 2);
        });
    },
  });
  const yarn = (s) => {
    const t = s.lanes.map((a) => a.at(-1)).filter((i) => i != null);
    s.color = t[random(s, t.length)];
  };
  add('woolshot', {
    init(s) {
      s.goal = 12 + 2 * s.l;
      s.lanes = range(4, () => range(3, (i) => random(s, 4)));
      s.timer = 0;
      yarn(s);
      s.note = '找和炮口一样的图案';
    },
    tap(s, x) {
      let a = s.lanes[pick(x, 537, 4)];
      if (!a) return;
      if (a.at(-1) === s.color) {
        s.flash = s.t + 0.14;
        s.laser = s.lanes.indexOf(a);
        a.pop();
        score(s);
        if (!s.lanes.some((a) => a.length)) s.lanes.forEach((a) => a.push(random(s, 4)));
        yarn(s);
      } else miss(s, '对准最下面的绒球');
    },
    step(s, d) {
      if ((s.timer += d) > 5.8 - 0.42 * s.l) {
        s.timer = 0;
        for (let a of s.lanes) {
          a.unshift(random(s, 4));
          if (a.length > 5) lose(s, '绒球压线了');
        }
      }
    },
    draw(s) {
      backdrop('dots', 2);
      line(22, 450, 578, 450, red, 5);
      s.lanes.forEach((a, i) => {
        let x = 97.5 + 135 * i;
        box(x - 55, 0, 110, 444, 19, '#fffa');
        a.forEach((v, j) => token(x, 52 + j * 85, 38, v));
        if (s.t < s.flash) line(300, 536, x, 52 + a.length * 85, gold, 18);
      });
      box(221, 502, 158, 84, 25, ink);
      token(300, 534, 50, s.color);
    },
  });
  function wind(s) {
    s.wind = (1 + random(s, 1 + Math.floor(s.l / 2))) * (random(s, 2) ? 1 : -1);
    s.x = 180 + random(s, 241);
    s.y = 190 + random(s, 200);
    s.r = 53 - s.l * 4;
    s.note = '风吹向' + (s.wind > 0 ? '右' : '左') + Math.abs(s.wind) + '格';
  }
  add('breeze', {
    init(s) {
      wind(s);
      s.goal = 2 + s.l;
    },
    tap(s, x, y) {
      const a = x + s.wind * 40;
      if (dist(a, y, s.x, s.y) <= s.r) {
        score(s);
        wind(s);
        s.last = null;
      } else {
        s.last = [a, y];
        miss(s, a < s.x ? '再往右调一点' : '再往左调一点');
      }
    },
    draw(s) {
      backdrop('sky', 2);
      line(s.x, s.y, s.x, 518, ink, 16);
      target(s.x, s.y, 136);
      dot(s.x, s.y, s.r, gold, ink);
      for (let j = -5; j <= 5; j++) {
        let x = s.x + j * 40;
        line(x, s.y - 8, x, s.y + 8, ink, 3);
      }
      box(142, 22, 316, 66, 26, paper);
      text('风向  ' + (s.wind > 0 ? '→' : '←') + '  ' + Math.abs(s.wind) + ' 格', 300, 55, 32);
      if (s.last) {
        const [x, y] = s.last;
        line(x, y, x + 45, y - 55, ink);
        dot(x, y, 7, red);
      }
      pet(300, 539, 60, 5);
    },
  });
})();
