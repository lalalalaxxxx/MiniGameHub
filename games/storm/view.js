import {
  T,
  group,
  box,
  ball,
  tube,
  glow,
  glowMap,
  shadow,
  dispose,
  orange,
  yellow,
  white,
  dark,
  cyan,
} from './art.js';
import { robot, weapon } from './models.js';
import { environment } from './factory.js';
const C = Storm,
  V = T.Vector3,
  vec = (p) => new V(p.x, p.y, p.z);
const bones = ['body', 'legR', 'legL', 'armR', 'armL', 'kneeR', 'kneeL', 'footR', 'footL', 'drumR', 'drumL'];
function lights(scene) {
  scene.add(new T.HemisphereLight(0xd7f3ff, 0xf6e2dd, 1.63));
  const sun = new T.DirectionalLight(0xfff3d4, 2.32);
  sun.position.set(-13, 21, 10);
  scene.add(sun);
  const fill = new T.DirectionalLight(0xb7dcff, 1.28);
  fill.position.set(6, 8, -8);
  scene.add(fill);
  return sun;
}
function materials(o) {
  const list = [];
  o.traverse((m) => {
    if (m.isMesh && m.material.vertexColors && !m.material.isMeshBasicMaterial) {
      m.material = m.material.clone();
      list.push(m.material);
    }
  });
  return list;
}
export class View {
  constructor(canvas) {
    const r = (this.r = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    }));
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
    r.shadowMap.autoUpdate = false;
    r.autoClear = false;
    const world = (this.scene = new T.Scene());
    world.fog = new T.FogExp2(0xcbe5e8, 0.0205);
    const sun = (this.sun = lights(world));
    this.skyLight = world.children.find((l) => l.isHemisphereLight);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 0.1, far: 72 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(1536, 1536);
    sun.shadow.normalBias = 0.026;
    sun.shadow.bias = -0.00034;
    this.eye = new T.PerspectiveCamera(62, 1, 0.045, 180);
    this.hand = new T.Scene();
    lights(this.hand);
    this.lens = new T.PerspectiveCamera(56, 1, 0.025, 5);
    this.weapons = C.guns.map((_, i) => {
      const o = weapon(i);
      this.hand.add(o);
      for (const key of ['muzzle', 'mag', 'port', 'glove', 'slide']) o[key] = o.getObjectByName(key);
      o.flare = glow(o.muzzle, 0, 0, -0.034, 0.46, 0xffab24);
      o.spark = ball(o.muzzle, 0, 0, -0.07, 0.065, 0xffea89, true);
      return o;
    });
    this.templates = new Map();
    this.actors = new Map();
    this.fx = [];
    this.scars = [];
    this.hits = [];
    this.flash = 0;
    this.ads = 0;
    this.pulse = 0;
    this.pending = [];
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.ball = ball(this.hand, -0.244, -0.14, -0.46, 0.084, 0x66faff, true);
    glow(this.ball, 0, 0, 0, 4, 0x17faff);
    this.light = new T.PointLight(0xffac4f, 0, 1.6, 1.7);
    this.hand.add(this.light);
    this.resize();
  }
  resize() {
    this.w = innerWidth;
    this.h = innerHeight;
    this.r.setPixelRatio(Math.min(devicePixelRatio, 1.6, Math.sqrt(2300000 / (this.w * this.h))));
    this.r.setSize(this.w, this.h, false);
    for (const cam of [this.eye, this.lens]) {
      cam.aspect = this.w / this.h;
      cam.updateProjectionMatrix();
    }
  }
  actor(k, key, cast = false) {
    if (this.actors.has(key)) return this.actors.get(key);
    if (!this.templates.has(k)) this.templates.set(k, robot(k));
    const o = this.templates.get(k).clone();
    this.scene.add(o);
    for (const n of bones) o[n] = o.getObjectByName(n);
    const item = {
      o,
      k,
      materials: materials(o),
      base: o.scale.x,
      shade: shadow(this.scene, 0, 0, k === 'b' ? 2.4 : k === 't' || k === 'tower' ? 1.45 : 0.84),
    };
    if (!cast)
      o.traverse((m) => {
        m.castShadow = false;
      });
    this.actors.set(key, item);
    return item;
  }
  drop(key, item) {
    item.o.removeFromParent();
    item.shade.removeFromParent();
    item.materials.forEach((m) => m.dispose());
    this.actors.delete(key);
  }
  reset(level = -1) {
    if (this.level === level && level === -1) return;
    const same = this.level === level;
    this.level = level;
    for (const [key, item] of this.actors) this.drop(key, item);
    for (const f of this.fx) {
      f.m.removeFromParent();
      if (f.dispose) f.m.material.dispose();
    }
    this.fx.length = this.hits.length = 0;
    for (const m of this.scars) m.removeFromParent();
    this.scars.length = 0;
    this.flash = this.ads = this.pulse = 0;
    this.pending.length = 0;
    if (same) return;
    if (this.yard) dispose(this.yard);
    const index = Math.max(level, 0);
    this.sun.color.setHex([0xfff3d4, 0xffe9b9, 0xc9e6ff, 0xff9b65, 0xff7e6b][index]);
    this.sun.position.set(index % 2 === 0 ? -13 : 13, index >= 3 ? 9 : 21, 10);
    this.skyLight.intensity = [1.63, 1.42, 1.2, 1.16, 0.76][index];
    this.scene.fog.color.setHex([0xcbe5e8, 0xfee5b3, 0x7c9abc, 0xf8947b, 0x61487b][index]);
    this.yard = environment(
      this.scene,
      index,
      level < 0
        ? [
            { x: -8, z: -2, w: 5, d: 2.5, h: 3 },
            { x: -4, z: -6, w: 4, d: 2.6, h: 2.9 },
            { x: 10, z: -4, w: 3, d: 5, h: 3 },
          ]
        : C.layouts[level].map(([x, z, w, d, h]) => ({ x, z, w, d, h })),
    );
    this.r.shadowMap.needsUpdate = true;
  }
  draw(title = false) {
    this.r.clear();
    this.r.render(this.scene, this.eye);
    if (!title) {
      this.r.clearDepth();
      this.r.render(this.hand, this.lens);
    }
  }
  title(t, cover = false) {
    this.reset(-1);
    const portrait = this.w / this.h < 1.02,
      a = portrait ? 1.23 : 2.75;
    this.eye.position.set(-1.33, portrait ? 0.87 : 1.06, portrait ? 10.3 : 8.04);
    this.eye.fov = portrait ? 57 : 46;
    this.eye.updateProjectionMatrix();
    this.eye.lookAt(cover ? 1.88 : portrait ? 0.8 : 0.33, portrait ? 1.43 : 2.56, 0);
    const boss = this.actor('b', 'title', true);
    boss.o.position.set(a, 0, 0);
    boss.o.rotation.y = -0.55;
    boss.shade.position.set(a, 0.022, 0);
    boss.o.body.position.y = 3 + Math.sin(t * 1.63) * 0.05;
    boss.o.armR.rotation.x = -0.14 + Math.sin(t * 1.3) * 0.055;
    boss.o.armL.rotation.x = 0.17;
    boss.o.legR.rotation.x = -0.18;
    boss.o.legL.rotation.x = 0.18;
    for (const q of [-1, 1]) {
      const u = this.actor('d', 'bee' + q, true);
      u.o.position.set(a + q * (portrait ? 2.6 : 3.24), q < 0 ? 3.63 : 4.88, -1.39);
      u.o.position.y += Math.sin(t * 1.65 + q) * 0.17;
      u.o.rotation.set(0.1, -0.34, -q * 0.21 + Math.sin(t) * 0.052);
      u.o.scale.setScalar(0.81);
      u.shade.position.set(u.o.position.x, 0.022, -1.39);
    }
    this.draw(true);
  }
  pose(s, dt) {
    const p = s.p,
      i = p.weapon,
      gun = this.weapons[i],
      t = s.t;
    this.ads += (Number(p.scoped) - this.ads) * (1 - Math.exp(-dt * 18));
    const fov = this.w / this.h < 1 ? 81 : 67;
    const eye = this.eye;
    eye.fov = fov + (C.guns[i].zoom - fov) * this.ads;
    eye.updateProjectionMatrix();
    eye.position.copy(p);
    eye.rotation.set(p.pitch, -p.yaw, 0, 'YXZ');
    eye.updateMatrixWorld();
    const stride = this.reduced ? 0 : Math.min(1, p.speed / 5);
    const walk = p.walk * 1.87,
      bob = Math.sin(walk) * stride * (1 - this.ads);
    const load = p.reload / C.guns[i].reload,
      swing = Math.sin(load * Math.PI);
    // The receiver drives back before the muzzle rises. A damped rebound
    // settles the hands independently of the actual aiming direction.
    const hip = 1 - this.ads,
      r = p.recoil,
      profile = C.guns[i].recoil;
    const u = r.age / profile.spring;
    const response = r.strength * (this.reduced ? 0.38 : 1);
    const travel = profile.travel * response * (1 - 0.35 * this.ads) * Math.exp(-u) * Math.cos(0.87 * u);
    const lift = response * Math.exp(-u) * (0.34 * Math.cos(1.42 * u) + 2.02 * Math.sin(1.42 * u));
    const flip = (Math.PI / 180) * profile.flip * lift * (1 - 0.64 * this.ads);
    const twist = r.twist * flip;
    const draw = !r.strength ? Math.max(0, p.timer / 0.27) : 0;
    this.weapons.forEach((w, j) => (w.visible = i === j && !(i === 2 && this.ads > 0.88)));
    const rest = i === 3 ? 0.173 : 0.264;
    const offset = (i === 3 ? 0.166 : 0.198) * gun.scale.y;
    const left = rest * Math.min(1, this.eye.aspect * 1.11);
    gun.position.set(
      left * hip - 0.12 * swing + bob * 0.012 + twist * 0.18,
      -(0.297 * hip + offset * this.ads) -
        0.098 * swing +
        0.012 * Math.cos(2 * walk) * stride * hip +
        0.0018 * Math.sin(t * 2) +
        0.09 * flip -
        0.08 * draw,
      -0.318 + travel + 0.124 * this.ads,
    );
    gun.rotation.set(
      0.105 * hip + flip + swing * 0.25 - 0.19 * draw,
      0.18 * hip + swing * 0.55 - twist * 0.52,
      0.016 * bob + 0.68 * swing - twist * 1.65,
      'YXZ',
    );
    gun.mag.position.y = -0.086 - 0.35 * Math.pow(swing, 3);
    if (gun.glove) gun.glove.position.y = -0.163 - 0.26 * swing;
    if (gun.slide) {
      const lockedBack = !p.ammo[i] && (!p.reload || load > 0.22);
      gun.slide.position.z = lockedBack ? 0.084 : 0.084 * response * Math.max(0, 1 - r.age / 0.094) ** 2;
    }
    gun.flare.visible = gun.spark.visible = this.flash > 0;
    this.light.intensity = this.flash > 0 ? 0.64 : 0;
    this.ball.visible = p.held;
    this.ball.position.y = -0.13 + Math.sin(s.t * 4) * 0.012;
    gun.updateMatrixWorld(true);
    const socket = gun.muzzle.getWorldPosition(new V());
    this.light.position.copy(socket);
    // Match the hand pass to the world projection even at a different zoom.
    const ratio = Math.tan((eye.fov * Math.PI) / 360) / Math.tan((this.lens.fov * Math.PI) / 360);
    const unproject = (v) =>
      v
        .multiply(new V(ratio, ratio, 1))
        .applyQuaternion(eye.quaternion)
        .add(eye.position);
    this.muzzle = unproject(socket);
    this.port = unproject(gun.port.getWorldPosition(new V()));
    this.orb = unproject(this.ball.position.clone());
  }
  updateActors(s) {
    const current = new Set();
    const place = (entity, k, key = entity) => {
      current.add(key);
      const a = this.actor(k, key),
        o = a.o;
      const { x, z } = entity;
      o.position.set(
        x,
        k === 'd'
          ? entity.y
          : ['ammo', 'med', 'cell'].includes(k)
            ? entity.y + 0.08 * Math.sin(s.t * 2.1 + x)
            : 0,
        z,
      );
      a.shade.position.set(x, 0.024, z);
      o.rotation.y = entity.yaw === undefined ? s.t * 1.12 : Math.PI - entity.yaw;
      if (entity.hp) {
        // Plant one foot through the support phase. Walk measures distance
        // travelled, so a slowing unit automatically shortens its steps.
        const boss = k === 'b', now = s.t;
        const dt = Math.max(0, Math.min(.1, now - (a.clock ?? now)));
        const delta = (entity.walk || 0) - (a.walk || 0);
        if (dt) a.weight = (a.weight || 0) + (Math.min(1, delta / dt) - (a.weight || 0)) * (1-Math.exp(-18*dt));
        a.clock = now;
        a.walk = entity.walk || 0;
        const gait = this.reduced ? 0 : Math.max(0,a.weight || 0);
        const phase = a.walk * (boss ? 2.1 : 4.25);
        const stride = Math.sin(phase)*gait;
        const recoil = this.reduced ? 0 : Math.sin(Math.PI * ((entity.flash || 0)/.13)**2);
        if (o.legR) {
          for (let i=0;i<2;i++) {
            const side = i ? -1 : 1, leg = i ? o.legL : o.legR;
            const knee = i ? o.kneeL : o.kneeR, foot = i ? o.footL : o.footR;
            const lift = Math.max(0,Math.cos(phase)*side)**2*gait;
            const bend = knee ? lift*.89 : 0;
            leg.rotation.x = -stride*side*(boss?.23:.46)-bend*.54;
            leg.position.y = (boss ? 1.81 : .83) + lift*(boss?.21:.062) - stride*stride*(boss?.038:.068);
            if (knee) knee.rotation.x = bend;
            foot.rotation.x = -leg.rotation.x-bend+lift*.19;
          }
        }
        if (o.armR) {
          const aim = -(entity.pitch || 0)-recoil*.138;
          const counter = stride*(boss?.042:.16)*(entity.wind>0?0:1);
          o.armR.rotation.x = aim + counter;
          o.armL.rotation.x = aim - counter;
        }
        if(o.drumR && !this.reduced){
          const axis = k==='d'?'y':'z';
          o.drumR.rotation[axis] += dt*(boss ? (entity.wind>0?12:2)+recoil*18 : 32);
          o.drumL.rotation[axis] = -o.drumR.rotation[axis];
        }
        if (o.body) {
          o.body.position.y = (k==='d'?0:boss?3:1.05) + .061*stride*stride;
          o.body.rotation.z = stride*(boss?.035:.069);
          o.body.rotation.y = -.096*stride;
          o.body.position.z = -recoil*(boss?.092:.045);
        }
        for (const m of a.materials)
          m.emissive.setHex(
            entity.hit > 0 ? 0xb14217 : entity.slow > 0 ? 0x004f77 : entity.wind > 0 ? 0x451100 : 0,
          );
        if (entity.wind > 0 && (k === 's' || k === 'b')) {
          const dir = C.direction(entity.yaw, entity.pitch);
          const end = C.at(entity, dir, C.wall(s, entity, dir));
          this.line(entity, end, 0.013, 0xff3f28, 0.034);
        }
      }
    };
    for (const e of s.units) place(e, e.k);
    for (const e of s.drops) place(e, e.k);
    if (s.level === 2) place(s.tower, 'tower');
    for (const b of s.bullets) {
      current.add(b);
      let a = this.actors.get(b);
      if (!a) {
        const o = group(this.scene);
        ball(o, 0, 0, 0, b.rocket ? 0.29 : 0.135, b.rocket ? cyan : 0xffcd49, true);
        glow(o, 0, 0, 0, b.rocket ? 1.64 : 0.99, b.rocket ? cyan : 0xff2b0d);
        a = { o, shade: group(), materials: [] };
        this.actors.set(b, a);
      }
      a.o.position.copy(b);
      this.line(b, C.at(b, b.v, -0.47), 0.042, b.rocket ? cyan : 0xff4114, 0.034);
    }
    for (const [k, a] of this.actors) if (!current.has(k)) this.drop(k, a);
  }
  line(a, b, w, c, life) {
    const v = vec(b).sub(vec(a)),
      mid = vec(a).addScaledVector(v, 0.5);
    const m = box(this.scene, mid.x, mid.y, mid.z, w, w, v.length(), c, 0, true);
    m.lookAt(vec(b));
    this.fx.push({ m, life });
  }
  burst(a, n, c, high = false) {
    for (let i = 0; i < n && this.fx.length < 180; i++) {
      const v = new V(Math.random() - 0.5, Math.random() * 0.94 - 0.18, Math.random() - 0.5).multiplyScalar(
        high ? 7 : 4,
      );
      const w = high ? 0.06 + Math.random() * 0.16 : 0.03;
      const m = box(
        this.scene,
        a.x,
        a.y,
        a.z,
        w,
        w,
        w * 1.65,
        i % 3 ? c : high ? dark : white,
        0,
        !high || i % 2 === 0,
      );
      this.fx.push({ m, v, life: high ? 0.65 : 0.22 });
    }
  }
  event(type, a, n, weak) {
    this.pending.push([type, a, n, weak]);
  }
  effect(type, a, n, weak) {
    if (type === 'fire' && this.weapons[a].visible) {
      const radius = [0.006, 0.01, 0.007, 0.005][a];
      const length = [0.031, 0.044, 0.039, 0.019][a];
      const m = tube(this.scene, this.port.x, this.port.y, this.port.z, radius, length, yellow, 'x', 6);
      const v = new V(1.42, 1.53, 0.4).applyQuaternion(this.eye.quaternion);
      this.fx.push({ m, v, life: 0.49 });
    }
    if (type === 'beam' || type === 'return') {
      // Aiming uses the eye ray. Visual tracers begin at the projected barrel tip.
      const start = type === 'return' ? this.orb : this.muzzle;
      this.line(start, a, type === 'return' ? 0.054 : 0.009, type === 'return' ? cyan : 0xffeb92, 0.057);
      if (!n) {
        this.burst(a, 5, 0xffbe41);
        // The outer wall has its own decorative relief. Only mark cover and ground.
        if (Math.max(Math.abs(a.x), Math.abs(a.z)) < 15.85 && a.y <= 3.01) {
          const m = ball(this.scene, a.x, a.y, a.z, 0.076, dark);
          this.scars.push(m);
          if (this.scars.length > 44) this.scars.shift().removeFromParent();
        }
      }
    }
    if (type === 'chain') this.line(a, n, 0.047, cyan, 0.175);
    if (type === 'hit') {
      this.burst(a, 3, yellow);
      const prev = this.hits.find((h) => h.key === a.id && h.life > 0.26);
      if (prev) {
        prev.p = vec(a);
        prev.value += n;
        prev.life = 0.54;
        prev.weak ||= weak;
      } else this.hits.push({ key: a.id, p: vec(a), value: n, weak, life: 0.54 });
    }
    if (type === 'boom') {
      this.burst(a, 21, orange, true);
      const m = glow(this.scene, a.x, a.y, a.z, 5, 0xff590a);
      this.fx.push({ m, life: 0.33, dispose: true });
    }
    if (type === 'pulse' || type === 'catch') this.pulse = 0.44;
  }
  project(p) {
    const v = vec(p).project(this.eye);
    return { x: ((v.x + 1) * this.w) / 2, y: ((1 - v.y) * this.h) / 2, seen: v.z < 1 && v.z > 0 };
  }
  frame(s, dt) {
    this.flash = this.pending.some(([type]) => type === 'fire') ? 0.061 : Math.max(0, this.flash - dt);
    this.pulse = Math.max(0, this.pulse - dt);
    this.hits = this.hits.filter((h) => (h.life -= dt) > 0);
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i],
        m = f.m;
      f.life -= dt;
      if (f.life <= 0) {
        m.removeFromParent();
        if (f.dispose) m.material.dispose();
        this.fx.splice(i, 1);
        continue;
      }
      if (f.v) {
        f.v.y -= dt * 13;
        m.position.addScaledVector(f.v, dt);
        m.rotation.x += dt * 12;
        m.rotation.z += dt * 7;
      }
      if (f.dispose) m.material.opacity = f.life * 3;
    }
    this.pose(s, dt);
    for (const info of this.pending) this.effect(...info);
    this.pending.length = 0;
    this.updateActors(s);
    this.draw();
  }
}
