import {
  T,
  group,
  box,
  tube,
  ball,
  bake,
  texture,
  label,
  plane,
  dark,
  alloy,
  steel,
  orange,
  yellow,
  white,
  cyan,
} from './art.js';
function yard(o, level) {
  let seed = 81;
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const rust = [0xee6b2d, 0xe04b24, 0x12a9af, 0xe9a125, 0xe64823][level];
  const floorTex = texture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#899dab';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const x = i * 128,
          y = j * 128;
        c.fillStyle = ['#a8b9c0', '#acbdc2', '#afbec5'][Math.floor(rand() * 3)];
        c.fillRect(x + 1, y + 1, 126, 126);
        c.strokeStyle = '#d7e1e4';
        c.strokeRect(x + 2, y + 2, 124, 124);
        c.fillStyle = '#788d99';
        for (const a of [7, 121]) for (const b of [7, 121]) c.fillRect(x + a - 1, y + b - 1, 2, 2);
      }
    for (let k = 0; k < 13500; k++) {
      c.fillStyle = 'rgba(42,64,82,' + rand() * 0.12 + ')';
      c.fillRect(rand() * 1024, rand() * 1024, rand() * 3 + 1, rand() * 1.9 + 0.6);
    }
  });
  floorTex.wrapT = floorTex.wrapS = T.RepeatWrapping;
  floorTex.repeat.set(2, 2);
  const ground = plane(o, 0, 0, 0, 32.3, 32.3, floorTex, false);
  ground.rotation.x = -Math.PI / 2;
  ground.material.depthWrite = true;
  ground.material.transparent = false;
  for (const side of [-1, 1]) {
    for (const x of [2.4, 13.2]) {
      box(o, side * x, 0.007, 0, 0.096, 0.01, 31.9, x > 3 ? white : yellow);
      for (let j = 0; j < 16; j++)
        box(o, side * (x + 0.29), 0.008, j * 2 - 15, 0.27, 0.012, 0.69, 0xf5f1ca).rotation.y = side * 0.55;
    }
    box(o, side * 7, 0.01, 0, 0.4, 0.016, 32, alloy);
    for (let z = -15.9; z <= 16; z += 0.19) box(o, side * 7, 0.02, z, 0.34, 0.01, 0.067, dark);
  }
  for (const z of [-12, -6, 0, 6, 12])
    for (const side of [-1, 1])
      box(o, side * 0.43, 0.012, z, 0.17, 0.01, 1.16, white).rotation.y = side * 0.92;
  const base = group(o);
  for (let a = 0; a < 4; a++) {
    const side = group(base);
    side.rotation.y = (a * Math.PI) / 2;
    box(side, 0, 2.15, -16.65, 33, 4.3, 1.23, 0x677889);
    for (let i = -3; i <= 3; i++) {
      const x = i * 4.66,
        h = 4.5 + (a % 2 === 0 ? 2.4 : 0) + rand() * 1.4;
      box(side, x, h / 2, -17.32, 4.61, h, 2.51, 0xe6e1cf);
      box(side, x, 1.27, -16.06, 4.64, 2.54, 0.09, 0x317588);
      box(side, x, 2.65, -16.045, 4.64, 0.16, 0.06, white);
      box(side, x, 3.74, -16.09, 4.4, 1.17, 0.2, 0x264d69);
      for (let j = 0; j < 5; j++)
        box(side, x - 1.72 + j * 0.86, 3.76, -15.97, 0.75, 0.94, 0.06, j === 3 ? 0x58a6c9 : 0x357599);
      box(side, x, 4.48, -15.98, 4.6, 0.24, 0.44, alloy);
      box(side, x, h, -17.32, 4.65, 0.27, 2.75, alloy);
      box(side, x - 2.3, 2.25, -15.97, 0.23, 4.5, 0.38, alloy);
      if (i === 2 || i === -2) {
        box(side, x, 3.4, -16.23, 2.42, 6.8, 0.64, rust);
        for (let j = 0; j < 4; j++) box(side, x, 5.12 + j * 0.24, -15.89, 1.69, 0.116, 0.13, dark);
        label(side, x, 3.64, -15.88, 2.29, 1.26, '0' + (a + level + 1));
        for (let j = 0; j < 4; j++) box(side, x, 1.32 + j * 0.19, -15.85, 1.4, 0.09, 0.23, dark);
      }
    }
    box(side, 0, 2.62, -16.46, 6.7, 5.24, 1.17, alloy);
    box(side, 0, 2.31, -15.87, 5.9, 4.58, 0.16, dark);
    for (let k = 0; k < 14; k++) box(side, 0, 0.18 + k * 0.306, -15.745, 5.67, 0.274, 0.12, 0x637184);
    box(side, 0, 2.2, -15.68, 0.13, 4.4, 0.08, dark);
    for (const q of [-1, 1]) {
      box(side, q * 3.1, 2.3, -15.66, 0.49, 4.6, 0.64, rust);
      for (let j = 0; j < 6; j++)
        box(side, q * 3.1, 0.23 + j * 0.42, -15.32, 0.51, 0.19, 0.08, black()).rotation.z = 0.45;
      box(side, q * 3.11, 3.68, -15.3, 0.16, 1.25, 0.036, cyan, 0, true);
    }
    label(
      side,
      0,
      4.96,
      -15.72,
      5.5,
      1.16,
      ['SECTOR  07', 'WEST  /  B', 'DEPOT  03', 'EAST  /  A'][a],
      '#143449',
      '#faffed',
    );
    box(side, 0, 5.71, -15.7, 7.14, 0.3, 1.14, rust);
    if (level > 0)
      for (const q of [-1, 1]) {
        const x = q * 6.3;
        box(side, x, 4.56, -15.65, 3.8, 0.082, 0.21, level === 4 ? 0xff6640 : cyan, 0, true);
        box(side, x, 1.72, -15.98, 3.4, 0.066, 0.075, level === 4 ? 0xff6341 : 0x86fbff, 0, true);
      }
    box(side, 0, 5.51, -15.23, 4.26, 0.094, 0.19, 0xffe7a0, 0, true);
    if (a % 2 === 1) {
      for (let j = 0; j < 2; j++)
        tube(side, 0, 5.12 + j * 0.63, -16.23, 0.26, 33, j === 1 ? yellow : steel, 'x');
      for (const x of [-12, -7, 0, 7, 12])
        for (let j = 0; j < 2; j++) tube(side, x, 5.12 + j * 0.63, -16.23, 0.32, 0.19, dark, 'x');
    }
    for (let i = 0; i < 6; i++) {
      const x = i * 8 - 20,
        h = 7 + rand() * 7;
      box(side, x, h / 2, -25, 7.6, h, 7, 0x8293a4);
      box(side, x, h - 1.36, -21.4, 7.64, 1.04, 0.28, 0x355575);
      box(side, x, h, -25, 7.94, 0.4, 7.3, white);
      if (i % 2) {
        tube(side, x, h, -24, 1.18, 10, 0xe2e3d9);
        for (const k of [1, 3, 4.6]) tube(side, x, h + k, -24, 1.21, 0.91, rust);
        tube(side, x, h + 5, -24, 1.39, 0.33, alloy);
      }
    }
    bake(side);
  }
  // Vented cylindrical tanks and the overhead rail crane.
  for (const q of [-1, 1]) {
    const x = q * 12;
    tube(o, x, 6, -19.65, 3.28, 12, 0xf3eee2, 'y', 28);
    for (const y of [7.6, 10.7, 12])
      tube(o, x, y, -19.65, 3.37, y === 10.7 ? 1.54 : 0.29, y === 10.7 ? rust : dark, 'y', 28);
    tube(o, x, 12.35, -19.65, 3.08, 0.84, steel, 'y', 24);
    for (let i = 0; i < 20; i++)
      tube(
        o,
        x + 3.21 * Math.cos(i * 0.314),
        12.7,
        -19.65 + 3.21 * Math.sin(i * 0.314),
        0.05,
        1.33,
        yellow,
        'y',
        6,
      );
    box(o, q * 17, 5.6, -6, 1.28, 11.2, 1.52, yellow);
  }
  for (const y of [9.61, 11.52]) box(o, 0, y, -6, 36, 0.41, 1.14, yellow);
  for (let i = -18; i <= 18; i += 2)
    box(o, i, 10.54, -6, 0.25, 2.65, 0.8, 0xff920c).rotation.z = (i % 4 ? 1 : -1) * 0.79;
  box(o, 0, 9.32, -6, 35.4, 0.21, 1, dark);
  box(o, 6, 9, -6, 4.11, 0.86, 2.53, alloy);
  for (const q of [-1, 1]) {
    tube(o, 6 + q * 1.61, 8.1, -6, 0.05, 2.4, black());
    box(o, 6 + q * 1.89, 6.74, -6, 0.31, 2.76, 2.3, dark);
  }
  box(o, 6, 6.78, -6, 4.95, 2.54, 2.2, rust, 0.075);
  for (let i = -5; i <= 5; i++) box(o, 6 + i * 0.429, 6.78, -6, 0.104, 2.5, 2.34, 0xb23e19);
  label(o, 6, 6.77, -4.77, 2.29, 0.93, 'H-07', '#333f51');
  function black() {
    return 0x1d3042;
  }
  bake(o);
}
export function environment(scene, level, boxes) {
  const o = group(scene);
  const [top, mid, horizon, cloud] = [
    ['#1361c3', '#31baff', '#f2ffff', 0xf3ffff],
    ['#194fa2', '#54c6d0', '#fff5be', 0xfff5de],
    ['#172750', '#658bbb', '#e7f3ff', 0xadccde],
    ['#423477', '#fb7065', '#ffdc89', 0xffbf8b],
    ['#060a26', '#353572', '#fd7365', 0x604c72],
  ][level];
  const sky = texture(32, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, top);
    g.addColorStop(0.34, mid);
    g.addColorStop(0.52, horizon);
    g.addColorStop(1, '#9eafb6');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const mat = new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false, depthWrite: false });
  mat.userData.local = true;
  const dome = new T.Mesh(new T.SphereGeometry(130, 32, 24), mat);
  dome.geometry.userData.baked = true;
  o.add(dome);
  dome.renderOrder = -2;
  const distance = group(o);
  for (let i = 0; i < 30; i++) {
    const a = i * 0.20944;
    const x = Math.cos(a) * 67,
      z = Math.sin(a) * 67,
      h = (Math.sin(i * 31) * 0.5 + 0.5) * 15 + 19;
    ball(distance, x, 0, z, 1, 0x6493b0).scale.set(17, h, 17);
    if (i % 2 === 0)
      for (let j = 0; j < 5; j++)
        ball(distance, x + j * 4, h + 7 + (j % 3), z, 1, cloud, true).scale.set(7, 3 + (j % 3), 6);
  }
  bake(distance, false);
  yard(o, level);
  if (level === 3) {
    for (const q of [-1, 1]) {
      box(o, 2 * q, 0.027, 13, 0.11, 0.025, 4, 0x52ff8c, 0, true);
      box(o, 0, 0.027, 13 + 2 * q, 4, 0.025, 0.11, 0x52ff8c, 0, true);
    }
    label(o, 0, 2.33, 15.4, 4.12, 1.25, 'EXIT', '#008667', '#baffe8', Math.PI);
  }
  const props = group(o);
  for (const [i, { x, z, w, d, h }] of boxes.entries()) {
    const high = h > 1.5,
      c = high ? (i % 3 === 0 ? 0xdd5929 : 0x23758b) : 0x627e79;
    box(props, x, h * 0.5, z, w, h, d, c, 0.065);
    box(props, x, h + 0.01, z, w * 0.93, 0.05, d * 0.93, high ? c : 0x819793);
    for (const q of [-1, 1]) {
      for (const y of [0.102, h - 0.12]) box(props, x, y, z, w + 0.065, 0.181, d + 0.065, alloy);
      for (const p of [-1, 1])
        box(props, x + q * (w * 0.5 - 0.083), h / 2, z + p * (d * 0.5 - 0.083), 0.22, h, 0.22, steel);
      for (let j = 0.46; j < w - 0.22; j += 0.38)
        box(props, x - w * 0.5 + j, h / 2, z + q * d * 0.5, 0.135, h - 0.38, 0.083, c);
      for (let j = 0.45; j < d - 0.22; j += 0.38)
        box(props, x + q * w * 0.5, h / 2, z - d * 0.5 + j, 0.081, h - 0.38, 0.136, c);
      for (const a of [-1, 1]) {
        box(
          props,
          x + q * w * 0.28,
          h * 0.5,
          z + a * (d * 0.5 + 0.036),
          0.11,
          h - 0.35,
          0.086,
          high ? 0x243848 : yellow,
        );
        box(
          props,
          x + q * (w * 0.5 + 0.03),
          h * 0.5,
          z + a * d * 0.28,
          0.073,
          h - 0.37,
          0.113,
          high ? 0x243848 : yellow,
        );
      }
      if (high)
        label(
          o,
          x,
          h * 0.56,
          z + q * (d / 2 + 0.063),
          Math.min(w * 0.48, 2.3),
          0.67,
          'C - 0' + (i + 1),
          '#294356',
          '#ffffff',
          q === 1 ? 0 : Math.PI,
        );
    }
  }
  bake(props);
  return o;
}
