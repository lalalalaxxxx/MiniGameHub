import {
  T,
  box,
  tube,
  ball,
  group,
  bake,
  glow,
  shadow,
  white,
  dark,
  alloy,
  steel,
  orange,
  yellow,
  cyan,
} from './art.js';
const red = 0xff3412,
  ice = 0xafffff,
  black = 0x101a29;
const strip = (o, x, y, z, w, h, c = red) => box(o, x, y, z, w, h, 0.045, c, 0, true);
const pair = [-1, 1];
function eye(o, x, y, z, r) {
  tube(o, x, y, z, r * 1.28, 0.11, black, 'z', 24);
  tube(o, x, y, z + 0.065, r, 0.08, red, 'z', 16, true);
  tube(o, x, y, z + 0.116, r * 0.64, 0.04, 0xffedab, 'z', 12, true);
  glow(o, x, y, z + 0.18, r * 5, 0xff4818);
}
function cannon(o, x, y, z, r) {
  tube(o, x, y, z, r, 0.89, dark, 'z');
  tube(o, x, y, z - 0.24, r * 1.08, 0.22, steel, 'z');
  tube(o, x, y, z + 0.35, r * 1.03, 0.21, alloy, 'z');
  tube(o, x, y, z + 0.48, r * 0.91, 0.08, black, 'z');
  for (let j = 0; j < 6; j++) {
    const dx = x + Math.cos((j * Math.PI) / 3) * r * 0.56,
      dy = y + Math.sin((j * Math.PI) / 3) * r * 0.56;
    tube(o, dx, dy, z + 0.55, r * 0.21, 0.14, steel, 'z', 8);
    tube(o, dx, dy, z + 0.625, r * 0.15, 0.02, black, 'z', 8);
  }
}
function titan(o) {
  // Reactor, cab, heat sinks, numbered shoulder pods and paired rotary cannons.
  const torso = group(o, 0, 3, 0);
  box(torso, 0, 0, 0, 3.18, 1.88, 1.84, dark, 0.25);
  box(torso, 0, 0.42, 0.26, 3.3, 1.12, 1.7, orange, 0.22);
  box(torso, 0, 1.02, 0, 1.78, 0.78, 1.3, alloy, 0.19);
  box(torso, 0, 1.34, 0.19, 1.82, 0.38, 1.35, white, 0.14);
  box(torso, 0, 1.53, 0.18, 1.74, 0.19, 1.24, orange, 0.07);
  box(torso, 0, 1, 0.65, 1.62, 0.45, 0.56, black, 0.085);
  strip(torso, 0, 1, 0.94, 1.32, 0.14);
  strip(torso, 0, 1, 0.967, 0.59, 0.074, 0xffeca4);
  glow(torso, 0, 1, 1, 1.7, 0xff3d09);
  box(torso, 0, -0.79, 0, 2.36, 0.63, 1.61, alloy, 0.13);
  for (const side of pair) {
    const u = side;
    tube(torso, 1.09 * u, 1, -0.58, 0.26, 1.84, dark);
    tube(torso, 1.09 * u, 1.73, -0.58, 0.29, 0.32, steel);
    tube(torso, 1.09 * u, 1.91, -0.58, 0.2, 0.06, black);
    box(torso, 1.05 * u, 0.12, 0.96, 0.95, 0.94, 0.53, orange, 0.12).rotation.z = u * 0.25;
    box(torso, 1.27 * u, -0.46, 0.85, 0.68, 0.66, 0.57, white, 0.11).rotation.z = -u * 0.4;
    strip(torso, u * 1.14, 0.22, 1.23, 0.52, 0.096, ice);
    for (let j = 0; j < 3; j++) box(torso, u * 1.08, -0.07 + j * 0.077, 1.235, 0.32, 0.038, 0.036, dark);
    const arm = group(torso, side * 1.94, 0.47, 0);
    arm.name = side > 0 ? 'armR' : 'armL';
    tube(arm, 0, 0, 0, 0.6, 1.38, alloy, 'x');
    box(arm, 0, 0.17, 0, 1.35, 1.27, 1.76, orange, 0.18);
    box(arm, 0, 0.79, 0, 1.18, 0.16, 1.35, yellow, 0.055);
    box(arm, 0, 0.19, 0.82, 1.2, 0.95, 0.23, dark, 0.08);
    for (let a = -1; a <= 1; a++)
      for (let b = 0; b < 2; b++) {
        tube(arm, a * 0.34, 0.01 + b * 0.36, 0.96, 0.15, 0.09, black, 'z', 8);
        tube(arm, a * 0.34, 0.01 + b * 0.36, 1.021, 0.084, 0.035, red, 'z', 8, true);
      }
    box(arm, side * 0.1, -0.84, -0.12, 0.85, 1.31, 1.14, alloy, 0.16);
    tube(arm, side * 0.1, -1.19, 0, 0.55, 1.34, dark, 'x');
    tube(arm, side * 0.78, -1.19, 0, 0.4, 0.18, white, 'x');
    box(arm, side * 0.17, -1.2, 0.79, 1.25, 1.26, 1.72, orange, 0.19);
    box(arm, side * 0.17, -1.13, 0.72, 1.3, 0.34, 1.8, white, 0.07);
    const drum = group(arm, side * .17, -1.23, 1.81);
    drum.name = side > 0 ? 'drumR' : 'drumL';
    cannon(drum, 0, 0, 0, .59);
    bake(drum);
    box(arm, side * 0.17, -0.56, 1.02, 0.8, 0.12, 0.9, dark, 0.045);
    for (let j = 0; j < 5; j++) box(arm, side * 0.17, -0.48, 0.7 + j * 0.155, 0.71, 0.055, 0.059, steel);
    bake(arm);
    const leg = group(o, 0.89 * side, 1.81, 0);
    leg.name = side > 0 ? 'legR' : 'legL';
    tube(leg, 0, -0.15, 0, 0.48, 1.37, alloy, 'x');
    box(leg, 0, -0.83, 0, 1.19, 1.69, 1.35, dark, 0.18);
    box(leg, 0, -0.75, 0.51, 1.05, 1.15, 0.8, orange, 0.13);
    const boot = group(leg, 0, -1.48, 0);
    boot.name = side > 0 ? 'footR' : 'footL';
    box(boot, 0, 0, .19, 1.39, .65, 1.98, alloy, .13);
    box(boot, 0, .03, .847, 1.38, .37, .7, white, .11);
    for (let j = -1; j <= 1; j++) box(boot, j*.32, .03, 1.18, .13, .32, .08, dark);
    bake(boot);
    tube(leg, 0.6 * side, -0.69, 0, 0.49, 0.23, steel, 'x');
    tube(leg, 0.74 * side, -0.69, 0, 0.29, 0.11, black, 'x');
    strip(leg, 0, -0.69, 0.92, 0.54, 0.11, 0xffdb62);
    bake(leg);
  }
  tube(torso, 0, -0.03, 1.04, 0.885, 0.48, steel, 'z', 8);
  tube(torso, 0, -0.03, 1.32, 0.781, 0.23, black, 'z', 12);
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4;
    strip(torso, Math.cos(a) * 0.68, -0.03 + Math.sin(a) * 0.68, 1.45, 0.11, 0.18, 0xff731e).rotation.z = a;
  }
  eye(torso, 0, -0.03, 1.47, 0.47);
  bake(torso);
  torso.name = 'body';
}
function soldier(o, k) {
  const c = k === 'c' ? orange : k === 's' ? 0x7855d4 : 0xe2e5d6;
  const body = group(o, 0, 1.05, 0);
  body.name = 'body';
  box(body, 0, 0, 0, 0.86, 0.65, 0.53, dark, 0.12);
  box(body, 0, 0.03, 0.13, 0.91, 0.52, 0.5, c, 0.115);
  box(body, 0, 0.075, 0.386, 0.54, 0.19, 0.065, alloy, 0.03);
  strip(body, 0, 0.07, 0.43, 0.32, 0.067);
  box(body, 0, 0.43, 0, 0.74, 0.52, 0.61, c, 0.1);
  box(body, 0, 0.41, 0.235, 0.76, 0.34, 0.3, black, 0.065);
  box(body, 0, 0.66, 0, 0.77, 0.13, 0.7, c, 0.06);
  eye(body, 0, 0.41, 0.39, 0.128);
  strip(body, 0, 0.41, 0.396, 0.62, 0.065);
  for (const side of pair) {
    box(body, side * 0.386, 0.45, 0, 0.12, 0.34, 0.34, alloy, 0.04);
    const arm = group(body, 0, 0, 0);
    arm.name = side > 0 ? 'armR' : 'armL';
    box(arm, side * 0.52, 0, 0, 0.32, 0.63, 0.4, alloy, 0.09);
    box(arm, side * 0.56, 0.14, 0.04, 0.37, 0.33, 0.54, c, 0.06);
    box(arm, side * 0.51, -0.21, 0.33, 0.3, 0.33, 0.71, dark, 0.05);
    if (k === 'c') {
      box(arm, side * 0.53, -0.17, 0.62, 0.39, 0.51, 0.48, c, 0.08);
      box(arm, side * 0.62, -0.04, 0.93, 0.095, 0.24, 0.72, 0xffb329, 0, true);
    } else {
      tube(arm, side * 0.5, -0.14, 0.68, 0.17, 0.52, steel, 'z', 8);
      tube(arm, side * 0.5, -0.14, 0.9, 0.127, k === 's' ? 0.96 : 0.26, dark, 'z');
      tube(arm, side * 0.5, -0.14, k === 's' ? 1.39 : 1.04, 0.068, 0.03, red, 'z', 8, true);
    }
    tube(arm, side*.714, .14, .04, .111, .042, steel, 'x', 18);
    tube(arm, side*.74, .14, .04, .061, .033, dark, 'x', 10);
    bake(arm);
    const leg = group(o, side * 0.254, 0.83, 0);
    leg.name = side > 0 ? 'legR' : 'legL';
    box(leg, 0, -.17, 0, .32, .41, .37, dark, .065);
    const knee = group(leg, 0, -.36, 0);
    knee.name = side > 0 ? 'kneeR' : 'kneeL';
    tube(knee, 0, 0, 0, .15, .4, steel, 'x', 16);
    tube(knee, side*.2, 0, 0, .079, .036, dark, 'x', 12);
    box(knee, 0, -.12, .05, .36, .41, .43, c, .07);
    box(knee, 0, -.12, .269, .21, .043, .026, alloy);
    const boot = group(knee, 0, -.362, 0);
    boot.name = side > 0 ? 'footR' : 'footL';
    box(boot, 0, 0, .11, .41, .22, .64, alloy, .057);
    box(boot, 0, -.076, .11, .41, .068, .62, dark, .018);
    for (const j of pair) box(boot, .074*j, .018, .426, .037, .093, .032, steel);
    bake(boot);
    bake(knee);
    bake(leg);
  }
  if (k === 's') {
    tube(body, -0.27, 0.81, 0, 0.026, 0.55, dark);
    o.scale.setScalar(1.11);
  }
  if (k === 'c') o.scale.setScalar(0.83);
  bake(body);
}
export function robot(k) {
  const o = group();
  if (k === 'b') titan(o);
  else if ('gsc'.includes(k)) soldier(o, k);
  else if (k === 'd') {
    const u = group(o);
    u.name = 'body';
    box(u, 0, 0, 0, 1.06, 0.62, 0.82, yellow, 0.13);
    box(u, 0, -0.15, 0, 1.16, 0.47, 0.75, dark, 0.07);
    eye(u, 0, 0.02, 0.418, 0.204);
    for (const q of pair) {
      const rotor = group(u, q*.96, .186, 0);
      rotor.name = q>0 ? 'drumR' : 'drumL';
      for (let j=0; j<3; j++) {
        const a = j*Math.PI*2/3;
        box(rotor, Math.sin(a)*.19, 0, Math.cos(a)*.19, .091, .024, .34, steel).rotation.y = a;
      }
      tube(rotor, 0, .006, 0, .095, .052, dark);
      bake(rotor);
      box(u, q * 0.71, 0.03, 0, 0.68, 0.18, 0.26, alloy);
      tube(u, q * 0.96, 0.05, 0, 0.41, 0.25, dark, 'y');
      tube(u, q * 0.96, 0.07, 0, 0.43, 0.1, orange);
      tube(u, q * 0.96, -0.088, 0, 0.32, 0.06, cyan, 'y', 12, true);
      glow(u, q * 0.96, -0.14, 0, 0.95, 0x39dfff);
      box(u, q * 0.43, 0.35, -0.1, 0.1, 0.41, 0.2, dark).rotation.z = -q * 0.44;
    }
    bake(u);
  } else if (k === 'r') {
    ball(o, 0, 0.68, 0, 0.57, red);
    eye(o, 0, 0.68, 0.54, 0.2);
    for (const q of pair) {
      tube(o, q * 0.43, 0.61, 0, 0.599, 0.31, dark, 'x');
      tube(o, q * 0.61, 0.61, 0, 0.43, 0.11, yellow, 'x');
    }
  } else if (k === 'o') {
    tube(o, 0, 0.63, 0, 0.48, 1.26, 0xd63016);
    for (const y of [0.07, 0.42, 0.82, 1.2]) tube(o, 0, y, 0, 0.494, 0.075, dark);
    tube(o, 0, 0.61, 0, 0.485, 0.14, 0xffcf3d);
  } else if (k === 't' || k === 'tower') {
    const c = k === 't' ? 0xff7409 : 0x00ceff;
    tube(o, 0, 1.45, 0, 0.87, 2.9, alloy, 'y', 8);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      box(o, Math.sin(a) * 0.84, 1.5, Math.cos(a) * 0.84, 0.46, 1.5, 0.08, c, 0, true).rotation.y = a;
    }
    for (const y of [0.28, 2.72]) {
      tube(o, 0, y, 0, 1.09, 0.56, dark, 'y', 8);
      tube(o, 0, y, 0, 1.11, 0.16, c, 'y', 8, true);
    }
    ball(o, 0, 3.1, 0, 0.35, c, true);
    glow(o, 0, 3.26, 0, 2.8, c);
  } else {
    const c = k === 'med' ? 0x27fdac : k === 'cell' ? 0x30dfff : yellow;
    if (k === 'cell') {
      box(o, 0, 0, 0, 0.68, 0.68, 0.68, c, 0.07, true).rotation.set(0.65, 0.72, 0.65);
      tube(o, 0, -0.67, 0, 0.53, 0.075, alloy);
    } else {
      box(o, 0, 0, 0, 0.91, 0.64, 0.55, dark, 0.094);
      box(o, 0, 0.12, 0, 0.96, 0.05, 0.61, c, 0, true);
      for (const q of pair) {
        if (k === 'med') {
          box(o, 0, 0, q * 0.285, 0.29, 0.09, 0.04, c, 0, true);
          box(o, 0, 0, q * 0.29, 0.09, 0.31, 0.04, c, 0, true);
        } else for (const x of [-0.18, 0, 0.18]) box(o, x, 0, q * 0.29, 0.085, 0.28, 0.05, c, 0, true);
      }
    }
    glow(o, 0, 0, 0, 2.15, c).material.opacity = 0.42;
  }
  return bake(o);
}
// Viewmodel coordinates are local to the camera. Muzzle and vent sockets
// travel with the animated barrel and receiver, including recoil and ADS.
export function weapon(i) {
  const o = group(),
    c = [0xffa31b, 0xf04a26, 0x16b2ab, 0xe1e9e6][i],
    pistol = i === 3;
  const len = [1.01, 1.08, 1.29, 0.62][i];
  const upper = pistol ? group(o) : o;
  box(o, 0, 0, -0.34, 0.18, 0.2, 0.49, dark, 0.027);
  box(upper, 0, 0.034, -0.33, 0.194, 0.116, 0.49, c, 0.021);
  box(upper, 0, 0.051, -0.125, 0.201, 0.102, 0.125, alloy, 0.014);
  box(upper, 0, 0.066, -0.06, 0.146, 0.051, 0.017, black);
  strip(upper, 0, 0.061, -0.049, 0.085, 0.013, cyan);
  for (const side of pair) {
    box(upper, 0.097 * side, 0.021, -0.355, 0.019, 0.104, 0.26, white, 0.007);
    box(upper, 0.108 * side, 0.019, -0.355, 0.013, 0.059, 0.214, alloy);
    for (const z of [-0.43, -0.378, -0.324, -0.27])
      box(upper, side * 0.116, 0.023, z, 0.008, 0.044, 0.028, black).rotation.x = -0.27;
    for (const z of [-0.53, -0.19]) tube(o, 0.098 * side, -0.032, z, 0.018, 0.023, steel, 'x', 8);
    box(o, 0.09 * side, -0.056, -0.32, 0.018, 0.018, 0.29, cyan, 0, true);
  }
  box(upper, 0, 0.102, -0.348, 0.132, 0.036, 0.395, black);
  if (!pistol && i !== 1)
    for (let j = 0; j < 10; j++) box(o, 0, 0.127, -0.518 + j * 0.036, 0.128, 0.014, 0.019, alloy);
  if (pistol) {
    upper.name = 'slide';
    box(upper, 0, 0.115, -0.322, 0.143, 0.046, 0.5, alloy, 0.01);
    box(upper, 0, 0.151, -0.53, 0.024, 0.035, 0.048, orange);
    for (const q of pair) {
      box(upper, 0.054 * q, 0.154, -0.115, 0.04, 0.052, 0.057, dark, 0.006);
      strip(upper, 0.054 * q, 0.16, -0.094, 0.028, 0.018, cyan);
      for (let j = 0; j < 6; j++)
        box(upper, 0.093 * q, 0.065, -0.209 - j * 0.029, 0.022, 0.079, 0.012, black).rotation.x = 0.23;
    }
    bake(upper, false);
  }
  if (!pistol) {
    box(o, 0, -0.02, -0.109, 0.154, 0.168, 0.31, alloy, 0.024);
    box(o, 0, -0.012, 0.026, 0.182, 0.19, 0.12, dark, 0.02);
    box(o, 0, 0, -0.661, 0.167, 0.164, 0.284, alloy, 0.021);
    box(o, 0, 0.04, -0.69, 0.174, 0.081, 0.23, c, 0.017);
    for (let j = 0; j < 5; j++) box(o, 0, -0.013, -0.565 - j * 0.044, 0.182, 0.03, 0.022, black);
    tube(o, 0, 0.004, -(len + 0.59) / 2, 0.059, len - 0.59, black, 'z');
    if (i === 1) {
      for (const q of pair) {
        tube(o, q * 0.069, 0.074, -0.868, 0.068, 0.515, alloy, 'z');
        tube(o, q * 0.069, 0.074, -1.077, 0.078, 0.111, black, 'z');
        tube(o, q * 0.069, 0.074, -1.01, 0.073, 0.032, yellow, 'z');
      }
      box(o, 0, 0.064, -0.37, 0.252, 0.156, 0.47, 0xb7381b, 0.033);
      box(o, 0, 0.15, -0.37, 0.036, 0.025, 0.438, black);
      box(o, 0, 0.169, -0.99, 0.018, 0.047, 0.057, red, 0, true);
      box(o, -0.134, 0.021, -0.398, 0.055, 0.124, 0.3, black, 0.018);
      for (let j = 0; j < 4; j++) {
        const z = -0.498 + j * 0.066;
        tube(o, -0.158, 0.047, z, 0.03, 0.17, c);
        tube(o, -0.158, 0.132, z, 0.033, 0.045, yellow);
        tube(o, -0.158, 0.156, z, 0.016, 0.008, alloy);
      }
    }
    if (i === 2) {
      tube(o, 0, 0.208, -0.376, 0.096, 0.41, alloy, 'z', 16);
      for (const z of [-0.57, -0.35, -0.21]) {
        tube(o, 0, 0.208, z, 0.114, 0.072, dark, 'z', 16);
        tube(o, 0, 0.208, z, 0.115, 0.02, c, 'z', 16);
      }
      tube(o, 0, 0.208, -0.17, 0.096, 0.02, black, 'z', 24);
      tube(o, 0, 0.208, -0.158, 0.077, 0.008, 0x083955, 'z', 24);
      tube(o, 0, 0.32, -0.34, 0.045, 0.065, black);
    } else if (i === 0) {
      for (const q of pair)
        box(o, 0.084 * q, 0.188, -0.32, 0.023, 0.142, 0.064, alloy, 0.008).rotation.z = q * 0.13;
      box(o, 0, 0.259, -0.32, 0.17, 0.026, 0.07, dark, 0.009);
      box(o, 0, 0.134, -0.32, 0.176, 0.04, 0.1, dark, 0.01);
      for (const q of pair) strip(o, q * 0.063, 0.14, -0.26, 0.022, 0.014, cyan);
    } else
      for (const q of pair) {
        box(o, 0.068 * q, 0.173, -0.203, 0.028, 0.077, 0.076, black, 0.009);
        strip(o, 0.068 * q, 0.179, -0.181, 0.019, 0.025, yellow);
      }
    // Gloved support hand, cuff, armoured sleeve.
    box(o, -0.016, -0.104, -0.642, 0.236, 0.145, 0.18, dark, 0.043);
    for (let j = 0; j < 4; j++) box(o, -0.105, -0.068, -0.701 + j * 0.044, 0.062, 0.15, 0.038, alloy, 0.015);
    const arm = group(o, -0.111, -0.163, -0.633);
    arm.rotation.set(0.6, -0.73, 0);
    arm.name = 'glove';
    box(arm, 0, 0, 0.315, 0.179, 0.18, 0.61, dark, 0.047);
    box(arm, 0, 0, 0.29, 0.2, 0.205, 0.3, c, 0.042);
    box(arm, -0.066, 0.089, 0.28, 0.08, 0.041, 0.23, alloy, 0.014);
    for (let j = 0; j < 3; j++)
      box(arm, -0.065, 0.111, 0.212 + j * 0.054, 0.051, 0.009, 0.023, cyan, 0, true);
    box(arm, 0, 0, 0.105, 0.206, 0.208, 0.076, alloy, 0.015);
    box(arm, 0, 0, 0.11, 0.21, 0.21, 0.022, cyan, 0, true);
    bake(arm);
  }
  tube(o, 0, 0.004, -len + 0.033, 0.076, 0.112, alloy, 'z');
  tube(o, 0, 0.004, -len + 0.044, 0.079, 0.023, c, 'z');
  const mag = group(o, 0, -0.086, -0.426);
  mag.name = 'mag';
  box(mag, 0, -0.114, 0, 0.13, 0.24, 0.139, dark, 0.012);
  box(mag, 0, -0.221, 0, 0.139, 0.038, 0.147, steel, 0.007);
  for (let j = 0; j < 3; j++) box(mag, 0, -0.13, -0.042 + 0.042 * j, 0.132, 0.117, 0.02, alloy);
  bake(mag);
  box(o, 0.044, -0.175, -0.224, 0.194, 0.228, 0.167, alloy, 0.047).rotation.x = -0.16;
  box(o, 0.14, -0.285, -0.092, 0.205, 0.197, 0.415, dark, 0.041).rotation.y = 0.49;
  box(o, 0.133, -0.255, -0.105, 0.231, 0.193, 0.111, c, 0.024).rotation.y = 0.49;
  group(o, 0, 0.004, -len - 0.042).name = 'muzzle';
  group(upper, 0.132, 0.068, -0.31).name = 'port';
  o.scale.setScalar(i === 2 ? 0.72 : i === 3 ? 0.89 : 0.81);
  return bake(o, false);
}
