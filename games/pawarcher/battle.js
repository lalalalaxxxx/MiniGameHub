import { Vector3 } from './three.js';
import { critter } from './critters.js';
import { Effects } from './effects.js';

const point = new Vector3();
function turn(from, to, dt) {
  const delta = to - from;
  return from + Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-26 * dt));
}

// Only text and life bars live in the DOM. All positions are projected by the
// current camera from world coordinates, including during a view change.
export class Battle {
  constructor(stage, labels) {
    this.stage = stage;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
    this.labels = labels;
    this.effects = new Effects(stage.scene);
    this.rest = new Vector3();
  }
  reset() {
    this.stride = this.pace = 0;
    this.effects.reset();
    this.labels.replaceChildren();
    this.actors = new Map();
    this.numbers = [];
  }
  load(s) {
    this.reset();
    const g = this.stage;
    g.load(s.zone, s.weapon, s);
    g.hero.root.scale.setScalar(0.766);
    g.hero.root.rotation.y = s.p.a;
    g.pet.root.scale.setScalar(0.519);
    g.pet.root.rotation.y = s.pet.a;
    for (const e of s.enemies) {
      const actor = critter(e.type, s.zone, e.elite);
      g.base.add(actor.root);
      actor.root.rotation.y = e.a;
      actor.shadow = g.shadow(g.base, e.r * 1.72);
      const bar = (actor.bar = document.createElement('span'));
      bar.className = 'hp';
      bar.style.setProperty(
        '--bar',
        e.boss ? 'clamp(78px, 14vw, 144px)' : e.elite ? '59px' : 'clamp(24px, 4vw, 40px)',
      );
      bar.append(document.createElement('b'));
      this.labels.append(bar);
      this.actors.set(e.id, actor);
    }
  }
  event(type, o, n, crit) {
    if (type === 'pop') {
      const a = this.actors.get(o.id);
      a.root.visible = a.shadow.visible = false;
      a.bar.remove();
    }
    if (type === 'hit') {
      const el = document.createElement('span');
      el.textContent = n;
      el.className = 'damage';
      el.style.fontSize = crit ? '23px' : '16px';
      if (crit) el.style.color = '#ffdd4c';
      this.labels.append(el);
      this.numbers.push({ el, x: o.x, y: Paw.center(o).y + 0.7, z: o.z, age: 0 });
    }
    this.effects.event(type, o, n);
  }
  project(el, x, y, z, shift = 0) {
    const { camera, w, h } = this.stage;
    point.set(x, y, z).project(camera);
    el.style.transform =
      'translate(-50%,-50%) translate(' +
      Math.round(((1 + point.x) * w) / 2) +
      'px,' +
      Math.round(((1 - point.y) * h) / 2 + shift) +
      'px)';
  }
  draw(s, dt) {
    const { stage: g } = this;
    const { p, t, pet } = s;
    const h = g.hero.root;
    h.position.set(p.x, 0, p.z);
    g.heroShade.position.set(p.x, 0.018, p.z);
    // Snap into alignment on release, even if the previous frame faced away.
    h.rotation.y = p.walk ? turn(h.rotation.y, p.a, dt) : p.a;
    const still = this.reduced.matches;
    this.stride += ((p.walk ? 1 : 0) - this.stride) * (1-Math.exp(-19*dt));
    this.pace += dt * 14 * this.stride;
    g.hero.pose(still?0:t, still?0:this.stride, p.shot / .24, false, this.pace);
    g.hero.rig.aim(s, Paw.bowPose(s));
    g.hero.rig.rest.getWorldPosition(this.rest);
    g.pet.root.position.set(pet.x, Paw.petHeight(t), pet.z);
    g.pet.root.rotation.y =
      pet.cool >= (s.skills.flutter ? 0.63 : 1.16) ? pet.a : turn(g.pet.root.rotation.y, pet.a, dt);
    g.petShade.position.set(pet.x, 0.018, pet.z);
    g.pet.pose(still?0:t);
    for (const e of s.enemies) {
      const a = this.actors.get(e.id);
      a.root.position.set(e.x, 0, e.z);
      a.shadow.position.set(e.x, 0.018, e.z);
      a.root.rotation.y = e.wind > 0 || e.dash > 0 ? e.a : turn(a.root.rotation.y, e.a, dt);
      a.pose(still?0:t+e.id, e, still);
      const bar = a.bar.firstElementChild;
      bar.style.transform = 'scaleX(' + Math.max(0, e.hp / e.max) + ')';
      bar.style.background = e.chill > 0 ? '#29e0fb' : e.burn > 0 ? '#ffa039' : '';
      this.project(
        a.bar,
        e.x,
        e.boss ? 3.55 : e.elite ? 2.57 : e.type >= 5 || e.type === 2 ? 1.85 : 1.49,
        e.z - e.r * (e.boss ? 1.13 : 1.21),
        -10,
      );
    }
    this.effects.draw(s, this.rest, dt);
    g.draw();
    this.numbers = this.numbers.filter((f) => {
      f.age += dt;
      if (f.age >= 0.51) {
        f.el.remove();
        return false;
      }
      const q = f.age / 0.51;
      this.project(f.el, f.x, f.y + q * 1.44, f.z, -13);
      f.el.style.opacity = String(1 - q * q);
      return true;
    });
  }
}
