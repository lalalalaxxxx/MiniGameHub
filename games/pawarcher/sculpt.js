import * as T from './three.js';

const shapes = new Map();
function cached(key, make) {
  if (!shapes.has(key)) shapes.set(key, make());
  return shapes.get(key);
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent?.add(g);
  g.position.set(x, y, z);
  return g;
}

const paint = new T.MeshPhongMaterial({ vertexColors: true, shininess: 12, specular: 0x161311 });
const v = new T.Vector3(),
  n = new T.Vector3(),
  c = new T.Color(),
  up = new T.Vector3(0, 1, 0);
const mat = new T.Matrix4(),
  normals = new T.Matrix3(),
  rot = new T.Quaternion(),
  angles = new T.Euler();

// Bake each rigid part into one indexed mesh, including its local color gradient.
// Only joints that can move independently need their own draw call.
export class Clay {
  constructor(detail = 14) {
    this.detail = detail;
    this.p = [];
    this.n = [];
    this.c = [];
    this.idx = [];
  }
  add(geo, color, x, y, z, w = 1, h = 1, d = 1, rz = 0, rx = 0, ry = 0) {
    if (rz?.isQuaternion) rot.copy(rz);
    else rot.setFromEuler(angles.set(rx, ry, rz));
    mat.compose(v.set(x, y, z), rot, n.set(w, h, d));
    normals.getNormalMatrix(mat);
    const { position, normal } = geo.attributes,
      offset = this.p.length / 3;
    c.set(color);
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(mat);
      n.fromBufferAttribute(normal, i).applyMatrix3(normals).normalize();
      const light = 0.86 + 0.14 * n.y;
      this.p.push(v.x, v.y, v.z);
      this.n.push(n.x, n.y, n.z);
      this.c.push(c.r * light, c.g * light, c.b * light);
    }
    if (geo.index) for (const i of geo.index.array) this.idx.push(i + offset);
    else for (let i = 0; i < position.count; i++) this.idx.push(i + offset);
  }
  ball(color, x, y, z, w, h = w, d = w, rz = 0, rx = 0, ry = 0) {
    const k = this.detail;
    this.add(
      cached('b' + k, () => new T.SphereGeometry(1, k, Math.max(5, Math.round(k * 0.68)))),
      color,
      x,
      y,
      z,
      w,
      h,
      d,
      rz,
      rx,
      ry,
    );
  }
  rock(color, x, y, z, w, h = w, d = w, rz = 0, rx = 0, ry = 0) {
    this.add(
      cached('r', () => new T.DodecahedronGeometry(1)),
      color,
      x,
      y,
      z,
      w,
      h,
      d,
      rz,
      rx,
      ry,
    );
  }
  gem(color, x, y, z, w, h = w, d = w, rz = 0, rx = 0, ry = 0) {
    this.add(
      cached('gem', () => new T.OctahedronGeometry(1)),
      color,
      x,
      y,
      z,
      w,
      h,
      d,
      rz,
      rx,
      ry,
    );
  }
  brick(color, x, y, z, w, h, d, ry = 0, rz = 0) {
    this.add(
      cached('box', () => new T.BoxGeometry()),
      color,
      x,
      y,
      z,
      w,
      h,
      d,
      rz,
      0,
      ry,
    );
  }
  ring(color, x, y, z, r, t, rx = 0, ry = 0, rz = 0) {
    this.add(
      new T.TorusGeometry(r, t, 7, Math.max(16, this.detail * 2)),
      color,
      x,
      y,
      z,
      1,
      1,
      1,
      rz,
      rx,
      ry,
    );
  }
  stem(color, a, b, r, end = r, sides = 12) {
    const dir = new T.Vector3().fromArray(b).sub(v.fromArray(a)),
      length = dir.length();
    const q = new T.Quaternion().setFromUnitVectors(up, dir.normalize());
    const g = cached('c' + sides + '/' + end / r, () => new T.CylinderGeometry(end / r, 1, 1, sides));
    this.add(g, color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, length, r, q);
  }
  tube(color, points, r, sides = 8) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    this.add(new T.TubeGeometry(path, Math.max(8, points.length * 4), r, sides, false), color, 0, 0, 0);
  }
  // A smooth custom surface of revolution. Rows specify height, radius and centre.
  profile(color, rows, x = 0, y = 0, z = 0, rz = 0, rx = 0, ry = 0) {
    const p = [],
      idx = [],
      k = this.detail;
    for (const [height, r, d = r, cx = 0, cz = 0] of rows) {
      const base = p.length / 3;
      for (let i = 0; i < k; i++) {
        const a = (i * Math.PI * 2) / k;
        p.push(cx + r * Math.sin(a), height, cz + d * Math.cos(a));
        if (base) {
          const j = base + i,
            l = base + ((i + 1) % k);
          idx.push(j - k, l - k, l, l, j, j - k);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.add(g, color, x, y, z, 1, 1, 1, rz, rx, ry);
  }
  bake(parent, material = paint) {
    const g = new T.BufferGeometry();
    for (const [name, a] of [
      ['position', this.p],
      ['normal', this.n],
      ['color', this.c],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(a, 3));
    g.setIndex(this.idx);
    const m = new T.Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    parent?.add(m);
    return m;
  }
}

export function dispose(root) {
  const geometries = new Set();
  root.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry);
  });
  geometries.forEach((g) => g.dispose());
  root.removeFromParent();
}
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
