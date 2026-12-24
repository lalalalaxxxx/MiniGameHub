import { Vector3 } from './three.js';
import { critter } from './critters.js';

const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos;
const v = new Vector3();
const turn = (from, to) => from + Math.atan2(sin(to - from), cos(to - from)) * 0.45;

// The ground plane is parallel to screen X. Draw high-contrast telegraphs,
// trails and impacts after the 3D scene, so scenery never obscures danger.
export class Battle {
  constructor(stage, canvas) {
    this.stage = stage;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }
  load(s) {
    const g = this.stage;
    g.load(s.zone, s.weapon, s);
    this.actors = new Map();
    this.fx = [];
    g.hero.root.scale.setScalar(0.726);
    g.hero.root.rotation.y = s.p.a;
    g.pet.root.scale.setScalar(0.519);
    for (const e of s.enemies) {
      const actor = critter(e.type, s.zone, e.elite);
      g.base.add(actor.root);
      actor.shadow = g.shadow(g.base, e.r * 1.72);
      this.actors.set(e.id, actor);
    }
    this.resize();
  }
  resize() {
    const { w, h, camera, dpr } = this.stage;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.unit = w / (camera.right - camera.left);
    this.mid = (h * (1 - v.set(0, 0, 0).project(camera).y)) / 2;
    this.sy = this.unit * 0.857493;
    this.up = this.unit * 0.514496;
  }
  event(type, o, n, critical) {
    if (type === 'pop') {
      const a = this.actors.get(o.id);
      a.root.visible = a.shadow.visible = false;
    }
    if (['hit', 'arc', 'hurt', 'shield', 'boom', 'pop', 'shoot'].includes(type)) {
      this.fx.push({
        type,
        x: o.x,
        z: o.z,
        n,
        critical,
        t: 0,
        life: type === 'arc' || type === 'shoot' ? 0.141 : 0.552,
      });
    }
  }
  draw(s, dt) {
    const { stage: g, ctx: c, unit: u } = this;
    const { p, t, pet } = s;
    const h = g.hero.root;
    h.position.set(p.x, 0, p.z);
    g.heroShade.position.set(p.x, 0.018, p.z);
    h.rotation.y = turn(h.rotation.y, p.a);
    h.scale.y = 0.726 + (p.inv > 0 ? 0.025 * sin(t * 20) : 0);
    g.hero.pose(t, p.walk ? 1 : 0, p.shot / 0.24, false);
    g.pet.root.position.set(pet.x, 0.86 + 0.126 * sin(t * 4), pet.z);
    g.pet.root.rotation.y = turn(g.pet.root.rotation.y, pet.a);
    g.petShade.position.set(pet.x, 0.018, pet.z);
    g.pet.pose(t);
    for (const e of s.enemies) {
      const a = this.actors.get(e.id);
      a.root.position.set(e.x, 0, e.z);
      a.shadow.position.set(e.x, 0.018, e.z);
      a.root.rotation.y = turn(a.root.rotation.y, e.a);
      a.pose(t + e.id, e);
    }
    g.draw();
    c.clearRect(0, 0, g.w, g.h);
    c.lineJoin = c.lineCap = 'round';
    const X = (x) => g.w / 2 + x * u,
      Y = (z, y = 0) => this.mid + z * this.sy - y * this.up;
    const arc = (x, y, r, color, outline, w = 2, ratio = 1) => {
      c.beginPath();
      c.ellipse(x, y, r, r * ratio, 0, 0, pi * 2);
      if (color) {
        c.fillStyle = color;
        c.fill();
      }
      if (outline) {
        c.strokeStyle = outline;
        c.lineWidth = w;
        c.stroke();
      }
    };
    const line = (x, y, tx, ty, color, w) => {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(tx, ty);
      c.lineWidth = w;
      c.strokeStyle = color;
      c.stroke();
    };
    const star = (x, y, r, tint) => {
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const l = i % 2 ? r * 0.48 : r;
        c.lineTo(x + sin((i * pi) / 5) * l, y - cos((i * pi) / 5) * l);
      }
      c.closePath();
      c.lineWidth = 1.6;
      c.strokeStyle = '#b46325';
      c.stroke();
      c.fillStyle = tint;
      c.fill();
    };
    for (const w of s.warnings) {
      const x = X(w.x),
        y = Y(w.z);
      arc(x, y, w.r * u, '#f831433a', '#f02a49', 2, 0.86);
      arc(x, y, w.r * u * (1 - w.life / w.span), '#ff304791', '#fff59b', 1, 0.86);
    }
    for (const e of s.enemies) {
      const x = X(e.x),
        y = Y(e.z, e.boss ? 5.93 : e.elite ? 3.28 : 2.35) - 9;
      if (e.wind > 0) {
        const tx = X(e.x + sin(e.a) * 4.62),
          ty = Y(e.z + cos(e.a) * 4.62);
        line(x, Y(e.z), tx, ty, '#f3314975', e.r * u * 1.79);
        c.setLineDash([7, 6]);
        line(x, Y(e.z), tx, ty, '#fff1ac', 2.5);
        c.setLineDash([]);
      }
      const l = Math.max(21, e.r * u * (e.boss ? 3 : 1.88));
      line(x - l / 2, y, x + l / 2, y, '#502637', 7);
      line(
        x - l / 2,
        y,
        x - l / 2 + (l * e.hp) / e.max,
        y,
        e.chill > 0 ? '#5ff5ff' : e.burn > 0 ? '#ffa039' : '#ff4d59',
        4,
      );
    }
    const x = X(p.x),
      y = Y(p.z, 0.71);
    if (p.shield || p.inv > 0) arc(x, y, u * 0.944, '#7effd715', p.shield ? '#afffff' : '#ffffffa3', 2.5);
    c.beginPath();
    c.ellipse(x, Y(p.z), 0.723 * u, 0.594 * u, 0, 0.16, pi - 0.16);
    c.strokeStyle = '#ffffdc';
    c.lineWidth = 2.5;
    c.stroke();
    if (!p.walk && s.enemies.length) {
      const target = Paw.nearest(s, p);
      if (target) {
        const ex = X(target.x),
          ey = Y(target.z);
        c.setLineDash([2, 9]);
        line(x, y, ex, Y(target.z, 0.71), '#fffaafba', 2);
        c.setLineDash([]);
        c.beginPath();
        c.ellipse(ex, ey, target.r * u * 1.2, target.r * u, 0, 0.23, pi - 0.23);
        c.strokeStyle = '#ff6126';
        c.lineWidth = 2.6;
        c.stroke();
      }
    }
    if (s.skills.orbit)
      for (const k of [-1, 1])
        star(
          X(p.x + k * 1.429 * sin(t * 3.56)),
          Y(p.z + k * 1.429 * cos(t * 3.56), 0.48),
          u * 0.28,
          '#fff365',
        );
    for (const b of s.shots) {
      const x = X(b.x),
        y = Y(b.z, 0.63),
        ax = sin(b.a) * u,
        ay = cos(b.a) * this.sy;
      if (!b.kind) {
        const col = s.skills.fire ? '#ff892c' : s.skills.ice ? '#5cfdff' : '#fff48b';
        line(x, y, x - ax * 1.04, y - ay * 1.04, col + '8b', 6);
        line(x, y, x - ax * 0.65, y - ay * 0.65, '#8c3720', 5);
        line(x, y, x - ax * 0.65, y - ay * 0.65, col, 3);
        for (const i of [-1, 1])
          line(x, y, x - ax * 0.174 + ay * 0.117 * i, y - ay * 0.174 - ax * 0.117 * i, '#fff', 3);
      } else {
        const r = Math.max(5.65, b.r * u * 1.245);
        line(x, y, x - ax * 0.348, y - ay * 0.348, b.kind === 1 ? '#44fdf4b0' : '#ff275980', r * 1.34);
        arc(x, y, r, b.kind === 1 ? '#30ffe4' : '#ff1c4e', b.kind === 1 ? '#048083' : '#851847', 1.72);
        arc(x - r * 0.14, y - r * 0.15, r * 0.48, '#fff5aa');
      }
    }
    this.fx = this.fx.filter((f) => {
      f.t += dt;
      const q = f.t / f.life;
      if (q >= 1) return false;
      const x = X(f.x),
        y = Y(f.z, 0.72);
      c.globalAlpha = 1 - q * q;
      if (f.type === 'hit') {
        const by = y - u * (0.89 + q * 1.263);
        c.font = '900 ' + Math.max(14, u * (f.critical ? 0.65 : 0.43)) + 'px system-ui';
        c.textAlign = 'center';
        c.lineWidth = 3.1;
        c.strokeStyle = '#662e34';
        c.strokeText(f.n, x, by);
        c.fillStyle = f.critical ? '#ffdc34' : '#fff';
        c.fillText(f.n, x, by);
      } else if (f.type === 'arc') {
        line(x, y, X(f.n.x), Y(f.n.z, 0.72), '#37a2ff', 7);
        line(x, y, X(f.n.x), Y(f.n.z, 0.72), '#fff', 2);
      } else if (f.type === 'shoot') {
        star(x + sin(p.a) * u * 0.7, y + cos(p.a) * this.sy * 0.7, u * 0.248 * (1 - q), '#fff');
      } else {
        const danger = f.type === 'hurt' || f.type === 'boom';
        arc(x, y, u * (0.2 + q * 1.266), null, danger ? '#ff4251' : '#fffceb', 3, 0.84);
        for (let i = 0; i < 9; i++) {
          const a = (pi * 2 * i) / 9;
          star(
            x + sin(a) * u * q * 1.31,
            y + (cos(a) - 0.41) * u * q,
            u * 0.128 * (1 - q),
            danger ? '#ff6c48' : '#ffdc44',
          );
        }
      }
      c.globalAlpha = 1;
      return true;
    });
  }
}
