import { Vector3 } from './three.js';
import { Clay, group } from './sculpt.js';

const cream = 0xffefd2,
  white = 0xfff9ed,
  gold = 0xffbe3b,
  dark = 0x392131,
  fur = 0xe65a29,
  russet = 0xaf3820,
  coffee = 0x652c2a,
  mint = 0x25dfb4,
  leaf = 0x00958b,
  pine = 0x09516a,
  boot = 0x573239;
const sides = [-1, 1],
  sin = Math.sin,
  pi = Math.PI;

function eye(c, x, y, z, r, wide = 1) {
  c.ball(dark, x, y, z, r * wide, r * 1.14, r * 0.53);
  c.ball(0x9f562a, x, y - r * 0.18, z + r * 0.23, r * 0.82 * wide, r * 0.85, r * 0.39);
  c.ball(0x221928, x, y + r * 0.15, z + r * 0.32, r * 0.82 * wide, r * 0.86, r * 0.4);
  c.ball(white, x - r * 0.28, y + r * 0.47, z + r * 0.68, r * 0.29);
  c.ball(0xffe9ba, x + r * 0.34, y - r * 0.32, z + r * 0.65, r * 0.125);
}
function feather(c, x, y, z, a, s, tint) {
  c.ball(tint, x, y, z, 0.105 * s, 0.285 * s, 0.06 * s, a);
  c.stem(
    cream,
    [x + 0.24 * s * sin(a), y - 0.24 * s * Math.cos(a), z + 0.056 * s],
    [x - 0.18 * s * sin(a), y + 0.18 * s * Math.cos(a), z + 0.056 * s],
    0.013 * s,
    0.002,
  );
}
function bow(parent, kind, detail, articulated = false) {
  const g = group(parent, -0.68, 0.015, 0.56);
  g.scale.setScalar(0.805);
  const c = new Clay(detail);
  const [base, edge, stone] = [
    [0x9b451d, gold, mint],
    [0x3c519e, 0xa0faff, 0x27baff],
    [0x97264a, 0xffb42e, 0xff5c33],
  ][kind];
  c.stem(boot, [0, -0.18, 0], [0, 0.18, 0], 0.067);
  for (let i = -3; i <= 3; i++) c.ring(0xc37236, 0, 0.04 * i, 0, 0.063, 0.008, pi / 2);
  for (const s of sides) {
    const path = [
      [0, 0.14 * s, 0],
      [-0.105, 0.36 * s, 0],
      [-0.01, 0.58 * s, 0],
      [0.17, 0.81 * s, 0],
      [0.15, 0.94 * s, 0],
    ];
    c.tube(base, path, 0.051);
    c.tube(
      edge,
      path.map(([x, y]) => [x - 0.017, y, 0.041]),
      0.021,
    );
    c.ball(edge, 0, 0.16 * s, 0, 0.091, 0.048, 0.088);
    c.ball(edge, 0.15, 0.91 * s, 0, 0.062);
    c.gem(stone, 0.15, 1.01 * s, 0, 0.065, 0.11, 0.065);
    if (!articulated) c.stem(cream, [0.155, 0.85 * s, 0], [0.46, 0, 0], 0.008);
    for (let i = 0; i < kind + 2; i++) {
      const a = i * 0.045;
      c.ball(i % 2 ? edge : stone, -0.14 - a, s * (0.27 + a * 2), 0, 0.078, 0.19, 0.055, 0.84 * s);
    }
    c.ball(edge, -0.105, 0.285 * s, 0.057, 0.09);
    c.gem(stone, -0.105, 0.285 * s, 0.12, 0.07, 0.098, 0.043);
  }
  c.bake(g);
  return g;
}

