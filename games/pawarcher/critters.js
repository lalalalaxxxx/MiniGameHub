import { Clay, group } from './sculpt.js';

const gold = 0xffc54a,
  black = 0x332039,
  cream = 0xffefce,
  red = 0xf64045,
  cyan = 0x50efeb;
const sides = [-1, 1];
function eyes(c, x, y, z, angry = false) {
  for (const s of sides) {
    c.ball(black, s * x, y, z, 0.084, 0.121, 0.061);
    c.ball(cream, s * x - 0.013, y + 0.042, z + 0.051, 0.032);
    c.ball(0x86def3, s*x+.024, y-.032, z+.055, .015);
    if (angry) c.ball(black, s * x, y + 0.109, z + 0.031, 0.126, 0.036, 0.029, s * 0.38);
  }
}

export function critter(type, zone, elite) {
  const root = group(),
    joint = group(root);
  const c = new Clay(type === 4 ? 23 : 16),
    wings = [];
  const colors = [
    0xe13247, 0x335cec, 0xc43385, 0xc36a16, 0xf36548, 0xc53a54, 0x02864a, 0xc6298b, 0x583bc7, 0x19778e,
  ];
  let lift = 0;
  if (type === 0) {
    // Spot caps
    c.ball(cream, 0, 0.419, 0, 0.422, 0.444, 0.381);
    c.ball(0xffb78a, 0, 0.744, 0, 0.586, 0.141, 0.561);
    c.profile(colors[zone], [
      [0.69, 0],
      [0.704, 0.589],
      [0.82, 0.643],
      [1.046, 0.545],
      [1.199, 0.329],
      [1.275, 0],
    ]);
    c.ball(cream, 0, 1.245, 0, 0.184, 0.046, 0.189);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      c.ball(cream, 0.458 * Math.sin(a), 1.077, 0.458 * Math.cos(a), 0.095, 0.146, 0.094, 0, 0.648, a);
    }
    eyes(c, 0.156, 0.454, 0.348);
    for (const s of sides) c.ball(0x6b3152, 0.23 * s, 0.117, 0.08, 0.166, 0.127, 0.213);
  } else if (type === 1) {
    // Armored seed beetles
    const shell = [0x026c8c, 0x4057b1, 0x6531b5][zone % 3];
    c.ball(shell, 0, 0.567, 0, 0.522, 0.523, 0.491);
    c.ball(black, 0, 0.533, 0.243, 0.441, 0.333, 0.324);
    c.ball(gold, 0, 0.822, 0.284, 0.494, 0.084, 0.312);
    c.stem(gold, [0, 0.88, 0.264], [0, 1.34, 0.441], 0.173, 0.014);
    for (const s of sides) {
      c.ball(cyan, s * 0.184, 0.589, 0.553, 0.086, 0.118, 0.039, -s * 0.31);
      c.ball(shell, s * 0.429, 0.57, -0.054, 0.191, 0.367, 0.349, s * 0.28);
      c.ball(0x17dbd4, s * 0.516, 0.598, 0.188, 0.069, 0.149, 0.132, s * 0.31);
      c.gem(cream, 0.167 * s, 0.336, 0.538, 0.063, 0.129, 0.062);
      for (let i = -1; i <= 1; i++) c.ball(black, s * 0.393, 0.202, i * 0.25, 0.141, 0.166, 0.126);
    }
  } else if (type === 2) {
    lift = 0.34;
    c.ball(0x80359f, 0, 0.534, 0, 0.361, 0.449, 0.354);
    c.ball(0xff97dc, 0, 0.48, 0.202, 0.308, 0.29, 0.214);
    eyes(c, 0.134, 0.541, 0.372);
    for (const s of sides) {
      c.stem(black, [0, 0.879, 0], [s * 0.233, 1.11, 0.17], 0.024);
      c.ball(gold, s * 0.233, 1.11, 0.17, 0.066);
      const w = group(joint, s * 0.183, 0.682, 0),
        f = new Clay(11);
      f.ball(0x72268f, s * 0.323, 0.08, 0, 0.241, 0.45, 0.076, -s * 0.834);
      f.ball(0xf567c1, s * 0.348, 0.11, 0.049, 0.164, 0.335, 0.057, -s * 0.834);
      f.ball(0xffbc65, s * 0.492, 0.244, 0.078, 0.117, 0.132, 0.041);
      f.ball(0xbc40b1, s * 0.26, -0.218, 0, 0.165, 0.311, 0.07, -s * 2.226);
      f.bake(w);
      wings.push(w);
    }
  } else if (type === 3) {
    const rock = [0x734354, 0x415091, 0x5b345f][zone % 3];
    c.rock(rock, 0, 0.601, 0, 0.594, 0.614, 0.541);
    c.rock(0xff7343, 0, 0.655, 0.226, 0.46, 0.417, 0.337);
    eyes(c, 0.171, 0.584, 0.495, true);
    c.gem(gold, 0, 1.134, 0, 0.242, 0.321, 0.204);
    for (const s of sides) {
      c.rock(rock, s * 0.472, 0.425, 0.158, 0.215, 0.301, 0.23);
      c.rock(black, s * 0.244, 0.151, 0, 0.203, 0.176, 0.256);
      c.stem(cream, [s * 0.26, 0.932, 0], [s * 0.631, 1.224, 0], 0.152, 0.006);
    }
  } else if (type === 5) {
    // A walking seed cannon with a hollow barrel.
    c.ball(0x287f58, 0, 0.55, 0, 0.56, 0.59, 0.49);
    c.ball(0x99d430, 0, 0.55, 0.17, 0.45, 0.47, 0.38);
    eyes(c, 0.18, 0.59, 0.5, true);
    c.stem(colors[zone], [0, 0.91, 0], [0, 1.32, 0.16], 0.22, 0.36, 9);
    c.stem(gold, [0, 1.3, 0.16], [0, 1.39, 0.19], 0.39, 0.4, 9);
    c.stem(black, [0, 1.38, 0.19], [0, 1.4, 0.2], 0.29, 0.29, 9);
    for (const s of sides) {
      c.ball(0x2fa877, 0.49 * s, 0.68, 0, 0.16, 0.38, 0.18, -0.51 * s);
      c.gem(cream, 0.61 * s, 1.02, 0, 0.1, 0.24, 0.1, -0.32 * s);
      c.ball(black, 0.26 * s, 0.12, 0.11, 0.2, 0.14, 0.24);
    }
  } else if (type === 6) {
    // Spinning pearl shell.
    c.ball(0x33385e, 0, 0.5, 0, 0.5, 0.5, 0.5);
    c.ball(0x7c55ce, 0, 0.83, 0, 0.63, 0.41, 0.6);
    c.ring(gold, 0, 0.8, 0, 0.61, 0.044, Math.PI / 2);
    for (const s of sides) {
      c.ball(cyan, 0.19 * s, 0.53, 0.47, 0.086, 0.137, 0.04, s * 0.25);
      c.ball(0x7744ba, s * 0.32, 0.174, 0.127, 0.26, 0.19, 0.25);
    }
    const w = group(joint, 0, 0.94, 0),
      f = new Clay(9);
    for (let i = 0; i < 7; i++) {
      const a = (i * 2 * Math.PI) / 7;
      f.gem(i % 2 ? cream : cyan, 0.51 * Math.sin(a), 0.12, 0.51 * Math.cos(a), 0.14, 0.26, 0.14, 0, 0.61, a);
    }
    f.ball(cream, 0, 0.27, 0, 0.22);
    f.bake(w);
    wings.push(w);
  } else if (type === 7) {
    lift = 0.3;
    c.ball(colors[zone], 0, 0.6, 0, 0.47, 0.53, 0.43);
    c.ball(black, 0, 0.6, 0.24, 0.43, 0.32, 0.21);
    c.gem(gold, 0, 0.99, 0.29, 0.11, 0.22, 0.1);
    for (const s of sides) {
      c.ball(0xfff697, s * 0.16, 0.61, 0.44, 0.072, 0.125, 0.036, s * 0.3);
      c.gem(colors[zone], s * 0.31, 1.02, 0, 0.23, 0.39, 0.16, -s * 0.4);
      c.gem(cream, s * 0.32, 1.06, 0.09, 0.112, 0.22, 0.1, -s * 0.4);
      const w = group(joint, 0.29 * s, 0.37, 0),
        f = new Clay(9);
      f.ball(cyan, 0.25 * s, 0.08, -0.04, 0.16, 0.46, 0.12, -1.11 * s);
      f.ball(cream, 0.36 * s, 0.19, 0, 0.13, 0.31, 0.09, -0.95 * s);
      f.bake(w);
      wings.push(w);
    }
  } else {
    const base = [
      0x9d4b29, 0x3169bf, 0x622b93, 0x92442d, 0xdc4748, 0xfe9325, 0xf47838, 0xf87daf, 0x4953a9, 0x158987,
    ][zone];
    const edge = [
      0x38ab53,
      cyan,
      0xff72af,
      0xffaf29,
      0xff945b,
      0xee3e1d,
      0x36bc79,
      0x76e7e0,
      0xffdc42,
      0x6effde,
    ][zone];
    c.ball(base, 0, 0.596, -0.061, 0.621, 0.674, 0.582);
    c.ball(cream, 0, 0.552, 0.215, 0.481, 0.481, 0.431);
    c.ball(base, 0, 1.19, 0, 0.763, 0.707, 0.674);
    for (const s of sides) {
      c.ball(black, s * 0.426, 0.209, 0.129, 0.26, 0.214, 0.316);
      c.ball(edge, s * 0.529, 1.117, 0.269, 0.261, 0.48, 0.277, -s * 0.514);
      if (zone === 1) {
        c.ball(0x213476, s * 0.261, 1.093, 0.558, 0.272, 0.261, 0.151);
        c.ball(cyan, s * 0.266, 1.354, 0.571, 0.352, 0.129, 0.158, s * 0.364);
      } else if (zone === 2) {
        c.ball(0xffbd95, s * 0.278, 1.146, 0.54, 0.412, 0.42, 0.149);
        c.ball(0x322158, s * 0.278, 1.146, 0.605, 0.361, 0.331, 0.137);
        c.ring(gold, s * 0.278, 1.14, 0.711, 0.307, 0.034);
        for (let i = 0; i < 3; i++)
          c.ball(
            i === 1 ? edge : 0x8948ce,
            s * (0.138 + i * 0.138),
            0.61 + i * 0.033,
            0.524,
            0.134,
            0.242,
            0.15,
            s * 0.244,
          );
      } else c.ball(cream, s * 0.261, 1.093, 0.558, 0.341, 0.333, 0.177);
      c.ball(zone === 1 ? cyan : gold, s * 0.256, 1.16, 0.718, 0.143, 0.16, 0.084);
      c.ball(black, s * 0.256, 1.16, 0.793, 0.066, 0.124, 0.033);
      if (zone !== 2) c.ball(black, s * 0.271, 1.289, 0.771, 0.223, 0.057, 0.026, 0.345 * s);
      else c.ball(cream, s * 0.256 - 0.012, 1.216, 0.834, 0.048);
      if (zone === 3 || zone === 4) {
        // Articulated pincers, with a raised segmented stinger for the scorpion.
        const w = group(joint, 0.53 * s, 0.65, 0),
          f = new Clay(12);
        f.stem(base, [0, 0, 0], [0.67 * s, 0.18, 0.3], 0.14, 0.21);
        f.ball(edge, 0.74 * s, 0.32, 0.35, 0.39, 0.43, 0.32);
        for (const side of sides)
          f.gem(edge, (0.74 + side * 0.24) * s, 0.69, 0.38, 0.19, 0.47, 0.19, -s * side * 0.29);
        f.bake(w);
        wings.push(w);
        for (let i = 0; i < 3; i++)
          c.stem(base, [0.41 * s, 0.49, 0], [s * (0.89 + i * 0.15), 0.09, 0.38 - i * 0.34], 0.136, 0.045);
        if (zone === 4) {
          c.stem(base, [s * 0.34, 1.54, 0], [s * 0.67, 1.94, 0], 0.08);
          c.ball(cream, s * 0.67, 1.94, 0, 0.191);
          c.ball(black, s * 0.67, 1.98, 0.14, 0.088);
        } else if (s === 1) {
          for (let i = 0; i < 7; i++)
            c.ball(i % 2 ? edge : base, 0.87 + i * 0.07, 0.32 + i * 0.31, -Math.sin(i * 0.49) * 0.61, 0.227);
          c.gem(gold, 1.21, 2.3, 0, 0.22, 0.47, 0.21, 0.74);
        }
      } else if (zone >= 5 && zone <= 7) {
        if (zone === 5)
          for (let j = 0; j < 6; j++) {
            const a = 0.14 + j * 0.52;
            c.gem(
              j % 2 ? edge : gold,
              s * Math.sin(a) * 0.79,
              1.22 + Math.cos(a) * 0.79,
              -0.04,
              0.32,
              0.54,
              0.34,
              -s * a,
            );
          }
        else if (zone === 6) {
          c.gem(base, 0.48 * s, 1.79, 0, 0.31, 0.66, 0.2, -0.47 * s);
          c.gem(black, 0.49 * s, 1.83, 0.114, 0.19, 0.38, 0.14, -0.47 * s);
          for (let i = 0; i < 3; i++) {
            const x = (0.7 + i * 0.28) * s,
              y = 1.23 - i * 0.25;
            c.ball(base, x, y, -0.49, 0.27, 0.73, 0.26, -s * (0.31 + i * 0.32));
            c.ball(
              cream,
              x + s * (0.16 + i * 0.17),
              y + 0.5 - i * 0.106,
              -0.47,
              0.21,
              0.35,
              0.21,
              -s * (0.31 + i * 0.32),
            );
          }
        } else {
          c.ball(cream, s * 0.51, 2.06, 0, 0.263, 0.79, 0.19, -s * 0.25);
          c.ball(base, s * 0.51, 2.06, 0.129, 0.16, 0.59, 0.13, -s * 0.25);
          c.ball(edge, s * 0.23, 0.641, 0.61, 0.286, 0.165, 0.1, -s * 0.38);
        }
        c.ball(cream, s * 0.16, 0.934, 0.71, 0.219, 0.141, 0.133);
        c.ball(base, s * 0.64, 0.547, 0.18, 0.196, 0.38, 0.25, s * 0.34);
      } else if (zone === 0) {
        c.ball(0x763726, s * 0.304, 0.719, 0.069, 0.463, 0.543, 0.332);
        for (let i = 0; i < 4; i++)
          c.ball(
            i % 2 ? edge : 0x88ca39,
            s * (0.526 + i * 0.056),
            0.442 + 0.214 * i,
            0.208,
            0.151,
            0.24,
            0.11,
            -s * 0.714,
          );
        c.tube(
          0xffae35,
          [
            [s * 0.376, 1.568, 0],
            [s * 0.591, 1.856, 0],
            [s * 0.995, 2.012, 0],
            [s * 1.096, 2.429, -0.127],
          ],
          0.092,
        );
        c.tube(
          gold,
          [
            [s * 0.73, 1.905, 0],
            [s * 0.738, 2.176, 0],
            [s * 0.602, 2.339, 0.038],
          ],
          0.068,
        );
        c.ball(edge, s * 0.882, 1.54, 0, 0.354, 0.148, 0.069, s * 0.425);
        c.ball(0xffac6e, s * 0.174, 0.922, 0.653, 0.258, 0.16, 0.153);
      } else {
        const w = group(joint, s * 0.508, 1, -0.217),
          f = new Clay(14);
        if (zone === 1 || zone === 9) {
          f.profile(zone === 9 ? base : 0x388ee6, [
            [-0.311, 0.02, 0.022, s * 0.213],
            [-0.025, 0.578, 0.078, s * 0.633],
            [0.416, 0.698, 0.082, s * 0.881],
            [0.748, 0.302, 0.07, s * 0.928],
            [0.976, 0, 0, s * 0.858],
          ]);
          for (let i = 0; i < 3; i++) {
            const end = [s * (0.741 + 0.443 * i), -0.264 + 0.263 * i, 0];
            f.stem(0x2c4da8, [s * 0.865, 0.942, 0], end, 0.044, 0.027);
            f.gem(cyan, end[0], end[1], 0, 0.068, 0.161, 0.051, -s * 0.425);
          }
          f.tube(
            cyan,
            [
              [0, 0, 0],
              [s * 0.31, 0.671, 0],
              [s * 0.84, 0.994, 0],
              [s * 1.528, 0.396, 0],
            ],
            0.061,
          );
        } else
          for (let i = 0; i < 4; i++) {
            f.ball(
              i % 2 ? edge : base,
              s * (0.46 - i * 0.067),
              0.17 - i * 0.188,
              0,
              0.627 - i * 0.066,
              0.168,
              0.116,
              s * (0.39 - i * 0.19),
            );
          }
        f.bake(w);
        wings.push(w);
        if (zone === 1) {
          c.gem(0x88edff, s * 0.547, 1.779, -0.062, 0.211, 0.564, 0.172, -s * 0.449);
          c.gem(cream, s * 0.276, 0.796, 0.986, 0.086, 0.166, 0.073);
          c.ball(0x224687, s * 0.164, 1.028, 1.048, 0.076, 0.041, 0.053);
          c.gem(edge, s * 0.667, 1.323, -0.092, 0.342, 0.529, 0.169, -s * 1.072);
        } else {
          if (zone === 9)
            for (let i = 0; i < 3; i++)
              c.gem(
                i % 2 ? edge : gold,
                s * (0.77 + i * 0.17),
                1.91 - i * 0.16,
                0,
                0.13,
                0.48,
                0.142,
                -s * 0.85,
              );
          c.ball(zone === 2 ? 0x9943cb : base, s * 0.47, 1.633, 0, 0.264, 0.489, 0.201, -s * 0.542);
          c.gem(gold, s * 0.531, 1.747, 0.184, 0.106, 0.208, 0.058, -s * 0.542);
        }
      }
    }
    if (!zone || (zone >= 3 && zone <= 7)) c.ball(black, 0, 0.976, 0.798, 0.147, 0.099, 0.072);
    else if (zone === 1) {
      c.ball(0x132958, 0, 0.794, 0.803, 0.4, 0.148, 0.298);
      c.ball(0x74e9ff, 0, 0.926, 0.813, 0.444, 0.186, 0.343);
      c.tube(
        0x2968bc,
        [
          [0, 0.426, 0],
          [0.643, 0.313, -0.717],
          [1.211, 0.362, -0.898],
          [1.538, 0.644, -0.925],
        ],
        0.187,
      );
      c.gem(cyan, 1.583, 0.821, -0.923, 0.271, 0.441, 0.188, -0.46);
      for (let i = 0; i < 4; i++)
        c.gem(cyan, 0, 1.997 - 0.138 * i, -0.116 - 0.249 * i, 0.135, 0.227, 0.163, 0, -0.43);
    } else {
      c.gem(gold, 0, 0.937, 0.748, 0.174, 0.196, 0.218);
      c.gem(0xffeb76, 0, 2.146, 0.051, 0.174, 0.325, 0.109);
      for (const s of sides) c.gem(edge, s * 0.216, 2.02, 0.051, 0.103, 0.236, 0.072, -0.56 * s);
    }
    c.ring(gold, 0, 1.684, 0.063, 0.531, 0.071, Math.PI / 2);
    c.gem(gold, 0, 1.681, 0.542, 0.216, 0.312, 0.166);
    c.gem(edge, 0, 1.681, 0.682, 0.125, 0.196, 0.072);
    c.gem(edge, 0, 0.444, 0.653, 0.136, 0.161, 0.062);
  }
  if (elite) {
    c.stem(gold, [0, 1.208, 0], [0, 1.412, 0], 0.32, 0.381, 8);
    for (let i = 0; i < 6; i++)
      c.gem(gold, 0.32 * Math.sin(i * 1.047), 1.448, 0.32 * Math.cos(i * 1.047), 0.124, 0.234, 0.129);
  }
  c.bake(joint);
  joint.rotation.x = -0.32;
  joint.scale.setScalar(type === 4 ? 1.292 : elite ? 1.43 : 0.945);
  return {
    root,
    pose(t, e, still=false) {
      const flight = wings.length>0 && type!==6;
      const pace = t*(type===4 ? 4.4 : 5.7+type*.29);
      const step = Math.sin(pace);
      const wind = Math.min(1,Math.max(0,(.86-e.wind)*5));
      const brace = e.wind>0 ? wind*wind*(3-2*wind) : 0;
      const dash = still ? 0 : Math.max(0,Math.min(1,e.dash/.531));
      const launch = Math.sin(Math.PI*dash);
      joint.position.y = lift+(flight?.118*step:.139*step*step)*(1-brace)+.122*launch;
      joint.rotation.z = (.072*step+.025*Math.sin(2*pace))*(1-brace);
      const rest = type===4?-.483:-.32;
      joint.rotation.x = rest-(rest+.014)*(brace+dash**6)-.23*launch;
      joint.scale.y = joint.scale.x*(1+Math.sin(t*6.41)*.035-e.flash*1.07-.18*(brace+dash**6)+.09*launch);
      wings.forEach((g, i) => {
        if (type !== 6) g.rotation.y = (i?1:-1)*.155*Math.sin(t*(type===4?5:16)-1.1);
        if (type === 6) g.rotation.y = t * 3;
        else
          g.rotation.z =
            (i ? 1 : -1) *
            Math.sin(t * (type === 4 ? 5 : 16)) *
            (type === 4 && (zone === 3 || zone === 4) ? 0.22 : 0.71);
      });
    },
  };
}
