import * as T from './three.js';
import { group, Clay, random } from './sculpt.js';

export const zones = [
  {
    ground: 0x9adf78,
    path: 0xffdb93,
    slab: 0xebc284,
    rim: 0x89bc45,
    rock: 0x597970,
    leaf: 0x14855a,
    light: 0x9de547,
    crown: 0x3bc866,
    sky: 0x45baf6,
    haze: 0xfff1c4,
    water: 0x3dc6d4,
    sun: 0xffe4ac,
  },
  {
    ground: 0xdbffff,
    path: 0xbaeaff,
    slab: 0xa2cdeb,
    rim: 0x8dc8de,
    rock: 0x5472a6,
    leaf: 0x206284,
    light: 0xf4ffff,
    crown: 0x64dce9,
    sky: 0x7c8aff,
    haze: 0xffe2ef,
    water: 0x69acef,
    sun: 0xfff2eb,
  },
  {
    ground: 0xa99de0,
    path: 0xe4cbfc,
    slab: 0xcab4ec,
    rim: 0x7966b4,
    rock: 0x454990,
    leaf: 0x623d99,
    light: 0xffbcbb,
    crown: 0xe56fcb,
    sky: 0x473890,
    haze: 0xffadae,
    water: 0x6053bc,
    sun: 0xffdef2,
  },
  {
    ground: 0xffe1a4,
    path: 0xffedc5,
    slab: 0xeabb75,
    rim: 0xcd8b49,
    rock: 0x98563d,
    leaf: 0x298765,
    light: 0xfad34a,
    crown: 0x86c250,
    sky: 0x66d7ed,
    haze: 0xffe2a5,
    water: 0xe8a852,
    sun: 0xffdf96,
  },
  {
    ground: 0xffefcf,
    path: 0xe2fff9,
    slab: 0x8ce2d9,
    rim: 0x2fb2b0,
    rock: 0x276584,
    leaf: 0x136791,
    light: 0xffe996,
    crown: 0xff806e,
    sky: 0x33bdf6,
    haze: 0xbffff8,
    water: 0x20bcd9,
    sun: 0xfff2cb,
  },
  {
    ground: 0xdc9a82,
    path: 0xffcc8a,
    slab: 0xb46e65,
    rim: 0x73394b,
    rock: 0x452947,
    leaf: 0x782642,
    light: 0xffd358,
    crown: 0xff673b,
    sky: 0x6d3658,
    haze: 0xff9b54,
    water: 0xff6435,
    sun: 0xffc2a0,
  },
  {
    ground: 0xa5de8b,
    path: 0xf6e296,
    slab: 0x9dc573,
    rim: 0x559e65,
    rock: 0x376467,
    leaf: 0x116448,
    light: 0xe8ee73,
    crown: 0x72d071,
    sky: 0x6dbcc4,
    haze: 0xffefcd,
    water: 0x4bada3,
    sun: 0xffe6b7,
  },
  {
    ground: 0xffd2eb,
    path: 0xffefdc,
    slab: 0xf3aec7,
    rim: 0xe27bae,
    rock: 0x914674,
    leaf: 0x8845ae,
    light: 0xfff5c5,
    crown: 0xff88be,
    sky: 0xf781b2,
    haze: 0xffefd3,
    water: 0x8cd5f1,
    sun: 0xffdfef,
  },
  {
    ground: 0xbcd4f6,
    path: 0xfff0bf,
    slab: 0x9fa5da,
    rim: 0x6173b2,
    rock: 0x3a396b,
    leaf: 0x383c88,
    light: 0xffed74,
    crown: 0x96a4ff,
    sky: 0x303470,
    haze: 0xb29df8,
    water: 0x5b75c0,
    sun: 0xfffaea,
  },
  {
    ground: 0xc1f7fd,
    path: 0xffefcb,
    slab: 0x90cdda,
    rim: 0x3999ac,
    rock: 0x315181,
    leaf: 0x274779,
    light: 0xffdf79,
    crown: 0x3beac6,
    sky: 0x283673,
    haze: 0x69f0c7,
    water: 0x326ba1,
    sun: 0xffefdc,
  },
].map((p, i) => ({
  ...p,
  title: Paw.chapters[i][0],
  boss: Paw.chapters[i][1],
  symbol: Paw.chapters[i][2],
  id: i,
}));
const pi = Math.PI;
function tree(c, p, x, y, z, s, r) {
  if (p.id === 3 || p.id === 4) {
    // Saguaro arms and branching coral.
    const tint = p.id === 3 ? p.leaf : p.crown;
    for (let i = -1; i <= 1; i++) {
      const h = (i ? 1.7 + r() * 0.95 : 3.1) * s,
        dx = i * 0.68 * s;
      c.stem(tint, [x, y + s * 0.8, z], [x + dx, y + 1.28 * s, z], s * 0.19);
      c.stem(tint, [x + dx, y + (i ? 1.24 * s : 0), z], [x + dx, y + h, z], (i ? 0.19 : 0.32) * s, s * 0.18);
      c.ball(tint, x + dx, y + h, z, s * 0.18);
      if (p.id === 4 || !i) c.rock(p.light, x + dx, y + h + 0.1 * s, z, s * 0.21, s * 0.25, s * 0.18);
    }
    return;
  }
  if (p.id === 5 || p.id === 9) {
    for (let i = -1; i <= 1; i++) {
      const h = (i ? 0.93 + r() * 0.26 : 1.89) * s;
      c.gem(i ? p.crown : p.leaf, x + i * s * 0.56, y + 0.7 * h, z, h * 0.46, h, h * 0.5, -i * 0.41);
      c.gem(p.light, x + i * s * 0.56, y + 0.8 * h, z + 0.42 * h, h * 0.13, h * 0.43, h * 0.12, -i * 0.41);
    }
    return;
  }
  if (p.id === 6) {
    for (let i = -1; i <= 1; i++) {
      const xx = x + i * s * 0.45,
        h = (2.5 + r() * 1.6) * s;
      c.stem(p.leaf, [xx, y, z], [xx, y + h, z], 0.12 * s);
      for (let j = 1; j < 5; j++) {
        const yy = y + (h * j) / 5;
        c.stem(p.light, [xx, yy, z], [xx, yy + s * 0.09, z], s * 0.14);
        c.rock(
          p.crown,
          xx + (-1) ** j * 0.34 * s,
          yy + s * 0.25,
          z,
          0.53 * s,
          0.15 * s,
          0.13 * s,
          (-1) ** j * 0.61,
        );
      }
    }
    return;
  }
  if (p.id === 7) {
    c.stem(p.light, [x, y, z], [x, y + s * 2.53, z], 0.18 * s);
    c.ball(p.crown, x, y + s * 2.52, z, 1.06 * s, 1.06 * s, 0.45 * s);
    for (let i = 0; i < 16; i++) {
      const a = i * 0.54,
        d = i * 0.055 * s;
      c.ball(p.light, x + d * Math.sin(a), y + s * 2.52 + d * Math.cos(a), z + 0.44 * s - d * 0.15, 0.15 * s);
    }
    return;
  }
  if (p.id === 8) {
    for (let i = 0; i < 3; i++) {
      const yy = y + i * s * 0.94;
      c.stem(p.rock, [x, yy, z], [x, yy + 0.8 * s, z], s * (0.82 - i * 0.14), s * (0.67 - i * 0.14), 6);
      c.stem(
        i === 2 ? p.light : p.crown,
        [x, yy + 0.76 * s, z],
        [x, yy + 0.96 * s, z],
        s * (0.8 - i * 0.14),
        s * (0.84 - i * 0.14),
        6,
      );
    }
    c.gem(p.light, x, y + 3.45 * s, z, 0.36 * s, 0.68 * s, 0.34 * s);
    return;
  }
  c.stem(0x834826, [x, y, z], [x, y + 2 * s, z], s * 0.24, s * 0.118, 7);
  const fir = r() < 0.44;
  for (let i = 0; i < 3; i++) {
    const size = s * (1 - i * 0.183);
    const color = [p.leaf, p.crown, p.light][i];
    if (fir)
      c.stem(color, [x, y + (1 + i * 0.63) * s, z], [x, y + (2.65 + i * 0.59) * s, z], 1.08 * size, 0.05, 9);
    else {
      const a = i * 2.4 + x;
      c.rock(
        color,
        x + 0.53 * s * Math.sin(a),
        y + (1.6 + i * 0.582) * s,
        z + 0.43 * s * Math.cos(a),
        size * 1.31,
        size * 1.22,
        size * 1.34,
        i,
      );
    }
  }
}
function flower(c, x, y, z, s, color, r) {
  c.stem(0x429542, [x, y, z], [x, y + s * 0.71, z], s * 0.055, s * 0.045, 5);
  c.rock(0x89d738, x + s * 0.21, y + s * 0.35, z, s * 0.28, 0.11 * s, 0.175 * s, 0.53);
  const a = r() * 6.28,
    b = r() * 0.84;
  for (let i = 0; i < 5; i++) {
    const dx = Math.sin(a + 1.257 * i) * 0.242 * s,
      dz = Math.cos(a + 1.257 * i) * 0.242 * s;
    c.rock(color, x + dx, y + s * 0.76 - dz * b, z + dz, 0.193 * s, 0.115 * s, 0.188 * s, 0, b);
  }
  c.ball(0xffac19, x, y + s * 0.816, z + s * 0.039, s * 0.149, s * 0.132, s * 0.149);
}
function sprout(c, p, x, y, z, s) {
  for (let i = -1; i <= 1; i++)
    c.rock(
      i ? p.crown : p.light,
      x + i * 0.19 * s,
      y + 0.118 * s,
      z + i * 0.086 * s,
      0.115 * s,
      (i ? 0.263 : 0.352) * s,
      0.086 * s,
      -i * 0.71,
    );
}
function cap(c, x, y, z, s) {
  c.ball(0xffdfa1, x, y + 0.21 * s, z, 0.15 * s, 0.26 * s, 0.15 * s);
  c.ball(0xff503d, x, y + 0.433 * s, z, 0.377 * s, 0.237 * s, 0.37 * s);
  for (let i = 0; i < 3; i++)
    c.ball(
      0xfff7cc,
      x + Math.sin(i * 2.09) * s * 0.19,
      y + 0.613 * s,
      z + Math.cos(i * 2.09) * s * 0.19,
      0.074 * s,
      0.033 * s,
      0.066 * s,
    );
}
function lantern(c, p, x, y, z, s) {
  for (const [width, h, b, tint] of [
    [0.38, 0.25, 0.38, p.rock],
    [0.225, 0.7, 0.188, p.slab],
    [0.35, 0.145, 0.35, p.rock],
    [0.263, 0.46, 0.24, 0xffc54a],
    [0.416, 0.28, 0.132, p.rock],
    [0.116, 0.19, 0.025, 0xffc04d],
  ]) {
    c.stem(tint, [x, y, z], [x, y + h * s, z], width * s, b * s, 6);
    y += h * s;
  }
}
export function sky(p) {
  const el = document.createElement('canvas');
  el.width = 8;
  el.height = 512;
  const ctx = el.getContext('2d'),
    grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#' + p.sky.toString(16));
  grad.addColorStop(0.62, '#' + p.haze.toString(16));
  grad.addColorStop(1, '#' + p.water.toString(16));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 8, 512);
  const tx = new T.CanvasTexture(el);
  tx.colorSpace = T.SRGBColorSpace;
  return tx;
}

