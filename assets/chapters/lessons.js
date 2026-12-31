'use strict';
(() => {
  const {
    add,
    rules,
    clamp,
    dist,
    range,
    grid,
    rand,
    pick,
    shuffle,
    fx,
    note,
    win,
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
    bead,
    pet,
    fish,
    base,
    ctx,
  } = Voyage;
  // Only the two chapters with modeled toys need WebGL. The canvas artwork
  // remains playable during module loading or if the device lacks WebGL2.
  let drawToys, loadingToys = false;
  if (typeof document !== 'undefined' && typeof location !== 'undefined') {
    const id = new URL(location.href).searchParams.get('id');
    if (id === 'aquarium' || id === 'icecream') {
      loadingToys = true;
      import('../js/miniatures.js')
        .then((art) => { drawToys = art.chapterToys(id); })
        .catch(() => { drawToys = null; })
        .finally(() => { loadingToys = false; });
    }
  }

  // Presentation-only gestures follow the chapter clock. Undo swaps out the
  // state object, so it also discards in-flight gestures without saving them.
  const quiet = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)');
  const gestures = new WeakMap();
  function respond(s, detail) {
    if (!quiet.matches) gestures.set(s, { start: s.t, ...detail });
  }
  function gesture(s) {
    const g = gestures.get(s);
    if (!g || quiet.matches) return null;
    const t = (s.t - g.start) / .29;
    if (t >= 1) return null;
    return { ...g, t, wave: Math.sin(t * Math.PI), ease: t * t * (3 - 2 * t) };
  }

  const row = (n, y, u = 600 / n) => grid(n, 1, u, y);
  function round(s) {
    gestures.delete(s);
    s.ttl = 0;
    fx(s, 360, 300, mint, 'collect', '答对了');
    if (++s.score === s.total) return win(s, '完成了全部 ' + s.total + ' 个任务！');
    rules[s.id].task(s);
  }
  function intro(s, title, sub) {
    s.goal = title + '　' + s.score + ' / ' + s.total;
    base(s, title, sub);
    const start = 360 - (s.total - 1) * 28;
    L(start, 108, 720 - start, 108, '#153352', 8);
    range(s.total, (i) => {
      const x = start + i * 56;
      O(x, 108, 18, '#163755', i === s.score ? white : '#659eb3', 3);
      if (i < s.score) star(x, 108, 16, gold);
      else T(i + 1, x, 108, 22, i === s.score ? gold : '#9abed1');
    });
  }
  function quiz(id, g) {
    add(id, {
      init(s) {
        s.total = 3;
        g.task(s);
      },
      ...g,
      moving: (s) => !!g.moving?.(s) || !!gesture(s),
    });
  }
  const characters =
    '河 氵 水流汇成大江|林 木 成片的树木|晴 日 太阳高照的天气|跑 足 比走更快|猫 犭 爱吃鱼的小动物|草 艹 绿油油的地被植物|唱 口 用声音表演歌曲|灯 火 夜晚照明用|饭 饣 米煮熟以后|钟 钅 有时针和分针|星 日 夜空里发亮|拍 扌 用手打节奏|船 舟 在水上载人|路 足 通往远方|伞 人 打开就能遮雨|蜜 虫 蜜蜂酿的甜食|梦 夕 睡着时看到的故事|根 木 树在地下的部分|窗 穴 屋里透光的地方|雪 雨 白色的冰晶飘落|蝴 虫 组成“＿蝶”|潮 氵 海水定时涨落|暖 日 春天温度回升|篮 竹 编织的提物用具'
      .split('|')
      .map((x) => x.split(' '));
  quiz('hanzi', {
    guide: '结合偏旁和谜面，找出符合两条线索的字。',
    hint: (s) => '用“' + s.q[0] + '”组词试试看。',
    task(s) {
      s.q = characters[(s.l - 1) * 3 + s.score];
      s.opts = shuffle(s, [
        s.q,
        ...shuffle(
          s,
          characters.filter((q) => q !== s.q),
        ).slice(0, s.l < 4 ? 2 : 3),
      ]).map((q) => q[0]);
    },
    tap(s, x, y) {
      let i = row(s.opts.length, 501).hit(x, y);
      if (i < 0) return false;
      if (s.opts[i] === s.q[0]) round(s);
      else {
        respond(s, { i });
        note(s, '再读一遍谜面，看看偏旁。');
      }
    },
    draw(s) {
      intro(s, '字谜信箱', '选出藏在谜面里的汉字');
      tile(360, 279, 586, 242, '#fff3d9');
      for (const x of [86, 634]) {
        tile(x, 278, 22, 269, '#c47d45');
        for (const y of [161, 380]) B(x - 12, y, 24, 14, 3, gold);
      }
      for (const d of [-1, 1]) {
        const x = 360 + d * 191;
        L(x, 276, x + 43 * d, 211, '#4e8166', 4);
        for (const k of [0, 1, 2]) {
          const dx = x + d * (k * 16 + 8), y = 265 - 23 * k;
          transform(dx, y, d * (k === 1 ? -.65 : .75), 1, () => {
            E(0, -13, 8, 19, k === 1 ? '#70bd81' : '#a2c970');
            L(0, -2, 0, -24, '#d8ea97', 2);
          });
        }
      }
      B(299, 174, 122, 122, 6, '#fffdf1', '#d69780', 3);
      for (let i = -5; i < 5; i++) {
        L(360, 235 + i * 12, 360, 240 + i * 12, '#d69780', 2);
        L(360 + i * 12, 235, 365 + i * 12, 235, '#d69780', 2);
      }
      T(s.q[1], 360, 235, 82, '#b34945');
      T(s.q[2], 360, 350, 34, ink, 510);
      row(s.opts.length, 501).each((i, x, y) => {
        const tap = gesture(s);
        if (tap?.i === i) x += Math.sin(4 * Math.PI * tap.t) * tap.wave * 6;
        tile(x, y, 128, 134, tap?.i === i ? '#ffddc0' : white, s.opts[i], 67);
        B(x - 52, y - 55, 104, 110, 12, null, '#bd745577', 3);
      });
    },
  });
  quiz('mathtrain', {
    guide: '找出问号车厢上的数，点下方数字让列车出发。',
    tip: '缺的是被减数时，要把差和减数相加。',
    task(s) {
      let a = 2 + rand(s, s.l * 4),
        b = 1 + rand(s, 2 + s.l),
        op = s.l >= 7 && s.score !== 1 ? '×' : s.l >= 2 && (s.l + s.score) % 2 ? '−' : '+';
      if (op === '−' && a < b) [a, b] = [b, a];
      if (op === '×') a = (a % 8) + 2;
      s.eq = [a, op, b, '=', op === '+' ? a + b : op === '−' ? a - b : a * b];
      s.gap = s.l <= 2 ? 4 : pick(s, [0, 2, 4]);
      let n = s.eq[s.gap];
      s.opts = shuffle(s, [
        n,
        ...shuffle(
          s,
          range(12, (i) => i + Math.max(0, n - 6)).filter((i) => i !== n),
        ).slice(0, 4),
      ]);
    },
    tap(s, x, y) {
      let i = row(5, 526).hit(x, y);
      if (i < 0) return false;
      if (s.opts[i] === s.eq[s.gap]) round(s);
      else {
        respond(s, { i });
        note(s, '试着把这个数代回算式');
      }
    },
    draw(s) {
      intro(s, '补齐列车算式', '点击数字，装上缺失的车厢');
      for (let i = 0; i < 7; i++) E(53 + i * 104, 354, 92, 81 - (i * 13) % 42, '#88e8d125');
      for (const side of [-1, 1]) {
        const x = 360 + side * 244;
        B(x - 45, 185, 90, 64, 9, side < 0 ? '#ea6956' : '#32a1aa');
        B(x - 36, 191, 72, 36, 5, '#bfe8f5');
        B(x - 54, 170, 108, 18, 7, gold);
        L(x, 191, x, 213, '#24688c', 6);
        for (const dx of [-21, 14]) L(x + dx, 205, x + dx + 7, 195, white, 4);
        B(x + side * 58 - 11, 197, 22, 23, 5, '#396a83');
        B(x + side * 58 - 16, 189, 32, 11, 4, '#ff9660');
      }
      B(33, 345, 654, 25, 6, '#39435b');
      for (let i = 0; i < 18; i++) B(49 + i * 36, 347, 13, 21, 3, '#947053');
      L(80, 300, 650, 300, ink, 12);
      row(5, 268, 128).each((i, x, y) => {
        tile(x, y, 118, 110, i === s.gap ? gold : i % 2 ? '#aae6ed' : white, i === s.gap ? '?' : s.eq[i], 50);
        B(x - 57, 301, 114, 16, 6, i % 2 ? '#14878c' : '#d75341');
        for (const a of [-44, 44]) O(x + a, 309, 4, white);
        for (let a of [-29, 29]) {
          O(x + a, 330, 20, ink);
          O(x + a, 330, 12, blue);
          for (let k = 0; k < 3; k++) {
            const r = k * tau / 6;
            L(x + a + 10 * Math.cos(r), 330 + 10 * Math.sin(r),
              x + a - 10 * Math.cos(r), 330 - 10 * Math.sin(r), white, 2);
          }
          O(x + a, 330, 5, white);
        }
      });
      const tap = gesture(s);
      row(5, 526).each((i, x, y) => {
        const offset = tap?.i === i ? 9 * tap.wave : 0;
        tile(x, y + offset, 101, 98, offset ? '#ffce94' : mint, s.opts[i], 43);
      });
    },
  });
  const parts =
    '明日月 好女子 休亻木 林木木 众人从 朋月月 妈女马 们亻门 说讠兑 早日十 尖小大 杏木口 叶口十 和禾口 清氵青 苗艹田 花艹化 思田心 语讠吾 悦忄兑 泳氵永 笋⺮尹 岩山石 尘小土'.split(
      ' ',
    );
  const lines =
    '小猫 在 睡觉|我 爱 读书|小鸟 飞过 树梢|鱼儿 游进 水草里|白云 飘过 山顶|风筝 飞上 蓝天|小鹿 在 河边 喝水|燕子 衔来 一根 树枝|月亮 躲进 厚厚的 云里|我们 要 爱护 花草|妈妈 给我 讲 故事|你 喜欢 什么 颜色|小兔 蹦蹦跳跳地 跑回了 家|我 把 雨伞 借给 同学|雨水 顺着 屋檐 滴了 下来|爸爸 带我 去 海边 看日出|小熊 用 蜂蜜 做了 蛋糕|春风 把 柳枝 吹绿 了|夜空中 闪烁着 许多 明亮的 星星|姐姐 把 画好的 明信片 寄给 奶奶|小船 顺着 清澈的 小溪 漂向 远方|我们 约好 明天 一起 去 郊游|我 想 把 这本书 送给 你|愿 远方的 朋友 每天 都 快乐'.split(
      '|',
    );
  for (const word of [true, false])
    quiz(word ? 'wordbuilder' : 'sentencepost', {
      guide: word
        ? '看目标字，按从左到右或从上到下的顺序选部件。'
        : '点词语排成一句通顺的话，从提示词开始。点已填区域可退回。',
      hint: (s) => s.answer.join(' → '),
      task(s) {
        const j = (s.l - 1) * 3 + s.score;
        s.target = word ? parts[j][0] : lines[j].split(' ')[0];
        s.answer = word ? [...parts[j].slice(1)] : lines[j].split(' ');
        s.used = [];
        s.opts = shuffle(
          s,
          word
            ? s.answer.concat(
                shuffle(
                  s,
                  [...'氵口女子木艹日月亻人'].filter((x) => !s.answer.includes(x)),
                ).slice(0, 2),
              )
            : s.answer,
        );
        if (s.opts.join('') === s.answer.join('')) s.opts.reverse();
      },
      tap(s, x, y) {
        if (y > 260 && y < 406 && s.used.length) {
          s.used.pop();
          return;
        }
        const i = tray(s).hit(x, y);
        if (i < 0 || i >= s.opts.length || s.used.includes(i)) return false;
        respond(s, { slot: s.used.length });
        s.used.push(i);
        if (s.used.length === s.answer.length) {
          const wrong = s.used.findIndex((j, k) => s.opts[j] !== s.answer[k]);
          if (wrong < 0) round(s);
          else {
            s.used.length = wrong;
            note(s, word ? '再看看左右和上下的位置' : wrong ? '前面排对啦，继续接下去' : '开头是“' + s.target + '”');
          }
        }
      },
      draw(s) {
        intro(
          s,
          word ? '拼出这个字' : '把信写完整',
          word ? '点两个部件合成汉字' : '点词块填入　 ·　 点信纸退回',
        );
        if (word) {
          tile(360, 195, 116, 116, '#fff5da', s.target, 77, '#a6493b');
          for (const dx of [-1, 1]) {
            const above = '众早尖杏苗花思笋岩尘'.includes(s.target);
            for (const n of [-1, 1]) {
              B(360 + dx * 150 + (above ? 0 : n * 20) - (above ? 36 : 16),
                195 + (above ? n * 20 : 0) - (above ? 16 : 36),
                above ? 72 : 32, above ? 32 : 72, 7, n === dx ? gold : '#dbfdff46');
            }
          }
        } else {
          tile(360, 199, 510, 96, '#fbe3b3', '开头是「' + s.target + '」', 34);
          transform(566, 184, .18, 1, () => {
            B(-31, -35, 62, 70, 2, white);
            B(-25, -29, 50, 58, 0, coral);
            star(0, 0, 21, white);
          });
        }
        tile(360, 337, 624, 128, '#fff7df');
        const n = s.answer.length;
        row(n, 335, 586 / n).each((k, x, y) => {
          const span = 586 / n - 10;
          const text = s.opts[s.used[k]];
          B(x - span / 2, y - 44, span, 88, 13, text ? '#c2efdf' : '#fff9ee', k === s.used.length ? '#b87232' : '#dfc3a1', 3);
          const tap = gesture(s);
          if (tap?.slot === k && text) y += (1 - tap.ease) * 22;
          if (text) {
            P([x + span/2 - 23, y - 43, x + span/2 - 5, y - 26, x + span/2 - 23, y - 26], '#6ec1ad');
          }
          T(text || k + 1, x, y, !text ? 29 : word ? 64 : 35, text ? ink : '#ac8769', span - 10);
        });
        tray(s).each((i, x, y) => {
          if (i < s.opts.length)
            tile(
              x,
              y,
              word ? 118 : 178,
              word ? 110 : 80,
              s.used.includes(i) ? '#386283' : white,
              s.used.includes(i) ? '✓' : s.opts[i],
              word ? 52 : 32,
            );
        });
      },
    });
  function tray(s) {
    return s.id === 'wordbuilder'
      ? row(4, 520, 140)
      : {
          hit(x, y) {
            return (
              row(3, 461).hit(x, 461) +
              (Math.abs(y - 510) > 101 || x < 60 || x >= 660 ? -20 : y > 510 ? 3 : 0)
            );
          },
          each(fn) {
            s.opts.forEach((_, i) => fn(i, 160 + (i % 3) * 200, 458 + Math.floor(i / 3) * 105));
          },
        };
  }

  function clockTime(n) {
    return (Math.floor(n / 60) % 12 || 12) + ' : ' + String(n % 60).padStart(2, '0');
  }
  function hand(i, r) {
    return [360 + Math.sin((i * tau) / 60) * r, 380 - Math.cos((i * tau) / 60) * r];
  }
  quiz('bearclock', {
    guide: '先点表盘设置小时，再点一次设置分钟。蓝字表示分钟，拨好点出发。',
    buttons: (s) => [
      ['H', '时针', s.hour],
      ['M', '分针', !s.hour],
      ['A', '出发'],
    ],
    task(s) {
      let a = rand(s, 12) * 60 + rand(s, Math.min(12, s.l * 2)) * 5;
      s.offset = s.l <= 4 ? 0 : 5 * (1 + rand(s, 3 * s.l - 9));
      s.at = a;
      s.target = (a + s.offset) % 720;
      s.time = (a + 65) % 720;
      s.hour = true;
    },
    hint: (s) =>
      '短针指向 ' +
      (Math.floor(s.target / 60) || 12) +
      ' 点附近，长针对准 ' +
      ((s.target % 60) / 5 || 12) +
      '。',
    key(s, k) {
      if (k === 'A') {
        if (s.time === s.target) round(s);
        else note(s, '当前是 ' + clockTime(s.time) + '，还要再调一调');
      } else s.hour = k === 'H';
    },
    tap(s, x, y) {
      const radius = dist(x, y, 360, 380);
      if (radius > 253 || radius < 35) return false;
      let d = (12 + Math.round((Math.atan2(x - 360, 380 - y) * 12) / tau)) % 12;
      respond(s, { from: s.time });
      s.time = s.hour ? d * 60 + (s.time % 60) : Math.floor(s.time / 60) * 60 + d * 5;
      s.hour = !s.hour;
    },
    draw(s) {
      intro(
        s,
        s.offset ? clockTime(s.at) + ' 再过 ' + s.offset + ' 分钟' : '发车时间　' + clockTime(s.target),
        '正在拨动' + (s.hour ? '短时针' : '长分针') + '　 ·　 ' + clockTime(s.time),
      );
      for (const side of [-1, 1]) {
        bead(360 + side * 165, 210, 65, '#d78e4d');
        O(360 + side * 165, 210, 42, '#ffb587');
      }
      bead(360, 380, 237, '#d98b4d');
      O(360, 380, 220, '#fff5dc', gold, 4);
      O(360, 380, 96, '#ffdfa9');
      O(360, 380, s.hour ? 165 : 122, null, s.hour ? '#d4652725' : '#4ac2ff40', s.hour ? 42 : 31);
      for (const side of [-1, 1]) {
        O(360 + side * 41, 354, 7, '#854223');
        O(358 + side * 41, 351, 2, white);
        E(360 + side * 59, 372, 12, 6, '#fa9776');
      }
      E(360, 402, 33, 23, '#fff2d4');
      L(350, 405, 360, 411, '#995334', 4);
      L(370, 405, 360, 411, '#995334', 4);
      for (let i = 0; i < 60; i++) {
        L(...hand(i, 207), ...hand(i, i % 5 ? 198 : 188), ink, i % 5 ? 2 : 5);
        if (i % 5 === 0) {
          T(i / 5 || 12, ...hand(i, 165), s.hour ? 38 : 31, ink);
          T(String(i).padStart(2, '0'), ...hand(i, 122), s.hour ? 19 : 28, '#13779c');
        }
      }
      const tap = gesture(s);
      const angle = (period) => {
        if (!tap) return s.time;
        const delta = ((s.time - tap.from) % period + 1.5 * period) % period - period / 2;
        return tap.from + delta * tap.ease;
      };
      const hours = angle(720) / 12, minutes = angle(60);
      L(...hand(hours + 30, 16), ...hand(hours, 63), '#b54728', 18);
      L(...hand(minutes + 30, 19), ...hand(minutes, 98), '#18759a', 10);
      const selected = s.hour ? hours : minutes;
      O(...hand(selected, s.hour ? 63 : 98), 11, white, s.hour ? '#b54728' : '#18759a', 6);
      bead(360, 380, 15, gold);
    },
  });
  const guests = (s) => row(s.n, 306, 610 / s.n);
  quiz('fairshare', {
    guide: '点小动物分一块，点数字收回一块。点餐盘让每位客人各拿一块。每人分得一样多，剩下的留在餐盘。',
    buttons: [['A', '分好啦']],
    task(s) {
      s.n = 2 + Math.floor((s.l - 1) / 2);
      s.share = 1 + rand(s, 2 + s.score + Math.floor(s.l / 4));
      s.all = s.share * s.n + (s.l >= 5 ? rand(s, s.n) : 0);
      s.left = s.all;
      s.given = range(s.n, () => 0);
    },
    hint: (s) => '每人分 ' + s.share + ' 块，留下 ' + (s.all % s.n) + ' 块。',
    tap(s, x, y) {
      if (y >= 436 && y <= 622 && x >= 75 && x <= 645) {
        if (s.left < s.n) {
          note(s, '不够再分一轮了，检查每位客人的数量吧');
          return;
        }
        respond(s,{ all:true });
        s.left -= s.n;
        s.given = s.given.map((v) => v + 1);
        fx(s, x, y, gold);
        return;
      }
      let i = guests(s).hit(x, 306);
      if (y < 156 || y > 436 || i < 0) return false;
      if (y >= 333 || !s.left || s.given[i] > s.share) {
        if (!s.given[i]) return false;
        s.left++;
        s.given[i]--;
      } else {
        respond(s,{ i });
        s.given[i]++;
        s.left--;
        fx(s, x, y);
      }
    },
    key(s, k) {
      if (k !== 'A') return false;
      if (s.given.every((n) => n === s.share)) round(s);
      else note(s, s.given.some((n) => n !== s.given[0]) ? '每人要一样多哦' : '还可以再分一轮！');
    },
    draw(s) {
      intro(s, s.all + ' 块点心分给 ' + s.n + ' 位客人', '点餐盘分一轮　 ·　 还剩 ' + s.left + ' 块');
      const tap = gesture(s);
      guests(s).each((i, x, y) => {
        tile(x, y, 570 / s.n, 226, '#fff2d0');
        const bounce = tap?.all || tap?.i === i ? tap.wave : 0;
        pet(x, y - 37 - bounce * 8, Math.min(61, 237 / s.n), colors[i], i);
        for (const side of [-1,1]) E(x + side * 26, y + 10 - bounce * 13, 12, 9, colors[i], ink, 2);
        B(x - 48, 333, 96, 60, 19, s.given[i] ? '#c7ebcd' : '#fffcf0');
        T(s.given[i] + ' 块', x, 364, 31, ink);
      });
      tile(360, 528, 558, 170, '#f7fcff');
      B(94, 454, 532, 147, 17, '#dfedf3', '#79afc0', 3);
      const n = Math.min(9, s.left), rows = Math.ceil(s.left / 9), scale = rows > 3 ? 35 : 44;
      if (!n) T('全部分完啦', 360, 528, 31, '#286892');
      for (let i = 0; i < s.left; i++) {
        const y = 528 + (Math.floor(i / n) - (rows - 1) / 2) * scale;
        const x = 360 + (i % n - (n - 1) / 2) * 53;
        transform(x, y, i, scale / 44, () => {
          O(0, 0, 19, '#edac5a', '#c67b45', 3);
          O(-1, -2, 15, '#ffcc76');
          O(3, -6, 3, '#fff4b9');
          for (let k = 0; k < 5; k++) O(Math.sin(k * 2.4) * 12, Math.cos(k * 2.4) * 11, 3, '#984c32');
        });
      }
      if(tap) guests(s).each((i,x)=>{
        if(!tap.all&&tap.i!==i)return;
        transform(360 + (x-360)*tap.ease, 515 - 219*tap.ease - 49*tap.wave, tap.t*4, .75+tap.wave*.3, ()=>{
          O(0,0,17,'#ffc66d','#a95438',3);
          for(let k=0;k<4;k++)O(10*Math.sin(k*2.4),9*Math.cos(k*2.4),3,'#89472d');
        });
      });
    },
  });
  const stock = ['apple', 'pear', 'grape', 'lemon', 'peach', 'orange'];
  const fruits = ['苹果', '梨', '葡萄', '柠檬', '桃', '橙子'],
    pigments = ['#fa5959', '#88d784', '#bb87ff', '#ffdc48', '#ffa9b9', '#ff9c3b'];
  const fruit = (i, x, y, r) => {
    transform(x, y, 0, r / 40, () => {
      const c = pigments[i];
      if (i === 2) {
        for (let j = 0; j < 4; j++)
          for (let k = 0; k < 4 - j; k++) bead((k - (3 - j) / 2) * 20, -21 + j * 18, 13, c);
      } else if (i === 1) {
        E(0, -7, 21, 36, c);
        bead(0, 14, 33, c);
        E(-8, -17, 5, 13, '#ffffff77');
      } else if (i === 0 || i === 4) {
        bead(-11, 4, 30, c);
        bead(11, 4, 30, c);
        E(0, 11, 32, 24, c);
        E(-18, -9, 8, 5, '#ffffff77');
      } else {
        if (i === 3) E(0, 0, 44, 32, c);
        bead(0, 0, 37, c);
        if (i === 5) for (let n = 0; n < 7; n++) O(n * 5 - 10, 19 + Math.sin(n) * 6, 1.8, '#ad46196b');
      }
      const y0 = i === 0 || i === 4 ? -18 : -33;
      L(0, y0, 4, y0 - 15, '#613c29', 5);
      transform(16, y0 - 14, -0.35, 1, () => {
        E(0, 0, 15, 7, '#329660');
        L(-13, 0, 6, 0, '#9dca5a', 2);
      });
    });
  };
  function shopGrid(s) {
    return grid(3, 2, 186, 427);
  }
  for (const eng of [true, false])
    quiz(eng ? 'englishshop' : 'market', {
      guide: eng
        ? '读英文清单，点水果加一件。点角上的减号可以退回一件。'
        : '把两个标价相加，用付款金额减去总价。点不同面值的硬币凑出零钱。',
      buttons: [
        ['B', '清空'],
        ['A', eng ? '结账' : '找好了'],
      ],
      task(s) {
        s.bag = range(6, () => 0);
        s.ask = range(6, () => 0);
        for (let i of shuffle(s, range(6)).slice(0, 1 + Math.floor((s.l - 1) / 3)))
          s.ask[i] = 1 + rand(s, 1 + Math.floor(s.l / 2));
        s.prices = [1 + rand(s, s.l + 2), 1 + rand(s, s.l * 2)];
        s.due = 1 + rand(s, 3 + s.l * 3);
        s.pay = s.prices[0] + s.prices[1] + s.due;
        s.paid = 0;
      },
      hint: (s) => (eng ? stock.map((x, i) => x + ' ' + fruits[i]).join('　') : '该找回 ' + s.due + ' 元。'),
      tap(s, x, y) {
        if (eng) {
          let i = shopGrid(s).hit(x, y);
          if (i < 0) return false;
          respond(s, {i});
          const [cx, cy] = shopGrid(s).at(i);
          const takeBack = s.bag[i] && x > cx + 17 && y < cy + 8;
          s.bag[i] = clamp(s.bag[i] + (takeBack ? -1 : 1), 0, 6);
        } else {
          let i = row(4, 516).hit(x, y);
          if (i < 0) return false;
          const coin = [1, 2, 5, 10][i];
          if (s.paid + coin > s.due) {
            note(s, '这枚硬币会找多了，换小一点的试试');
            return;
          }
          respond(s, {i});
          s.paid += coin;
        }
        fx(s, x, y, gold);
      },
      key(s, k) {
        if (k === 'B') {
          s.bag.fill(0);
          s.paid = 0;
        } else if (k === 'A') {
          if (eng ? s.ask.every((v, i) => v === s.bag[i]) : s.due === s.paid) round(s);
          else note(s, eng ? '数量或种类不对，再检查一下' : s.paid < s.due ? '还差一点' : '找多了，清空再来');
        } else return false;
      },
      draw(s) {
        intro(
          s,
          eng ? '港口采购单' : '客人付了 ' + s.pay + ' 元',
          eng ? '点水果增加　 ·　 点减号退回' : '已取出 ' + s.paid + ' 元零钱',
        );
        const tap = gesture(s);
        if (eng) {
          tile(
            360,
            208,
            600,
            98,
            white,
            s.ask
              .map((n, i) => (n ? n + ' ' + stock[i] + (n > 1 ? i === 4 ? 'es' : 's' : '') : ''))
              .filter(Boolean)
              .join('  +  '),
            35,
          );
          shopGrid(s).each((i, x, y) => {
            tile(x, y + 21, 166, 155, s.bag[i] ? '#c7f6dc' : white);
            E(x, y + 34, 43, 7, '#4b526a24');
            fruit(i, x, y - 7 - (tap?.i===i ? tap.wave * 11 : 0), 40);
            if (s.bag[i]) tile(x + 53, y - 29, 49, 49, coral, '−', 33);
            T(fruits[i] + ' × ' + s.bag[i], x, y + 64, 26, ink);
          });
        } else {
          s.prices.forEach((p, i) => {
            tile(205 + i * 310, 286, 268, 214, '#fff4dc');
            fruit((s.l + i) % 6, 205 + i * 310, 253, 51);
            T(p + ' 元', 205 + i * 310, 354, 39, ink);
          });
          row(4, 516).each((i, x, y) => {
            const bounce = tap?.i===i ? tap.wave : 0;
            y-=bounce*15;
            O(x, y+5, 60, '#b6702c');
            bead(x, y, 60, gold, [1, 2, 5, 10][i]);
            for (let k=0;k<24;k++) {
              const dx=Math.sin(k*tau/24),dy=Math.cos(k*tau/24);
              L(x+54*dx,y+54*dy,x+57*dx,y+57*dy,'#b6702c',2);
            }
            O(x, y, 49, null, '#ba7029', 4);
            for (const dx of [-23, 23]) star(x + dx, y - 31, 6, '#c7702f');
          });
        }
      },
    });

  const paints = ['#f34b47', '#ffc425', '#3184ff', '#ffffff'],
    names = ['红', '黄', '蓝', '白'];
  function mix(a) {
    const [r, y, b, w] = a,
      n = r + y + b;
    if (!n) return white;
    const weights = [r, y, b, Math.min(r, y), Math.min(y, b), Math.min(b, r)];
    const rgb = [
      [244, 64, 58],
      [255, 216, 44],
      [44, 114, 242],
      [255, 132, 34],
      [61, 176, 91],
      [151, 79, 192],
    ];
    for (let i = 0; i < 3; i++)
      weights[i] = Math.max(0, weights[i] - weights[i + 3] - weights[((i + 2) % 3) + 3]);
    const sum = weights.reduce((a, b) => a + b) + w;
    return (
      'rgb(' +
      range(3, (k) => Math.round((255 * w + weights.reduce((t, v, i) => t + rgb[i][k] * v, 0)) / sum)).join(
        ',',
      ) +
      ')'
    );
  }
  quiz('colormix', {
    guide: '照配方点颜料，点调色碗上色。加多了可以点减号，也可以洗笔重来。',
    buttons: [
      ['B', '洗笔'],
      ['A', '上色'],
    ],
    tip: '红加黄得到橙，黄加蓝得到绿，红加蓝得到紫。加入白色让颜色变浅。',
    task(s) {
      s.ask = [0, 0, 0, 0];
      let [a, b] = shuffle(s, [0, 1, 2]);
      s.ask[a] = 1 + rand(s, 1 + Math.floor(s.l / 3));
      s.ask[b] = 1 + rand(s, 1 + Math.floor(s.l / 5));
      s.ask[3] = s.l > 3 ? 1 + rand(s, Math.floor(s.l / 3)) : 0;
      s.have = [0, 0, 0, 0];
    },
    key(s, k) {
      if (k === 'B') s.have.fill(0);
      else if (k === 'A') {
        if (s.have.join() === s.ask.join()) round(s);
        else note(s, '看看配方里每一种颜料的滴数');
      } else return false;
    },
    tap(s, x, y) {
      if (((x - 512) / 134) ** 2 + ((y - 299) / 110) ** 2 <= 1) return this.key(s, 'A');
      const tray = row(4, 542);
      let i = tray.hit(x, y);
      if (i < 0) return false;
      const takeBack = s.have[i] && x > tray.at(i)[0] + 8 && y < 529;
      respond(s,{i});
      s.have[i] = clamp(s.have[i] + (takeBack ? -1 : 1), 0, 6);
      fx(s, x, y, paints[i]);
    },
    draw(s) {
      intro(
        s,
        s.ask
          .map((n, i) => (n ? names[i] + '×' + n : ''))
          .filter(Boolean)
          .join(' + '),
        '点颜料加一滴　 ·　 点调色碗上色',
      );
      B(76, 160, 280, 260, 15, '#dba26a');
      B(91, 175, 250, 230, 6, '#fef1d6');
      O(159, 234, 30, gold);
      P([91, 366, 173, 274, 250, 362, 295, 301, 341, 376, 341, 405, 91, 405], mix(s.ask));
      E(512, 313, 134, 101, '#113956');
      E(512, 299, 134, 97, white);
      E(512, 301, 115, 79, mix(s.have), ink, 2);
      E(484, 256, 44, 12, '#ffffff54');
      E(540, 268, 10, 6, '#ffffffe8');
      const tap = gesture(s);
      const swing = tap ? Math.sin(tap.t*tau) : 0;
      if(tap) E(512,301,55+tap.ease*38,34+tap.ease*18,null,'#ffffff78',5-4*tap.ease);
      transform(536+21*swing,304-(tap?.wave||0)*11,-.86+swing*.22,1,()=>{
        L(0,0,127,0,'#874937',20);
        L(0,-3,127,-3,'#ffbd6a',14);
        L(32,-6,112,-6,'#fff6ca',3);
        E(-3,0,32,17,'#ae6344');
        E(-3,-4,32,16,'#ffc478');
        E(-4,-4,21,9,mix(s.have));
      });
      T('调色碗', 512, 161, 27);
      row(4, 542).each((i, x, y) => {
        bead(x, y, 57, paints[i]);
        T(names[i] + s.have[i], x, y + 7, 37, i === 2 ? white : ink);
        if (s.have[i]) tile(x + 42, y - 48, 47, 44, white, '−', 34);
        if (s.ask[i] || s.have[i]) {
          const n = Math.max(s.ask[i], s.have[i]);
          range(n, (k) => O(x + (k - (n - 1) / 2) * 20, 446, 7,
            k >= s.ask[i] ? coral : k < s.have[i] ? mint : '#19486b', white, 2));
        }
      });
    },
  });
  const flavors = ['草莓', '薄荷', '香草', '蓝莓', '可可'],
    scoops = [pink, mint, gold, violet, '#af785a'];
  quiz('icecream', {
    guide: '记住从下到上的口味，直接点第一个口味就能开始。忘了可以重看订单。',
    moving: () => loadingToys,
    buttons: (s) => [['A', s.show ? '开工' : '重看订单']],
    task(s) {
      s.show = true;
      s.order = range(2 + Math.floor(s.l / 2), () => rand(s, Math.min(5, 2 + s.l)));
      s.have = [];
    },
    key(s, k) {
      if (k !== 'A') return false;
      s.show = !s.show;
      s.have = [];
    },
    tap(s, x, y) {
      let i = row(5, 560).hit(x, y);
      if (i < 0) return false;
      s.show = false;
      if (s.order[s.have.length] !== i) {
        s.have = [];
        s.show = true;
        note(s, '再看一遍，先放最下面的球');
      } else {
        fx(s, 360, 386 - s.have.length * 49, scoops[i]);
        respond(s, {i});
        s.have.push(i);
        if (s.have.length === s.order.length) round(s);
      }
    },
    draw(s) {
      intro(
        s,
        s.show ? '记一记，从下往上叠' : '制作中　' + s.have.length + ' / ' + s.order.length,
        '下层先放　 ·　 每轮换一份新订单',
      );
      const order = s.show ? s.order : s.have;
      E(360, 482, 102, 19, '#0b365587');
      const tap = gesture(s);
      const modeled = drawToys?.(ctx(), s, tap?.t ?? 1);
      if (!modeled) {
        P([313, 415, 407, 415, 391, 484, 329, 484], '#ec994b', white, 4);
        for (let i = -1; i <= 1; i++) {
          L(340 + i * 17, 421, 371 + i * 17, 479, '#ffd285', 4);
          L(380 + i * 17, 421, 349 + i * 17, 479, '#ffd285', 4);
        }
      }
      order.forEach((v, i) => {
        const y = 401 - i * 42;
        if (!modeled) {
          const top = i === order.length-1 && tap;
          bead(360, y - (top ? 16*(1-tap.ease) : 0), 46, scoops[v]);
          for (let k = 0; k < 8; k++) {
            const dx = k * 9 - 33, dy = Math.sin(k * 24 + i) * 20;
            L(360 + dx, y + dy, 365 + dx, y + dy - 3, colors[(k + i) % 6], 4);
          }
        }
        L(417, y, 439, y, '#fce6ba', 3);
        tile(497, y, 114, 37, '#fff7e1', i + 1 + ' ' + flavors[v], 23);
      });
      if (!order.length) T('先放第一个球', 360, 292, 31, white);
      row(5, 560).each((i, x, y) => tile(x, y, 109, 91, scoops[i], flavors[i], 28));
    },
  });
  const outfits = [
    '雨中垂钓 雨衣 胶靴 鱼竿',
    '雪山滑雪 滑雪服 雪靴 雪板',
    '沙滩游泳 泳衣 拖鞋 泳圈',
    '参加舞会 礼服 舞鞋 扇子',
    '绿茵比赛 球衣 球鞋 足球',
    '登山远足 冲锋衣 登山鞋 登山杖',
    '月球漫步 航天服 太空靴 氧气罐',
    '花园种花 围裙 园艺靴 小铲子',
  ].map((x) => x.split(' '));
  function outfitIcon(row, style) {
    const c = [gold, blue, pink, violet, mint, coral, '#b4c7df', '#69c877'][style];
    if (!row) {
      P([-19,-24,-36,-6,-24,4,-17,-2,-21,27,21,27,17,-2,24,4,36,-6,19,-24,9,-24,0,-12,-9,-24],c,ink,3);
      L(-17,15,17,15,'#ffffffbe',5);
      if (style === 3) P([-17,0,17,0,29,28,-29,28],c,ink,2);
      if (style === 4) T('7',0,4,23,ink);
      else if (style === 7) B(-11,-1,22,11,3,white);
      else for(const y of [-3,8,19])O(0,y,2.5,ink);
    } else if (row === 1) {
      for(const side of [-1,1]){
        const x=18*side, y=[0,1,6,7].includes(style)?-23:-5;
        B(x-11,y,22,21-y,5,c,ink,3);
        B(x-11,6,30,16,7,c,ink,3);
        L(x-10,22,x+17,22,ink,5);
        L(x-5,11,x+6,11,white,3);
      }
    } else if (!style || style===5) {
      L(-22,28,10,-28,'#885a39',7);
      L(-22,28,-16,17,ink,9);
      if (!style) {
        L(10,-28,19,13,ink,2);
        O(19,13,6,coral);
        L(19,13,19,23,ink,2);
      } else L(10,-28,23,-22,ink,7);
    } else if (style===1) {
      for(const side of [-1,1]){
        B(-32,-9+13*side,64,18,8,c,ink,3);
        B(-9,-6+13*side,18,12,4,white);
      }
    } else if (style===2) {
      O(0,0,28,coral,ink,3);O(0,0,13,white,ink,3);
      for(const d of [-1,1]){
        L(18*d,0,25*d,0,white,10);L(0,18*d,0,25*d,white,10);
      }
    } else if (style===3) {
      P([-32,-11,-19,-22,0,-27,19,-22,32,-11,0,28],pink,ink,3);
      for(const x of [-19,0,19])L(0,26,x,-20,white,3);
      O(0,26,4,ink);
    } else if (style===4) {
      O(0,0,28,white,ink,3);
      P([-12,-4,0,-14,12,-4,8,10,-8,10],ink);
      for(let k=0;k<5;k++)L(0,0,28*Math.sin(k*tau/5),-28*Math.cos(k*tau/5),ink,2);
    } else if(style===6){
      for(const side of [-1,1]){
        B(side*13-5,-30,10,18,4,ink);
        B(side*13-11,-21,22,48,9,c,ink,3);
        O(side*13,0,6,blue);
      }
    } else {
      L(10,-14,-5,9,'#ab6f36',8);
      O(15,-20,10,null,ink,5);
      P([-13,-4,6,10,-15,30,-30,22],c,ink,3);
    }
  }
  quiz('quietbook', {
    guide: '观察旅行目的地。点每一行左右两侧，切换衣服、鞋子和随身物品，配好后出发。',
    buttons: [['A', '出发']],
    hint: (s) => outfits[s.trip].slice(1).join('、'),
    task(s) {
      s.trip = (s.l - 1 + 3 * s.score) % 8;
      s.idx = [0, 0, 0];
      s.racks = range(3, (i) =>
        shuffle(s, [
          s.trip,
          ...shuffle(
            s,
            range(8).filter((j) => j !== s.trip),
          ).slice(0, 2 + Math.floor(s.l / 3)),
        ]).map((j) => outfits[j][i + 1]),
      );
    },
    tap(s, x, y) {
      let i = Math.floor((y - 247) / 127);
      if (i < 0 || i > 2) return false;
      let n = s.racks[i].length;
      respond(s,{ i, direction:x<360?-1:1 });
      s.idx[i] = (s.idx[i] + n + (x < 360 ? -1 : 1)) % n;
    },
    key(s, k) {
      if (k !== 'A') return false;
      const i = s.idx.findIndex((j, i) => s.racks[i][j] !== outfits[s.trip][i + 1]);
      if (i === -1) round(s);
      else note(s, '再检查一下' + ['衣服', '鞋子', '随身物品'][i]);
    },
    draw(s) {
      intro(s, '下一站　' + outfits[s.trip][0], '左右切换　 ·　 准备好就出发');
      tile(360, 186, 478, 85, '#183f67');
      pet(360, 188, 48, gold, s.trip);
      for (const side of [-1, 1]) {
        const x = 360 + side * 142, y = 186;
        if (s.trip === 0) {
          for (let k = 0; k < 3; k++) {
            const dx = x + (k - 1) * 27, dy = y + (k % 2) * 16;
            L(dx, dy - 19, dx - 9, dy + 4, blue, 8);
          }
        } else if (s.trip === 1) {
          for (let i = 0; i < 6; i++) L(x, y, x + 31 * Math.sin(i * tau / 6), y + 31 * Math.cos(i * tau / 6), white, 5);
          O(x, y, 10, blue);
        } else if (s.trip === 2) {
          star(x, y, 38, gold);
          O(x, y, 22, '#ff9f40');
        } else if (s.trip === 3) {
          T('♪', x, y, 61, pink);
        } else if (s.trip === 4) {
          O(x, y, 30, white);
          P(range(5, (i) => [x + Math.sin(i * tau / 5) * 14, y - Math.cos(i * tau / 5) * 14]).flat(), ink);
        } else if (s.trip === 5) {
          P([x - 46, y + 25, x, y - 33, x + 46, y + 25], mint);
          P([x - 22, y - 6, x, y - 33, x + 22, y - 6], white);
        } else if (s.trip === 6) {
          O(x, y, 29, '#eee4c2');
          for (const n of [-1, 1]) O(x + n * 11, y - n * 8, 7, '#c8b79b');
        } else {
          for (let i = 0; i < 6; i++) O(x + 19 * Math.sin(i * tau / 6), y + 19 * Math.cos(i * tau / 6), 12, pink);
          O(x, y, 14, gold);
        }
      }
      s.idx.forEach((j, i) => {
        let y = 309 + i * 127;
        tile(360, y, 590, 109, white);
        tile(119, y, 82, 82, blue, '‹', 56);
        tile(601, y, 82, 82, blue, '›', 56);
        const tap=gesture(s);
        const bounce=tap?.i===i?tap.wave:0;
        const style=outfits.findIndex(row=>row[i+1]===s.racks[i][j]);
        transform(230,y-13-6*bounce,(tap?.direction||0)*bounce*.28,.94,
          ()=>outfitIcon(i,style));
        T(['上衣', '鞋子', '装备'][i], 230, y+31, 22, '#426490');
        T(s.racks[i][j], 414, y - 9, 38, ink, 212);
        const n = s.racks[i].length;
        range(n, (k) => O(414 + (k - (n - 1) / 2) * 21, y + 29, k === j ? 7 : 5, k === j ? '#157ab6' : '#acc8d6'));
      });
    },
  });
  const feed = ['虾', '藻', '虫', '贝'],
    foods = [coral, mint, gold, violet];
  const feedLabel = (a) => a.x + (a.x < 161 ? 1 : a.x > 559 ? -1 : -Math.sign(a.v)) * 92;
  add('aquarium', {
    guide: '先点下方饲料，再点需要它的小鱼。鱼头上方会提示下一口，喂饱所有小鱼。',
    live: true,
    tip: '可以保持一种饲料，连续照顾多条鱼。看字和颜色都能辨认饲料。',
    init(s) {
      s.sel = 0;
      s.school = range(2 + Math.floor(s.l / 2), (i) => ({
        x: 125 + rand(s, 441),
        v: (i % 2 ? 1 : -1) * (39 + s.l * 6 + rand(s, 26)),
        y: 144 + (i * 385) / (1 + Math.floor(s.l / 2)),
        needs: range(2 + Math.floor(s.l / 3), () => rand(s, Math.min(4, s.l + 1))),
      }));
      s.total = s.school.reduce((sum, a) => sum + a.needs.length, 0);
    },
    step(s, dt) {
      for (let a of s.school) {
        a.x += a.v * dt;
        if (a.x < 102 || a.x > 618) a.v *= -1;
      }
    },
    tap(s, x, y) {
      if (y > 588) {
        s.sel = clamp(Math.floor((x - 60) / 150), 0, 3);
        return;
      }
      let a, best = 62;
      for (const candidate of s.school) {
        if (!candidate.needs.length) continue;
        const d = Math.min(dist(x, y, candidate.x, candidate.y + 7), dist(x, y, feedLabel(candidate), candidate.y - 12));
        if (d < best) { a = candidate; best = d; }
      }
      if (!a) return false;
      if (a.needs[0] !== s.sel) {
        note(s, '它想吃' + feed[a.needs[0]]);
        return;
      }
      a.needs.shift();
      fx(s, x, y, foods[s.sel]);
      if (++s.score === s.total) win(s, '鱼宝宝们都吃饱了');
    },
    draw(s) {
      s.goal = '投喂 ' + s.score + ' / ' + s.total + ' 口';
      base(s, s.goal);
      B(34, 81, 652, 508, 32, grad(80, 490, '#62e7fc38', '#003f7780'));
      range(22, (i) =>
        O(48 + ((i * 191) % 617), 575 - ((s.t * 27 + i * 73) % 482), (i % 5) + 4, null, '#a6f3f8a0', 2),
      );
      const modeled = drawToys?.(ctx(), s);
      s.school.forEach((a, i) => {
        if (!modeled) fish(a.x, a.y + 7, 47, colors[i], Math.sign(a.v));
        const f = a.needs[0], x = feedLabel(a);
        if (s.sel === f) B(x - 45, a.y - 40, 91, 57, 17, null, white, 3);
        tile(x, a.y - 12, 81, 45, foods[f] || white, a.needs.length ? feed[f] + ' ×' + a.needs.length : '✓', 24);
      });
      row(4, 643).each((i, x, y) => tile(x, y, 129, 79, foods[i], (s.sel === i ? '✓ ' : '') + feed[i]));
    },
  });
  const pads = grid(2, 2, 230, 383);
  quiz('rhythm', {
    guide: '先看亮起的鼓，再按顺序敲一遍。不要抢拍，漏看时可以重放。',
    buttons: [['A', '重放']],
    tip: '两个相同的鼓点之间有短暂的黑场。分成两三拍的小组来记。',
    noUndo: true,
    task(s) {
      s.seq = range(2 + Math.floor((s.l + s.score) / 2), () => rand(s, Math.min(4, s.l + 1)));
      this.key(s, 'A');
    },
    key(s, k) {
      if (k !== 'A') return false;
      s.playback = true;
      s.pos = 0;
      s.wait = 0.48;
      s.flash = -1;
      s.light = 0;
    },
    moving: (s) => s.playback || s.light > 0,
    step(s, d) {
      if ((s.light -= d) <= 0) s.flash = -1;
      if (!s.playback || (s.wait -= d) > 0) return;
      if (s.pos === s.seq.length) {
        s.pos = 0;
        s.playback = false;
        return;
      }
      pulse(s, s.seq[s.pos++]);
      s.wait = 0.76 - 0.032 * s.l;
    },
    tap(s, x, y) {
      let i = pads.hit(x, y);
      if (i < 0 || s.playback) return false;
      pulse(s, i);
      if (i !== s.seq[s.pos]) {
        this.key(s, 'A');
        note(s, '再听一遍', 0.65);
        s.wait = 0.85;
        return;
      }
      if (++s.pos === s.seq.length) round(s);
    },
    draw(s) {
      intro(
        s,
        s.playback ? '看闪光，记鼓点' : '轮到你了',
        '第 ' + clamp(s.pos + Number(!s.playback), 1, s.seq.length) + ' 拍　 /　 共 ' + s.seq.length + ' 拍',
      );
      pads.each((i, x, y) => {
        const on = s.flash === i;
        if (on) glow(x, y, 140, white);
        const hit=on&&!quiet.matches?Math.sin((1-s.light/.32)*Math.PI):0;
        transform(x, y + hit*5, 0, 1+.036*hit, () => {
          E(0, 49, 96, 62, '#123357');
          B(-94, -18, 188, 67, 5, colors[i]);
          E(0, 35, 94, 67, colors[i], '#0d3558', 4);
          for (const x of [-73, -39, 0, 39, 73]) {
            const y = 50 - x * x / 160;
            L(x, y, x, y + 42, '#fff6cf', 7);
            O(x, y + 39, 5, '#dfa053', '#7c391d', 2);
          }
          E(0, -13, 97, 78, colors[i], '#122b46', 5);
          E(0, -13 + hit*5, 84, 66 - hit*4, on ? white : '#fff1ce', '#fffaff', 5);
          E(0, -13 + hit*5, 76, 58 - hit*4, null, '#e6b46c', 3);
          T(i + 1, 0, -13 + hit*5, 62, ink);
          transform(88,-88,-.34*hit,1,()=>{
            L(0,0,-53,34,'#733e38',12);
            L(0,-2,-53,32,'#ffba62',7);
            O(-55,35,14,colors[i],ink,3);
            E(-59,30,6,4,'#fffc');
          });
        });
      });
      const n = s.seq.length;
      range(n, (i) => {
        const x = 360 + (i - (n - 1) / 2) * 47;
        O(x, 623, 13, i < s.pos ? (s.playback ? gold : mint) : '#143858', white, 2);
      });
    },
  });
  function pulse(s, i) {
    s.flash = i;
    s.light = 0.32;
    fx(s, ...pads.at(i), colors[i], ['move', 'hit', 'drop', 'collect'][i]);
  }
})();
