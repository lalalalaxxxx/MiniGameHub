import * as T from '../pawarcher/three.js';
export { T };
export const dark = 0x1b283c,
  alloy = 0x40516a,
  steel = 0x8b9fae,
  white = 0xe2eee9,
  yellow = 0xffad22,
  orange = 0xff5b21,
  cyan = 0x43faff;
export const group = (parent, x = 0, y = 0, z = 0) => {
  const o = new T.Group();
  parent?.add(o);
  o.position.set(x, y, z);
  return o;
};
const geometry = new Map(),
  materials = new Map();
const shade = new T.MeshPhongMaterial({ vertexColors: true, shininess: 23, specular: 0x222a38 });
const neon = new T.MeshBasicMaterial({ vertexColors: true });
function cached(key, fn) {
  if (!geometry.has(key)) geometry.set(key, fn());
  return geometry.get(key);
}
// The outer rings of each face share a bevel. Interior surfaces stay flat.
function bevel(w, h, d, r) {
  const key = [w, h, d, r].join();
  return cached(key, () => {
    const g = new T.BoxGeometry(w, h, d, 5, 5, 5),
      p = g.attributes.position,
      n = g.attributes.normal;
    const v = new T.Vector3(),
      u = new T.Vector3(),
      half = new T.Vector3(w, h, d).multiplyScalar(0.5);
    r = Math.min(r, half.x * 0.84, half.y * 0.84, half.z * 0.84);
    const hi = half.clone().addScalar(-r), lo = hi.clone().negate();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      // Preserve the planar centre. Additional edge rings sample the
      // quarter circle between the plane and the diagonal corner.
      for (const a of ['x', 'y', 'z']) {
        const ratio = Math.abs(v[a]) / half[a];
        v[a] = Math.sign(v[a]) * (hi[a] + (ratio > .9 ? r : ratio > .4 ? .4142*r : 0));
      }
      u.copy(v).clamp(lo, hi);
      v.sub(u).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
      u.addScaledVector(v, r);
      p.setXYZ(i, u.x, u.y, u.z);
    }
    return g;
  });
}
function mesh(o, g, x, y, z, c, lit = false) {
  const k = c + ':' + lit;
  if (!materials.has(k))
    materials.set(
      k,
      lit ? new T.MeshBasicMaterial({ color: c }) : new T.MeshPhongMaterial({ color: c, shininess: 22 }),
    );
  const m = new T.Mesh(g, materials.get(k));
  m.position.set(x, y, z);
  o.add(m);
  return m;
}
export function box(o, x, y, z, w, h, d, c, r = 0, lit = false) {
  const m = mesh(o, r ? bevel(w, h, d, r) : cached('box', () => new T.BoxGeometry()), x, y, z, c, lit);
  if (!r) m.scale.set(w, h, d);
  return m;
}
export function tube(o, x, y, z, r, h, c, axis = 'y', sides = 20, lit = false) {
  const m = mesh(
    o,
    cached('c' + sides, () => new T.CylinderGeometry(1, 1, 1, sides)),
    x,
    y,
    z,
    c,
    lit,
  );
  m.scale.set(r, h, r);
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  return m;
}
export function ball(o, x, y, z, r, c, lit = false) {
  const m = mesh(
    o,
    cached('orb', () => new T.IcosahedronGeometry(1, 1)),
    x,
    y,
    z,
    c,
    lit,
  );
  m.scale.setScalar(r);
  return m;
}
// Batch static panels into two draw calls per moving part.
export function bake(o, casts = true) {
  o.updateMatrixWorld(true);
  for (const lit of [false, true]) {
    const list = o.children.filter(
      (m) => m.isMesh && !!m.material.isMeshBasicMaterial === lit && !m.material.map,
    );
    if (!list.length) continue;
    let size = 0;
    for (const m of list) size += m.geometry.attributes.position.count;
    const pos = new Float32Array(size * 3),
      nrm = new Float32Array(size * 3),
      colors = new Float32Array(size * 3),
      indices = [];
    let j = 0;
    const v = new T.Vector3(),
      n = new T.Matrix3();
    for (const m of list) {
      const g = m.geometry,
        d = g.attributes;
      n.getNormalMatrix(m.matrix);
      const off = j;
      for (let i = 0; i < d.position.count; i++, j++) {
        v.fromBufferAttribute(d.position, i)
          .applyMatrix4(m.matrix)
          .toArray(pos, j * 3);
        v.fromBufferAttribute(d.normal, i)
          .applyNormalMatrix(n)
          .toArray(nrm, j * 3);
        m.material.color.toArray(colors, j * 3);
        if (!g.index) indices.push(j);
      }
      if (g.index) for (const idx of g.index.array) indices.push(idx + off);
      o.remove(m);
    }
    const g = new T.BufferGeometry();
    for (const [k, a] of [
      ['position', pos],
      ['normal', nrm],
      ['color', colors],
    ])
      g.setAttribute(k, new T.BufferAttribute(a, 3));
    g.setIndex(indices);
    g.userData.baked = true;
    const m = new T.Mesh(g, lit ? neon : shade);
    m.castShadow = casts && !lit;
    m.receiveShadow = !lit;
    o.add(m);
  }
  return o;
}
export function dispose(o) {
  o.traverse((m) => {
    if (m.geometry?.userData.baked) m.geometry.dispose();
    if (m.material?.userData.local) {
      m.material.map?.dispose();
      m.material.dispose();
    }
  });
  o.removeFromParent();
}
export function texture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function plane(o, x, y, z, w, h, tex, lit = true) {
  const mat = new (lit ? T.MeshBasicMaterial : T.MeshLambertMaterial)({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  mat.userData.local = true;
  const m = new T.Mesh(
    cached('plane', () => new T.PlaneGeometry(1, 1)),
    mat,
  );
  m.position.set(x, y, z);
  m.scale.set(w, h, 1);
  m.receiveShadow = !lit;
  o.add(m);
  return m;
}
export const glowMap = texture(64, 64, (c) => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'white');
  g.addColorStop(0.21, 'rgba(255,255,255,.46)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
});
export function glow(o, x, y, z, w, c) {
  const mat = new T.SpriteMaterial({
    map: glowMap,
    blending: T.AdditiveBlending,
    color: c,
    depthWrite: false,
    transparent: true,
  });
  const s = new T.Sprite(mat);
  s.position.set(x, y, z);
  s.scale.setScalar(w);
  o.add(s);
  return s;
}
export function shadow(o, x, z, r) {
  const m = plane(o, x, 0.018, z, r * 2.9, r * 2.45, glowMap);
  m.rotation.x = -Math.PI / 2;
  m.material.color.set(0x071124);
  m.material.opacity = 0.85;
  m.material.userData.local = false;
  return m;
}
export function label(o, x, y, z, w, h, msg, bg, fg = '#ffffff', angle = 0) {
  const map = texture(512, 144, (c, w, h) => {
    if (bg) {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
    }
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '1000 105px Arial';
    c.fillText(msg, w / 2, h * 0.55, w - 35);
  });
  const m = plane(o, x, y, z, w, h, map, false);
  m.rotation.y = angle;
  return m;
}