// In battle the arrow rest drives the arms. The bow rolls around its firing
// axis, so the string, drawing hand and arrow stay on that axis at any angle.
function archeryRig(root, kind, k) {
  const grip = bow(root, kind, k, true);
  const rest = group(grip),
    nock = group(grip);
  const forward = new Vector3(0, 0, 1),
    delta = new Vector3(),
    target = new Vector3();
  const left = new Vector3(-0.32, 0.925, 0),
    right = new Vector3(0.327, 0.926, 0.02);
  const hand = new Vector3(0, 0.131, 0),
    end = new Vector3();
  function link(parent, c) {
    const mesh = c.bake(parent);
    return (from, to) => {
      delta.subVectors(to, from);
      mesh.position.copy(from);
      mesh.scale.z = delta.length();
      mesh.quaternion.setFromUnitVectors(forward, delta.normalize());
    };
  }
  function arm() {
    const c = new Clay(k);
    c.stem(coffee, [0, 0, 0], [0, 0, 1], 0.162, 0.124);
    c.stem(0xb95725, [0, 0, 0.54], [0, 0, 0.79], 0.176, 0.176);
    c.stem(gold, [0, 0, 0.735], [0, 0, 0.795], 0.186);
    c.ball(boot, 0, 0, 1, 0.159, 0.165, 0.171);
    return link(root, c);
  }
  const hold = arm(),
    pull = arm();
  const cords = sides.map(() => {
    const c = new Clay(6);
    c.stem(white, [0, 0, 0], [0, 0, 1], 0.013, 0.013, 5);
    return link(grip, c);
  });
  const shaft = new Clay(8);
  shaft.stem(0xab6027, [0, 0, 0], [-0.684, 0, 0], 0.024);
  shaft.stem(gold, [-0.565, 0, 0], [-0.729, 0, 0], 0.068, 0.004);
  shaft.bake(nock);
  function aim(s, pose) {
    const p = s.p,
      point = pose.rest;
    const reach = Math.hypot(point.x - p.x, point.z - p.z);
    grip.position.set(0, point.y / root.scale.y, reach / root.scale.z);
    grip.scale.setScalar(1.122);
    const roll = 1.04 + (p.walk ? 0.304 : 0.047 * Math.sin(s.t * 3));
    grip.rotation.set(0, Math.PI / 2, roll, 'ZXY');
    grip.updateMatrix();
    nock.position.set(0.184 + pose.draw * 0.482, 0, 0);
    nock.visible = pose.draw > 0.06;
    hold(left, target.copy(hand).applyMatrix4(grip.matrix));
    // Fingers stay near the cheek after release; only the string snaps forward.
    target.copy(nock.position);
    if (!p.walk) target.x = Math.max(target.x, 0.184 + 0.506 * Math.min(1, p.shot / 0.172));
    pull(right, target.applyMatrix4(grip.matrix));
    cords.forEach((line, i) => line(end.set(0.155, sides[i] * 0.85, 0), nock.position));
  }
  return { rest, nock, aim };
}

