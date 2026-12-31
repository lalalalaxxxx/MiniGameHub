'use strict';
(() => {
  const {
    add,
    score,
    miss,
    pick,
    range,
    random,
    dist,
    clamp,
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
    pet,
    token,
    bar,
    flower,
    fish,
    car,
    backdrop,
  } = Arcade;

  function swim(s, x, y) {
    s.tx = clamp(x, 40, 560);
    s.ty = clamp(y, 40, 560);
    s.note = '小鱼越吃越大';
  }
  function spawn(s, x) {
    const dir = random(s, 2) ? 1 : -1;
    return {
      x: x ?? (dir < 0 ? 660 : -60),
      y: 70 + random(s, 455),
      dir,
      v: 61 + random(s, 58) + Math.min(s.l,8) * 10,
      bad: random(s, 10) < 2 + Math.floor(Math.min(6,s.l) / 2),
    };
  }
  add('minnows', {
    init(s) {
      s.x = s.tx = 300;
      s.y = s.ty = 300;
      s.goal = 4 + s.l;
      if(s.l>6) s.lives = 4;
      // Keep the seeded fish and speeds. Fan out the initial shoals so
      // the little green fish are never hidden behind a predator.
      s.school = range(7, (i) => {
        const fish=spawn(s,i%2?104:508);
        fish.y=89+Math.floor(i/2)*133+(i%2)*54+((fish.y%11)-5);
        return fish;
      });
      s.note = '拖动金色小鱼';
    },
    tap: swim,
    drag: swim,
    step(s, d) {
      const k = Math.min(1, (350 * d) / (dist(s.x, s.y, s.tx, s.ty) || 1));
      s.x += (s.tx - s.x) * k;
      s.y += (s.ty - s.y) * k;
      s.school.forEach((b, i) => {
        if (s.phase !== 'play') return;
        b.x += d * b.dir * b.v;
        if (dist(s.x, s.y, b.x, b.y) < (b.bad ? 61 : 49) + 2 * s.n) {
          if (b.bad) {
            if (!(s.safe > s.t)) {
              miss(s, '小心带刺的鱼');
              s.safe = s.t + 2;
            }
          } else score(s);
          s.school[i] = spawn(s);
        } else if (b.x < -70 || b.x > 670) s.school[i] = spawn(s);
      });
    },
    draw(s) {
      backdrop('sea');
      box(0, 0, 600, 600, 0, '#1688bc99');
      range(18, (i) =>
        dot((i * 79) % 600, (1000 + i * 97 - ((s.t * 21) % 600)) % 600, 6 + (i % 4) * 4, null, '#ffffff82'),
      );
      s.school.forEach((b) => fish(b.x, b.y, b.bad ? 63 : 24, b.bad, b.dir));
      dot(s.x, s.y, 46 + s.n * 2, '#ffffff55', s.safe > s.t ? gold : paper, s.safe > s.t ? 8 : 3);
      fish(s.x, s.y, 39 + s.n * 2, false, s.tx < s.x ? -1 : 1);
    },
  });
  const wheels = [
    [152, 414],
    [443, 377],
    [311, 141],
  ];
  const angle = (s) => {
    let [x, y] = wheels[s.n % 3],
      [a, b] = wheels[(s.n + 1) % 3];
    return Math.atan2(b - y, a - x);
  };
  add('pinwheel', {
    init(s) {
      s.goal = 3 + s.l;
      s.a = 2;
      s.note = '轻点转动风车';
    },
    tap(s) {
      if (!s.t) {
        s.note = '等小兔到达金色弧段';
        return;
      }
      if (Math.cos(s.a - angle(s)) > Math.cos(0.71 - s.l * 0.05)) {
        s.a = angle(s) + Math.PI;
        score(s);
        s.note = '跳过去啦';
      } else miss(s, '离金色弧段还有一点');
    },
    step(s, d) {
      s.a += d * (1.9 + 0.22 * s.l);
    },
    draw(s) {
      backdrop('sky');
      wheels.forEach(([x, y], i) => {
        line(x, y, x, 600, '#936c63', 13);
        dot(x, y, 111, '#fffc', teal, 6);
        for (let j = 0; j < 6; j++)
          local(x, y, 1, s.a + (j * Math.PI) / 3, () => poly([0, 0, 78, -48, 96, -9], colors[(i + j) % 5]));
        dot(x, y, 18, paper, ink);
      });
      const [x, y] = wheels[s.n % 3];
      let a = angle(s);
      for (let j = -20; j <= 20; j++) {
        let t = a + (j * (0.71 - s.l * 0.05)) / 20;
        dot(x + 110 * Math.cos(t), y + 110 * Math.sin(t), 12, gold);
      }
      star(...wheels[(s.n + 1) % 3], 32);
      pet(x + 98 * Math.cos(s.a), y + 98 * Math.sin(s.a), 40, 0);
    },
  });
  add('hillrun', {
    init(s) {
      s.y = 442;
      s.v = 0;
      s.x = 585;
      s.high = 63;
      s.jumps = 0;
      s.goal = 4 + s.l;
      if(s.l>6) s.lives = 4;
      s.note = '轻点起跳';
    },
    tap(s) {
      if (s.jumps >= 2) return;
      s.jumps++;
      s.v = -580;
      s.note = s.jumps === 1 ? '还能再跳一次' : '准备落地';
    },
    step(s, d) {
      s.v += d * 1460;
      s.y += s.v * d;
      if (s.y > 442) {
        s.y = 442;
        s.v = 0;
        s.jumps = 0;
      }
      s.x -= d * (210 + s.l * 31);
      if (!s.hit && Math.abs(s.x - 120) < 50 && s.y > 442 - s.high) {
        miss(s, '起跳早一点');
        s.hit = true;
      }
      if (s.x < 27) {
        if (!s.hit) score(s);
        s.hit = false;
        s.x = 610 + random(s, 80);
        s.high = 50 + random(s, 32 + s.l * 8);
      }
    },
    draw(s) {
      backdrop('sky', 4);
      box(0, 482, 600, 130, 0, '#be794f');
      box(0, 478, 600, 31, 8, '#a5dc72');
      for (let i = 0; i < 12; i++) dot((i * 64 + 640 - ((s.t * 260) % 640)) % 640, 552, 7, '#ffcb83');
      box(s.x - 20, 480 - s.high, 40, s.high, 7, s.hit ? red : '#98583d', ink);
      box(s.x - 29, 472 - s.high, 58, 16, 6, gold, ink);
      dot(120, 479, 37, '#06352852', null, 0, 9);
      pet(120, s.y, 47, 0, s.v * 0.00045);
      flower(145, s.y - 27, 16, 0);
    },
  });
  add('tintgate', {
    init(s) {
      s.goal = 6 + s.l;
      s.i = 0;
      s.seq = range(3, () => random(s, 4));
      s.y = 85;
      s.note = '选车身图案开始';
    },
    tap(s, x, y) {
      const i = pick(x, y, 4);
      if (i >= 0) {
        s.i = i;
        s.note = '和门上的图案相同';
      }
    },
    step(s, d) {
      s.y += (135 + 25 * s.l) * d;
      if (s.y > 397) {
        if (s.seq.shift() === s.i) score(s);
        else miss(s, '图案没有对上');
        s.seq.push(random(s, 4));
        s.y -= 319;
      }
    },
    draw(s) {
      backdrop('dots', 2);
      box(106, 0, 388, 474, 24, ink);
      for (let j = 0; j < 12; j++) for (let x of [137, 451]) box(x, (s.y + 45 * j) % 432, 13, 27, 5, paper);
      s.seq.forEach((v, i) => {
        if (s.y - i * 319 > -50) {
          line(144, s.y - i * 319, 455, s.y - i * 319, colors[v], 38);
          token(300, s.y - i * 319, 47, v);
        }
      });
      car(300, 406, 64, -Math.PI / 2, colors[s.i]);
      token(300, 405, 29, s.i);
      bar(
        range(4, (i) => (x, y) => token(x, y, 32, i)),
        s.i,
      );
    },
  });
  function cast(s) {
    s.wait = 1 + random(s, 22) * 0.1;
    s.note = '等浮标沉下去';
  }
  add('pondline', {
    init(s) {
      s.wait = 2;
      s.goal = 2 + s.l;
      s.note = '轻点抛钩';
    },
    tap(s) {
      if (!s.t) {
        cast(s);
        return;
      }
      if (s.wait <= 0) {
        cast(s);
        s.note = '钓到了！';
        score(s);
      } else {
        cast(s);
        miss(s, '提得早了');
      }
    },
    step(s, d) {
      if ((s.wait -= d) < -(1.4 - s.l * 0.12)) {
        cast(s);
        miss(s, '小鱼游走啦');
      }
    },
    draw(s) {
      backdrop('sea');
      box(0, 310, 600, 292, 0, '#289fbe');
      box(0, 272, 225, 66, 14, '#976449', ink);
      pet(95, 208, 70, 2);
      const bite = s.wait <= 0,
        y = bite ? 374 : 302 + 7 * Math.sin(s.t * 4);
      line(122, 240, 322, 65, ink, 12);
      line(322, 65, 405, y, paper, 3);
      dot(405, y, 22, red, paper, 5, 35);
      line(405, y + 36, 405, y + 92, paper, 3);
      fish(bite ? 396 : 300 + 140 * Math.sin(s.t * 2), bite ? 473 : 497, 60);
      if (bite) {
        range(9, (i) => dot(342 + 17 * i, 310 - 44 * Math.sin(i * 0.4), 9, paper));
        text('收线！', 440, 179, 41);
      }
    },
  });
})();
