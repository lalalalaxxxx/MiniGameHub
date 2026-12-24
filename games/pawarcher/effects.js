import * as T from './three.js';
import { Clay, group } from './sculpt.js';

const { sin, cos, PI } = Math;
const forward = new T.Vector3(0, 0, 1),
  up = new T.Vector3(0, 1, 0);
const axis = new T.Vector3(),
  position = new T.Vector3(),
  scale = new T.Vector3();
const matrix = new T.Matrix4(),
  rotation = new T.Quaternion(),
  color = new T.Color();
const white = 0xfffce2,
  coral = 0xff224a,
  mint = 0x20ffe3,
  amber = 0xffaf19;
const spell = (s) =>
  s.skills.fire && s.skills.ice
    ? 0xba67ff
    : s.skills.poison
      ? 0x8ee631
      : s.skills.fire
        ? 0xff6325
        : s.skills.ice
          ? 0x23dbff
          : amber;

// Local +Z follows the velocity. The origin is the tip used by hit detection.
function arrow() {
  const c = new Clay(8);
  c.stem(0x74321c, [0, 0, -0.755], [0, 0, -0.162], 0.042, 0.038, 8);
  c.stem(0xffd55b, [0, 0, -0.499], [0, 0, -0.177], 0.044);
  c.stem(0x672149, [0, 0, -0.255], [0, 0, 0], 0.131, 0.003, 4);
  c.stem(0xfff5af, [0, 0, -0.221], [0, 0, 0.002], 0.128, 0.002, 4);
  for (const sign of [-1, 1]) {
    c.ball(0x11606a, 0.06 * sign, 0, -0.65, 0.047, 0.038, 0.154, 0, 0, -sign * 0.37);
    c.ball(0x2fffd3, 0.06 * sign, 0.025, -0.629, 0.036, 0.023, 0.115, 0, 0, -sign * 0.37);
  }
  return c.bake().geometry;
}
function star() {
  const s = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (PI * i) / 5,
      r = i % 2 ? 0.49 : 1;
    s[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r);
  }
  s.closePath();
  return new T.ExtrudeGeometry(s, { depth: 0.19, bevelThickness: 0.09, bevelSize: 0.069, bevelSegments: 2 })
    .translate(0, 0, -0.095)
    .rotateX(-PI / 2);
}
function flat(geo) {
  return geo.rotateX(-PI / 2);
}
function soft(opacity) {
  return new T.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false, side: T.DoubleSide });
}