export function panda(kind = 0, large = false) {
  const k = large ? 40 : 19,
    root = group(),
    body = group(root, 0, 0.97, 0),
    head = group(body, 0, 0.84, 0);
  const face = new Clay(k),
    eyes = new Clay(k),
    coat = new Clay(k),
    feet = [],
    ears = [];
  // Broad cheeks taper into a slightly flattened brow.
  face.profile(fur, [
    [-0.7, 0],
    [-0.66, 0.39, 0.36],
    [-0.56, 0.68, 0.5],
    [-0.4, 0.84, 0.61],
    [-0.2, 0.9, 0.674],
    [0, 0.873, 0.692],
    [0.23, 0.827, 0.66],
    [0.46, 0.678, 0.55],
    [0.61, 0.5, 0.41],
    [0.695, 0.28, 0.24],
    [0.72, 0],
  ]);
  face.ball(cream, 0, -0.394, 0.495, 0.586, 0.29, 0.224);
  for (const s of sides) {
    const e = group(head, s * 0.575, 0.437, -0.09);
    ears.push(e);
    const ear = new Clay(k);
    ear.profile(
      cream,
      [
        [-0.21, 0],
        [-0.18, 0.26, 0.15],
        [0.04, 0.333, 0.225],
        [0.265, 0.24, 0.165],
        [0.48, 0.094, 0.105],
        [0.52, 0.045, 0.052],
        [0.534, 0],
      ],
      0,
      0,
      0,
      -s * 0.51,
    );
    ear.ball(0x893529, s * 0.058, 0.103, 0.137, 0.243, 0.345, 0.102, -s * 0.52);
    ear.ball(0xff9974, s * 0.057, 0.101, 0.194, 0.17, 0.26, 0.08, -s * 0.52);
    for (let i = -1; i <= 1; i++) ear.ball(cream, 0.065 * i, -0.01, 0.238, 0.059, 0.126, 0.048, -i * 0.6);
    ear.bake(e);
    face.ball(russet, s * 0.383, -0.1, 0.511, 0.31, 0.352, 0.12, -s * 0.25, 0, s * 0.53);
    face.ball(coffee, s * 0.414, -0.135, 0.532, 0.255, 0.298, 0.134, -s * 0.41, 0, s * 0.53);
    face.ball(cream, s * 0.537, -0.311, 0.448, 0.334, 0.221, 0.164, s * 0.27, 0, s * 0.61);
    face.ball(cream, s * 0.689, -0.21, 0.353, 0.168, 0.321, 0.113, -s * 0.48, 0, s * 0.74);
    for (let i = 0; i < 3; i++) {
      const y = -0.12 - i * 0.139;
      face.profile(
        i ? cream : fur,
        [
          [-0.15, 0],
          [-0.12, 0.14, 0.14],
          [0, 0.169, 0.178],
          [0.14, 0.08, 0.085],
          [0.23, 0],
        ],
        s * (0.775 - i * 0.044),
        y,
        0.13,
        -s * (1.28 + i * 0.39),
      );
    }
    face.ball(cream, s * 0.38, 0.243, 0.608, 0.177, 0.098, 0.063, -s * 0.32, 0, s * 0.35);
    face.ball(0xffab88, s * 0.569, -0.273, 0.603, 0.112, 0.052, 0.031, 0.17 * s, 0, 0.6 * s);
    eye(eyes, s * 0.352, 0, 0.652, 0.154, 0.94);
    face.ball(white, s * 0.109, -0.282, 0.663, 0.205, 0.156, 0.139);
    face.tube(
      0x582732,
      [
        [0, -0.301, 0.81],
        [s * 0.044, -0.35, 0.792],
        [s * 0.099, -0.354, 0.793],
        [s * 0.148, -0.313, 0.799],
      ],
      0.012,
    );
    for (let i = 0; i < 3; i++)
      face.ball(0xb86b4b, s * (0.19 + 0.047 * (i % 2)), -0.262 - 0.043 * i, 0.788 - (i % 2) * 0.023, 0.012);
  }
  face.ball(0x521f29, 0, -0.375, 0.767, 0.082, 0.079, 0.028);
  face.ball(0xff897b, 0, -0.403, 0.788, 0.057, 0.041, 0.013);
  face.ball(dark, 0, -0.232, 0.795, 0.107, 0.071, 0.059);
  face.ball(0xaf8280, -0.025, -0.205, 0.844, 0.04, 0.014, 0.009);
  for (let i = -1; i <= 1; i++)
    face.ball(
      i === 0 ? 0xff9343 : 0xfa762f,
      0.119 * i,
      0.652 - 0.038 * i * i,
      0.23,
      0.108,
      0.156,
      0.1,
      -0.69 + i * 0.26,
    );
  // Leaf brooch with a pair of long feathers.
  feather(face, 0.842, 0.501, 0.36, -0.83, 1.22, mint);
  feather(face, 0.865, 0.396, 0.375, -1.34, 0.94, leaf);
  face.ball(gold, 0.663, 0.324, 0.452, 0.124, 0.129, 0.07);
  face.gem(0x098789, 0.663, 0.324, 0.515, 0.079, 0.095, 0.043);
  // The archer faces away from the camera for most of a room.
  const band = [];
  for (let i = -10; i <= 10; i++) {
    const a = i * 0.147;
    band.push([0.866 * Math.sin(a), 0.138 + 0.08 * Math.cos(a), -0.678 * Math.cos(a)]);
  }
  face.tube(pine, band, 0.072);
  face.tube(
    gold,
    band.map(([x, y, z]) => [x * 1.065, y + 0.024, z * 1.099]),
    0.016,
  );
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const a = 0.482 + i * 0.316;
      face.ball(gold, s * 0.929 * Math.sin(a), 0.171, -0.746 * Math.cos(a), 0.04);
    }
    face.ball(leaf, s * 0.191, 0.061, -0.693, 0.09, 0.327, 0.054, -s * 0.586);
    face.ball(mint, s * 0.145, 0.246, -0.723, 0.224, 0.108, 0.078, s * 0.411);
  }
  face.ball(gold, 0, 0.228, -0.777, 0.133, 0.147, 0.067);
  face.gem(pine, 0, 0.225, -0.838, 0.091, 0.099, 0.031);
  face.bake(head);
  const lids = group(head, 0, -0.087, 0);
  eyes.bake(lids);

  coat.ball(pine, 0, -0.153, 0, 0.445, 0.521, 0.355);
  coat.ball(0x00877e, 0, -0.178, 0.044, 0.432, 0.474, 0.354);
  coat.ball(0x884330, 0, -0.404, 0, 0.464, 0.106, 0.365);
  coat.brick(gold, 0, -0.412, 0.358, 0.204, 0.142, 0.041);
  coat.brick(coffee, 0, -0.41, 0.39, 0.131, 0.084, 0.02);
  coat.ball(0xbc6130, 0.374, -0.405, 0.252, 0.153, 0.153, 0.09, -0.16);
  coat.ball(0xe08c48, 0.374, -0.367, 0.299, 0.146, 0.077, 0.067, -0.16);
  coat.ball(gold, 0.38, -0.398, 0.359, 0.03);
  // Quiver and fletched arrows behind the shoulder.
  coat.stem(0x87382a, [-0.08, -0.49, -0.393], [0.608, 0.21, -0.415], 0.141, 0.194);
  coat.stem(gold, [0.54, 0.146, -0.415], [0.61, 0.22, -0.415], 0.2, 0.201);
  for (let i = 0; i < 3; i++) {
    const x = 0.88 + i * 0.076,
      y = 0.643 - i * 0.121;
    coat.stem(0xffc369, [0.43, 0.024, -0.414], [x, y, -0.44], 0.021);
    feather(coat, x, y, -0.44, -0.62 - 0.173 * i, 0.5, i === 1 ? cream : mint);
  }
  coat.tube(
    0xad5534,
    [
      [0.383, 0.021, 0.135],
      [0.204, -0.18, 0.379],
      [-0.071, -0.301, 0.382],
      [-0.312, -0.415, 0.245],
    ],
    0.06,
  );
  coat.ball(leaf, 0, 0.061, 0.002, 0.565, 0.197, 0.426);
  coat.ball(mint, 0, 0.113, 0.021, 0.553, 0.168, 0.429, 0.113);
  coat.ball(0x44f3bc, 0, 0.013, 0.133, 0.508, 0.103, 0.331, -0.131);
  coat.ball(gold, 0.042, -0.072, 0.45, 0.13, 0.13, 0.056);
  coat.gem(pine, 0.042, -0.072, 0.503, 0.08, 0.094, 0.044);
  coat.gem(mint, 0.042, -0.072, 0.532, 0.043, 0.053, 0.025);
  coat.bake(body);
  const ribbon = group(body, 0.31, 0.045, -0.24),
    cloth = new Clay(15);
  for (let i = 0; i < 2; i++) {
    cloth.ball(
      i ? mint : leaf,
      0.34,
      -0.11 - i * 0.106,
      -0.21,
      0.485 - i * 0.135,
      0.107,
      0.075,
      -0.27 - i * 0.44,
      0,
      0.39,
    );
    cloth.ball(gold, 0.63 - i * 0.136, -0.2 - i * 0.135, -0.289, 0.028, 0.104, 0.056, -0.27 - i * 0.44);
  }
  cloth.bake(ribbon);
  for (const s of sides) {
    const leg = group(root, s * 0.239, 0.52, 0);
    feet.push(leg);
    const thigh = new Clay(k);
    thigh.ball(coffee, 0, -.16, 0, .186, .259, .169);
    thigh.bake(leg);
    const ankle = group(leg,0,-.24,0);
    leg.ankle = ankle;
    const shoe = group(ankle,0,.24,0);
    const f = new Clay(k);
    f.ball(boot, 0, -0.357, 0.063, 0.221, 0.151, 0.259);
    f.ball(0x312237, 0, -0.449, 0.063, 0.213, 0.061, 0.255);
    f.ball(0xa55332, 0, -0.262, 0.007, 0.221, 0.076, 0.214);
    f.ball(gold, 0, -0.275, 0.21, 0.052, 0.047, 0.021);
    for (const d of sides) f.ball(0xffca71,.064*d,-.308,.273,.061,.014,.026,-d*.3);
    f.bake(shoe);
  }
  let arms, weapon;
  const rig = large ? null : archeryRig(root, kind, k);
  if (rig) head.scale.setScalar(0.917);
  if (large) {
    arms = group(body, 0, -0.076, 0);
    const arm = new Clay(k);
    for (const s of sides) {
      const x = s < 0 ? -0.65 : 0.401,
        z = s < 0 ? 0.53 : 0.437,
        y = s < 0 ? -0.061 : -0.206;
      arm.stem(coffee, [s * 0.332, 0, 0], [x, y, z], 0.176, 0.143);
      arm.ball(boot, x, y, z, 0.173, 0.16, 0.161);
      arm.ball(0xcd6f35, x * 0.88, y, 0.717 * z, 0.182, 0.168, 0.096, -0.15, 0, s * 0.45);
      arm.ball(gold, x * 0.9, y, 0.773 * z, 0.181, 0.17, 0.033, 0, 0, s * 0.45);
    }
    arm.bake(arms);
    weapon = bow(arms, kind, k);
  }
  const tail = group(body, 0.032, -0.45, -0.296),
    plume = new Clay(k);
  const rows = [
    [0, 0, 0, 0, 0],
    [0.1, 0.16, 0.165, 0.1, -0.16],
    [0.21, 0.22, 0.23, 0.308, -0.34],
    [0.32, 0.277, 0.265, 0.553, -0.416],
    [0.456, 0.314, 0.32, 0.798, -0.42],
    [0.665, 0.336, 0.34, 0.969, -0.385],
    [0.914, 0.299, 0.292, 1.056, -0.335],
    [1.14, 0.232, 0.239, 1.107, -0.316],
    [1.32, 0.154, 0.158, 1.21, -0.302],
    [1.44, 0.069, 0.084, 1.32, -0.283],
    [1.51, 0, 0, 1.404, -0.269],
  ];
  const bands = [coffee, coffee, fur, russet, 0xff872f, russet, 0xff8b32, cream, cream, cream];
  for (let i = 0; i < bands.length; i++) plume.profile(bands[i], rows.slice(i, i + 2));
  plume.bake(tail);
  function pose(t, stride, shot, home, pace=t*14) {
    const sway = sin(t * 2.8),
      step = sin(pace) * stride;
    body.position.y = .97 + .026*sway + .07*step*step;
    body.position.x = .047*step;
    body.rotation.z = -.048*step;
    body.rotation.x = 0.15 * stride;
    if (!home) {
      // Lean into the draw while keeping the head clear of the string.
      const brace = 1 - stride;
      head.position.z = -brace * (0.213 + shot * 0.056);
      head.position.x = brace * 0.09;
      head.rotation.order = 'YXZ';
      body.rotation.y = -0.31 * brace;
    }
    head.rotation.set(
      (home ? -0.04 : -0.24) + 0.04 * sin(t * 2.1),
      home ? 0.115 * sin(t * 1.44) : 0.31 * (1 - stride),
      0.044 * sin(t * 1.76) + step * 0.064,
    );
    lids.scale.y = 1 - 0.962 * Math.max(0, Math.cos(t * 2.33)) ** 290;
    tail.rotation.set(-0.14 + 0.11 * sin(t * 3), 0.152 * sin(t * 2.54), -0.178 + 0.21 * sin(t * 2.54));
    ribbon.rotation.x = 0.26 * sin(t * 5) + stride * 0.63;
    if (home) {
      arms.rotation.x = -0.11 * sway - 0.1 * stride - 0.57 * shot;
      arms.rotation.y = 0;
      weapon.rotation.set(-0.074, -0.24, 0.32 + 0.048 * sway + 0.86 * stride - 0.4 * shot);
    }
    feet.forEach((f, i) => {
      const side = i ? 1 : -1;
      const lift = stride * Math.max(0, side*Math.cos(pace))**2;
      f.position.y = .52 + .14*lift - .043*step*step;
      f.rotation.x = -step*side*.62 - .26*lift;
      f.ankle.rotation.x = -f.rotation.x + .36*lift;
      ears[i].rotation.z = side*(.079*sin(t*3+i*.4)+.09*stride*sin(pace-.77));
      ears[i].rotation.x = -.16*stride - .16*shot;
    });
  }
  return { root, pose, rig };
}

