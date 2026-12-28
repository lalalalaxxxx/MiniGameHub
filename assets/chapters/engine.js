/* Campaign simulation. Units are logical board pixels and seconds. */
(function (root) {
  const rules = {},
    clamp = (v, a, b) => Math.max(a, Math.min(v, b)),
    range = (n, f = (i) => i) => Array.from({ length: n }, (_, i) => f(i)),
    dist = (x, y, a, b) => Math.hypot(x - a, y - b),
    dirs = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ],
    tau = Math.PI * 2;
  function rand(s, n) {
    s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
    const x = s.rng / 4294967296;
    return n === undefined ? x : Math.floor(x * n);
  }
  function pick(s, list) {
    return list[Math.floor(rand(s) * list.length)];
  }
  function shuffle(s, list) {
    const a = list.slice();
    for (let k = a.length - 1; k > 0; k--) {
      const j = Math.floor(rand(s) * (k + 1));
      [a[j], a[k]] = [a[k], a[j]];
    }
    return a;
  }
  function grid(w, h, u, cy = 360, cx = 360) {
    const x0 = cx - ((w - 1) * u) / 2,
      y0 = cy - ((h - 1) * u) / 2;
    const at = (i) => [x0 + (i % w) * u, y0 + Math.floor(i / w) * u],
      index = (a, b) => (a >= 0 && b >= 0 && a < w && b < h ? b * w + a : -1);
    return {
      w,
      h,
      u,
      at,
      index,
      hit: (x, y) => index(Math.round((x - x0) / u), Math.round((y - y0) / u)),
      next: (i, d) => index((i % w) + dirs[d][0], Math.floor(i / w) + dirs[d][1]),
      each: (f) => {
        for (let i = 0; i < w * h; i++) f(i, ...at(i));
      },
    };
  }
  function add(id, g) {
    if (rules[id]) throw Error(id);
    rules[id] = g;
  }
  function fresh(id, l = 1) {
    if (!rules[id] || !(l >= 1 && l <= 8 && Number.isInteger(l))) throw Error('Invalid campaign');
    const rng = [...id].reduce((n, ch) => (Math.imul(n, 31) + ch.charCodeAt(0)) >>> 0, Math.imul(94377, l));
    const s = { id, l, rng, t: 0, phase: 'play', moves: 0, score: 0, goal: '', note: '', msg: '', ttl: 0 };
    rules[id].init(s);
    return s;
  }
  let emit = () => {};
  function fx(s, x, y, color = '#ffe087', sound = 'collect', label = '') {
    emit({ x, y, color, sound, label });
  }
  function note(s, msg, seconds = 2) {
    s.msg = msg;
    s.ttl = seconds;
  }
  function win(s, detail = '') {
    if (s.phase === 'play') {
      s.phase = 'won';
      s.note = detail;
      fx(s, 360, 300, '#ffc855', 'finish');
    }
  }
  function lose(s, detail) {
    if (s.phase === 'play') {
      s.phase = 'lost';
      s.note = detail;
      fx(s, 360, 330, '#ff7e73', 'over');
    }
  }
  function input(s, type, ...args) {
    const g = rules[s.id];
    if (s.phase !== 'play' || !g[type]) return false;
    if (g[type](s, ...args) === false) return false;
    if (type === 'tap' || type === 'key') s.moves++;
    return true;
  }
  function tick(s, dt, keys = {}) {
    const g = rules[s.id];
    for (let left = dt; left > 1e-7 && s.phase === 'play'; left -= 1 / 90) {
      const d = Math.min(left, 1 / 90);
      s.t += d;
      if (s.ttl > 0) s.ttl -= d;
      g.step?.(s, d, keys);
    }
  }
  const api = {
    rules,
    add,
    range,
    rand,
    pick,
    shuffle,
    tau,
    dist,
    dirs,
    grid,
    clamp,
    fx,
    note,
    win,
    lose,
    input,
    tick,
    fresh,
    onEffect(fn) {
      emit = fn;
    },
  };
  if (typeof module === 'object') module.exports = api;
  else root.Voyage = api;
})(globalThis);
