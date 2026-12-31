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

  const fort = grid(7, 6, 88),
    bloom = grid(7, 5, 88),
    spot = (s, i) => (s.id === 'pvz' ? bloom.at(i) : fort.at(i));
  function route(rows) {
    let a = [rows[0] * 7];
    for (let c = 1; c < 7; c++) {
      let p = rows[c - 1],
        q = rows[c];
      a.push(p * 7 + c);
      while (p !== q) {
        p += Math.sign(q - p);
        a.push(p * 7 + c);
      }
    }
    return a;
  }
  function enemy(s) {
    const garden = s.id === 'pvz',
      i = s.waves[s.sent++],
      trail = garden
        ? range(8, (k) => [691 - k * 93, bloom.at(i * 7)[1]])
        : s.paths[i].map((j) => fort.at(j));
    let boss = s.sent === s.waves.length,
      armor = s.l > 2 && s.sent % 5 === 0;
    let hp = (boss ? 15 : armor ? 6 : 3) + Math.floor(s.l / 3) + (boss ? s.l : 0);
    s.bugs.push({
      hp,
      life: hp,
      boss,
      armor,
      x: trail[0][0],
      y: trail[0][1],
      trail,
      pos: 1,
      slow: 0,
      speed: (boss ? 21 : armor ? 29 : 36 + s.l * 2) * (garden ? 0.81 : 1.4),
      hit: 0,
    });
  }
  const gardenMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
  const flowerBirths=new WeakMap();
  function drawFlower(s,t,x,y,c) {
    const u=gardenMotion.matches?1:clamp((s.t-(flowerBirths.get(t)??-1))/.305,0,1);
    const age=[.84,1.07,1.39][t.kind]/(1+.19*(t.lv-1))-t.cd;
    const recoil=gardenMotion.matches?0:Math.sin(clamp(age/.196,0,1)*Math.PI);
    const sway=gardenMotion.matches?0:.045*Math.sin(s.t*2.76+t.i);
    const scale=1+.27*Math.sin(u*Math.PI*2)*(1-u)-.075*recoil;
    E(x,y+16,28,8,'#125a4b4c');
    transform(x-6*recoil,y-6+2*recoil,sway-.143*recoil,scale,()=>{
      for(let k=0;k<6;k++) {
        const a=tau*k/6,d=19+Math.sin(u*Math.PI)*4;
        O(Math.sin(a)*d,Math.cos(a)*d,14,c,ink,2);
      }
      pet(0,0,20,white,3);
    });
  }
  const prices = [3, 4, 5];
  for (const garden of [false, true])
    add(garden ? 'pvz' : 'toydefense', {
      live: true,
      guide: garden
        ? '收集蓝色露珠，点空地种花。向右攻击同一行的害虫，重复点花可花 3 滴升级。准备好点出发。'
        : '选塔后点草地建造，点已建的塔花 3 金币升级。挡住沿路前进的敌人，点出发迎敌。',
      tip: garden
        ? '优先布防有红色箭头的行，每行都种一朵后再升级。'
        : '在弯道内侧建造炮塔可多次覆盖同一条路。蓝塔减速，紫塔攻击附近多个目标。',
      buttons: (s) => [
        ['1', garden ? '铃花 3' : '箭塔 3', s.pick === 0],
        ['2', garden ? '冰兰 4' : '冰塔 4', s.pick === 1],
        ['3', garden ? '紫菊 5' : '雷塔 5', s.pick === 2],
        ...(s.go ? [] : [['A', '出发']]),
      ],
      init(s) {
        let n = 2 + Math.floor((s.l - 1) / 2);
        s.paths = garden ? [] : [route(range(7, (i) => 1 + ((Math.floor(i / 2) + s.l) % 3)))];
        if (!garden && s.l >= 4) s.paths.push(route(range(7, (i) => 5 - ((i + s.l) % 2))));
        let lanes = garden ? shuffle(s, range(5)).slice(0, n) : range(s.paths.length);
        Object.assign(s, {
          waves: range(9 + s.l * 2, (i) => (i < n ? lanes[i % lanes.length] : pick(s, lanes))),
          money: garden ? n * 3 + 2 : 10,
          hp: 4,
          towers: [],
          bugs: [],
          sparks: [],
          dew: [],
          pick: 0,
          sent: 0,
          cool: 0.1,
          income: 3,
        });
      },
      key(s, k) {
        if (k === 'A' && !s.go) s.go = true;
        else if (['1', '2', '3'].includes(k)) s.pick = +k - 1;
        else return false;
      },
      tap(s, x, y) {
        let j = s.dew.findIndex((a) => dist(a.x, a.y, x, y) < 36);
        if (j >= 0) {
          s.money += 2;
          s.dew.splice(j, 1);
          fx(s, x, y, blue);
          return;
        }
        let i = (garden ? bloom : fort).hit(x, y);
        if (i < 0 || s.paths.some((p) => p.includes(i)) || (garden && i % 7 === 6)) return false;
        let t = s.towers.find((t) => t.i === i),
          cost = t ? 3 : prices[s.pick];
        if (t?.lv >= 3) {
          note(s, '已经满级');
          return false;
        }
        if (s.money < cost) {
          note(s, '还需要 ' + (cost - s.money) + (garden ? ' 滴露水' : ' 金币'));
          return false;
        }
        s.money -= cost;
        if (t) t.lv++;
        else s.towers.push({ i, kind: s.pick, lv: 1, cd: 0 });
        if(garden)flowerBirths.set(t||s.towers.at(-1),s.t);
        fx(s, ...spot(s, i));
      },
      step(s, d) {
        if (!s.go) return;
        if (s.sent < s.waves.length && (s.cool -= d) <= 0) {
          enemy(s);
          s.cool = (garden ? 2.36 : 1.76) - s.l * 0.058;
        }
        if ((s.income -= d) <= 0) {
          s.income = 4.1;
          if (garden) {
            s.dew.push({ x: 126 + rand(s, 480), y: 102 });
            if (s.dew.length > 4) s.dew.shift();
          } else s.money++;
        }
        for (let a of s.dew) a.y = Math.min(603, a.y + 23 * d);
        for (let a of s.bugs) {
          let [x, y] = a.trail[a.pos],
            r = dist(x, y, a.x, a.y),
            v = a.speed * d * ((a.slow -= d) > 0 ? 0.5 : 1);
          a.hit -= d;
          if (r <= v) {
            a.pos++;
            a.x = x;
            a.y = y;
            if (a.pos === a.trail.length) {
              a.hp = 0;
              s.hp -= a.boss ? 2 : 1;
              if (s.hp <= 0) return lose(s, '防线被突破了，换一个布阵试试。');
            }
          } else {
            a.x += ((x - a.x) * v) / r;
            a.y += ((y - a.y) * v) / r;
          }
        }
        for (let t of s.towers) {
          if ((t.cd -= d) > 0) continue;
          let [x, y] = spot(s, t.i),
            target = s.bugs.find(
              (a) =>
                a.hp > 0 &&
                (garden ? a.x > x - 18 && Math.abs(a.y - y) < 7 : dist(a.x, a.y, x, y) < 153 + 18 * t.lv),
            );
          if (!target) continue;
          t.cd = [0.84, 1.07, 1.39][t.kind] / (1 + 0.19 * (t.lv - 1));
          s.sparks.push({ x, y, a: target.x, b: target.y, c: t.kind, ttl: 0.16 });
          for (let a of s.bugs)
            if (a.hp > 0 && (a === target || (t.kind === 2 && dist(a.x, a.y, target.x, target.y) < 106))) {
              a.hit = 0.13;
              if (t.kind === 1) a.slow = 1.65;
              a.hp -= t.lv + (t.kind === 2 ? 1 : 0);
              if (a.hp <= 0) {
                s.score++;
                s.money++;
                fx(s, a.x, a.y, gold, 'hit', '+1');
              }
            }
        }
        s.sparks = s.sparks.filter((p) => (p.ttl -= d) > 0);
        s.bugs = s.bugs.filter((a) => a.hp > 0);
        if (s.sent === s.waves.length && !s.bugs.length) win(s, '守住了！成功拦截 ' + s.score + ' 名敌人。');
      },
      draw(s) {
        s.goal =
          (garden ? '露水 ' : '金币 ') +
          s.money +
          '　　♥ ' +
          s.hp +
          '　　来袭 ' +
          s.sent +
          ' / ' +
          s.waves.length;
        base(s, s.goal, s.go ? '点已建单位升级　 ·　 升级费用 3' : '先布防，再点出发');
        (garden ? bloom : fort).each((i, x, y) => {
          let path = s.paths.some((p) => p.includes(i));
          tile(x, y, 84, 81, path ? '#daa866' : i % 2 ? '#62b87c' : '#75ce91');
          if (!path) E(x - 20, y + 23, 9, 4, '#2a8d67');
        });
        for (let path of s.paths) {
          path.slice(1).forEach((i, k) => L(...fort.at(path[k]), ...fort.at(i), '#ffedb2', 7));
          T('⚑', ...fort.at(path.at(-1)), 41, ink);
        }
        if (garden) {
          for (let i = 0; i < 5; i++)
            if (s.waves.slice(s.sent).includes(i))
              tile(
                628,
                bloom.at(i * 7)[1],
                73,
                51,
                s.waves[s.sent] === i ? coral : gold,
                '‹ ' + s.waves.slice(s.sent).filter((v) => v === i).length,
                25,
              );
        }
        let palette = [gold, blue, violet];
        for (let t of s.towers) {
          let [x, y] = spot(s, t.i),
            c = palette[t.kind];
          if (garden) {
            drawFlower(s,t,x,y,c);
          } else if (!Voyage.toy?.('tower', x, y - 7, 37, c)) {
            tile(x, y, 62, 54, ink);
            O(x, y - 6, 24, c, white, 3);
            L(x, y - 7, x + 16, y - 22, ink, 12);
            O(x + 16, y - 22, 4, c);
          }
          T('★'.repeat(t.lv), x, y + 26, 18, white);
        }
        for (let a of s.bugs) {
          let r = a.boss ? 39 : 27;
          if(garden&&!gardenMotion.matches){
            const step=Math.sin(a.x*.19),hit=Math.sin(clamp(a.hit/.13,0,1)*Math.PI);
            E(a.x,a.y+r*.85,r*.79,6,'#125a4b51');
            transform(a.x+6*hit,a.y-3*Math.abs(step),.075*step+.084*hit,1-.094*hit,()=>{
              pet(0,0,r,a.hit>0?white:a.slow>0?blue:a.armor?violet:coral,1);
            });
          }else {
            const lift=Voyage.still?0:Math.sin((a.x+a.y)*.083)**2*r*.2;
            pet(a.x,a.y-lift,r,a.hit>0?white:a.slow>0?blue:a.armor?violet:coral,
              garden?1:a.boss?5:a.armor?1:0);
          }
          B(a.x - r, a.y - r - 14, 2 * r, 8, 4, ink);
          B(a.x - r, a.y - r - 14, (2 * r * a.hp) / a.life, 8, 4, mint);
        }
        for (let p of s.sparks) {
          if(garden&&!gardenMotion.matches){
            const u=clamp(1-p.ttl/.16,0,1),t=1-(1-u)**2;
            const x=p.x+(p.a-p.x)*t;
            L(p.x,p.y,x,p.b,palette[p.c],8*(1-u)+1);
            L(p.x,p.y,x,p.b,white,2);
            O(x,p.b,8*(1-u)+3,white);
            continue;
          }
          L(p.x, p.y, p.a, p.b, palette[p.c], 8);
          L(p.x, p.y, p.a, p.b, white, 3);
        }
        for (let a of s.dew) {
          const breath=gardenMotion.matches?0:Math.sin(s.t*3.2+a.x)*1.5;
          O(a.x,a.y,29+breath,'#9defff5c');
          bead(a.x,a.y,26+breath,blue,'+2');
        }
      },
    });
  const holes = [
    [68, 146],
    [652, 146],
    [68, 360],
    [652, 360],
    [68, 574],
    [652, 574],
  ];
  function cue(s, x, y) {
    s.dx = s.balls[0].x - x;
    s.dy = s.balls[0].y - y;
  }
  add('cushion', {
    guide: '从白球往后拖，松手击球，拉得越远力度越大。把彩球全部送进袋。白球落袋会多消耗一次机会。',
    tip: '看虚线预判球路。靠边的球沿库边轻推，更容易落进角袋。',
    moving: (s) => s.rolling,
    init(s) {
      s.remaining = 1 + Math.floor(s.l / 2);
      s.left = 5 + s.remaining * 4;
      s.balls = range(1 + s.remaining, (i) => ({
        x: i ? 386 + (i % 3) * 66 : 202,
        y: i ? 205 + ((i * 133 + s.l * 45) % 309) : 360,
        vx: 0,
        vy: 0,
        k: i,
      }));
    },
    tap(s, x, y) {
      if (s.rolling) return false;
      cue(s, x, y);
    },
    move(s, x, y) {
      if (!s.rolling) cue(s, x, y);
    },
    cancel(s) {
      s.dx = s.dy = 0;
    },
    restore(s) {
      s.dx = s.dy = 0;
    },
    up(s, x, y) {
      if (s.rolling) return false;
      cue(s, x, y);
      let d = Math.hypot(s.dx, s.dy);
      if (d < 12) return false;
      let v = Math.min(900, d * 4.8);
      s.balls[0].vx = (s.dx / d) * v;
      s.balls[0].vy = (s.dy / d) * v;
      s.rolling = true;
      s.left--;
      s.dx = s.dy = 0;
    },
    step(s, d) {
      if (!s.rolling) return;
      for (let a of s.balls) {
        if (a.gone) continue;
        a.x += a.vx * d;
        a.y += a.vy * d;
        let v = Math.hypot(a.vx, a.vy),
          k = v > 5 ? Math.max(0, 1 - d * (0.74 + 53 / v)) : 0;
        a.vx *= k;
        a.vy *= k;
        if (holes.some((p) => dist(a.x, a.y, ...p) < 37)) {
          a.gone = true;
          fx(s, a.x, a.y);
          if (a.k) s.remaining--;
          else {
            s.left--;
            note(s, '白球进袋，多扣一次');
          }
          continue;
        }
        if (a.x < 85 || a.x > 635) {
          a.x = clamp(a.x, 85, 635);
          a.vx *= -0.9;
        }
        if (a.y < 163 || a.y > 557) {
          a.y = clamp(a.y, 163, 557);
          a.vy *= -0.9;
        }
      }
      for (let a of s.balls)
        for (let b of s.balls)
          if (a.k < b.k && !a.gone && !b.gone) {
            let r = dist(a.x, a.y, b.x, b.y) || 0.001;
            if (r >= 38) continue;
            let dx = (b.x - a.x) / r,
              dy = (b.y - a.y) / r,
              v = Math.max(0, (a.vx - b.vx) * dx + (a.vy - b.vy) * dy) * 0.96;
            a.vx -= v * dx;
            a.vy -= v * dy;
            b.vx += v * dx;
            b.vy += v * dy;
            a.x -= (dx * (38 - r)) / 2;
            a.y -= (dy * (38 - r)) / 2;
            b.x += (dx * (38 - r)) / 2;
            b.y += (dy * (38 - r)) / 2;
          }
      if (!s.remaining) return win(s, '球桌已清空！');
      if (s.balls.every((a) => a.gone || (!a.vx && !a.vy))) {
        s.rolling = false;
        if (s.left <= 0) return lose(s, '击球机会已用完');
        let a = s.balls[0];
        if (a.gone) {
          a.x = 188;
          a.y = range(8, (i) => 182 + 48 * i).find((y) =>
            s.balls.every((b) => b.gone || dist(188, y, b.x, b.y) > 39),
          );
          a.vx = a.vy = 0;
          a.gone = false;
        }
      }
    },
    draw(s, drag) {
      s.goal = '剩余 ' + s.remaining + ' 球　 ·　 可击球 ' + Math.max(0, s.left) + ' 次';
      base(s, s.goal, '向相反方向拖动白球');
      B(23, 98, 674, 524, 46, '#9c5640', gold, 4);
      B(61, 137, 598, 446, 16, grad(137, 446, '#147a74', '#0a514c'), ink, 9);
      for (let p of holes) O(...p, 31, '#061c26', '#754839', 5);
      if (drag && !s.rolling) {
        let a = s.balls[0],
          r = Math.hypot(s.dx, s.dy) || 1;
        for (let j = 1; j < 25; j++) {
          let x = a.x + (j * 14 * s.dx) / r,
            y = a.y + (j * 14 * s.dy) / r;
          if (x > 65 && x < 655 && y > 140 && y < 580) O(x, y, 3, white);
        }
        L(a.x, a.y, a.x - s.dx, a.y - s.dy, gold, 7);
        B(108, 602, 504 * Math.min(1, r / 188), 9, 4, gold);
      }
      for (let a of s.balls) if (!a.gone) {
        bead(a.x,a.y,19,a.k ? colors[a.k] : white);
        if(a.k){
          const u=Voyage.still?0:Math.sin((a.x+.71*a.y)/19);
          O(a.x+u*6,a.y,10,white);
          T(a.k,a.x+u*6,a.y,15,ink);
        }
      }
    },
  });

  const rack = grid(7, 6, 90),
    columns = [3, 2, 4, 1, 5, 0, 6];
  function land(a, x) {
    for (let i = x + 35; i >= 0; i -= 7) if (!a[i]) return i;
    return -1;
  }
  function line(a, i) {
    for (let d of [1, 7, 6, 8]) {
      let n = 1;
      for (let sign of [1, -1])
        for (
          let j = i + d * sign;
          j >= 0 && j < 42 && a[j] === a[i] && Math.abs((j % 7) - ((j - d * sign) % 7)) < 2;
          j += d * sign
        )
          n++;
      if (n >= 4) return true;
    }
    return false;
  }
  function winning(a, k) {
    return columns
      .map((x) => land(a, x))
      .filter((i) => {
        if (i < 0) return false;
        a[i] = k;
        let ok = line(a, i);
        a[i] = 0;
        return ok;
      });
  }
  function cpu(s) {
    let a = s.board,
      immediate = winning(a, 2)[0] ?? winning(a, 1)[0];
    if (immediate !== undefined) return immediate;
    let best = -1,
      max = -Infinity;
    for (let x of columns) {
      let i = land(a, x);
      if (i < 0) continue;
      a[i] = 2;
      let score =
        (s.l >= 7 ? 0 : rand(s) * 6) -
        Math.abs(x - 3) +
        winning(a, 2).length * 2 -
        (s.l >= 4 ? winning(a, 1).length * 10 : 0);
      a[i] = 0;
      if (score > max) {
        max = score;
        best = i;
      }
    }
    return best;
  }
  add('fourfall', {
    aim: true,
    guide: '你执金色先行。按住预览落点，松手落子。横、竖或斜线最先连成四颗就赢。',
    hint(s) {
      let i = winning(s.board, 1)[0] ?? winning(s.board, 2)[0];
      return i === undefined ? '从中间发展，争取同时留下两处连四机会。' : '留意第 ' + (1 + (i % 7)) + ' 列！';
    },
    init(s) {
      // Curated endgames. Read rows left to right, top to bottom.
      const positions = [
        '000000000000000000000000000002200000111002',
        '000000000000000000000000000200000022111012',
        '000000000000000000000000002000200121120112',
        '000000000000000000100000020000012221102112',
        '000000000000000200000010000002221102121112',
        '000000020000001010000202000011201002121221',
        '000000000000000102000010120202121220211121',
        '000001000200100120020021002021100111222012',
      ];
      s.board = [...positions[s.l - 1]].map(Number);
    },

    tap(s, x, y) {
      if (s.wait > 0) return false;
      let c = rack.hit(x, 135),
        i = land(s.board, c);
      if (c < 0 || i < 0) return false;
      s.board[i] = 1;
      s.last = i;
      Voyage.depart?.(s,i,[rack.at(i)[0],94],-1,.24);
      fx(s, ...rack.at(i));
      if (line(s.board, i)) return win(s, '四子连线！');
      s.wait = 0.39;
    },
    moving: (s) => s.wait > 0,
    step(s, d) {
      if (!(s.wait > 0) || (s.wait -= d) > 0) return;
      let i = cpu(s);
      if (i < 0) return lose(s, '棋盘满了，平局。');
      s.board[i] = 2;
      s.last = i;
      Voyage.depart?.(s,i,[rack.at(i)[0],94],-1,.24);
      fx(s, ...rack.at(i), coral, 'hit');
      if (line(s.board, i)) lose(s, '红方先连成四颗。');
      else if (s.board.every(Boolean)) lose(s, '平局，再来一盘。');
    },
    draw(s, drag) {
      s.goal = s.wait > 0 ? '红方思考中' : '我方落子　 ·　 先连四颗';
      base(s, s.goal, '金色是我方　 ·　 红色是对手');
      B(40, 84, 640, 554, 28, '#29577e', blue, 5);
      const column = drag && !(s.wait > 0) ? rack.hit(drag.x, 135) : -1;
      const preview = column < 0 ? -1 : land(s.board, column);
      rack.each((i, x, y) => {
        let k = s.board[i];
        O(x, y, 39, ink);
        if (k) Voyage.place(s,i,x,y,(a,b)=>{
          bead(a,b,36,k===1?gold:coral,k===1?'★':'◆');
          if (s.last===i) O(a,b,39,null,white,4);
        });
        if (preview === i) O(x, y, 34, '#ffd46577', gold, 4);
        else if (i < preview && i % 7 === column) O(x, y, 5, gold);
      });
    },
  });
  const arena = grid(6, 7, 79),
    ranks = ['', '鼠', '猫', '狼', '象'];
  function moves(s, k) {
    let a = [];
    s.board.forEach((v, i) => {
      if (Math.sign(v) !== k) return;
      for (let d = 0; d < 4; d++) {
        let j = arena.next(i, d);
        if (j < 0 || s.rocks.includes(j)) continue;
        let w = s.board[j];
        if (w * k > 0) continue;
        let p = Math.abs(v),
          q = Math.abs(w);
        if (!q || (p === 1 && q === 4) || (p >= q && !(p === 4 && q === 1))) a.push([i, j]);
      }
    });
    return a;
  }
  function march(s, i, j) {
    Voyage.depart?.(s,s.board[i],arena.at(i),14,.195);
    let k = Math.sign(s.board[i]);
    s.board[j] = s.board[i];
    s.board[i] = 0;
    s.sel = -1;
    fx(s, ...arena.at(j), k > 0 ? mint : coral);
    if (j === (k > 0 ? 2 : 39) || !moves(s, -k).length)
      return k > 0 ? win(s, '夺旗成功！') : lose(s, '旗帜失守了。');
    if (k > 0) s.wait = 0.38;
  }
  add('den', {
    drop: s => s.sel >= 0 && ((x, y) => !(s.board[arena.hit(x, y)] > 0)),
    guide:
      '我方绿色，拖动物到亮格或分两次点。每回合走一格，强者吃弱者或同级，只有鼠能以小胜大吃象。抢到顶端的旗帜。',
    tip: '象不能吃鼠。利用石头挡路，一边防守，一边从另一侧突袭。',
    init(s) {
      s.board = Array(42).fill(0);
      s.sel = -1;
      s.rocks = shuffle(
        s,
        range(12, (i) => 12 + i),
      ).slice(0, 1 + Math.floor(s.l / 2));
      shuffle(s, [1, 2, 3, 4]).forEach((k, i) => (s.board[31 + i] = k));
      shuffle(s, [1, 2, 3, 4])
        .slice(0, 2 + Math.floor(s.l / 3))
        .forEach((k, i) => (s.board[7 + i] = -k));
    },
    tap(s, x, y) {
      if (s.wait > 0) return false;
      let i = arena.hit(x, y);
      if (i < 0) return false;
      if (s.board[i] > 0) {
        s.sel = i;
        return;
      }
      if (!moves(s, 1).some(([a, b]) => a === s.sel && b === i)) return false;
      march(s, s.sel, i);
    },
    moving: (s) => s.wait > 0,
    step(s, d) {
      if (!(s.wait > 0) || (s.wait -= d) > 0) return;
      let best = -Infinity,
        p;
      for (let [i, j] of moves(s, -1)) {
        let v =
          rand(s) * (6 - 0.5 * s.l) +
          (j === 39 ? 100 : 0) +
          s.board[j] * 5 +
          Math.floor(j / 6) -
          Math.abs((j % 6) - 3) * 0.53;
        if (v > best) {
          best = v;
          p = [i, j];
        }
      }
      if (p) march(s, ...p);
    },
    draw(s) {
      s.goal = s.wait > 0 ? '对手行动' : '绿方行动　 ·　 夺取红旗';
      base(s, s.goal, '象 ＞ 狼 ＞ 猫 ＞ 鼠　 ·　 鼠克象');
      let steps = moves(s, 1)
        .filter((a) => a[0] === s.sel)
        .map((a) => a[1]);
      arena.each((i, x, y) => {
        tile(
          x,
          y,
          74,
          70,
          steps.includes(i) || s.sel === i
            ? gold
            : s.rocks.includes(i)
              ? '#52647c'
              : i === 2
                ? coral
                : i === 39
                  ? mint
                  : '#467987',
          s.rocks.includes(i) ? '▲' : i === 2 || i === 39 ? '⚑' : '',
          34,
        );
        let v = s.board[i];
        if (v) Voyage.place(s,v,x,y,(a,b)=>bead(a,b,31,v>0?mint:coral,ranks[Math.abs(v)]));
      });
    },
  });
  add('campfire', {
    guide: '每天有三次行动。采集木材、生火做饭、扎营，雾天少收木材。每天结束会吃掉一份食物，按期完成委托。',
    tip: '晴天采木，雾天可以煮饭和扎营。每天第三次行动前记得检查食物。',
    init(s) {
      Object.assign(s, {
        day: 0,
        max: 4 + Math.floor(s.l / 2),
        wood: 3,
        food: 3,
        turn: 3,
        camps: 0,
        need: 2 + Math.floor(s.l / 2),
        weather: range(10, (i) => (s.l + i * 2) % 5 < 2),
        logs: 2 + s.l,
      });
    },
    tap(s, x, y) {
      let i = grid(2, 2, 214, 425).hit(x, y);
      if (i < 0) return false;
      if (i === 0) s.wood += s.weather[s.day] ? 2 : 4;
      if (i === 1) s.food += 2;
      if (i === 2) {
        if (s.wood < 1) {
          note(s, '煮饭需要一份木材');
          return false;
        }
        s.wood--;
        s.food += 4;
      }
      if (i === 3) {
        if (s.wood < 3 || s.food < 1) {
          note(s, '扎营需要 3 份木材和 1 份食物');
          return false;
        }
        s.wood -= 3;
        s.food--;
        s.camps++;
      }
      fx(s, x, y);
      Voyage.depart?.(s,i,grid(2,2,214,425).at(i),24,.24);
      if (s.camps >= s.need && s.wood >= s.logs) return win(s, '营地建成，储备也已送达。');
      if (--s.turn === 0) {
        if (--s.food < 0) return lose(s, '食物不足，队员们先回家了。');
        if (++s.day === s.max) return lose(s, '远征结束，委托还未完成。');
        s.turn = 3;
      }
    },
    draw(s) {
      s.goal = '营地 ' + s.camps + ' / ' + s.need + '　木材 ' + s.wood + ' / ' + s.logs;
      base(
        s,
        '第 ' +
          (s.day + 1) +
          ' / ' +
          s.max +
          ' 天　 ·　 ' +
          (s.weather[s.day] ? '大雾' : '晴天') +
          '　 ·　 剩 ' +
          s.turn +
          ' 次',
        s.goal,
      );
      tile(360, 145, 550, 80, white, '木材 ' + s.wood + '　　　食物 ' + s.food + '　　　营地 ' + s.camps, 29);
      grid(2, 2, 214, 425).each((i, x, y) => {
        tile(x, y, 201, 190, colors[i + 1]);
        const icon = !!Voyage.toy;
        Voyage.place(s,i,x,y,(a,b)=>Voyage.toy?.(['pine','berries','stew','tent'][i],a,b-48,34));
        T(['采木', '采果', '煮饭', '扎营'][i], x, y + (icon ? 18 : -46), 36, ink);
        T(
          ['木材 +' + (s.weather[s.day] ? 2 : 4), '食物 +2', '木 −1　食 +4', '木 −3　食 −1'][i],
          x,
          y + (icon ? 62 : 36),
          25,
          ink,
          195,
        );
      });
    },
  });
  add('mooninn', {
    drop: (s, x, y) => y >= 389 && y < 614 && s.line[grid(4, 1, 159, 504).hit(x, 504)] && ((x, y) => y < 366),
    guide: '拖旅客到空房，或依次点选旅客和房间。房间颜色匹配每晚多赚 2 枚星币，退房时结算。拨到次日会换一批客人。',
    buttons: [['A', '次日']],
    tip: '最后一晚只安排住一晚的客人。优先照顾能及时退房的旅客。',
    init(s) {
      s.day = 1;
      s.days = 4 + Math.floor(s.l / 2);
      s.rooms = range(3 + Number(s.l > 4), (i) => ({ k: i % 3, guest: null }));
      s.need = (s.days * s.rooms.length * (2.4 + s.l * 0.14)) | 0;
      visitors(s);
    },
    key(s, k) {
      if (k !== 'A') return false;
      for (let r of s.rooms)
        if (r.guest && !--r.guest.left) {
          let a = r.guest;
          s.score += (a.rate + (a.k === r.k ? 2 : 0)) * a.stay;
          r.guest = null;
        }
      if (s.score >= s.need) return win(s, '旅店赚到了 ' + s.score + ' 枚星币');
      if (++s.day > s.days) return lose(s, '营业结束。还差 ' + (s.need - s.score) + ' 枚星币。');
      visitors(s);
    },
    tap(s, x, y) {
      if (y >= 389 && y < 614) {
        let j = grid(4, 1, 159, 504).hit(x, 504);
        if (s.line[j]) s.sel = j;
        return;
      }
      if (y < 113 || y >= 366) return false;
      let r = s.rooms[grid(s.rooms.length, 1, 615 / s.rooms.length, 236).hit(x, 236)],
        a = s.line[s.sel];
      if (!a || !r || r.guest) return false;
      Voyage.depart?.(s,a,[122+s.sel*159,473],52,.27);
      r.guest = a;
      s.line[s.sel] = null;
      s.sel = s.line.findIndex(Boolean);
      fx(s, x, y);
    },
    draw(s) {
      s.goal = '星币 ' + s.score + ' / ' + s.need;
      base(
        s,
        '第 ' + Math.min(s.day, s.days) + ' / ' + s.days + ' 晚　 ·　 ' + s.goal,
        '空房显示总房费　·　同色每晚 +2　·　离店结账',
      );
      grid(s.rooms.length, 1, 615 / s.rooms.length, 222).each((i, x, y) => {
        let r = s.rooms[i];
        tile(x, y, 574 / s.rooms.length, 206, colors[r.k]);
        T('0' + (i + 1), x, 154, 28, ink);
        if (r.guest) Voyage.place(s,r.guest,x,y,(a,b)=>pet(a,b,39,colors[r.guest.k],r.guest.k));
        const quote = s.line[s.sel];
        if (!r.guest && quote) {
          const bonus = r.k === quote.k ? 2 : 0;
          T('★ ' + ((quote.rate + bonus) * quote.stay), x, y, 32, ink);
        }
        T(r.guest ? '剩 ' + r.guest.left + ' 晚' : '空房', x, y + 60, 28, ink);
      });
      T('候客厅　 /　 每晚报价', 360, 370, 25);
      s.line.forEach((a, i) => {
        if (!a) return;
        let x = 122 + i * 159;
        tile(x, 511, 139, 194, s.sel === i ? gold : white);
        pet(x, 473, 38, colors[a.k], a.k);
        T(a.stay + ' 晚', x, 541, 25, ink);
        T('★ ' + a.rate, x, 579, 26, ink);
      });
    },
  });
  function visitors(s) {
    s.sel = 0;
    s.line = range(4, () => {
      let stay = 1 + rand(s, Math.min(3, s.days - s.day + 1));
      return { k: rand(s, 3), rate: 3 + rand(s, 4), stay, left: stay };
    });
  }
  function swim(s, x, y) {
    s.tx = x;
    s.ty = y;
  }
  add('minnows', {
    live: true,
    buttons: arrows,
    guide: '按住或拖动游向目标，也可以按方向键。吃下数字不大于自己的小鱼，避开大鱼和洋流。',
    tip: '保持在屏幕中央，留意从左右两侧出现的鱼。每吃三条成长一级。',
    init(s) {
      Object.assign(s, {
        x: 360,
        y: 360,
        tx: 360,
        ty: 360,
        hp: 4,
        need: 6 + 2 * s.l,
        level: 1,
        timer: 0,
        inv: 0,
        shoal: [],
      });
    },
    tap: swim,
    move: swim,
    step(s, d, h) {
      let dx = +!!h.R - !!h.L,
        dy = +!!h.D - !!h.U;
      if (dx || dy) {
        s.tx = s.x + dx * 60;
        s.ty = s.y + dy * 60;
      }
      let k = clamp((325 * d) / (dist(s.x, s.y, s.tx, s.ty) || 1), 0, 1);
      s.x = clamp(s.x + (s.tx - s.x) * k, 45, 675);
      s.y = clamp(s.y + (s.ty - s.y) * k + Math.sin(s.t + s.x / 125) * d * (22 + 8 * s.l), 95, 665);
      s.inv -= d;
      if ((s.timer -= d) < 0) {
        let v = pick(s, [1, -1]);
        s.shoal.push({
          x: v === 1 ? -81 : 801,
          y: 117 + rand(s, 510),
          vx: v * (73 + rand(s, 94) + 6 * s.l),
          rank: Math.max(1, s.level + rand(s, 5) - 2),
        });
        s.timer = 0.74 - 0.043 * s.l;
      }
      for (let a of s.shoal) {
        a.x += a.vx * d;
        a.y += Math.cos(s.t * 2 + a.rank) * 41 * d;
        if (dist(a.x, a.y, s.x, s.y) < 32 + 2.4 * (s.level + a.rank)) {
          if (a.rank <= s.level) {
            fx(s, a.x, a.y);
            a.out = true;
            s.level = 1 + Math.floor(++s.score / 3);
            if (s.score === s.need) return win(s, '小鱼长大了，成功穿过洋流！');
          } else if (s.inv <= 0) {
            s.inv = 1.5;
            fx(s, s.x, s.y, coral, 'hit');
            if (--s.hp === 0) return lose(s, '遇到大鱼记得绕行。');
          }
        }
      }
      s.shoal = s.shoal.filter((a) => !a.out && a.x > -90 && a.x < 810);
    },
    draw(s) {
      s.goal = '成长 ' + s.score + ' / ' + s.need + '　　♥ ' + s.hp;
      base(s, s.goal);
      for (let i = 0; i < 34; i++)
        O(25 + ((i * 223) % 685), 710 - ((i * 186 + s.t * 43) % 620), (i % 6) + 3, null, '#affaff6b', 2);
      for (let a of s.shoal) {
        fish(a.x, a.y, 26 + 4 * a.rank, a.rank <= s.level ? mint : coral, Math.sign(a.vx));
        T(a.rank, a.x, a.y, 20, ink);
      }
      if (s.inv > 0) O(s.x, s.y, 55, '#fffa', blue);
      fish(s.x, s.y, 37 + 4 * s.level, gold, s.tx > s.x ? 1 : -1);
      T(s.level, s.x, s.y, 26, ink);
    },
  });
})();