export function garden(zone) {
  const p = zones[zone],
    root = group(),
    r = random(37);
  const far = new Clay(7);
  // Layered pine ridges, clouds and distant floating rocks.
  for (let i = 0; i < 31; i++) {
    const x = -37 + i * 2.47,
      z = -18 - r() * 12,
      h = 2 + r() * 8;
    far.rock(p.leaf, x, h * 0.2 - 4, z, 4.7, h, 4.7, 0.14 + r() * 0.3);
    if (i % 3 === 0)
      for (let j = 0; j < 5; j++) far.ball(0xfffef8, x + j * 1.6, h + 1 + r() * 0.7, z - 5, 3, 1 + r(), 1.5);
  }
  for (let i = 0; i < 51; i++) {
    const x = r() * 32 - 16,
      z = -4 - r() * 10;
    const y = -2 - r() * 2 + Math.min(3, Math.abs(x) * 0.27);
    far.rock(p.rim, x, y, z, 2.8, 1.29, 2.8);
    tree(far, p, x, y + 0.47, z, 0.7 + r() * 0.77, r);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 14; j++) {
      const x = s * (3.7 + r() * 6),
        z = 2 - r() * 5;
      tree(far, p, x, -1, z, 0.7 + r() * 1.21, r);
      far.rock(p.leaf, x, -0.38, z, 1.87, 1.36, 1.82);
    }
  }
  far.brick(p.water, 0, -1.37, -1, 100, 0.1, 100);
  far.bake(root).castShadow = false;
  const land = new Clay(9);
  land.stem(p.rim, [0, -1.9, 0], [0, -0.365, 0], 5.2, 4.84, 28);
  land.stem(p.ground, [0, -0.41, 0], [0, -0.316, 0], 4.84, 4.85, 28);
  for (let i = 0; i < 120; i++) {
    const a = r() * pi * 2,
      d = 1.76 + r() * 3.17,
      x = d * Math.sin(a),
      z = d * Math.cos(a);
    const s = 0.23 + r() * 0.62;
    if (i % 4 === 0 && d > 2.3) land.rock(i % 3 ? p.crown : p.light, x, -0.283, z, s, s * 0.845, s);
    else if (i % 7 === 0) cap(land, x, -0.32, z, s);
    else if (i % 3)
      flower(land, x, -0.307, z, 0.25 + r() * 0.336, [0xfff8df, 0xff9854, 0xff6f9e, 0xffef62][i % 4], r);
    else sprout(land, p, x, -0.307, z, s);
  }
  for (const x of [-2.52, 2.52]) lantern(land, p, x, -0.3, -1, 0.99);
  land.bake(root);
  const plinth = new Clay(44);
  for (const [y, h, bt, tp, col] of [
    [-0.35, 0.161, 1.82, 1.82, p.rock],
    [-0.191, 0.032, 1.84, 1.83, 0xffcb49],
    [-0.16, 0.13, 1.84, 1.768, 0xffdb89],
    [-0.03, 0.036, 1.77, 1.735, p.path],
  ]) {
    plinth.stem(col, [0, y, 0], [0, y + h, 0], bt, tp, 48);
  }
  for (const rad of [1.35, 1.65]) plinth.ring(0xfff6c9, 0, 0.007, 0, rad, 0.014, pi / 2);
  for (let i = 0; i < 20; i++) {
    const a = (i * pi) / 10;
    plinth.gem(0xfff4c2, Math.sin(a) * 1.5, 0.007, Math.cos(a) * 1.5, 0.057, 0.009, 0.122, 0, 0, a);
  }
  plinth.bake(root);
  return root;
}
export function arena(zone, stones) {
  const p = zones[zone],
    root = group(),
    r = random(112 + zone);
  const c = new Clay(7);
  c.brick(p.water, 0, -1.14, 0, 120, 0.21, 90);
  for (let i = 0; i < 286; i++) {
    const x = r() * 46 - 23,
      z = r() * 36 - 18;
    if (Math.abs(x) < 7 && Math.abs(z) < 8.6) continue;
    c.ball(0x89e4e1, x, -1.021, z, r() * 0.61 + 0.11, 0.012, 0.055);
    if (i % 5 === 0) c.rock(p.rock, x, -1.08, z, 0.57, 0.673, 0.42);
    if (Math.abs(x) > 10 || Math.abs(z) > 12) {
      c.rock(p.rim, x, -0.83, z, 2.85, 0.997, 2.6);
      if (z < 9 || Math.abs(x) > 9) tree(c, p, x, -0.461, z, 0.62 + r() * 0.92, r);
    }
  }
  c.brick(p.rock, 0, -0.671, 0, 14.48, 0.94, 17.79);
  c.brick(p.rim, 0, -0.232, 0, 14.7, 0.25, 17.91);
  c.brick(p.ground, 0, -0.087, 0, 14.31, 0.16, 17.64);
  // A low-contrast inlaid compass stays legible beneath attacks.
  const sand = [
    0xdec68b, 0xa0cee8, 0xcaa9e7, 0xe4b579, 0x9bdedb, 0xd79377, 0xbad98c, 0xf1bdd0, 0xa6b3de, 0x96d5dc,
  ][zone];
  const grout = [
    0xd5b986, 0x95c5df, 0xbea2dc, 0xd9ab69, 0x8ed2cc, 0xd28970, 0xadcc83, 0xe6b0c9, 0x9ba8d4, 0x8acbd2,
  ][zone];
  const inlay = [
    0xc69d6c, 0x73acd0, 0xa987d0, 0xbb834d, 0x57b4ae, 0xb76750, 0x85ae6b, 0xd28aab, 0x7d86bb, 0x65afb7,
  ][zone];
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 15; j++) {
      const x = i - 5.5,
        z = j - 7;
      c.brick(r() < 0.26 ? grout : sand, x, -0.028, z, 0.997, 0.061, 0.997);
      if (r() < 0.125) c.stem(grout, [x, -0.1, z], [x, 0.004, z], 0.133, 0.143, 6);
    }
  const trim = new Clay(32);
  for (const radius of [1.88, 2.11, 0.75]) trim.ring(inlay, 0, 0.004, 0, radius, 0.022, pi / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6,
      len = i % 3 === 0 ? 0.566 : 0.286;
    trim.gem(inlay, Math.sin(a) * 1.302, 0.01, Math.cos(a) * 1.302, 0.151, 0.005, len, 0, 0, a);
    trim.gem(inlay, Math.sin(a) * 2.164, 0.01, Math.cos(a) * 2.164, 0.081, 0.005, 0.148, 0, 0, a);
  }
  trim.gem(inlay, 0, 0.01, 0, 0.34, 0.005, 0.648);
  trim.gem(inlay, 0, 0.01, 0, 0.648, 0.005, 0.34);
  trim.bake(root).castShadow = false;
  for (let i = 0; i < 62; i++) {
    const s = i % 2 ? 1 : -1,
      side = i < 32;
    const x = side ? 6.33 * s : Math.floor((i - 32) / 2) - 7,
      z = side ? Math.floor(i / 2) - 7.5 : s * 7.827;
    if (!side && Math.abs(x) < 1.5) continue;
    c.brick(p.rim, x, 0.121, z, side ? 0.596 : 0.977, 0.32, side ? 0.974 : 0.594);
    const xx = x + (side ? 0.55 * s : 0),
      zz = z + (side ? 0 : 0.572 * s);
    c.rock(i % 3 ? p.crown : p.light, xx, 0.126, zz, 0.542, 0.38 + r() * 0.335, 0.638);
    if (i % 5 === 2) lantern(c, p, xx, 0, zz, 0.938);
    else if (i % 3 === 0 && z < 7.3)
      tree(c, p, x + (side ? 1.22 * s : 0), -0.76, z + (side ? 0 : 0.912 * s), 0.66 + r() * 0.48, r);
    else if (i % 4 === 0) cap(c, x, 0.247, z, 0.67);
    else flower(c, x, 0.18, z, 0.56, 0xfffbcc, r);
  }
  for (let i = 0; i < 114; i++) {
    const s = r() < 0.5 ? 1 : -1,
      x = (5.62 + r() * 0.394) * s,
      z = r() * 14.99 - 7.5;
    if (i % 3) c.rock(p.rim, x, 0.013, z, 0.237, 0.048, 0.393);
    if (i % 2) sprout(c, p, x, 0.01, z, 0.29 + r() * 0.448);
  }
  for (const s of [-1, 1]) {
    c.brick(p.rock, s * 1.41, 1, -7.97, 0.54, 2, 0.58);
    c.brick(p.slab, s * 1.41, 1.9, -7.97, 0.68, 0.3, 0.723);
    c.gem(0xffd547, s * 1.41, 1.1, -7.67, 0.182, 0.273, 0.148);
    lantern(c, p, s * 1.65, 0, 7.96, 0.748);
    c.rock(p.crown, s * 1.6, 2.22, -7.94, 0.52, 0.41, 0.41);
  }
  c.brick(p.rock, 0, 2.18, -7.96, 3.8, 0.3, 0.58);
  c.brick(p.light, 0, 2.39, -7.96, 4, 0.18, 0.73);
  c.gem(0xffd84b, 0, 2.14, -7.55, 0.353, 0.452, 0.151);
  for (const o of stones) {
    const { x, z, r: s } = o;
    c.stem(p.rock, [x, 0, z], [x, 0.93 * s, z], s, s * 0.88, 8);
    c.stem(p.slab, [x, 0.88 * s, z], [x, 1.12 * s, z], s * 0.96, s * 0.93, 8);
    c.stem(p.rim, [x, 1.12 * s, z], [x, 1.23 * s, z], s * 0.94, s * 0.82, 8);
    sprout(c, p, x, 1.29 * s, z, 0.813);
    c.gem(0xffdf65, x, 0.587 * s, z + 0.88 * s, 0.119, 0.203, 0.066);
  }
  c.bake(root);
  return root;
}
