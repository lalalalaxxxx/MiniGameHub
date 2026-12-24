import * as T from './three.js';
import { panda, owl } from './models.js';
import { sky, garden, arena, zones } from './land.js';
import { group, dispose, random } from './sculpt.js';

function shadows() {
  const el = document.createElement('canvas');
  el.width = el.height = 64;
  const ctx = el.getContext('2d'),
    g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.48, '#ffffffa8');
  g.addColorStop(1, '#ffffff00');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new T.MeshBasicMaterial({
    map: new T.CanvasTexture(el),
    transparent: true,
    color: 0x4c241e,
    depthWrite: false,
    opacity: 0.425,
  });
}
export class Stage {
  constructor(canvas) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.scene = new T.Scene();
    this.shadowMat = shadows();
    this.scene.add(new T.HemisphereLight(0xfff7ff, 0xe5cdff, 1.62));
    const sun = (this.sun = new T.DirectionalLight(0xfff2da, 2.24));
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.position.set(-5, 9, 5);
    this.scene.add(sun);
    const rim = new T.DirectionalLight(0xfff8ce, 2.32);
    rim.position.set(2, 4, -5);
    this.scene.add(rim);
    const fill = new T.DirectionalLight(0xc3e8ff, 0.6);
    fill.position.set(3, 2, 5);
    this.scene.add(fill);
    this.setSize();
  }
  shadow(parent, size) {
    const obj = new T.Mesh(new T.PlaneGeometry(size * 2, size * 1.61), this.shadowMat);
    obj.rotation.x = -Math.PI / 2;
    obj.position.y = 0.018;
    parent.add(obj);
    return obj;
  }
  load(zone, equip, state = null) {
    this.sparks?.dispose();
    if (this.base) dispose(this.base);
    this.scene.background?.dispose();
    this.scene.background = sky(zones[zone]);
    this.home = !state;
    this.scene.fog = state
      ? new T.Fog(zones[zone].sky, 30, 66)
      : new T.Fog(zones[zone].haze, Math.max(7, (5.2 * innerHeight) / innerWidth), 31);
    const span = state ? 12 : 3.4;
    Object.assign(this.sun.shadow.camera, {
      left: -span,
      right: span,
      top: span,
      bottom: -span,
      near: 0.1,
      far: 42,
    });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.normalBias = state ? 0.032 : 0.012;
    this.sun.shadow.bias = -0.00035;
    this.sun.position.set(-5, 9, 5).multiplyScalar(state ? 1.9 : 1);
    this.sun.color.set(zones[zone].sun);
    const base = (this.base = group(this.scene));
    base.add(state ? arena(zone, state.stones) : garden(zone));
    this.hero = panda(equip, this.home);
    this.pet = owl(equip);
    base.add(this.hero.root, this.pet.root);
    this.heroShade = this.shadow(base, state ? 0.883 : 1.05);
    this.petShade = this.shadow(base, state ? 0.457 : 0.514);
    this.camera = state ? new T.PerspectiveCamera(34, 1, 0.1, 140) : new T.PerspectiveCamera(38, 1, 0.1, 90);
    this.turn = 0;
    this.dust = [];
    const r = random(57);
    const geo = new T.OctahedronGeometry(1);
    this.sparkMat ??= new T.MeshBasicMaterial({ color: 0xfff8b6 });
    this.sparks = new T.InstancedMesh(geo, this.sparkMat, 74);
    for (let i = 0; i < this.sparks.count; i++)
      this.dust.push([r() * 13 - 6.5, r() * 5, r() * 6 - 3, r() * 15]);
    this.sparks.frustumCulled = false;
    this.sparks.visible = !state;
    base.add(this.sparks);
    this.setSize();
  }
  setSize() {
    const w = (this.w = innerWidth),
      h = (this.h = innerHeight),
      a = w / h;
    // The Windows WebKit compositor can lose a resized WebGL layer even when
    // readPixels succeeds. Keep its drawing buffer stable across rotations.
    // CSS fits the canvas and the camera projection corrects the aspect ratio.
    this.dpr = Math.min(devicePixelRatio, 1.85, Math.sqrt(2450000 / (w * h)));
    if (!this.bufferReady) {
      const edge = Math.min(1500, Math.max(1024, Math.max(w, h) * this.dpr));
      this.renderer.setSize(
        Math.min(2560, Math.max(edge, w * this.dpr)),
        Math.min(1920, Math.max(edge, h * this.dpr)),
        false,
      );
      this.bufferReady = true;
    }
    const cam = this.camera;
    if (!cam) return;
    if (this.home) {
      const tall = a < 0.96;
      const dist = tall ? Math.max(9.37, 5.79 / a, 7560 / h) : Math.max(5.95, 8.76 / a);
      this.scene.fog.near = dist + 1.34;
      this.scene.fog.far = dist + 19;
      const y = tall ? 1.48 : 1.46;
      cam.aspect = a;
      cam.position.set(0, y + dist * 0.207, dist);
      cam.lookAt(0, y, 0);
      cam.setViewOffset(
        w,
        h,
        tall ? 0 : -w * 0.199,
        tall ? Math.min(0.018 * h, Math.max(-0.02 * h, 98 - 0.128 * h)) : 0,
        w,
        h,
      );
    } else {
      // Fit both the front edge of the floor and the top of the rear gate
      // in perspective. Reserve screen space for the health and room bars.
      const tilt = ((this.overhead ? 73 : a < 0.82 ? 63 : 46) * Math.PI) / 180;
      const up = Math.sin(tilt),
        back = Math.cos(tilt);
      const focal = h / (2 * Math.tan((cam.fov * Math.PI) / 360));
      const top = 62,
        bottom = 49;
      const near = (d) => (focal * 7.56 * up) / (d - 7.56 * back);
      const far = (d) => (focal * (7.63 * up + 2.43 * back)) / (d + 7.63 * back - 2.43 * up);
      let lo = 10,
        hi = 160;
      for (let i = 0; i < 16; i++) {
        const d = (hi + lo) / 2;
        if (near(d) + far(d) > Math.max(190, h - top - bottom)) lo = d;
        else hi = d;
      }
      const d = Math.max(hi, (6.46 * 2 * focal) / w + 7.15 * back + 1.52 * up);
      const offset = (top - bottom + far(d) - near(d)) / 2;
      cam.aspect = a;
      cam.position.set(0, d * up, d * back);
      cam.lookAt(0, 0, 0);
      cam.setViewOffset(w, h, 0, -offset, w, h);
      this.scene.fog.near = d + 5.1;
      this.scene.fog.far = d + 21;
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  lobby(t) {
    const { hero, pet } = this;
    hero.pose(t, 0, 0, true);
    hero.root.rotation.y = -0.28 + this.turn + 0.057 * Math.sin(t * 1.63);
    pet.root.scale.setScalar(0.559);
    pet.root.position.set(1.374, 2.687 + 0.087 * Math.sin(t * 3.3), -0.37);
    this.petShade.position.x = 1.15;
    pet.root.rotation.y = -0.58 + 0.25 * Math.sin(t * 2.42);
    pet.pose(t);
    const transform = new T.Matrix4();
    this.dust.forEach(([x, y, z, a], i) => {
      const size = 0.009 + 0.017 * Math.sin(t * 1.51 + a) ** 2;
      transform
        .makeScale(size, size * 1.42, size)
        .setPosition(x + 0.241 * Math.sin(t + a), (y + t * 0.172) % 5, z);
      this.sparks.setMatrixAt(i, transform);
    });
    this.sparks.instanceMatrix.needsUpdate = true;
    this.draw();
  }
  draw() {
    this.renderer.render(this.scene, this.camera);
  }
}