// Reuse a fixed set of instance buffers across all rooms and both cameras.
export class Effects {
  constructor(scene) {
    this.root = group(scene);
    this.batches = [];
    const bright = new T.MeshBasicMaterial();
    const lit = new T.MeshPhongMaterial({ shininess: 45 });
    const add = (geo, n, mat = bright, order = 0) => {
      const m = new T.InstancedMesh(geo, mat, n);
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      m.frustumCulled = false;
      m.count = 0;
      m.renderOrder = order;
      this.root.add(m);
      this.batches.push(m);
      return m;
    };
    const orb = new T.SphereGeometry(1, 14, 9);
    const rod = new T.CylinderGeometry(1, 1, 1, 7).rotateX(PI / 2);
    const ribbon = new T.CylinderGeometry(1, 0.025, 1, 9).rotateX(PI / 2);
    this.shaft = add(arrow(), 64, new T.MeshPhongMaterial({ vertexColors: true, shininess: 30 }));
    this.orb = add(orb, 192);
    this.glass = add(orb, 96, soft(0.224), 3);
    this.shell = add(orb, 1, soft(0.112), 2);
    this.trail = add(ribbon, 128, soft(0.52), 2);
    this.sparks = add(new T.OctahedronGeometry(1), 420);
    this.line = add(rod, 240);
    this.glow = add(rod, 100, soft(0.32), 1);
    this.stars = add(star(), 12, lit);
    this.shadow = add(flat(new T.CircleGeometry(1, 18)), 118, soft(0.255));
    this.zone = add(flat(new T.CircleGeometry(1, 48)), 32, soft(0.3), 1);
    this.lane = add(new T.BoxGeometry(), 16, soft(0.36), 1);
    this.ring = add(flat(new T.TorusGeometry(1, 0.034, 6, 48)), 64);
    this.burst = add(flat(new T.TorusGeometry(1, 0.029, 5, 36)), 64, soft(0.71), 2);
    this.halo = add(new T.TorusGeometry(1, 0.1, 6, 22), 28);
    this.reset();
  }
  reset() {
    this.root.visible = false;
    this.bursts = [];
  }
  place(mesh, x, y, z, w, h, d, tint, dir = null) {
    if (mesh.count === mesh.instanceMatrix.count) return;
    if (!dir) rotation.identity();
    else if (typeof dir === 'number') rotation.setFromAxisAngle(up, dir);
    else rotation.setFromUnitVectors(forward, dir);
    matrix.compose(position.set(x, y, z), rotation, scale.set(w, h, d));
    mesh.setMatrixAt(mesh.count, matrix);
    mesh.setColorAt(mesh.count++, color.set(tint));
  }
  segment(mesh, x, y, z, tx, ty, tz, r, tint) {
    axis.set(tx - x, ty - y, tz - z);
    const length = axis.length();
    if (length < 0.0001) return;
    this.place(mesh, (x + tx) / 2, (y + ty) / 2, (z + tz) / 2, r, r, length, tint, axis.normalize());
  }
  disk(mesh, x, y, z, r, tint) {
    this.place(mesh, x, y, z, r, r, r, tint);
  }
  event(type, o, n) {
    const life = {
      shoot: 0.132,
      petShot: 0.144,
      spark: 0.15,
      impact: 0.205,
      pop: 0.432,
      hurt: 0.27,
      shield: 0.317,
      arc: 0.19,
      boom: 0.39,
      pulse: 0.45,
      comet: 0.38,
      heal: 0.54,
    }[type];
    if (!life) return;
    const point = o.y == null ? Paw.center(o) : o;
    this.bursts.push({ type, x: point.x, y: type === 'boom' ? 0.08 : point.y, z: point.z, n, age: 0, life });
  }
  projectile(b, s) {
    const { x, z } = b,
      y = b.y ?? 0.72;
    const speed = Math.hypot(b.dx, b.dz),
      ux = b.dx / speed,
      uz = b.dz / speed;
    const slope = b.travel < b.range ? (b.endY - b.startY) / b.range : 0;
    const tint = b.kind === 2 ? coral : b.kind === 1 ? mint : spell(s);
    const tail = Math.min(b.travel ?? 1.2, b.kind ? 0.71 : 1.46);
    const radius = b.kind ? b.r : 0.071;
    if (!b.kind && tail > 0.9) {
      // Ember and ice motes stay behind the moving fletching.
      for (let i = 0; i < 3; i++) {
        const lag = 0.85 + 0.234 * i;
        if (lag > tail) break;
        const drift = sin(s.t * 18 + i * 2.4) * 0.052;
        const w = 0.068 - i * 0.012;
        this.place(
          this.sparks,
          x - ux * lag + uz * drift,
          y - slope * lag,
          z - uz * lag - ux * drift,
          w,
          w,
          w,
          i === 1 ? white : tint,
          b.a,
        );
      }
    }
    if (tail > 0.01) {
      this.segment(
        this.trail,
        x - ux * tail,
        Math.max(0.14, y - slope * tail),
        z - uz * tail,
        x,
        y,
        z,
        radius,
        tint,
      );
    }
    if (!b.kind) {
      const size = Math.min(1, 0.816 + (b.travel ?? 1) * 0.4);
      this.place(this.shaft, x, y, z, 1.22, 1.22, size, 0xffffff, axis.set(ux, slope, uz).normalize());
      this.disk(this.glass, x, y, z, 0.115, tint);
      this.disk(this.orb, x, y, z, 0.042, white);
      this.place(this.shadow, x - ux * 0.28, 0.048, z - uz * 0.28, 0.059, 1, 0.344, 0x56262a, b.a);
    } else {
      this.disk(this.glass, x, y, z, radius * 1.55, tint);
      this.disk(this.orb, x, y, z, radius * 1.08, b.kind === 2 ? 0xad184a : 0x10797e);
      this.disk(this.orb, x, y + radius * 0.188, z + radius * 0.132, radius, tint);
      this.disk(this.orb, x - radius * 0.16, y + radius * 0.75, z + radius * 0.47, radius * 0.492, white);
      this.disk(this.shadow, x, 0.05, z, radius, 0x582137);
    }
  }
  warn(s) {
    for (const w of s.warnings) {
      const f = 1 - w.life / w.span;
      this.disk(this.zone, w.x, 0.037, w.z, w.r, 0xfa1140);
      this.disk(this.zone, w.x, 0.047, w.z, w.r * f, 0xff1020);
      this.disk(this.ring, w.x, 0.059, w.z, w.r, 0xed1838);
      this.disk(this.ring, w.x, 0.061, w.z, w.r * f, white);
    }
    for (const e of s.enemies) {
      if (e.wind <= 0) continue;
      const ux = sin(e.a),
        uz = cos(e.a),
        len = Paw.chargeRange(s, e);
      this.place(
        this.lane,
        e.x + (ux * len) / 2,
        0.045,
        e.z + (uz * len) / 2,
        e.r * 2,
        0.015,
        len,
        0xea1231,
        e.a,
      );
      for (let l = 0.14; l < len; l += 0.421) {
        this.place(
          this.line,
          e.x + ux * l,
          0.065,
          e.z + uz * l,
          0.034,
          0.034,
          0.243,
          white,
          axis.set(ux, 0, uz),
        );
      }
    }
  }
  field(s, rest) {
    const { p, t } = s;
    this.disk(this.ring, p.x, 0.058, p.z, 0.791, white);
    if (p.shield || p.inv > 0) {
      const r = 1.028 + 0.031 * sin(t * 8);
      this.disk(this.shell, p.x, 0.965, p.z, r, p.shield ? 0x67ffed : 0xe2ffff);
      this.disk(this.burst, p.x, 0.56 + 0.27 * sin(t * 5), p.z, r * 0.909, p.shield ? mint : white);
    }
    if (s.skills.charge && p.energy > 0)
      for (let i = 0; i < 12 * p.energy; i++) {
        const a = (i * PI) / 6;
        this.disk(
          this.orb,
          p.x + 0.865 * sin(a),
          0.09,
          p.z + 0.865 * cos(a),
          0.062,
          p.energy >= 1 ? 0xffed4b : mint,
        );
      }
    for (const e of s.enemies) {
      if (e.layers) this.disk(this.burst, e.x, 0.23, e.z, e.r * 1.21, 0x6cfa14);
      for (let i = 0; i < (e.marks || 0); i++) {
        const a = t * 3 + i * PI;
        this.place(
          this.sparks,
          e.x + sin(a) * e.r,
          Paw.center(e).y + 0.35,
          e.z + cos(a) * e.r,
          0.083,
          0.177,
          0.083,
          0xffce17,
        );
      }
    }
    if (s.skills.orbit)
      for (const sign of [-1, 1]) {
        const { x, y, z } = Paw.orbit(s, sign);
        this.place(this.stars, x, y, z, 0.31, 0.32, 0.31, 0xffbc1a, t * 4);
        this.disk(this.orb, x, y + 0.076, z, 0.077, white);
        this.disk(this.shadow, x, 0.04, z, 0.222, 0x532616);
      }
    const target = !p.walk && Paw.nearest(s, p);
    if (target) {
      const end = Paw.center(target);
      const d = Math.hypot(end.x - rest.x, end.z - rest.z);
      for (let l = 0.32 - ((t * 1.62) % 0.32); l < d - target.r; l += 0.32) {
        const f = l / d;
        this.disk(
          this.orb,
          rest.x + (end.x - rest.x) * f,
          rest.y + (end.y - rest.y) * f,
          rest.z + (end.z - rest.z) * f,
          0.036,
          0xfffce2,
        );
      }
      this.disk(this.ring, end.x, 0.041, end.z, target.r * 1.24, 0xff5223);
    }
  }
  drawBurst(f, s) {
    const { type, x, y, z, n } = f,
      q = f.age / f.life;
    if (type === 'pulse' || type === 'comet' || type === 'heal') {
      const tint = type === 'heal' ? 0x7efa65 : type === 'pulse' ? 0x40f6ff : 0xffc343;
      const reach = n || 1.1;
      this.disk(this.burst, x, 0.09, z, reach * (0.18 + 0.82 * q), tint);
      if (type === 'comet') {
        this.segment(this.glow, x, y, z, x + 0.64, y + 4.2, z - 1, 0.24 * (1 - q), tint);
        this.place(this.stars, x, y, z, 0.54 * (1 - q), 0.49 * (1 - q), 0.54 * (1 - q), tint, q * 5);
      }
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6 + q * 0.47,
          d = reach * (0.14 + q * 0.68);
        this.place(
          this.sparks,
          x + sin(a) * d,
          y + q * 0.84,
          z + cos(a) * d,
          0.08,
          0.23 * (1 - q),
          0.08,
          tint,
          a,
        );
      }
      return;
    }
    if (type === 'arc') {
      let px = x,
        py = y,
        pz = z;
      for (let i = 1; i <= 8; i++) {
        const a = i / 8,
          offset = i === 8 ? 0 : 0.135 * (i % 2 ? 1 : -1);
        const tx = x + (n.x - x) * a + offset,
          ty = y + (n.y - y) * a + sin(a * PI) * 0.276 + offset,
          tz = z + (n.z - z) * a;
        this.segment(this.glow, px, py, pz, tx, ty, tz, 0.116, 0x108fff);
        this.segment(this.line, px, py, pz, tx, ty, tz, 0.041 * (1 - q), 0xf1ffff);
        px = tx;
        py = ty;
        pz = tz;
      }
      return;
    }
    const release = ['shoot', 'petShot', 'spark'].includes(type);
    const danger = type === 'hurt' || type === 'boom' || (type === 'impact' && n === 2);
    const tint = danger
      ? coral
      : type === 'shield' || type === 'petShot' || (type === 'impact' && n === 1)
        ? mint
        : spell(s);
    const extent = release ? 0.4 : type === 'impact' ? 0.6 : 1.295;
    if (type === 'shoot') {
      this.place(
        this.halo,
        x,
        y,
        z,
        0.243 + q * 0.197,
        0.243 + q * 0.197,
        0.11,
        white,
        axis.set(sin(n), 0, cos(n)),
      );
    } else if (!release && type !== 'impact') {
      this.disk(this.burst, x, 0.078, z, extent * (0.19 + q * 0.81), danger ? coral : white);
    }
    this.disk(this.glass, x, y, z, (1 - q) * extent * 0.656, tint);
    const count = release ? 6 : 11;
    for (let i = 0; i < count; i++) {
      const a = (2 * PI * i) / count;
      const reach = extent * (0.09 + q * (i % 2 ? 0.904 : 0.796));
      const h = y + q * (0.309 + (i % 3) * 0.29) - (release ? 0.27 : 0.684) * q * q;
      const size = (1 - q) * (release ? 0.072 : 0.111);
      this.place(
        this.sparks,
        x + reach * sin(a),
        Math.max(0.06, h),
        z + reach * cos(a),
        size,
        size * 1.4,
        size * 1.6,
        i % 3 ? tint : white,
        a,
      );
    }
  }
  draw(s, rest, dt) {
    this.root.visible = true;
    for (const batch of this.batches) batch.count = 0;
    this.warn(s);
    this.field(s, rest);
    for (const b of s.shots) this.projectile(b, s);
    for (const f of this.bursts) {
      this.drawBurst(f, s);
      f.age += dt;
    }
    this.bursts = this.bursts.filter((f) => f.age < f.life);
    for (const m of this.batches) {
      m.visible = m.count > 0;
      if (!m.visible) continue;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
    }
  }
}
