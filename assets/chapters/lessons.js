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

  const row = (n, y, u = 600 / n) => grid(n, 1, u, y);
  function round(s) {
    s.ttl = 0;
    fx(s, 360, 300, mint, 'collect', '答对了');
    if (++s.score === s.total) return win(s, '完成了全部 ' + s.total + ' 个任务！');
    rules[s.id].task(s);
  }
  function intro(s, title, sub) {
    s.goal = title + '　' + s.score + ' / ' + s.total;
    base(s, title, sub);
    range(s.total, (i) => star(360 + (i - (s.total - 1) / 2) * 45, 108, 16, i < s.score ? gold : '#19446e'));
  }
  function quiz(id, g) {
    add(id, {
      init(s) {
        s.total = 3;
        g.task(s);
      },
      ...g,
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
      else note(s, '再读一遍谜面，看看偏旁。');
    },
    draw(s) {
      intro(s, '字谜信箱', '选出藏在谜面里的汉字');
      tile(360, 281, 580, 220, '#fff3d9');
      T(s.q[1], 360, 245, 82, '#b34945');
      T(s.q[2], 360, 345, 34, ink);
      row(s.opts.length, 501).each((i, x, y) => tile(x, y, 128, 134, white, s.opts[i], 67));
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
      else note(s, '试着把这个数代回算式');
    },
    draw(s) {
      intro(s, '补齐列车算式', '点击数字，装上缺失的车厢');
      B(33, 345, 654, 25, 6, '#39435b');
      for (let i = 0; i < 18; i++) B(49 + i * 36, 347, 13, 21, 3, '#947053');
      L(80, 300, 650, 300, ink, 12);
      row(5, 268, 128).each((i, x, y) => {
        tile(x, y, 118, 110, i === s.gap ? gold : white, i === s.gap ? '?' : s.eq[i], 50);
        for (let a of [-29, 29]) {
          O(x + a, 330, 20, ink);
          O(x + a, 330, 10, blue);
        }
      });
      row(5, 526).each((i, x, y) => tile(x, y, 101, 98, mint, s.opts[i], 43));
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
        s.used.push(i);
        if (s.used.length === s.answer.length) {
          if (s.used.map((i) => s.opts[i]).join('') === s.answer.join('')) round(s);
          else {
            s.used = [];
            note(s, word ? '再看看左右和上下的位置' : '重新试试，开头是“' + s.target + '”');
          }
        }
      },
      draw(s) {
        intro(
          s,
          word ? '拼出这个字' : '把信写完整',
          word ? '点两个部件合成汉字' : '点词块填入　 ·　 点信纸退回',
        );
        T(word ? s.target : '开头是「' + s.target + '」', 360, 186, word ? 86 : 38, white);
        tile(360, 337, 624, 128, '#fff7df');
        T(
          s.used.map((i) => s.opts[i]).join('  ') + (s.used.length ? '  ' : '') + '＿',
          360,
          334,
          word ? 68 : 39,
          ink,
          580,
        );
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
    guide: '选时针或分针，再点表盘数字。时针短，分针长。拨好后点出发。',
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
      if (dist(x, y, 360, 380) > 253) return false;
      let d = (12 + Math.round((Math.atan2(x - 360, 380 - y) * 12) / tau)) % 12;
      s.time = s.hour ? d * 60 + (s.time % 60) : Math.floor(s.time / 60) * 60 + d * 5;
      s.hour = !s.hour;
    },
    draw(s) {
      intro(
        s,
        s.offset ? clockTime(s.at) + ' 再过 ' + s.offset + ' 分钟' : '发车时间　' + clockTime(s.target),
        '正在拨动' + (s.hour ? '短时针' : '长分针') + '　 ·　 ' + clockTime(s.time),
      );
      bead(360, 380, 237, '#184b79');
      O(360, 380, 220, '#fff5dc', gold, 4);
      for (let i = 0; i < 60; i++) {
        L(...hand(i, 207), ...hand(i, i % 5 ? 198 : 188), ink, i % 5 ? 2 : 5);
        if (i % 5 === 0) T(i / 5 || 12, ...hand(i, 165), 36, ink);
      }
      L(360, 380, ...hand(s.time / 12, 96), '#b54728', 18);
      L(360, 380, ...hand(s.time, 142), '#18759a', 12);
      bead(360, 380, 15, gold);
    },
  });
  const guests = (s) => row(s.n, 306, 610 / s.n);
  quiz('fairshare', {
    guide: '点小动物分出一块，点满后可以收回。让每个小客人分到一样多，剩下的留在餐盘。',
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
      let i = guests(s).hit(x, 306);
      if (y < 156 || y > 436 || i < 0) return false;
      if (!s.left || s.given[i] >= s.share + 1) {
        s.left += s.given[i];
        s.given[i] = 0;
      } else {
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
      intro(s, s.all + ' 块点心分给 ' + s.n + ' 位客人', '尽量多分　 ·　 餐盘还剩 ' + s.left + ' 块');
      guests(s).each((i, x, y) => {
        tile(x, y, 570 / s.n, 226, '#fff2d0');
        pet(x, y - 37, Math.min(61, 237 / s.n), colors[i], i);
        T(s.given[i] + ' 块', x, 364, 31, ink);
      });
      E(360, 532, 285, 83, '#8aa4c1');
      E(360, 522, 285, 83, white);
      range(s.left, (i) => bead(166 + (i % 9) * 48, 478 + Math.floor(i / 9) * 44, 19, '#e09038', '✦'));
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
        ? '读英文清单，点水果加到篮子里，点结账核对数量。'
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
          s.bag[i] = (s.bag[i] + 1) % 7;
        } else {
          let i = row(4, 516).hit(x, y);
          if (i < 0) return false;
          s.paid += [1, 2, 5, 10][i];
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
          eng ? '点商品加一件　 ·　 清空可以重新装篮' : '已取出 ' + s.paid + ' 元零钱',
        );
        if (eng) {
          tile(
            360,
            208,
            600,
            98,
            white,
            s.ask
              .map((n, i) => (n ? n + ' ' + stock[i] + (n > 1 ? 's' : '') : ''))
              .filter(Boolean)
              .join('  +  '),
            35,
          );
          shopGrid(s).each((i, x, y) => {
            tile(x, y + 21, 166, 155, white);
            fruit(i, x, y - 5, 40);
            T(fruits[i] + ' × ' + s.bag[i], x, y + 64, 26, ink);
          });
        } else {
          s.prices.forEach((p, i) => {
            tile(205 + i * 310, 286, 268, 214, '#fff4dc');
            fruit((s.l + i) % 6, 205 + i * 310, 253, 51);
            T(p + ' 元', 205 + i * 310, 354, 39, ink);
          });
          row(4, 516).each((i, x, y) => bead(x, y, 60, gold, [1, 2, 5, 10][i]));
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
    guide: '点颜料滴入调色碗，按照配方调出画中的颜色。调错可以洗笔。',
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
      let i = row(4, 542).hit(x, y);
      if (i < 0) return false;
      s.have[i] = (s.have[i] + 1) % 6;
      fx(s, x, y, paints[i]);
    },
    draw(s) {
      intro(
        s,
        s.ask
          .map((n, i) => (n ? names[i] + ' × ' + n : ''))
          .filter(Boolean)
          .join('　+　'),
        '配方要一模一样　 ·　 点颜料加一滴',
      );
      B(76, 160, 280, 260, 15, '#dba26a');
      B(91, 175, 250, 230, 6, '#fef1d6');
      O(159, 234, 30, gold);
      P([91, 366, 173, 274, 250, 362, 295, 301, 341, 376, 341, 405, 91, 405], mix(s.ask));
      E(512, 313, 134, 101, '#113956');
      E(512, 299, 134, 97, white);
      E(512, 301, 115, 79, mix(s.have), ink, 2);
      T('调色碗', 512, 161, 27);
      row(4, 542).each((i, x, y) => bead(x, y, 57, paints[i], names[i] + s.have[i]));
    },
  });
  const flavors = ['草莓', '薄荷', '香草', '蓝莓', '可可'],
    scoops = [pink, mint, gold, violet, '#af785a'];
  quiz('icecream', {
    guide: '记住从下到上的口味，点开工，按顺序叠冰淇淋。忘了可以重看。',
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
      if (s.show) {
        note(s, '记好后点开工');
        return false;
      }
      let i = row(5, 560).hit(x, y);
      if (i < 0) return false;
      if (s.order[s.have.length] !== i) {
        s.have = [];
        s.show = true;
        note(s, '再看一遍，先放最下面的球');
      } else {
        fx(s, 360, 386 - s.have.length * 49, scoops[i]);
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
      P([304, 391, 416, 391, 360, 484], '#ffaa5f', white, 4);
      (s.show ? s.order : s.have).forEach((v, i) => {
        bead(360, 375 - i * 44, 46, scoops[v]);
        tile(489, 381 - i * 44, 96, 40, '#fff7e1', flavors[v], 23);
      });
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
      pet(360, 185, 51, gold, s.trip);
      s.idx.forEach((j, i) => {
        let y = 309 + i * 127;
        tile(360, y, 590, 109, white);
        tile(119, y, 82, 82, blue, '‹', 56);
        tile(601, y, 82, 82, blue, '›', 56);
        T(['上衣', '鞋子', '装备'][i], 248, y, 28, '#426490');
        T(s.racks[i][j], 414, y, 38, ink, 212);
      });
    },
  });
  const feed = ['虾', '藻', '虫', '贝'],
    foods = [coral, mint, gold, violet];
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
      let a = s.school.find((a) => dist(x, y, a.x, a.y - 12) < 62 && a.needs.length);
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
      s.school.forEach((a, i) => {
        fish(a.x, a.y + 7, 47, colors[i], Math.sign(a.v));
        const f = a.needs[0];
        tile(a.x - 43, a.y - 26, 62, 44, foods[f] || white, feed[f] || '✓', 25);
        T(a.needs.length || '', a.x + 7, a.y - 31, 20);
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
        '第 ' + Math.min(s.seq.length, s.pos + Number(!s.playback)) + ' 拍　 /　 共 ' + s.seq.length + ' 拍',
      );
      pads.each((i, x, y) => {
        let on = s.flash === i;
        if (on) glow(x, y, 144, white);
        bead(x, y, on ? 110 : 94, colors[i]);
        O(x, y, on ? 89 : 76, on ? white : '#fff6d1b8', ink, 4);
        T(i + 1, x, y, 64, ink);
      });
    },
  });
  function pulse(s, i) {
    s.flash = i;
    s.light = 0.32;
    fx(s, ...pads.at(i), colors[i], ['move', 'hit', 'drop', 'collect'][i]);
  }
})();
