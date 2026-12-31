const paths = {
  home: 'M3 11 12 3 21 11V21H15V14H9V21H3Z',
  mark: 'M2 4 9 20H15L22 4H17L12 15 7 4ZM11 5H13L12 8Z',
  pause: 'M7 4V20M9 4V20M15 4V20M17 4V20',
  cog: 'M10 2H14L15 5 18 6 21 6 23 10 20 12 21 15 22 17 19 20 16 19 14 22H10L8 19 5 20 2 17 4 13 1 10 3 6 6 6 9 5ZM16 12A4 4 0 1 1 8 12 4 4 0 1 1 16 12Z',
  aim: 'M20 12A8 8 0 1 1 4 12 8 8 0 1 1 20 12ZM12 1V7M23 12H17M12 23V17M1 12H7M12 12H12.2',
  scope: 'M21 12A9 9 0 1 1 3 12 9 9 0 1 1 21 12ZM12 0V9M24 12H15M12 24V15M0 12H9',
  jump: 'M4 12 12 4 20 12M4 20 12 12 20 20',
  reload: 'M20 10A8 8 0 1 0 19 17M20 4V10H14',
  pulse: 'M4 4H9V13A3 3 0 1 0 15 13V4H20V13A8 8 0 1 1 4 13ZM4 9H9M15 9H20',
  lock: 'M5 10H19V21H5ZM8 10V7A4 4 0 1 1 16 7V10M12 14V17',
  play: 'M4 4 12 12 4 20M12 4 20 12 12 20',
  bolt: 'M13 2 4 14H11L10 22 20 9H13Z',
  shield: 'M12 2 21 6V12Q21 18 12 22Q3 18 3 12V6ZM8 12 11 15 16 9',
  cube: 'M3 7 12 2 21 7V17L12 22 3 17ZM3 7 12 12 21 7M12 12V22',
  boss: 'M4 7 8 4H16L20 7V17L16 21H8L4 17ZM4 9 1 6V13L4 15M20 9 23 6V13L20 15M8 11 10 12M16 11 14 12M10 17H14',
  ammo: 'M4 20V6L7 2 10 6V20ZM14 20V6L17 2 20 6V20ZM4 16H10M14 16H20',
  plus: 'M9 3H15V9H21V15H15V21H9V15H3V9H9Z',
  snow: 'M12 1V23M3 6 21 18M3 18 21 6M9 3 12 6 15 3M9 21 12 18 15 21',
  check: 'M4 12 10 18 21 5',
  book: 'M3 4H9L12 6 15 4H21V20H15L12 22 9 20H3ZM12 6V22',
};
export const icon = (k) =>
  `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const $ = (q) => document.querySelector(q),
  put = (q, t) => {
    const el = $(q);
    if (el.textContent !== String(t)) el.textContent = t;
  };
const C = Storm;
export class Hud {
  constructor() {
    this.canvas = $('#hud');
    this.c = this.canvas.getContext('2d');
    this.hit = 0;
    this.damage = 0;
    this.ttl = 0;
    for (const i of document.querySelectorAll('[data-icon]')) i.innerHTML = icon(i.dataset.icon);
  }
  note(msg, seconds = 2) {
    put('#notice', msg);
    this.ttl = seconds;
  }
  resize() {
    const k = Math.min(devicePixelRatio, 1.6);
    this.canvas.width = innerWidth * k;
    this.canvas.height = innerHeight * k;
    this.c.setTransform(k, 0, 0, k, 0, 0);
  }
  update(s, view, dt) {
    const { w, h } = view,
      p = s.p,
      i = p.weapon,
      c = this.c,
      cx = w / 2,
      cy = h / 2;
    c.clearRect(0, 0, w, h);
    this.ttl -= dt;
    if (this.ttl <= 0) put('#notice', '');
    put('#wave', '0' + (s.level + 1));
    put('#task', C.objective(s));
    for (const k of ['hp', 'shield']) {
      const n = k === 'hp' ? p.hp : p.armor;
      put('#' + k, Math.ceil(n));
      const b = $('#' + k + '+div b');
      b.style.width = (n / (k === 'hp' ? 100 : p.maxArmor)) * 100 + '%';
    }
    put('#weapon small', i + 1 + '  ' + C.guns[i].name);
    put(
      '#weapon strong',
      p.reload ? '换弹 ' + p.reload.toFixed(1) : p.ammo[i] + ' / ' + (i === 3 ? '∞' : p.stock[i]),
    );
    put('#magnet b', p.held ? '反射' : p.magnet > 0 ? Math.ceil(p.magnet) + 's' : '');
    $('#magnet').disabled = !!p.magnet;
    $('#scope').setAttribute('aria-pressed', String(p.scoped));
    const circle = (x, y, r, color, fill = true) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = c.strokeStyle = color;
      fill ? c.fill() : c.stroke();
    };
    const line = (a, b, x, y, color, width = 2) => {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.beginPath();
      c.moveTo(a, b);
      c.lineTo(x, y);
      c.stroke();
    };
    const txt = (text, x, y, color = '#fff', size = 14) => {
      c.font = '900 ' + size + 'px Arial, sans-serif';
      c.textAlign = 'center';
      c.lineWidth = 3;
      c.strokeStyle = '#082036cc';
      c.strokeText(text, x, y);
      c.fillStyle = color;
      c.fillText(text, x, y);
    };
    const marker = (e, str, color) => {
      const top = view.project({ x: e.x, y: e.y + 1.34, z: e.z });
      if (!top.seen || top.x < 40 || top.x > w - 40 || top.y < 60 || top.y > h - 48) return;
      txt(str + '  ' + Math.round(C.dist(e, p)) + 'm', top.x, top.y, color, 13);
      txt('◆', top.x, top.y + 16, color, 13);
    };
    const boss = s.units.find((u) => u.k === 'b');
    for (const e of s.units) {
      if (e.k === 't') marker(e, '反应堆', '#ffda46');
      if (!e.speed) continue;
      const v = view.project({ x: e.x, y: e.y + (e.k === 'b' ? 2.04 : 0.77), z: e.z });
      if (!v.seen || !C.visible(s, p, e)) continue;
      if (e.k !== 'b') {
        c.fillStyle = '#152236cb';
        c.fillRect(v.x - 22, v.y - 3, 44, 5);
        c.fillStyle = '#ff7657';
        c.fillRect(v.x - 21, v.y - 2, (42 * e.hp) / e.max, 3);
      }
      if (e.wind > 0)
        txt(
          e.k === 's' ? '锁定' : e.attack === 'dash' ? '冲撞' : e.attack === 'rocket' ? '导弹' : '!',
          v.x,
          v.y - 9,
          '#ffdc4f',
          17,
        );
    }
    // Highlight the closest objective at the edge of the view when it's behind
    // the player. The compass uses world yaw, so the cue also works while scoped.
    const targets = s.level === 3 && s.progress === 3 ? [s.exit]
      : s.level === 3 ? s.drops.filter(d => d.k==='cell')
      : s.units.filter(e => s.level===1 ? e.k==='t' : e.speed);
    const nearest = targets.reduce((best,e)=>!best || C.dist(e,p)<C.dist(best,p) ? e : best,null);
    if(nearest && !p.scoped) {
      const angle=Math.atan2(nearest.x-p.x,p.z-nearest.z)-p.yaw;
      const bearing=Math.atan2(Math.sin(angle),Math.cos(angle));
      if (Math.abs(bearing)>1.02) {
        const side=Math.sign(bearing),x=cx+side*(cx-33);
        const col=s.level===3?'#74fff4':'#ffdf55';
        c.save();
        circle(x,cy,18,'#09233bcd');
        line(x-4*side,cy-8,x+5*side,cy,col,4);
        line(x-4*side,cy+8,x+5*side,cy,col,4);
        txt(Math.round(C.dist(nearest,p))+'m',x,cy+35,col,13);
        c.restore();
      }
    }
    for (const d of s.drops) if (d.k === 'cell') marker(d, '电芯', '#75ffff');
    if (s.level === 3 && s.progress === 3) marker(s.exit, '撤离', '#76ff9a');
    if (s.level === 2) marker(s.tower, '中继塔', '#8ef6ff');
    for (const a of view.hits) {
      const e = view.project(a.p);
      if (e.seen)
        txt(
          (a.weak ? '✦ ' : '') + a.value,
          e.x + 22,
          e.y - 32 - 78 * (0.53 - a.life),
          a.weak ? '#ffda3c' : 'white',
          a.weak ? 21 : 15,
        );
    }
    if (i === 2 && view.ads > 0.88) {
      const r = Math.min(w, h) * 0.425;
      c.beginPath();
      c.rect(0, 0, w, h);
      c.arc(cx, cy, r, 0, Math.PI * 2, true);
      c.fillStyle = '#030812f3';
      c.fill('evenodd');
      circle(cx, cy, r * 0.94, '#142a38', false);
      for (const q of [-1, 1]) {
        line(cx + q * r, cy, cx + q * 8, cy, '#0b202d');
        line(cx, cy + q * r, cx, cy + q * 8, '#0b202d');
      }
    }
    if (view.pulse > 0) {
      c.lineWidth = 14;
      c.globalAlpha = view.pulse * 1.5;
      circle(cx, cy, (1 - view.pulse / 0.44) * w * 0.62, '#66ffff', false);
      c.globalAlpha = 1;
    }
    this.damage = Math.max(0, this.damage - dt);
    if (this.damage > 0) {
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(cx, cy));
      g.addColorStop(0.44, '#ff321000');
      g.addColorStop(1, '#ff3210b0');
      c.globalAlpha = this.damage * 1.8;
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 1;
      c.beginPath();
      c.lineWidth = 6;
      c.strokeStyle = '#ff5338';
      const a = s.heading - p.yaw - Math.PI / 2;
      c.arc(cx, cy, Math.min(cx, cy) * 0.47, a - 0.39, a + 0.39);
      c.stroke();
    }
    if (boss) {
      const y = w < h ? 143 : h < 560 ? 69 : 95,
        L = Math.min(w * 0.53, 354);
      txt('钢铁巨兽   /   ' + ['', 'I', 'II', 'III'][boss.phase], cx, y, '#fff', 14);
      c.fillStyle = '#0a1a2ccf';
      c.fillRect(cx - L / 2, y + 6, L, 9);
      c.fillStyle = '#ff6534';
      c.fillRect(cx - L / 2 + 2, y + 8, ((L - 4) * boss.hp) / boss.max, 5);
    }
    // Project the current dispersion into HUD pixels, keeping the centre dot
    // on the same ray as the camera while the weapon kicks and settles.
    const focal = h / (2 * Math.tan((view.eye.fov * Math.PI) / 360));
    const pulse = p.recoil.strength * Math.exp(-p.recoil.age / C.guns[i].recoil.spring);
    const spread = 6 + Math.min(30, C.spread(p) * focal) + 8 * pulse + (i === 1 ? 10 : 0);
    const mark = this.hit > 0;
    this.hit = Math.max(0, this.hit - dt);
    const target = C.trace(s, C.direction(p.yaw, p.pitch)).unit;
    const color = mark ? '#ffcf42' : target ? '#ff725a' : 'white';
    c.save();
    c.translate(cx, cy);
    if (mark) c.rotate(Math.PI / 4);
    c.shadowColor = '#0d1f38';
    c.shadowBlur = 3;
    if (!p.scoped || mark)
      for (let j = 0; j < 4; j++) {
        c.rotate(Math.PI / 2);
        line(spread, 0, spread + 8, 0, color, 2.5);
      }
    circle(0, 0, 3.1, '#081b2e');
    circle(0, 0, 2.1, p.scoped ? '#ff4942' : color);
    c.restore();
    if (p.reload) {
      c.beginPath();
      c.lineWidth = 3;
      c.strokeStyle = '#ffcf42';
      c.arc(cx, cy, 25, -Math.PI / 2, 2 * Math.PI * (1 - p.reload / C.guns[i].reload) - Math.PI / 2);
      c.stroke();
    }
    if (p.held || s.bullets.some((b) => b.rocket)) {
      const prompt = p.held
        ? '磁力反射  ·  对准目标按 Q / 手套'
        : p.magnet > 0
          ? '手套冷却中  ·  横移躲避'
          : C.catchable(s)
            ? '立即按 Q / 手套捕获'
            : '导弹来袭  ·  等待靠近';
      txt(prompt, cx, cy - 54, '#70fbff', 14);
    }
    // Rotating radar with cover silhouettes and a fixed heading.
    const R = Math.min(64, w * 0.087, h * 0.113),
      u = R / 20;
    c.save();
    c.translate(Math.max(12, w * 0.03) + R, Math.max(12, h * 0.03) + R);
    circle(0, 0, R, '#041a30bd');
    c.lineWidth = 1.5;
    circle(0, 0, R, '#d2f8ff88', false);
    c.clip();
    c.rotate(-p.yaw);
    const dot = (e, r, col) => {
      let x = (e.x - p.x) * u,
        z = (e.z - p.z) * u;
      const f = Math.max(1, Math.hypot(x, z) / (R - r - 2));
      circle(x / f, z / f, r, col);
    };
    c.fillStyle = '#8ba7b881';
    for (const b of s.boxes)
      c.fillRect((b.x - b.w / 2 - p.x) * u, (b.z - b.d / 2 - p.z) * u, b.w * u, b.d * u);
    for (const e of s.units)
      if (e.k !== 'o') dot(e, e.k === 'b' ? 6 : 3.5, e.k === 't' ? '#fed431' : '#ff6853');
    for (const d of s.drops) if (d.k === 'cell') dot(d, 4, '#56eeff');
    if (s.level === 2) dot(s.tower, 5, '#68e8ff');
    if (s.level === 3 && s.progress === 3) dot(s.exit, 5, '#69ff94');
    c.rotate(p.yaw);
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(0, -7);
    c.lineTo(-5, 6);
    c.lineTo(0, 3);
    c.lineTo(5, 6);
    c.fill();
    c.restore();
  }
}
