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
  };
  const sets = [
    ['新叶弓', '芽芽', '每过一关多回复 5 点生命', 0],
    ['霜晶弓', '月月', '开局自带冰霜箭', 65],
    ['朝阳弓', '果果', '开局自带火苗箭', 110],
  ];
  function profile() {
    return {
      gems: 0,
      weapon: 0,
      owned: [true, false, false],
      rank: 0,
      easy: true,
      best: [0, 0, 0],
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
      !inside(data.zone, 2) ||
      !inside(data.weapon, 2) ||
      !inside(data.rank, 6) ||
      !inside(data.gems, 1e9) ||
      !list(data.best, 3) ||
      !data.best.every((n) => inside(n, 10)) ||
      !list(data.owned, 3) ||
      !data.owned[data.weapon]
    )
      return profile();
    if (data.run) {
      const s = data.run;
      if (
        !['play', 'pick', 'clear'].includes(s.mode) ||
        !inside(s.zone, 2) ||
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
        !s.enemies.every((e) => inside(e.type, 4) && Number.isFinite(e.hp) && e.hp > 0) ||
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
    s.enemies = [];
    s.shots = [];
    s.warnings = [];
    const mirror = random(s) < 0.5 ? -1 : 1;
    s.stones = layouts[s.room - 1].map(([x, z, r]) => ({ x: x * mirror, z, r }));
    Object.assign(s.p, {
      x: 0,
      z: 5.7,
      a: pi,
      walk: false,
      shot: 0,
      cool: 0.35,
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
    const types = [...lineups[s.room - 1]];
    if (s.zone > 0 && s.room > 1 && s.room < 9 && s.room !== 5) types.push(s.zone === 1 ? 1 : 2);
    types.forEach((type, i) => {
      const boss = type === 4,
        elite = s.room === 5 && !i;
      const hp = round(
        (boss ? 720 : [32, 39, 31, 64][type]) *
          (1 + 0.111 * (s.room - 1) + s.zone * 0.246) *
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
  function choices(s) {
    const deck = Object.keys(cards).filter(
      (k) => (s.skills[k] || 0) < cards[k][3] && (k !== 'heal' || s.p.hp < s.p.max * 0.74),
    );
    s.choices = [];
    if (s.level === 2) s.choices.push(deck.splice(deck.indexOf('fork'), 1)[0]);
    while (s.choices.length < 3) s.choices.push(deck.splice(Math.floor(random(s) * deck.length), 1)[0]);
    s.mode = 'pick';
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
    const y = o.boss ? 1.28 : o.elite ? 1.01 : o.type === 2 ? 0.89 : o.type === 0 ? 0.58 : 0.72;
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
    const damage =
      (16 + 1.5 * s.rank) *
      (1 + 0.35 * (k.power || 0) + 0.2 * (k.spirit || 0)) *
      (again ? 0.7 : 1) *
      (k.brave && p.hp < p.max / 2 ? 1.6 : 1);
    const a = (p.a = aim(p, goal));
    p.shot = 0.24;
    const { rest } = bowPose(s);
    const speed = k.spirit ? 23 : 17;
    shot(s, rest, a, speed, damage, 0, goal);
    if (k.fork) for (const side of [-1, 1]) shot(s, rest, a + side * 0.36, speed, damage * 0.8, 0, goal);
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
    if (p.shield) {
      p.shield--;
      emit('shield', p);
      return;
    }
    p.hp = max(0, p.hp - round(dmg * (1 + s.zone * 0.16) * (s.easy ? 0.79 : 1.1)));
    emit('hurt', p);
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
          p.cool = 0.515 / (1 + 0.3 * (k.quick || 0));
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
      pet.cool = 1.25;
      const origin = socket(s, pet, pet.a, 0.275, petHeight(s.t) - 0.026, 0.105);
      shot(s, origin, pet.a, 12, 7 * 2 ** (k.pal || 0), 1, target);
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
  function boss(s, e, dt) {
    const p = s.p,
      enraged = e.hp < e.max * 0.47;
    const a = aim(e, p);
    if (e.cool <= 0) {
      e.pattern++;
      const phase = (e.pattern + s.zone) % 3;
      if (phase === 1) {
        const n = (enraged ? 15 : 11) + s.zone * 2;
        fan(s, e, e.pattern * 0.32, n, (pi * 2) / n, 3.16 + s.zone * 0.34, 21);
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
      } else {
        // The owl crossfires from the two sides of the ring.
        for (const x of [-5.67, 5.67]) {
          const o = { x, z: e.z };
          fan(s, o, aim(o, p), enraged ? 5 : 3, 0.216, 4.121, 19);
        }
      }
      e.cool = (enraged ? 1.41 : 1.944) - s.zone * 0.095;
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
    e.flash = max(0, e.flash - dt);
    e.burn -= dt;
    e.chill -= dt;
    e.orbit -= dt;
    if (e.burn > 0 && (e.burnTick -= dt) <= 0) {
      damage(e, 5, emit);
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
      const ranged = e.type === 1 || e.type === 2;
      const speed = [1.35, 0.97, 1.43, 1.096][e.type] * (1 + 0.053 * s.zone) * (s.easy ? 1 : 1.17);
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
            fan(s, e, a, e.type === 1 ? 1 : 3, 0.29, e.type === 1 ? 3.81 : 3.123, 14);
            e.cool = (e.type === 1 ? 2.66 : 3.28) - 0.14 * s.zone;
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
      damage(e, b.dmg * (crit ? 2 : 1), emit, crit);
      if (b.kind) return false;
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
        s.gems += e.boss ? 22 : e.elite ? 8 : 1 + s.zone;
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
      p.hp = min(p.max, p.hp + (s.room === 5 ? 29 : 1) + (s.weapon === 0 ? 5 : 0));
      s.gems += 3;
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