export function owl(variant = 0) {
  const root = group(),
    c = new Clay(20),
    wings = [];
  const [wing, base, bright] = [
    [leaf, mint, 0xc3ff77],
    [0x7741b5, 0xc792ff, 0xffcc55],
    [0xc03c52, 0xff7d43, 0xffee70],
  ][variant];
  c.ball(wing, 0, 0.04, 0, 0.504, 0.506, 0.437);
  c.ball(base, 0, 0.091, 0.042, 0.498, 0.467, 0.446);
  c.ball(cream, 0, -0.114, 0.13, 0.437, 0.339, 0.362);
  for (const s of sides) {
    c.ball(cream, 0.19 * s, 0.057, 0.362, 0.228, 0.233, 0.119);
    eye(c, 0.191 * s, 0.062, 0.47, 0.089);
    c.ball(gold, 0.139 * s, -0.392, 0.149, 0.113, 0.067, 0.122);
    feather(c, 0.087 * s, 0.56, 0.01, -s * 0.712, 0.761, bright);
    const g = group(root, s * 0.418, 0.066, 0),
      f = new Clay(14);
    for (let i = 0; i < 3; i++)
      f.ball(
        i === 1 ? base : wing,
        s * (0.194 - i * 0.039),
        -0.047 - i * 0.072,
        0,
        0.26 - i * 0.029,
        0.096,
        0.137,
        s * (0.311 - i * 0.2),
      );
    f.bake(g);
    wings.push(g);
  }
  c.gem(0xe37913, 0, -0.05, 0.498, 0.092, 0.118, 0.076);
  c.gem(wing, 0, -0.256, 0.464, 0.058, 0.064, 0.026);
  c.bake(root);
  return {
    root,
    pose: (t) => {
      const beat = t*13;
      wings.forEach((g,i)=>{
        const side = i?1:-1;
        g.rotation.z = side*(sin(beat)*.71 + .108*sin(2*beat));
        g.rotation.y = side*.34*sin(beat-.98);
        g.rotation.x = -.22*sin(beat+.78);
      });
      root.rotation.x = .1*sin(beat-.43);
      root.rotation.z = 0.085 * sin(t * 4);
    },
  };
}
