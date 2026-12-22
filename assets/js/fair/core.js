'use strict';
// The rules are independent of the DOM. A held pointer is one undoable move.
const Arcade = (() => {
  const games = {};
  const range = (n, f = (i) => i) => Array.from({ length: n }, (_, i) => f(i));
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const dist = (x, y, a, b) => Math.hypot(a - x, b - y);
  function random(s, max) {
    s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0;
    return Math.floor((s.seed / 4294967296) * max);
  }
  function mix(s, arr) {
    const result = arr.slice();
    for (let i = result.length - 1; i > 0; i--) {
      let j = random(s, i + 1);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function add(id, rules) {
    games[id] = rules;
  }
  function fresh(id, l) {
    const s = {
      id,
      l,
      n: 0,
      goal: 1,
      seed: 11069 * l + id.length,
      t: 0,
      lives: 3,
      started: false,
      note: '',
      phase: 'play',
    };
    games[id].init(s);
    return s;
  }
  function score(s, n = 1) {
    s.n += n;
    if (s.n >= s.goal) s.phase = 'won';
  }
  function lose(s, msg) {
    s.note = msg;
    s.phase = 'lost';
  }
  function miss(s, msg) {
    s.note = msg;
    if (--s.lives <= 0) lose(s, msg);
  }
  function play(s, x, y, drag = false) {
    if (s.phase !== 'play') return;
    const g = games[s.id];
    const action = drag ? g.drag : g.tap;
    if (!action) return;
    s.started = true;
    action(s, x, y);
  }
  function advance(s, dt) {
    const rules = games[s.id];
    if (!s.started || !rules.step) return;
    while (dt > 0 && s.phase === 'play') {
      const d = Math.min(dt, rules.maxStep || 1 / 90);
      s.t += d;
      rules.step(s, d);
      dt -= d;
    }
  }
  // Directions follow the arrow pads, left, up, down, right.
  const dx = [-1, 0, 0, 1],
    dy = [0, -1, 1, 0];
  function grid(w, h, u, top = 300 - (h * u) / 2) {
    const left = 300 - (w * u) / 2;
    const index = (i, j) => (i >= 0 && j >= 0 && i < w && j < h ? j * w + i : -1);
    const at = (i) => [left + ((i % w) + 0.5) * u, top + (Math.floor(i / w) + 0.5) * u];
    const next = (i, d) => index((i % w) + dx[d], Math.floor(i / w) + dy[d]);
    const hit = (x, y) => index(Math.floor((x - left) / u), Math.floor((y - top) / u));
    const each = (fn) => {
      for (let i = 0; i < w * h; i++) fn(i, ...at(i));
    };
    return { at, next, hit, each, index, u, w, h };
  }
  function pick(x, y, n, cy = 537, width = 540, height = 88) {
    const k = Math.floor(((x - 300 + width / 2) * n) / width);
    return Math.abs(y - cy) <= height / 2 && k >= 0 && k < n ? k : -1;
  }
  return {
    games,
    add,
    fresh,
    play,
    advance,
    score,
    lose,
    miss,
    grid,
    pick,
    dx,
    dy,
    range,
    random,
    mix,
    dist,
    clamp,
  };
})();
if (typeof module !== 'undefined') module.exports = Arcade;
