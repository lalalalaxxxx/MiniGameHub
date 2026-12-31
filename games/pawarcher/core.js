/* Deterministic simulation in ground-plane units. No DOM or renderer state in saves. */
(function (exports) {
  'use strict';
  const pi = Math.PI,
    { hypot, abs, min, max, sin, cos, atan2, round } = Math;
  const clamp = (v, limit) => max(-limit, min(limit, v));
  const dist = (a, b) => hypot(b.x - a.x, b.z - a.z);
  const aim = (a, b) => atan2(b.x - a.x, b.z - a.z);
  function random(s) {
    s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
    return s.seed / 4294967296;
  }

  const cards = {
    fork: ['分岔箭', '额外射出两支斜箭', 'split', 1],
    repeat: ['连珠箭', '每轮再射一箭，伤害为 70%', 'double', 1],
    power: ['强力弓', '箭的伤害提高 35%', 'bow', 4],
    quick: ['急速弦', '射击速度提高 30%', 'wind', 3],
    pierce: ['穿透箭', '穿过敌人，继续飞行', 'pierce', 1],
    reflect: ['弹跳箭', '击中边界或掩体后反弹两次', 'bounce', 1],
    storm: ['连锁闪电', '闪电跳到附近另一只怪物', 'bolt', 1],
    ice: ['冰霜箭', '命中后减慢敌人的行动', 'snow', 1],
    fire: ['火苗箭', '命中后持续灼烧 2 秒', 'fire', 1],
    critical: ['鹰眼', '暴击几率增加 22%', 'star', 2],
    feet: ['疾风靴', '移动速度提高 18%', 'wind', 2],
    heart: ['大爱心', '生命上限增加 35，回复 35 点', 'heart', 3],
    heal: ['果汁补给', '立即恢复一半生命', 'heart', 9],
    guard: ['泡泡盾', '每个房间抵挡一次伤害', 'shield', 2],
    orbit: ['旋转星星', '两颗星星围着你打怪', 'star', 1],
    drain: ['蜂蜜糖', '每打败一只怪物回复 3 点', 'drop', 1],
    pal: ['默契伙伴', '伙伴伤害翻倍，移动时也会攻击', 'wing', 2],
    blast: ['烟花箭', '击败怪物时对周围造成伤害', 'sun', 1],
    spirit: ['追风箭', '箭速提高 35%，伤害提高 20%', 'bow', 1],
    brave: ['勇气徽章', '半血以下时，伤害提高 60%', 'shield', 1],
    volley: ['背后箭', '同时向身后射出一支箭', 'double', 1],
    safe: ['幸运披风', '受伤后的保护时间延长 0.6 秒', 'wing', 1],
    compass: ['十字箭', '向两侧各射一支箭，造成 85% 伤害', 'cross', 1],
    far: ['远山之眼', '箭飞过 4 格后伤害提高 55%', 'scope', 1],
    rhythm: ['三拍强音', '每第 3 轮箭造成双倍伤害', 'triple', 1],
    close: ['贴身突袭', '箭在 3 格内命中时伤害提高 60%', 'bow', 1],
    hunt: ['追猎', '箭对生命低于三成的敌人伤害翻倍', 'scope', 1],
    nova: ['冰晶脉冲', '每 5 秒冻伤身边的怪物并减速', 'snow', 1],
    poison: ['藤毒箭', '持续伤害 3 秒，可叠加 3 层', 'vine', 1],
    mark: ['星痕', '同一敌人每中 3 箭额外受到 32 点伤害', 'triple', 1],
    comet: ['星落', '每 4 秒召唤流星，砸向血量最高的敌人', 'comet', 1],
    flutter: ['轻羽', '伙伴攻击间隔缩短至 0.72 秒', 'wing', 1],
    twin: ['双生光球', '伙伴追加一发光球，优先瞄准另一只怪物', 'double', 1],
    thorns: ['荆棘甲', '受伤或格挡时反击全场怪物', 'vine', 1],
    phoenix: ['不死鸟', '濒死时复活并恢复一半生命，每局一次', 'fire', 1],
    shell: ['滚滚护甲', '移动中受到的伤害降低 45%', 'shield', 1],
    charge: ['踏风蓄力', '移动累计 0.8 秒后，下一轮箭伤害翻倍', 'wind', 1],
    ripple: ['涟漪', '每 6 秒清除附近 4 格内的红球', 'wave', 1],
    bloom: ['回春花', '每 6 秒恢复 6 点生命', 'leaf', 1],
    rush: ['连胜鼓舞', '击败怪物后 4 秒内攻速翻倍', 'bolt', 1],
  };
  // Pair bonuses are derived from the run, including after reloading a save.
  const pairs = [
    ['ice', 'fire', '冰焰共鸣', '灼烧的每次伤害从 5 提高到 11'],
    ['pal', 'flutter', '羽翼风暴', '伙伴每次向两侧加射光球'],
    ['orbit', 'guard', '星环守卫', '旋转星星还能挡住红球'],
    ['fork', 'repeat', '七彩齐射', '连珠箭的第二轮再加两支斜箭'],
    ['storm', 'nova', '雷雪领域', '冰晶脉冲扩展到全场'],
    ['poison', 'mark', '蔓藤缠绕', '星痕爆发时引爆藤毒，每层追加 20 点伤害'],
    ['charge', 'feet', '踏风疾行', '蓄力只需移动 0.4 秒'],
    ['reflect', 'pierce', '折光穿云', '反弹后可再次命中同一目标，箭伤提高 40%'],
  ];
  const sets = [
    ['新叶弓', '芽芽', '每过一关多回复 5 点生命', 0],
    ['霜晶弓', '月月', '开局自带冰霜箭', 65],
    ['朝阳弓', '果果', '开局自带火苗箭', 110],
  ];
  // Each encounter lists enemy types in spawn order, then the occupied cover sockets.
  // 0 cap, 1 beetle, 2 moth, 3 charger, 4 guardian, 5 mortar, 6 spinner, 7 wisp.
  const chapters = [
    ['风铃森林', '橡果鹿王', 'leaf'],
    ['雪晶峡谷', '冰冠飞龙', 'snow'],
    ['星落花园', '暮星夜枭', 'star'],
    [
      '流金沙海',
      '金沙蝎王',
      'sun',
      '5001:ac 05110:dg 30150:bf 02512:aei 5130:ch 503501:adf 135203:bgj 152510:ceg 3052150:acfh',
    ],
    [
      '珊瑚浅湾',
      '潮汐巨蟹',
      'wave',
      '6100:eg 02610:ai 13620:df 26501:bgh 6021:af 615203:cej 266110:adh 063512:cfg 2166031:bdgi',
    ],
    [
      '赤焰火山',
      '熔岩狮王',
      'fire',
      '3050:fh 35100:cei 05351:ag 32051:bdf 3505:di 531350:ech 135620:afj 305352:bgi 6351305:adei',
    ],
    [
      '翠竹山谷',
      '竹影灵狐',
      'vine',
      '7001:dg 17070:bhi 70312:egj 37201:cf 7210:ag 671302:abe 371071:dfh 720516:bcf 1372017:aceg',
    ],
    [
      '糖霜小镇',
      '甜梦兔王',
      'heart',
      '2601:bj 26500:ah 65017:cdg 52061:efi 5720:dh 205671:acg 167520:bij 367205:adg 6057216:bceh',
    ],
    [
      '雷鸣高塔',
      '雷翼隼王',
      'bolt',
      '1720:df 67210:ach 57012:cei 73261:bg 6317:ej 107362:agi 376127:bdh 612570:cfi 7316270:adeh',
    ],
    [
      '极光天宫',
      '极光星龙',
      'comet',
      '7501:bi 26170:acf 57310:dgj 36127:aeh 7365:cg 567103:bef 735612:acj 603757:dhi 7653127:bceg',
    ],
  ];
  const cover = {
    a: [-2.52, -2.23, 0.74],
    b: [0, -3.92, 0.72],
    c: [2.54, -2.36, 0.78],
    d: [-3.17, 0.27, 0.71],
    e: [0, -0.13, 0.78],
    f: [3.11, 0.16, 0.72],
    g: [-2.23, 2.62, 0.76],
    h: [0, 2.35, 0.68],
    i: [2.36, 2.57, 0.79],
    j: [2.18, -5.57, 0.61],
  };
  // Later chapters add mechanics. Keep speed and damage near the third chapter.
  const threat = (s) => min(2, s.zone) + max(0, s.zone - 2) * 0.135;
  function profile() {
    return {
      gems: 0,
      weapon: 0,
      owned: [true, false, false],
      rank: 0,
      easy: true,
      best: Array(chapters.length).fill(0),
      sound: true,
      zone: 0,
      run: null,
    };
  }
  function decode(raw) {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return profile();
    }
    const inside = (x, m) => Number.isSafeInteger(x) && x >= 0 && x <= m;
    const list = (a, n) => Array.isArray(a) && a.length === n;
    if (
      !data ||
      !inside(data.zone, chapters.length - 1) ||
      !inside(data.weapon, 2) ||
      !inside(data.rank, 6) ||
      !inside(data.gems, 1e9) ||
      (!list(data.best, 3) && !list(data.best, chapters.length)) ||
      !data.best.every((n) => inside(n, 10)) ||
      !list(data.owned, 3) ||
      !data.owned[data.weapon]
    )
      return profile();
    while (data.best.length < chapters.length) data.best.push(0);
    if (data.run) {
      const s = data.run;
      if (
        !['play', 'pick', 'clear'].includes(s.mode) ||
        !inside(s.zone, chapters.length - 1) ||
        !inside(s.weapon, 2) ||
        !inside(s.room, 10) ||
        s.room < 1 ||
        ![s.stones, s.enemies, s.shots, s.warnings, s.choices].every(Array.isArray) ||
        !s.p ||
        !s.pet ||
        !s.skills ||
        !s.choices.every((name) => typeof name === 'string' && Object.hasOwn(cards, name)) ||
        (s.mode === 'pick' && s.choices.length !== 3) ||
        !Object.entries(s.skills).every(([k, n]) => Object.hasOwn(cards, k) && inside(n, cards[k][3])) ||
        ![s.p, s.pet, ...s.enemies, ...s.shots, ...s.stones, ...s.warnings].every(
          (o) => o && Number.isFinite(o.x) && Number.isFinite(o.z),
        ) ||
        !s.shots.every((b) => Array.isArray(b.hits) && inside(b.kind, 2) && Number.isFinite(b.life)) ||
        !s.enemies.every((e) => inside(e.type, 7) && Number.isFinite(e.hp) && e.hp > 0) ||
        ![s.kills, s.level, s.gems, s.goal, s.xp, s.p.hp, s.p.max].every((x) => inside(x, 10000)) ||
        !Number.isFinite(s.age) ||
        !Number.isFinite(s.t) ||
        !inside(s.rank, 6)
      )
        data.run = null;
    }
    return data;
  }
  function start(meta, seed = Date.now()) {
    const hp = (meta.easy ? 132 : 100) + meta.rank * 7;
    const s = {
      seed: seed >>> 0,
      t: 0,
      id: 0,
      zone: meta.zone,
      easy: meta.easy,
      rank: meta.rank,
      weapon: meta.weapon,
      room: 0,
      mode: 'play',
      kills: 0,
      gems: 0,
      xp: 0,
      level: 1,
      goal: 3,
      skills: {},
      choices: [],
      p: {
        x: 0,
        z: 5.6,
        r: 0.4,
        hp,
        max: hp,
        inv: 0,
        cool: 0,
        repeat: 0,
        shield: 0,
        a: pi,
        walk: false,
        shot: 0,
      },
      pet: { x: 1, z: 6, a: pi, cool: 1 },
    };
    if (s.weapon) s.skills[s.weapon === 1 ? 'ice' : 'fire'] = 1;
    enter(s);
    return s;
  }
  const layouts = [
    [],
    [
      [-3, 0, 0.84],
      [3, -1, 0.84],
    ],
    [
      [0, -1, 0.94],
      [-3, 2, 0.7],
      [3, 2, 0.7],
    ],
    [
      [-2, -2, 0.91],
      [2, 1, 0.91],
    ],
    [],
    [
      [-3, -1, 0.7],
      [0, 1, 0.82],
      [3, -1, 0.7],
    ],
    [
      [-1.7, 1, 0.76],
      [1.7, 1, 0.76],
      [0, -3, 0.74],
    ],
    [
      [3, 2, 0.91],
      [-3, -1, 0.91],
      [2, -2, 0.74],
    ],
    [
      [-3, 1, 0.82],
      [3, 1, 0.82],
      [0, -1, 0.77],
    ],
    [],
  ];
  const lineups = [
    [0, 0, 1],
    [0, 2, 0, 1],
    [2, 0, 1, 2],
    [1, 3, 0, 2, 0],
    [3, 1, 1],
    [1, 2, 2, 0, 3],
    [2, 0, 3, 1, 3],
    [2, 1, 1, 3, 0, 2],
    [0, 3, 2, 1, 3, 2, 0],
    [4],
  ];
  function enter(s) {
    if (s.room && s.mode !== 'clear') return;
    s.room++;
    s.mode = 'play';
    s.age = 0;
    s.clean = true;
    s.enemies = [];
    s.shots = [];
    s.warnings = [];
    const mirror = random(s) < 0.5 ? -1 : 1;
    const spec = chapters[s.zone][3]?.split(' ')[s.room - 1];
    const [wave, terrain] = spec ? spec.split(':') : [];
    const rocks = terrain ? Array.from(terrain, (id) => cover[id]) : layouts[s.room - 1];
    s.stones = rocks.map(([x, z, r]) => ({ x: x * mirror, z, r }));
    Object.assign(s.p, {
      x: 0,
      z: 5.7,
      a: pi,
      walk: false,
      shot: 0,
      cool: 0.35,
      energy: 0,
      rush: 0,
      rounds: 0,
      nova: 2,
      comet: 2,
      ripple: 3,
      bloom: 6,
      inv: 1.1,
      repeat: 0,
      shield: s.skills.guard || 0,
    });
    Object.assign(s.pet, { x: 1, z: 6.3, cool: 0.94 });
    const spots = [
      [0, -2.1],
      [-3.75, -3.81],
      [3.65, -4.72],
      [0.42, -5.96],
      [-4.85, -0.41],
      [4.82, 0.03],
      [-2.43, -5.99],
    ];
    const types = wave ? Array.from(wave, Number) : [...lineups[s.room - 1]];
    if (!wave && s.zone > 0 && s.room > 1 && s.room < 9 && s.room !== 5) types.push(s.zone === 1 ? 1 : 2);
    types.forEach((type, i) => {
      const boss = type === 4,
        elite = s.room === 5 && !i;
      const hp = round(
        (boss ? 720 : [32, 39, 31, 64, 0, 41, 50, 32][type]) *
          (1 + 0.111 * (s.room - 1) + threat(s) * 0.246) *
          (s.easy ? 1 : 1.19) *
          (elite ? 4.1 : 1),
      );
      const e = {
        id: ++s.id,
        type,
        elite,
        boss,
        x: spots[i][0] * mirror,
        z: boss ? -4 : spots[i][1],
        a: 0,
        hp,
        max: hp,
        r: boss ? 1.03 : elite ? 0.827 : 0.481,
        cool: 1.34 + i * 0.39,
        flash: 0,
        chill: 0,
        burn: 0,
        burnTick: 0,
        wind: 0,
        dash: 0,
        orbit: 0,
        pattern: 0,
      };
      resolve(s, e);
      s.enemies.push(e);
    });
  }
  function partner(skills, name) {
    return pairs.find(([a, b]) => (a === name && skills[b]) || (b === name && skills[a]));
  }
  function choices(s, refresh = false) {
    const deck = Object.keys(cards).filter(
      (k) =>
        !s.choices.includes(k) &&
        (s.skills[k] || 0) < cards[k][3] &&
        (k !== 'heal' || s.p.hp < s.p.max * 0.74),
    );
    if (deck.length < 3) return false;
    s.choices = [];
    s.refreshed = refresh;
    const draw = (pool) => {
      const name = pool[Math.floor(random(s) * pool.length)];
      s.choices.push(name);
      deck.splice(deck.indexOf(name), 1);
    };
    if (s.level === 2 && !refresh && deck.includes('fork')) draw(['fork']);
    const links = deck.filter((k) => !s.skills[k] && partner(s.skills, k));
    if (links.length && (s.level % 2 || refresh)) draw(links);
    const attacks = deck.filter((k) =>
      [
        'power',
        'quick',
        'repeat',
        'fire',
        'critical',
        'spirit',
        'far',
        'rhythm',
        'poison',
        'mark',
        'comet',
        'charge',
        'pal',
        'hunt',
      ].includes(k),
    );
    if (attacks.length) draw(attacks);
    while (s.choices.length < 3) draw(deck);
    s.mode = 'pick';
    return true;
  }
  function refresh(s) {
    return s.mode === 'pick' && !s.refreshed && choices(s, true);
  }
  function choose(s, key) {
    if (s.mode !== 'pick' || !s.choices.includes(key)) return false;
    s.skills[key] = (s.skills[key] || 0) + 1;
    const p = s.p;
    if (key === 'heal') p.hp = min(p.max, p.hp + round(p.max / 2));
    if (key === 'heart') {
      p.max += 35;
      p.hp += 35;
    }
    if (key === 'guard') p.shield++;
    if (['nova', 'comet', 'ripple', 'bloom'].includes(key)) p[key] = key === 'bloom' ? 6 : 1;
    s.choices = [];
    s.mode = s.enemies.length ? 'play' : 'clear';
    p.inv = max(0.85, p.inv);
    return true;
  }
  function pushOut(o, b, space = 0) {
    const len = dist(o, b),
      gap = o.r + b.r + space;
    if (len >= gap) return false;
    const a = aim(b, o);
    o.x = b.x + sin(a) * gap;
    o.z = b.z + cos(a) * gap;
    return true;
  }
  function resolve(s, o) {
    for (const b of s.stones) pushOut(o, b);
    o.x = clamp(o.x, 6 - o.r);
    o.z = clamp(o.z, 7.5 - o.r);
  }
  function clearPath(s, a, b, radius = 0.105) {
    const length = dist(a, b);
    if (!length) return true;
    const ux = (b.x - a.x) / length,
      uz = (b.z - a.z) / length;
    return !s.stones.some((k) => circle(a, ux, uz, k, k.r + radius) <= length);
  }
  function nearest(s, o, skip = null) {
    let target = null,
      best = Infinity;
    for (const e of s.enemies) {
      if (e === skip || e.hp <= 0) continue;
      const d = dist(o, e);
      if (d < best && clearPath(s, o, e)) {
        best = d;
        target = e;
      }
    }
    return target;
  }
  // XZ is the floor. Heights, socket positions and flight distances use the same
  // world units as the meshes. Keeping these transforms pure also supports replays.
  function orbit(s, sign) {
    return { x: s.p.x + sign * 1.429 * sin(s.t * 3.56), y: 0.62, z: s.p.z + sign * 1.429 * cos(s.t * 3.56) };
  }
  function center(o) {
    const y = o.boss
      ? 1.28
      : o.elite
        ? 1.01
        : o.type === 2 || o.type === 7
          ? 0.89
          : o.type === 0
            ? 0.58
            : 0.72;
    return { x: o.x, y, z: o.z };
  }
  function petHeight(t) {
    return 0.94 + 0.126 * sin(t * 4);
  }
  // First contact on a ray with a circular footprint, including touching at launch.
  function circle(o, ux, uz, c, r) {
    const x = c.x - o.x,
      z = c.z - o.z,
      along = x * ux + z * uz;
    const d = r * r - (x * uz - z * ux) ** 2;
    if (d < 0) return Infinity;
    const w = Math.sqrt(d);
    return along + w < 0 ? Infinity : max(0, along - w);
  }
  function wall(s, o, ux, uz, r) {
    const tx = ux ? ((ux > 0 ? 1 : -1) * (6 - r) - o.x) / ux : Infinity;
    const tz = uz ? ((uz > 0 ? 1 : -1) * (7.5 - r) - o.z) / uz : Infinity;
    let distance = min(tx, tz),
      stone = null;
    for (const b of s.stones) {
      const d = circle(o, ux, uz, b, b.r + r);
      if (d < distance) {
        distance = d;
        stone = b;
      }
    }
    return { distance: max(0, distance), stone, vertical: tx <= tz };
  }
  function socket(s, o, a, reach, y, r) {
    const ux = sin(a),
      uz = cos(a);
    // Don't let the hand, quiver or a monster's spell spawn beyond cover.
    const d = min(reach, max(0, wall(s, o, ux, uz, r).distance - 0.002));
    return { x: o.x + ux * d, y, z: o.z + uz * d };
  }
  function bowPose(s) {
    const p = s.p;
    const remaining = p.repeat > 0 ? p.repeat : p.cool;
    const draw = p.walk || remaining <= 0 ? 0 : max(0, min(1, 1 - remaining / 0.177));
    const recoil = p.shot > 0 ? sin((pi * p.shot) / 0.24) * 0.066 : 0;
    const y = 0.952 + 0.024 * sin(s.t * 2.8) - recoil - (p.walk ? 0.19 : 0);
    const rest = socket(s, p, p.a, (p.walk ? 0.72 : 1.058) - recoil, y, 0.105);
    return { rest, draw };
  }
  function shot(s, origin, a, speed, dmg, kind, target) {
    const hostile = kind === 2;
    s.shots.push({
      id: ++s.id,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      startY: origin.y,
      endY: target ? center(target).y : 0.72,
      travel: 0,
      range: target ? max(0.35, dist(origin, target) - target.r) : 2,
      a,
      dx: sin(a) * speed,
      dz: cos(a) * speed,
      kind,
      r: hostile ? 0.169 : 0.105,
      dmg,
      life: hostile ? 5 : 2.4,
      hits: [],
      bounces: !kind && s.skills.reflect ? 2 : 0,
    });
  }
  function shoot(s, goal, again, emit) {
    const { p, skills: k } = s;
    if (!again) {
      p.rounds = (p.rounds || 0) + 1;
      p.boost = (k.rhythm && p.rounds % 3 === 0 ? 2 : 1) * (k.charge && p.energy >= 1 ? 2 : 1);
      p.energy = 0;
    }
    const damage =
      (16 + 1.5 * s.rank) *
      (1 + 0.35 * (k.power || 0) + 0.2 * (k.spirit || 0)) *
      (p.boost || 1) *
      (again ? 0.7 : 1) *
      (k.brave && p.hp < p.max / 2 ? 1.6 : 1);
    const a = (p.a = aim(p, goal));
    p.shot = 0.24;
    const { rest } = bowPose(s);
    const speed = k.spirit ? 23 : 17;
    shot(s, rest, a, speed, damage, 0, goal);
    if (k.fork) for (const side of [-1, 1]) shot(s, rest, a + side * 0.36, speed, damage * 0.8, 0, goal);
    if (k.fork && again)
      for (const sign of [-1, 1]) shot(s, rest, a + sign * 0.17, speed, damage * 0.8, 0, goal);
    if (k.compass)
      for (const sign of [-1, 1]) {
        const direction = a + (sign * pi) / 2;
        const port = socket(s, p, direction, 0.5, rest.y, 0.105);
        shot(s, port, direction, speed, damage * 0.85, 0);
        emit('spark', port);
      }
    if (k.volley) {
      const rear = socket(s, p, a + pi, 0.561, 0.86, 0.105);
      shot(s, rear, a + pi, speed, damage, 0);
      emit('spark', rear);
    }
    if (!again && k.repeat) p.repeat = 0.146;
    // The origin is an immutable snapshot. A turn on the next tick cannot drag it.
    emit('shoot', rest, a);
  }
  function damage(e, dmg, emit, crit = false) {
    if (e.hp <= 0) return;
    e.hp -= round(dmg);
    e.flash = 0.128;
    emit('hit', e, round(dmg), crit);
  }
  function hurt(s, dmg, emit) {
    const p = s.p;
    if (p.inv > 0) return;
    p.inv = 1.04 + (s.skills.safe ? 0.6 : 0);
    if (s.skills.thorns) {
      for (const e of s.enemies) damage(e, 22, emit);
      emit('pulse', p, 7);
    }
    if (p.shield) {
      p.shield--;
      emit('shield', p);
      return;
    }
    s.clean = false;
    p.hp = max(
      0,
      p.hp -
        round(dmg * (p.walk && s.skills.shell ? 0.55 : 1) * (1 + threat(s) * 0.16) * (s.easy ? 0.79 : 1.1)),
    );
    if (!p.hp && s.skills.phoenix && !p.revived) {
      p.revived = true;
      p.hp = round(p.max / 2);
      p.inv = 2;
      emit('heal', p);
    } else emit('hurt', p);
  }
  function talents(s, dt, emit) {
    const { p, skills: k } = s;
    if (p.rush > 0) p.rush -= dt;
    if (k.nova && (p.nova -= dt) <= 0) {
      p.nova = 5;
      for (const e of s.enemies)
        if (k.storm || dist(e, p) <= 4) {
          damage(e, 26, emit);
          e.chill = 2;
          if (k.storm) emit('arc', center(p), center(e));
        }
      emit('pulse', p, 4);
    }
    if (k.comet && (p.comet -= dt) <= 0) {
      p.comet = 4;
      const target = s.enemies.reduce((best, e) => (!best || e.hp > best.hp ? e : best), null);
      if (target && target.hp > 0) {
        for (const e of s.enemies) if (dist(e, target) <= 2.35) damage(e, 46, emit);
        emit('comet', center(target), 2.35);
      }
    }
    if (k.ripple && (p.ripple -= dt) <= 0) {
      p.ripple = 6;
      s.shots = s.shots.filter((b) => b.kind !== 2 || dist(b, p) > 4);
      emit('pulse', p, 4);
    }
    if (k.bloom && (p.bloom -= dt) <= 0) {
      p.bloom = 6;
      if (p.hp < p.max) {
        p.hp = min(p.max, p.hp + 6);
        emit('heal', p);
      }
    }
  }
  function hero(s, dt, x, z, emit) {
    const { p, skills: k, pet } = s;
    const speed = 4.98 * (1 + 0.18 * (k.feet || 0));
    const len = hypot(x, z);
    p.walk = len > 0.12;
    p.shot = max(0, p.shot - dt);
    p.cool -= dt;
    p.inv -= dt;
    if (p.walk) {
      if (k.charge) p.energy = min(1, (p.energy || 0) + dt / (k.feet ? 0.4 : 0.8) + 1e-10);
      p.x += (x / max(1, len)) * speed * dt;
      p.z += (z / max(1, len)) * speed * dt;
      p.a = atan2(x, z);
      p.repeat = 0;
      resolve(s, p);
    } else {
      const e = nearest(s, p);
      if (e) {
        p.a = aim(p, e);
        if (p.repeat > 0) {
          p.repeat -= dt;
          if (p.repeat <= 0) shoot(s, e, true, emit);
        } else if (p.cool <= 0) {
          shoot(s, e, false, emit);
          p.cool = (p.rush > 0 ? 0.2575 : 0.515) / (1 + 0.3 * (k.quick || 0));
        }
      } else p.repeat = 0;
    }
    // Follow the rear flank instead of sitting on the bow when aiming right.
    const flank = p.a - 2.19;
    pet.x += (clamp(p.x + 1.27 * sin(flank), 5.61) - pet.x) * min(1, dt * 6);
    pet.z += (clamp(p.z + 1.27 * cos(flank), 7.18) - pet.z) * min(1, dt * 6);
    pet.cool -= dt;
    const target = nearest(s, pet);
    if (target && pet.cool <= 0 && (k.pal || !p.walk)) {
      pet.a = aim(pet, target);
      pet.cool = k.flutter ? 0.72 : 1.25;
      const origin = socket(s, pet, pet.a, 0.275, petHeight(s.t) - 0.026, 0.105);
      const power = 7 * 2 ** (k.pal || 0);
      shot(s, origin, pet.a, 12, power, 1, target);
      if (k.twin) {
        const second = nearest(s, origin, target) || target;
        shot(s, origin, aim(origin, second), 10, power, 1, second);
      }
      if (k.pal && k.flutter)
        for (const sign of [-1, 1]) shot(s, origin, pet.a + sign * 0.28, 12, power, 1, target);
      emit('petShot', origin);
    }
  }
  function fan(s, e, a, count, gap, speed, damage) {
    for (let i = 0; i < count; i++) {
      const dir = a + (i - (count - 1) / 2) * gap;
      const origin = socket(s, e, dir, (e.r || 0) * 0.82, center(e).y, 0.169);
      shot(s, origin, dir, speed, damage, 2, s.p);
    }
  }
  function warn(s, x, z, r, span) {
    s.warnings.push({ x: clamp(x, 5.5), z: clamp(z, 7), r, life: span, span });
  }
  function signature(s, e, a, enraged) {
    const p = s.p;
    switch (s.zone) {
      case 3: // Scorpion tail follows a line through the archer.
        for (let i = -2; i <= 2; i++)
          warn(s, p.x + sin(a) * i * 1.9, p.z + cos(a) * i * 1.9, 1.04, 1.15 + (i + 2) * 0.14);
        break;
      case 4: // Alternating tides from opposite edges.
        for (let i = -3; i <= 3; i++)
          shot(
            s,
            { x: i * 1.65, y: 0.74, z: i % 2 ? -7.15 : 7.15 },
            i % 2 ? 0 : pi,
            enraged ? 4.4 : 3.4,
            17,
            2,
          );
        break;
      case 5: // Lava cross, leave diagonally.
        warn(s, p.x, p.z, 1.17, 1.39);
        for (let i = 0; i < 4; i++)
          warn(s, p.x + sin((i * pi) / 2) * 2.18, p.z + cos((i * pi) / 2) * 2.18, 1.04, 1.59);
        // A short opening to step between the four lava pools.
        break;
      case 6: // Phantom foxes fire from the rear corners.
        for (const x of [-5.6, 5.6]) {
          const o = { x, z: 6.92 };
          fan(s, o, aim(o, p), enraged ? 4 : 2, 0.31, 3.67, 16);
        }
        break;
      case 7: // A bouncing rhythm of concentric petals.
        for (let i = 0; i < 5; i++) {
          const dir = e.pattern * 0.45 + (i * 2 * pi) / 5;
          fan(s, e, dir, 2, 0.17, 3.3, 17);
          fan(s, e, dir + pi / 5, 1, 0, 4.4, 17);
        }
        break;
      case 8: // Lightning strikes on a staggered diagonal.
        for (let i = -3; i <= 3; i++)
          warn(s, i * 1.66, p.z + sin(i + e.pattern) * 0.83, 1.01, 1.06 + (i + 3) * 0.15);
        break;
      case 9: // Interlocking dragon wings and a falling star.
        for (const sign of [-1, 1]) fan(s, e, a + sign * 0.67, enraged ? 5 : 4, 0.22, 4.47, 18);
        warn(s, p.x, p.z, 1.33, 1.49);
        break;
    }
  }
  function boss(s, e, dt) {
    const p = s.p,
      enraged = e.hp < e.max * 0.47;
    const a = aim(e, p);
    if (e.cool <= 0) {
      e.pattern++;
      const phase = (e.pattern + s.zone) % 3;
      if (phase === 1) {
        const n = (enraged ? 15 : 11) + min(s.zone, 2) * 2;
        fan(s, e, e.pattern * 0.32, n, (pi * 2) / n, 3.16 + threat(s) * 0.34, 21);
      } else if (phase === 2) {
        for (let i = 0; i < (enraged ? 5 : 3); i++) {
          const off = i * 1.571;
          s.warnings.push({
            x: clamp(p.x + (i ? sin(off) * 2.4 : 0), 5),
            z: clamp(p.z + (i ? cos(off) * 2.4 : 0), 6.44),
            r: 1.22,
            life: 1.28,
            span: 1.28,
          });
        }
      } else if (s.zone === 0) {
        fan(s, e, a, enraged ? 7 : 5, 0.229, 5.32, 21);
      } else if (s.zone === 1) {
        // The drake sweeps parallel lanes. Stand in a gap or move behind it.
        for (let i = -3; i <= 3; i++) {
          const x = i * 1.68 + sin(s.age) * 0.52;
          shot(s, { x, y: 0.78, z: e.z }, 0, 4.43, 21, 2);
          if (enraged) shot(s, { x, y: 0.78, z: e.z }, pi, 3.64, 21, 2);
        }
      } else if (s.zone === 2) {
        // The owl crossfires from the two sides of the ring.
        for (const x of [-5.67, 5.67]) {
          const o = { x, z: e.z };
          fan(s, o, aim(o, p), enraged ? 5 : 3, 0.216, 4.121, 19);
        }
      } else signature(s, e, a, enraged);
      e.cool = (enraged ? 1.41 : 1.944) - min(2, s.zone) * 0.095;
      if (s.zone >= 3 && phase === 0) e.cool += 0.34;
    }
    e.x += clamp(sin(s.age * 0.86) * 3.63 - e.x, 1.91) * dt;
    e.z += clamp(-2.37 + 1.65 * cos(s.age * 0.642) - e.z, 1.62) * dt;
    e.a = a;
  }
  const dashSpeed = 8.69,
    dashTime = 0.531;
  function chargeRange(s, e) {
    return min(dashSpeed * dashTime, wall(s, e, sin(e.a), cos(e.a), e.r).distance);
  }
  function enemy(s, e, dt, emit) {
    const { p, skills: k } = s;
    if (e.hp <= 0) return;
    if (e.poison > 0) {
      e.poison -= dt;
      if (e.poison <= 0) e.layers = 0;
      else if ((e.poisonTick -= dt) <= 0) {
        damage(e, 3 * e.layers, emit);
        e.poisonTick = 0.5;
      }
    }
    e.flash = max(0, e.flash - dt);
    e.burn -= dt;
    e.chill -= dt;
    e.orbit -= dt;
    if (e.burn > 0 && (e.burnTick -= dt) <= 0) {
      damage(e, k.ice && k.fire ? 11 : 5, emit);
      e.burnTick = 0.44;
    }
    if (k.orbit && e.orbit <= 0)
      for (const sign of [-1, 1]) {
        if (dist(e, orbit(s, sign)) < e.r + 0.328) {
          damage(e, 16, emit);
          e.orbit = 0.38;
          break;
        }
      }
    if (e.hp <= 0) return;
    if (e.chill > 0) dt *= e.boss ? 0.78 : 0.51;
    e.cool -= dt;
    if (e.boss) boss(s, e, dt);
    else {
      const d = dist(p, e),
        a = aim(e, p);
      const ranged = e.type === 1 || e.type === 2 || e.type >= 5;
      const speed =
        [1.35, 0.97, 1.43, 1.096, 0, 0.83, 1.18, 1.87][e.type] *
        (1 + 0.053 * threat(s)) *
        (s.easy ? 1 : 1.17);
      let step = speed * dt,
        dir = a;
      if (e.wind > 0) {
        e.wind -= dt;
        if (e.wind <= 0) e.dash = dashTime;
        step = 0;
      } else if (e.dash > 0) {
        dir = e.a;
        const limit = chargeRange(s, e);
        step = min(limit, dashSpeed * min(dt, e.dash));
        e.dash = step === limit ? 0 : e.dash - dt;
      } else {
        e.a = a;
        if (ranged) {
          if (d < 5.93 && clearPath(s, e, p, 0.169)) dir += d < 3 ? pi : 1.433 * (e.id % 2 ? 1 : -1);
          if (e.cool <= 0) {
            if (e.type === 5) {
              warn(s, p.x, p.z, 1.02, 1.64);
              if (e.elite) for (const sign of [-1, 1]) warn(s, p.x + sign * 2.2, p.z, 0.96, 1.64);
              e.cool = 4.3;
            } else if (e.type === 6) {
              const count = e.elite ? 12 : 7;
              fan(s, e, ++e.pattern * 0.37, count, (2 * pi) / count, 2.91, 13);
              e.cool = 3.74;
            } else if (e.type === 7) {
              fan(s, e, a, e.elite ? 4 : 2, 0.35, 4.36, 13);
              e.cool = 2.85;
            } else {
              fan(s, e, a, e.type === 1 ? 1 : 3, 0.29, e.type === 1 ? 3.81 : 3.123, 14);
              e.cool = (e.type === 1 ? 2.66 : 3.28) - 0.14 * threat(s);
            }
          }
        } else if (e.type === 3 && d < 7.46 && e.cool <= 0) {
          e.wind = 0.86;
          e.cool = 3.91;
          if (e.elite) fan(s, e, a, 8, pi / 4, 2.934, 15);
        }
        // Move tangentially along cover until the line to the player opens.
        for (const b of s.stones) {
          if (dist(e, b) > b.r + e.r + 0.188) continue;
          const n = aim(b, e);
          if (cos(dir - n) < -0.13) dir = n + (sin(dir - n) > 0 ? 1 : -1) * 1.52;
        }
      }
      e.x += step * sin(dir);
      e.z += step * cos(dir);
      for (const other of s.enemies) if (e !== other && other.hp > 0) pushOut(e, other, 0.082);
    }
    resolve(s, e);
    if (dist(e, p) < e.r + p.r + 0.067) {
      hurt(s, e.boss || e.dash > 0 ? 22 : 13, emit);
      if (!e.boss) {
        pushOut(e, p, 0.087);
        resolve(s, e);
      }
    }
  }
  function advance(s, b, dt, emit) {
    b.life -= dt;
    if (b.life <= 0) return false;
    // v1 saves can already have arrows in flight without a height or range.
    if (b.travel == null) Object.assign(b, { travel: 0, range: 1, startY: 0.72, endY: 0.72, y: 0.72 });
    const speed = hypot(b.dx, b.dz),
      ux = b.dx / speed,
      uz = b.dz / speed;
    const startX = b.x,
      startZ = b.z,
      travel = b.travel;
    const limit = wall(s, b, ux, uz, b.r),
      step = speed * dt,
      stop = min(limit.distance, step);
    function move(d) {
      b.x = startX + ux * d;
      b.z = startZ + uz * d;
      b.travel = travel + d;
      const f = min(1, b.travel / b.range);
      b.y = b.startY + (b.endY - b.startY) * f;
    }
    if (b.kind === 2 && s.skills.orbit && s.skills.guard) {
      for (const sign of [-1, 1]) {
        const star = orbit(s, sign),
          d = circle(b, ux, uz, star, 0.33 + b.r);
        if (d <= stop && d < circle(b, ux, uz, s.p, s.p.r + b.r)) {
          emit('shield', star);
          return false;
        }
      }
    }
    const targets = b.kind === 2 ? [s.p] : s.enemies;
    // The arrow tip sweeps the whole step, resolving bodies in flight order.
    const hits = [];
    for (const e of targets) {
      if (e.hp <= 0 || b.hits.includes(e.id)) continue;
      const d = circle(b, ux, uz, e, e.r + b.r);
      if (d <= stop && d < limit.distance) hits.push({ e, d });
    }
    for (const { e, d } of hits.sort((a, b) => a.d - b.d)) {
      if (e.hp <= 0) continue;
      move(d);
      emit('impact', { x: b.x, y: b.y, z: b.z }, b.kind);
      if (b.kind === 2) {
        hurt(s, b.dmg, emit);
        return false;
      }
      const k = s.skills,
        crit = random(s) < 0.064 + 0.22 * (k.critical || 0);
      const scale = b.kind
        ? 1
        : (k.far && b.travel >= 4 ? 1.55 : k.close && b.travel < 3 ? 1.6 : 1) *
          (k.hunt && e.hp < e.max * 0.3 ? 2 : 1);
      damage(e, b.dmg * scale * (crit ? 2 : 1), emit, crit);
      if (b.kind) return false;
      if (k.poison) {
        if (!e.layers) e.poisonTick = 0.25;
        e.poison = 3;
        e.layers = min(3, (e.layers || 0) + 1);
      }
      if (k.mark) {
        e.marks = ((e.marks || 0) + 1) % 3;
        if (!e.marks) {
          damage(e, 32 + 20 * (e.layers || 0), emit, true);
          e.layers = e.poison = 0;
          emit('pulse', center(e), 1.25);
        }
      }
      if (k.fire) e.burn = 2;
      if (k.ice) e.chill = 1.45;
      if (k.storm) {
        const other = nearest(s, e, e);
        if (other && dist(e, other) < 5.73) {
          damage(other, b.dmg * 0.63, emit);
          emit('arc', center(e), center(other));
        }
      }
      if (!k.pierce) return false;
      b.hits.push(e.id);
    }
    move(stop);
    if (limit.distance > step) return true;
    emit('impact', { x: b.x, y: b.y, z: b.z }, b.kind);
    if (!b.bounces) return false;
    b.bounces--;
    if (s.skills.pierce) {
      b.hits = [];
      b.dmg *= 1.4;
    }
    const normal = limit.stone ? aim(limit.stone, b) : limit.vertical ? pi / 2 : 0;
    const nx = sin(normal),
      nz = cos(normal),
      proj = 2 * (nx * b.dx + nz * b.dz);
    b.dx -= nx * proj;
    b.dz -= nz * proj;
    b.a = atan2(b.dx, b.dz);
    // Reset the visible trail at the bounce, and step away from the contact.
    b.x += sin(b.a) * 0.001;
    b.z += cos(b.a) * 0.001;
    b.startY = b.y;
    b.endY = 0.72;
    b.range = 1;
    b.travel = 0;
    return true;
  }
  function reward(s, emit) {
    const { p, skills: k } = s;
    // Explosions can defeat a neighbour that was visited earlier this tick.
    while (s.enemies.some((e) => e.hp <= 0)) {
      s.enemies = s.enemies.filter((e) => {
        if (e.hp > 0) return true;
        s.kills++;
        s.xp += e.elite ? 3 : 1;
        s.gems += e.boss ? 22 : e.elite ? 8 : 1 + min(s.zone, 3);
        if (k.rush) p.rush = 4;
        if (k.drain) p.hp = min(p.max, p.hp + 3);
        if (k.blast) for (const o of s.enemies) if (dist(e, o) < 2.54) damage(o, 22, emit);
        emit('pop', e);
        return false;
      });
    }
    if (!s.enemies.length) {
      s.shots = [];
      s.warnings = [];
      s.mode = s.room === 10 ? 'won' : 'clear';
      const camp = s.room === 5 || (s.zone >= 3 && s.room === 9);
      p.hp = min(p.max, p.hp + (camp ? 29 : 1) + (s.weapon === 0 ? 5 : 0));
      // Absorbing a hit with a shield preserves the no-damage bonus.
      s.gems += s.clean ? 5 : 3;
      emit('clear', p);
    }
    if (s.xp >= s.goal && s.mode !== 'won') {
      s.xp -= s.goal;
      s.level++;
      s.goal = 3 + Math.floor(s.level / 2);
      choices(s);
      emit('level', p);
    }
  }
  function step(s, dt, x = 0, z = 0, emit = () => {}) {
    if (s.mode !== 'play') return;
    s.t += dt;
    s.age += dt;
    // A new projectile first appears at its socket, with no extra step of travel.
    talents(s, dt, emit);
    const existing = s.shots.length;
    hero(s, dt, x, z, emit);
    for (const e of s.enemies) enemy(s, e, dt, emit);
    s.warnings = s.warnings.filter((w) => {
      if ((w.life -= dt) > 0) return true;
      if (dist(s.p, w) < w.r + s.p.r * 0.52) hurt(s, 24, emit);
      emit('boom', w);
      return false;
    });
    s.shots = s.shots.filter((b, i) => i >= existing || advance(s, b, dt, emit));
    if (s.p.hp <= 0) {
      s.mode = 'lost';
      emit('lost', s.p);
      return;
    }
    reward(s, emit);
  }
  Object.assign(exports, {
    profile,
    decode,
    start,
    enter,
    choose,
    step,
    cards,
    pairs,
    chapters,
    refresh,
    partner,
    sets,
    nearest,
    dist,
    bowPose,
    center,
    orbit,
    petHeight,
    chargeRange,
  });
})(typeof module !== 'undefined' ? module.exports : (window.Paw = {}));
