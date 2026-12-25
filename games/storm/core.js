/* Mechanical Storm. Distances in metres, time in seconds, yaw 0 faces -Z. */
(function (root) {
  'use strict';
  const DEG = Math.PI / 180;
  // Recoil angles are in degrees, timing in seconds and rearward travel in metres.
  // drift is a repeating lateral pattern. climb increases lift during a burst.
  const guns = [
    {
      name: '脉冲步枪',
      code: 'AR-7',
      cap: 30,
      stock: 150,
      damage: 21,
      gap: 0.111,
      reload: 1.48,
      scatter: 0.013,
      recoil: {
        lift: 0.86,
        drift: [0.08, -0.14, 0.22, 0.36, 0.47, 0.29, -0.21, -0.44, -0.49, -0.16],
        climb: 0.095,
        bloom: 0.0026,
        ads: 0.64,
        move: 0.24,
        rise: 0.013,
        hold: 0.079,
        recovery: 0.16,
        travel: 0.061,
        flip: 4.6,
        spring: 0.055,
      },
      zoom: 48,
    },
    {
      name: '裂甲霰弹枪',
      code: 'SG-8',
      cap: 8,
      stock: 40,
      damage: 16,
      gap: 0.74,
      reload: 1.85,
      scatter: 0.109,
      recoil: {
        lift: 4.4,
        drift: [-0.72, 0.84],
        climb: 0,
        bloom: 0,
        ads: 0.77,
        move: 0.19,
        rise: 0.02,
        hold: 0.108,
        recovery: 0.145,
        travel: 0.113,
        flip: 10.8,
        spring: 0.116,
      },
      zoom: 55,
    },
    {
      name: '极光狙击枪',
      code: 'VX-3',
      cap: 5,
      stock: 25,
      damage: 135,
      gap: 1.02,
      reload: 1.92,
      scatter: 0.023,
      recoil: {
        lift: 5.6,
        drift: [0.48, -0.38],
        climb: 0,
        bloom: 0,
        ads: 0.54,
        move: 0.38,
        rise: 0.024,
        hold: 0.14,
        recovery: 0.19,
        travel: 0.127,
        flip: 8.5,
        spring: 0.144,
      },
      zoom: 24,
    },
    {
      name: '备用手枪',
      code: 'P-9',
      cap: 12,
      stock: Infinity,
      damage: 26,
      gap: 0.26,
      reload: 1.06,
      scatter: 0.015,
      recoil: {
        lift: 1.72,
        drift: [0.33, -0.24, 0.4, -0.36],
        climb: 0.055,
        bloom: 0.003,
        ads: 0.71,
        move: 0.27,
        rise: 0.011,
        hold: 0.065,
        recovery: 0.091,
        travel: 0.048,
        flip: 12.4,
        spring: 0.064,
      },
      zoom: 51,
    },
  ];
  const mods = [
    ['超频枪机', '射速提高 30%', 'bolt'],
    ['复合装甲', '增加 45 点护盾上限，立即充满', 'shield'],
    ['磁暴反应', '磁力脉冲范围扩大，冷却缩短 45%', 'pulse'],
    ['战地维修', '每击毁一台机械体回复 9 点生命', 'plus'],
    ['钨芯弹头', '所有武器伤害提高 30%', 'ammo'],
    ['电弧传导', '命中后电击附近第二个目标', 'bolt'],
    ['动能回收', '击毁目标后自动装满当前弹匣', 'reload'],
    ['低温弹头', '命中使敌人移动减速 60%', 'snow'],
  ];
  const missions = [
    {
      name: '破晓突入',
      area: '装卸广场',
      brief: '清除两批巡逻机，打开工厂大门。',
      icon: 'aim',
      waves: ['ggcr gcg cdg', 'grcdg sdg grcg'],
    },
    {
      name: '熔断行动',
      area: '动力车间',
      brief: '摧毁三座橙色反应堆，小心增援。',
      icon: 'bolt',
      waves: ['dgsg', 'rccg', 'sdgg'],
    },
    {
      name: '坚守防线',
      area: '中继站',
      brief: '保护蓝色中继塔，抵御三波进攻。',
      icon: 'shield',
      waves: ['ccggd cgg gdd', 'rrgdcg rcdg gscg', 'cssgdrr dcgg cdrrg'],
    },
    {
      name: '夺回电芯',
      area: '仓储区',
      brief: '靠近回收三枚电芯，再回到绿色撤离点。',
      icon: 'cube',
      waves: ['dsgcg', 'cgrd', 'rrsd', 'gcdd'],
    },
    {
      name: '钢铁巨兽',
      area: '总装平台',
      brief: '击穿巨兽的核心。用磁力手套抓取并反射导弹。',
      icon: 'boss',
      waves: ['b', 'cdg', 'rdg'],
    },
  ];
  // x, z, width, depth and height. Geometry, cover, navigation and radar use this same list.
  const layouts = [
    [
      [-8, 7, 6, 2.6, 3],
      [6, 6, 3, 3, 1.14],
      [10, 4, 2.6, 7, 3],
      [-4, -2, 3, 3, 1.18],
      [4, -4, 6, 2.7, 3],
      [-11, -7, 3, 6, 3],
      [11, -11, 3, 3, 1.1],
      [-4, -13, 5, 2, 1.3],
    ],
    [
      [0, 6, 7, 2.5, 2.9],
      [-9, 5, 3, 4, 1.2],
      [10, 4, 3, 3, 1.2],
      [-6, -3, 3, 6, 3],
      [7, -3, 3, 6, 3],
      [-11, -10, 4, 2, 1.1],
      [11, -10, 4, 2, 1.1],
      [0, -7, 4, 2, 1.15],
    ],
    [
      [-9, 9, 4, 2, 1.2],
      [9, 9, 4, 2, 1.2],
      [-5, 2, 3, 4, 1.1],
      [5, 2, 3, 4, 1.1],
      [-11, -6, 5, 3, 3],
      [11, -6, 5, 3, 3],
      [0, -7, 4, 2, 1.15],
    ],
    [
      [-6, 7, 3, 6, 3],
      [6, 7, 3, 6, 3],
      [-12, 2, 3, 2, 1.1],
      [12, 2, 3, 2, 1.1],
      [0, 0, 7, 2.5, 3],
      [-8, -6, 6, 2.5, 3],
      [8, -6, 6, 2.5, 3],
      [0, -9, 3, 3, 1.15],
    ],
    [
      [-9, 8, 3, 3, 2.6],
      [9, 8, 3, 3, 2.6],
      [-10, -5, 3, 4, 3],
      [10, -5, 3, 4, 3],
      [-4, 3, 2.5, 2.5, 1.16],
      [4, 3, 2.5, 2.5, 1.16],
    ],
  ];
  const types = {
    g: ['步枪哨卫', 126, 1.36, 0.54, 2.1],
    c: ['冲锋机', 92, 1.05, 0.48, 4.6],
    d: ['巡航蜂', 75, 3.6, 0.55, 3.2],
    r: ['爆破球', 48, 0.67, 0.52, 4.35],
    s: ['狙击哨卫', 108, 1.58, 0.54, 1.85],
    b: ['钢铁巨兽', 4600, 2.95, 1.48, 1.85],
    t: ['反应堆', 295, 1.33, 0.94, 0],
    o: ['燃料桶', 24, 0.65, 0.52, 0],
  };
  const clamp = (v, l, h) => Math.max(l, Math.min(h, v)),
    dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const direction = (yaw, pitch = 0) => ({
    x: Math.sin(yaw) * Math.cos(pitch),
    z: -Math.cos(yaw) * Math.cos(pitch),
    y: Math.sin(pitch),
  });
  const aim = (p, e) => ({ yaw: Math.atan2(e.x - p.x, p.z - e.z), pitch: Math.atan2(e.y - p.y, dist(p, e)) });
  const angle = (v) => Math.atan2(Math.sin(v), Math.cos(v));
  const at = (p, d, n) => ({ x: p.x + d.x * n, y: p.y + d.y * n, z: p.z + d.z * n });
  const point = (p) => ({ x: p.x, y: p.y, z: p.z });
  function rand(s) {
    s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
    return s.seed / 4294967296;
  }
  function entity(s, k, x, z) {
    const [name, health, y, r, speed] = types[k],
      hp = s.hard && speed ? Math.ceil(health * 1.16) : health;
    const e = {
      k,
      id: ++s.serial,
      x,
      z,
      y,
      name,
      hp,
      max: hp,
      r,
      speed,
      yaw: Math.PI,
      cool: 1.35 + rand(s) * 1.6,
      wind: 0,
      hit: 0,
      slow: 0,
      phase: 1,
      walk: 0,
      charge: 0,
      flash: 0,
    };
    s.units.push(e);
    return e;
  }
  function wave(s, n, squad = 0) {
    s.wave = n;
    s.waveClock = 0;
    s.squad = squad;
    s.arrival = 0;
    const points = [
      [0, -2],
      [-11, -12],
      [11, -12],
      [-13, 1],
      [13, 1],
      [0, -15],
      [6, -14],
      [-6, -14],
      [-14, 11],
      [14, 11],
      [14, -7],
      [-14, -7],
      [-8, 0],
      [8, 0],
      [0, 4],
    ];
    const code = missions[s.level].waves[n].split(' ')[squad];
    [...code].forEach((k, i) => {
      const offset = (s.level === 0 && n === 0 ? 0 : 1) + squad * 4;
      let [x, z] = points[(i + offset) % points.length];
      if (k === 'b') {
        x = 0;
        z = -7;
      }
      if (s.level === 2 && n === 2 && i === 6) {
        x = -7;
        z = -15;
      }
      if (s.level === 3 && n === 0 && i === 0) {
        x = 0;
        z = 4;
      }
      const e = entity(s, k, x, z);
      const spot = [[x, z], ...points].find(
        ([x, z]) =>
          dist({ x, z }, s.p) > 5 &&
          free(s, x, z, e.r, k === 'd' ? 3.1 : 0) &&
          !s.units.some((u) => u !== e && dist({ x, z }, u) < 1.6),
      );
      if (spot) [e.x, e.z] = spot;
      e.yaw = aim(e, s.p).yaw;
      e.volley = 0;
    });
  }
  function create(level = 0, seed = 19, hard = false) {
    const p = {
      x: 0,
      y: 1.62,
      z: 13,
      yaw: 0,
      pitch: 0,
      vy: 0,
      hp: 100,
      armor: 50,
      maxArmor: 50,
      hurt: 0,
      walk: 0,
      speed: 0,
      scoped: false,
      weapon: 0,
      ammo: guns.map((g) => g.cap),
      stock: guns.map((g) => g.stock),
      reload: 0,
      timer: 0,
      recoil: freshRecoil(),
      magnet: 0,
      held: false,
    };
    const s = {
      level,
      seed,
      p,
      hard,
      t: 0,
      phase: 'play',
      serial: 0,
      units: [],
      bullets: [],
      drops: [],
      boxes: layouts[level].map(([x, z, w, d, h]) => ({ x, z, w, d, h })),
      kills: 0,
      hit: 0,
      shots: 0,
      wave: 0,
      progress: 0,
      mods: [],
      choices: [],
      tower: { x: 0, y: 1.6, z: 7, hp: 320 },
      exit: { x: 0, y: 0, z: 13 },
      heading: 0,
    };
    if (level === 1)
      for (const [x, z] of [
        [-12, -3],
        [12, -3],
        [0, -14],
      ])
        entity(s, 't', x, z);
    if (level === 3)
      for (const [x, z] of [
        [-12, 6],
        [0, -14],
        [12, 6],
      ])
        s.drops.push({ x, y: 0.9, z, k: 'cell' });
    for (const [x, z] of [
      [-5, 10],
      [5, 10],
      [-13, -14],
      [13, -14],
    ])
      s.drops.push({ x, y: 0.47, z, k: x * z < 0 ? 'med' : 'ammo' });
    for (const [x, z] of [
      [-11, -1],
      [11, -1],
      [-5, -9],
      [5, -9],
    ])
      if (free(s, x, z, 0.52, 0)) entity(s, 'o', x, z);
    wave(s, 0);
    return s;
  }
  // Ray slab test includes the top of low cover. Rays originate at the player's eye.
  function wall(s, p, d, limit = 72, radius = 0) {
    let best = limit;
    for (const axis of ['x', 'z'])
      if (d[axis]) best = Math.min(best, (Math.sign(d[axis]) * 16 - p[axis]) / d[axis]);
    if (d.y < 0) best = Math.min(best, -p.y / d.y);
    for (const b of s.boxes) {
      let low = 0,
        high = best;
      for (const a of ['x', 'z', 'y']) {
        const half = a === 'y' ? b.h / 2 : (a === 'x' ? b.w : b.d) / 2 + radius,
          c = a === 'y' ? half : b[a],
          v = c - p[a];
        if (Math.abs(d[a]) < 1e-8) {
          if (Math.abs(v) > half) {
            high = -1;
            break;
          }
          continue;
        }
        const t = v / d[a],
          r = half / Math.abs(d[a]);
        low = Math.max(low, t - r);
        high = Math.min(high, t + r);
        if (low > high) break;
      }
      if (high >= low) best = low;
    }
    return best;
  }
  function visible(s, a, b) {
    const v = aim(a, b),
      len = Math.hypot(dist(a, b), b.y - a.y);
    return wall(s, a, direction(v.yaw, v.pitch), len) >= len - 0.01;
  }
  function sphere(p, d, x, y, z, r) {
    const a = x - p.x,
      b = y - p.y,
      c = z - p.z,
      u = a * d.x + b * d.y + c * d.z,
      q = u * u + r * r - a * a - b * b - c * c;
    return q >= 0 && u >= 0 ? Math.max(0, u - Math.sqrt(q)) : Infinity;
  }
  function trace(s, d) {
    const p = s.p;
    let n = wall(s, p, d),
      unit = null,
      weak = false;
    for (const e of s.units) {
      if (e.hp <= 0) continue;
      const tall = 'gcstb'.includes(e.k);
      const head = sphere(p, d, e.x, e.y, e.z, e.k === 'b' ? 0.69 : e.r * 0.81);
      let t = sphere(p, d, e.x, e.y, e.z, e.r);
      if (tall) for (const f of [0.36, 0.68]) t = Math.min(t, sphere(p, d, e.x, e.y * f, e.z, e.r));
      if (e.k === 'b') t = Math.min(t, sphere(p, d, e.x, 4.16, e.z, 0.92));
      if (t < n) {
        n = t;
        unit = e;
        weak = head < Infinity && !['o', 't'].includes(e.k);
      }
    }
    return { unit, weak, end: at(p, d, n) };
  }
  function free(s, x, z, r, h) {
    return (
      Math.max(Math.abs(x), Math.abs(z)) + r <= 16 &&
      !s.boxes.some(
        (b) => h < b.h - 0.001 && Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r,
      )
    );
  }
  function move(s, a, x, z, r, h) {
    function clear(x, z) {
      if (!free(s, x, z, r, h)) return false;
      if (a !== s.p) return true;
      // Walk away freely if a charging enemy has just pushed into our space.
      const blocks = (e, radius) => dist({ x, z }, e) < Math.min(radius, dist(a, e));
      if (s.level === 2 && blocks(s.tower, 1.32)) return false;
      return !s.units.some((e) => e.hp > 0 && e.k !== 'd' && e.y + e.r > h && blocks(e, e.r + r));
    }
    if (clear(a.x + x, a.z)) a.x += x;
    if (clear(a.x, a.z + z)) a.z += z;
  }
  // Flood a one-metre navigation grid from the objective. Ground units share the field.
  function field(s, target) {
    const enc = (x, z) => Math.floor(x) + 16 + 32 * (Math.floor(z) + 16),
      queue = [enc(target.x, target.z)];
    const cost = new Int16Array(1024).fill(2000);
    cost[queue[0]] = 0;
    for (let i = 0; i < queue.length; i++) {
      const a = queue[i];
      for (const k of [a - 1, a + 1, a - 32, a + 32]) {
        if (k < 0 || k >= 1024 || Math.abs((k % 32) - (a % 32)) > 1 || cost[k] !== 2000) continue;
        if (!free(s, (k % 32) - 15.5, (k >> 5) - 15.5, 0.55, 0)) continue;
        cost[k] = cost[a] + 1;
        queue.push(k);
      }
    }
    return { cost, enc };
  }
  function guide(s, e, target) {
    const f = s.nav,
      { cost, enc } = f;
    const i = enc(e.x, e.z);
    let best = Infinity,
      chosen = target;
    for (const k of [i + 1, i - 1, i + 32, i - 32, i + 33, i - 33, i + 31, i - 31]) {
      if (cost[k] === undefined || cost[k] >= 2000) continue;
      const pt = { x: (k % 32) - 15.5, z: (k >> 5) - 15.5 };
      const score = cost[k] + dist(pt, e) * 0.48;
      if (score < best && free(s, (pt.x + e.x) / 2, (pt.z + e.z) / 2, e.r, 0)) {
        best = score;
        chosen = pt;
      }
    }
    return aim(e, chosen).yaw;
  }
  function freshRecoil() {
    return { age: 2, burst: 0, up: 0, side: 0, pendingUp: 0, pendingSide: 0, strength: 0, twist: 0 };
  }
  // pitch/yaw are the actual view and firing direction. Only return the part
  // the player hasn't already compensated, even when crossing the yaw seam.
  function look(p, dx, dy) {
    const r = p.recoil;
    const pitch = clamp(p.pitch + dy, -1.27, 1.31);
    r.up = Math.max(0, r.up + Math.min(0, pitch - p.pitch));
    if (dx * r.side < 0) r.side -= Math.sign(r.side) * Math.min(Math.abs(dx), Math.abs(r.side));
    p.pitch = pitch;
    p.yaw = angle(p.yaw + dx);
  }
  function displace(p, dx, dy) {
    const r = p.recoil;
    const pitch = clamp(p.pitch + dy, -1.27, 1.31);
    r.up += pitch - p.pitch;
    r.side += dx;
    p.pitch = pitch;
    p.yaw = angle(p.yaw + dx);
  }
  function settle(p, dt) {
    const r = p.recoil,
      profile = guns[p.weapon].recoil;
    if (r.age >= 2) return;
    r.age = Math.min(2, r.age + dt);
    // Resolve the fast kick and slower return in simulation time, not render frames.
    const impulse = 1 - Math.exp(-dt / profile.rise);
    displace(p, r.pendingSide * impulse, r.pendingUp * impulse);
    r.pendingSide *= 1 - impulse;
    r.pendingUp *= 1 - impulse;
    if (r.age > profile.hold) {
      const time = Math.min(dt, r.age - profile.hold);
      const f = 1 - Math.exp(-time / profile.recovery);
      displace(p, -r.side * f, -r.up * f);
    }
    if (r.age >= Math.max(0.29, guns[p.weapon].gap * 1.35)) r.burst = 0;
    if (r.age >= 2) {
      displace(p, -r.side, -r.up);
      p.recoil = freshRecoil();
    }
  }
  function recoil(p, jitter) {
    const r = p.recoil,
      profile = guns[p.weapon].recoil;
    const moving = Math.min(1.5, p.speed / 5.35);
    const stance = (p.scoped ? profile.ads : 1) * (1 + profile.move * moving + (p.vy ? 0.45 : 0));
    const strength = stance * (1 + profile.climb * Math.min(6, r.burst));
    const side = profile.drift[r.burst % profile.drift.length] + jitter * profile.lift * 0.09;
    const dx = DEG * side * strength;
    const dy = Math.min(DEG * profile.lift * strength, Math.max(0, 12 * DEG - r.up));
    r.strength = Math.min(1.2, Math.sqrt(stance) * (1 + profile.climb * Math.min(2, r.burst)));
    r.twist = side / profile.lift;
    r.burst++;
    r.age = 0;
    // A small immediate response keeps single shots tactile at high frame rates.
    displace(p, dx * 0.24, dy * 0.24);
    r.pendingSide += dx * 0.76;
    r.pendingUp += dy * 0.76;
  }
  function spread(p) {
    const g = guns[p.weapon],
      r = p.recoil;
    const movement = Math.min(1.5, p.speed / 5.35) + (p.vy ? 1.4 : 0);
    const bloom = g.recoil.bloom * Math.min(5, r.burst) * Math.exp(-r.age / 0.19);
    const error = movement * (p.weapon === 1 ? 0.02 : g.scatter) + bloom;
    return error * (p.scoped ? 0.38 : 1);
  }
  function swap(s, i) {
    const p = s.p;
    if (i < 0 || i >= guns.length || p.weapon === i || s.phase !== 'play') return;
    p.weapon = i;
    p.reload = 0;
    p.timer = 0.27;
    // Keep the current sightline, easing out any outstanding displacement.
    const { up, side } = p.recoil;
    p.recoil = { ...freshRecoil(), up, side, age: guns[i].recoil.hold };
  }
  function reload(s, emit) {
    const p = s.p,
      i = p.weapon,
      g = guns[i];
    if (s.phase !== 'play' || p.reload || !p.stock[i] || p.ammo[i] >= g.cap) return;
    p.reload = g.reload;
    emit('reload', i);
  }
  function hurt(s, n, from, emit, tower = false) {
    if (tower) {
      s.tower.hp = Math.max(0, s.tower.hp - n);
      emit('defend', s.tower);
      return;
    }
    const p = s.p;
    n = Math.round(n * (s.hard ? 1.45 : 0.78));
    const used = Math.min(p.armor, n);
    p.armor -= used;
    p.hp = Math.max(0, p.hp - n + used);
    p.hurt = 3.6;
    s.heading = aim(p, from).yaw;
    emit('hurt', from);
  }
  function damage(s, e, n, emit, weak = false) {
    if (!e || e.hp <= 0) return;
    const p = s.p;
    if (e.k === 'b' && e.phase < 3 && !weak) n *= 0.64;
    n = Math.round(n * (weak ? 1.78 : 1));
    e.hp = Math.max(0, e.hp - n);
    e.hit = 0.115;
    e.slow = s.mods.includes(7) ? 1.3 : 0;
    emit('hit', e, n, weak);
    if (e.hp) return;
    emit('boom', e);
    if (e.k === 'o') {
      for (const u of s.units) if (u.hp > 0 && dist(e, u) < 5 && visible(s, e, u)) damage(s, u, 168, emit);
      if (dist(e, p) < 4 && visible(s, e, p)) hurt(s, 22, e, emit);
      return;
    }
    if (e.k === 't') {
      s.progress++;
      return;
    }
    s.kills++;
    if (s.mods.includes(3)) p.hp = Math.min(100, p.hp + 9);
    if (s.mods.includes(6)) p.ammo[p.weapon] = guns[p.weapon].cap;
    if (s.kills % 3 === 0) s.drops.push({ x: e.x, z: e.z, y: 0.47, k: s.kills % 2 ? 'ammo' : 'med' });
  }
  function shoot(s, emit, overrun) {
    const p = s.p,
      i = p.weapon,
      g = guns[i],
      pellets = i === 1 ? 9 : 1;
    if (p.timer > 0 || p.reload || !p.ammo[i]) return;
    p.timer = g.gap / (s.mods.includes(0) ? 1.3 : 1) - overrun;
    p.ammo[i]--;
    s.shots++;
    emit('fire', i);
    const seen = new Set();
    const error = spread(p);
    let jitter;
    for (let a = 0; a < pellets; a++) {
      const d = a ? g.scatter * (p.scoped ? 0.63 : 1) + error : error;
      const x = rand(s) * 2 - 1,
        y = rand(s) * 2 - 1;
      if (a === 0) jitter = x;
      const v = direction(p.yaw + x * d, p.pitch + y * d);
      const { unit: e, end, weak } = trace(s, v);
      emit('beam', end, !!e, a === 0);
      if (e) {
        seen.add(e);
        damage(s, e, g.damage * (s.mods.includes(4) ? 1.3 : 1), emit, weak);
        if (s.mods.includes(5) && a === 0) {
          const other = s.units.find((u) => u !== e && u.hp > 0 && dist(e, u) < 6 && visible(s, e, u));
          if (other) {
            damage(s, other, 33, emit);
            emit('chain', e, other);
          }
        }
      }
    }
    // All pellets in a shell leave at the same pre-kick orientation.
    recoil(p, jitter);
    if (seen.size) s.hit++;
  }
  function catchable(s) {
    const range = s.mods.includes(2) ? 17 : 13;
    return s.bullets.find((b) => b.rocket && dist(s.p, b) < range && visible(s, s.p, b));
  }
  function magnet(s, emit) {
    const p = s.p;
    if (s.phase !== 'play' || p.magnet > 0) return;
    const range = s.mods.includes(2) ? 12 : 8;
    if (p.held) {
      const { end, unit } = trace(s, direction(p.yaw, p.pitch));
      p.held = false;
      emit('return', end);
      emit('boom', end);
      for (const e of s.units)
        if (e === unit || (dist(end, e) < 4.5 && visible(s, end, e))) damage(s, e, 350, emit);
    } else {
      const missile = catchable(s);
      if (missile) {
        p.held = true;
        s.bullets.splice(s.bullets.indexOf(missile), 1);
        emit('catch', p);
        return;
      }
      for (const e of s.units)
        if (dist(e, p) < range && visible(s, p, e)) {
          const d = direction(aim(p, e).yaw);
          if (!'tob'.includes(e.k)) {
            for (let j = 0; j < 12; j++) move(s, e, d.x * 0.2, d.z * 0.2, e.r, 0);
            e.cool = 1.6;
            e.wind = 0;
          }
          damage(s, e, 65, emit);
        }
      s.bullets = s.bullets.filter((b) => dist(b, p) > range);
      emit('pulse', p, range);
    }
    p.magnet = s.mods.includes(2) ? 4.4 : 8;
  }
  function pickup(s, idx, emit) {
    const d = s.drops[idx],
      p = s.p;
    if (d.k === 'cell') {
      s.progress++;
      emit('cell', d);
    } else if (d.k === 'med') {
      if (p.hp >= 100) return;
      p.hp = Math.min(100, p.hp + 42);
    } else {
      if (guns.every((g, i) => p.stock[i] === g.stock)) return;
      guns.forEach((g, i) => (p.stock[i] = Math.min(g.stock, p.stock[i] + g.cap * 2)));
    }
    emit('take', d);
    s.drops.splice(idx, 1);
  }
  function enemies(s, dt, emit) {
    const p = s.p,
      defend = s.level === 2;
    const goal = defend ? s.tower : p;
    if (!s.nav || s.t >= s.navTime) {
      s.nav = field(s, goal);
      s.navTime = s.t + 0.43;
    }
    for (const e of s.units) {
      e.hit = Math.max(0, e.hit - dt);
      e.slow = Math.max(0, e.slow - dt);
      e.flash = Math.max(0, e.flash - dt);
      const k = e.k,
        boss = k === 'b',
        sniper = k === 's',
        melee = k === 'c' || k === 'r';
      if (!e.speed || !e.hp) continue;
      if (k === 'd') e.y = 3.64 + 0.32 * Math.sin(s.t * 2 + e.id);
      const tower = defend && (dist(e, p) > 4 || e.id % 2 === 0),
        target = tower ? s.tower : p;
      const len = dist(e, target),
        sight = visible(s, e, target),
        a = aim(e, target);
      if (boss) {
        const phase = e.hp <= e.max * 0.35 ? 3 : e.hp <= e.max * 0.7 ? 2 : 1;
        if (phase > e.phase) {
          e.phase = phase;
          e.volley = 0;
          e.wind = 0;
          e.cool = 0.32;
          // Each armour break opens a counter-attack window.
          p.magnet = 0;
          emit('phase', phase);
        }
      }
      if (e.charge > 0) {
        e.charge -= dt;
        const d = direction(e.yaw);
        move(s, e, d.x * 13 * dt, d.z * 13 * dt, e.r, 0);
        if (dist(e, p) < 2.15) {
          hurt(s, 27, e, emit);
          e.charge = 0;
        }
        continue;
      }
      if (e.wind > 0) {
        e.wind -= dt;
        if (e.wind <= 0) {
          e.wind = 0;
          e.flash = 0.13;
          if (e.attack === 'dash') {
            e.charge = 0.76;
          } else if (melee) {
            if (len < (k === 'r' ? 3.35 : 2.25) && sight) hurt(s, k === 'r' ? 28 : 13, e, emit, tower);
            if (k === 'r') {
              e.hp = 0;
              emit('boom', e);
            }
          } else {
            const rocket = e.attack === 'rocket',
              spd = rocket ? 6 : sniper ? 25 : boss ? 14 : 10;
            for (let j = 0; j < (boss && !rocket ? 3 : 1); j++) {
              const v = direction(e.yaw + (j === 1 ? -0.102 : j === 2 ? 0.102 : 0), e.pitch);
              s.bullets.push({
                ...point(e),
                v,
                spd,
                rocket,
                from: point(e),
                n: rocket ? 32 : sniper ? 23 : boss ? 11 : 9,
                life: 5,
              });
            }
            emit('enemy', e, rocket);
          }
          e.cool = (boss ? 0.73 : melee ? 0.87 : sniper ? 2.9 : 1.55) + rand(s) * 0.43;
        }
        continue;
      }
      e.yaw = a.yaw;
      e.cool -= dt * (s.hard ? 1.28 : 1);
      const range = melee ? 1.67 : sniper ? 33 : boss ? 32 : 19;
      if (e.cool <= 0 && sight && len < range) {
        e.pitch = a.pitch;
        e.attack =
          boss && e.phase === 3 && len > 5 && rand(s) < 0.44
            ? 'dash'
            : boss && e.phase >= 2 && e.volley % 2 === 0
              ? 'rocket'
              : 'shot';
        e.volley = (e.volley || 0) + 1;
        e.wind = sniper ? 1.35 : boss ? 0.85 : melee ? 0.43 : 0.54;
        continue;
      }
      let dx = 0,
        dz = 0;
      if (!sight || len > (melee ? 1.35 : boss ? 9 : sniper ? 23 : 10)) {
        // An eye can see around a corner before the full chassis can pass it.
        const pathBlocked =
          !boss && k !== 'd' && wall(s, { x: e.x, y: 0.05, z: e.z }, direction(a.yaw), len, e.r) < len;
        const towards = pathBlocked ? guide(s, e, target) : a.yaw;
        dx = Math.sin(towards);
        dz = -Math.cos(towards);
      } else if (!melee) {
        const side = Math.sin(s.t * 1.4 + e.id) * 0.72;
        dx = Math.cos(e.yaw) * side;
        dz = Math.sin(e.yaw) * side;
      }
      for (const u of s.units)
        if (e !== u && u.hp && Math.abs(e.y - u.y) < 1.6) {
          const n = dist(e, u),
            near = e.r + u.r + 0.21;
          if (n < near) {
            dx += (e.x - u.x || 0.06) / (n || 0.1);
            dz += (e.z - u.z) / (n || 0.1);
          }
        }
      if (dist(e, p) < e.r + 0.57) {
        dx -= Math.sin(e.yaw) * 1.7;
        dz += Math.cos(e.yaw) * 1.7;
      }
      const step = dt * e.speed * (e.slow > 0 ? 0.4 : 1);
      move(s, e, dx * step, dz * step, e.r, k === 'd' ? 3.1 : 0);
      e.walk += Math.hypot(dx, dz) * step;
    }
    for (let i = s.bullets.length - 1; i >= 0; i--) {
      const b = s.bullets[i],
        t = b.spd * dt;
      const stop = wall(s, b, b.v, t + 0.001);
      const n = sphere(b, b.v, p.x, p.y - 0.34, p.z, b.rocket ? 0.88 : 0.67);
      const nt = defend ? sphere(b, b.v, 0, 1.6, 7, 1.26) : Infinity;
      const first = Math.min(stop, n, nt);
      b.life -= dt;
      Object.assign(b, at(b, b.v, Math.min(t, first)));
      if (first <= t || b.life <= 0) {
        if (first <= t && (first === n || first === nt)) hurt(s, b.n, b.from, emit, first === nt);
        else if (b.rocket && dist(b, p) < 2.7 && visible(s, b, p)) hurt(s, 17, b.from, emit);
        if (b.rocket) emit('boom', b);
        s.bullets.splice(i, 1);
      }
    }
  }
  function draft(s) {
    const pool = mods.map((_, i) => i).filter((i) => !s.mods.includes(i));
    s.choices = Array.from({ length: 3 }, () => pool.splice(Math.floor(rand(s) * pool.length), 1)[0]);
    s.phase = 'pick';
  }
  function choose(s, i) {
    if (s.phase !== 'pick' || !s.choices.includes(i)) return;
    s.mods.push(i);
    s.choices = [];
    s.phase = 'play';
    if (i === 1) {
      s.p.maxArmor += 45;
      s.p.armor = s.p.maxArmor;
    }
    wave(s, s.wave + 1);
  }
  function objective(s) {
    const n = s.units.filter((e) => e.speed && e.hp).length;
    if (s.level === 0) return '清剿  ' + (s.wave + 1) + '/2 波  ·  敌机 ' + n;
    if (s.level === 1) return '摧毁反应堆  ' + s.progress + '/3';
    if (s.level === 2)
      return '守住中继塔  ' + (s.wave + 1) + '/3 波  ·  ' + Math.ceil(s.tower.hp / 3.2) + '%';
    if (s.level === 3) return s.progress === 3 ? '前往绿色撤离点' : '回收电芯  ' + s.progress + '/3';
    return '击毁钢铁巨兽';
  }
  function advance(s, dt, emit) {
    s.units = s.units.filter((u) => u.hp > 0);
    const boss = s.units.find((u) => u.k === 'b');
    let next = false,
      won = false;
    if (s.p.hp <= 0 || s.tower.hp <= 0) {
      s.phase = 'lost';
      emit('lost');
      return;
    }
    switch (s.level) {
      case 0:
      case 2:
        if (missions[s.level].waves[s.wave].split(' ')[s.squad + 1]) {
          const left = s.units.filter((u) => u.speed).length;
          if (s.arrival > 0) {
            s.arrival -= dt;
            if (s.arrival <= 0) wave(s, s.wave, s.squad + 1);
          } else if (!left || (left <= 2 && s.waveClock > (s.hard ? 3.8 : 6))) {
            s.arrival = 2.25;
            emit('incoming');
          }
        } else if (!s.units.some((u) => u.speed)) {
          if (s.wave + 1 >= missions[s.level].waves.length) won = true;
          else next = true;
        }
        break;
      case 1:
      case 3:
        won = s.progress === 3 && (s.level === 1 || dist(s.exit, s.p) < 2.15);
        next = s.progress > s.wave && s.wave + 1 < missions[s.level].waves.length;
        break;
      case 4:
        won = !boss;
        next = boss && boss.phase > s.wave + 1;
        break;
    }
    if (won) {
      s.phase = 'won';
      emit('won');
    } else if (next) {
      s.bullets = [];
      draft(s);
      emit('pick');
    }
  }
  function tick(s, dt, c = {}, emit = () => {}) {
    if (s.phase !== 'play') return;
    const p = s.p,
      i = p.weapon,
      g = guns[i];
    s.t += dt;
    s.waveClock += dt;
    // Carry the fractional cooldown across held shots. Rounding each interval
    // up to a simulation step would let some refresh rates recover more between rounds.
    const overrun = c.fire && p.timer > 0 && !p.reload ? Math.max(0, dt - p.timer) : 0;
    for (const k of ['hurt', 'timer', 'magnet']) p[k] = Math.max(0, p[k] - dt);
    if (!p.hurt) p.armor = Math.min(p.maxArmor, p.armor + dt * 8);
    settle(p, dt);
    if (p.reload) {
      p.reload = Math.max(0, p.reload - dt);
      if (!p.reload) {
        const n = Math.min(g.cap - p.ammo[i], p.stock[i]);
        p.ammo[i] += n;
        p.stock[i] -= n;
        emit('ready', i);
      }
    }
    p.scoped = !!c.scope && !p.reload;
    const a = direction(p.yaw),
      x = c.x || 0,
      z = c.z || 0;
    const speed = (p.scoped ? 3.15 : c.run ? 8.3 : 5.35) / Math.max(1, Math.hypot(x, z));
    const dx = (a.x * z - a.z * x) * speed,
      dz = (a.z * z + a.x * x) * speed;
    const old = point(p);
    move(s, p, dx * dt, dz * dt, 0.36, p.y - 1.62);
    p.speed = dist(p, old) / dt;
    p.walk += p.speed * dt;
    let floor = 1.62;
    for (const b of s.boxes)
      if (Math.abs(p.x - b.x) < b.w / 2 + 0.36 && Math.abs(p.z - b.z) < b.d / 2 + 0.36) floor = b.h + 1.62;
    if (c.jump && p.y <= floor + 0.005) p.vy = 7.5;
    p.vy -= 19 * dt;
    p.y += p.vy * dt;
    if (p.y < floor) {
      p.y = floor;
      p.vy = 0;
    }
    for (let j = s.drops.length - 1; j >= 0; j--)
      if (dist(s.drops[j], p) < (s.drops[j].k === 'cell' ? 1.7 : 1.34) && visible(s, p, s.drops[j]))
        pickup(s, j, emit);
    if (c.pulse) magnet(s, emit);
    if (c.reload || (!p.ammo[i] && c.autoReload !== false)) reload(s, emit);
    if (c.fire) shoot(s, emit, overrun);
    enemies(s, dt, emit);
    advance(s, dt, emit);
  }
  const api = {
    guns,
    mods,
    missions,
    layouts,
    types,
    clamp,
    dist,
    direction,
    at,
    aim,
    angle,
    look,
    spread,
    create,
    visible,
    trace,
    wall,
    free,
    swap,
    tick,
    choose,
    objective,
    catchable,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Storm = api;
})(globalThis);
