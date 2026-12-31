'use strict';
(async () => {
  const V = Voyage,
    $ = (id) => document.getElementById(id);
  const id = new URL(location.href).searchParams.get('id'),
    chapter = ChapterCatalog.chapters[id];
  const game = (await (await fetch('../../games/manifest.json')).json()).find((g) => g.id === id);
  if (!game || !chapter) throw Error('Missing game');
  const load = (url) =>
    new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = url;
      el.onload = resolve;
      el.onerror = reject;
      document.head.append(el);
    });

  if (id === 'goldminer') {
    await load('../js/arcade-3d.js');
    await load('../js/miner-rig.js');
  }
  if (id === 'sudoku') await load('../../games/sudoku/engine.js');
  await load(chapter.file + '.js');
  if (chapter.file === 'field' && V.rules[id].extra) await load('../js/extras/' + id + '.js');
  if (['world', 'puzzles'].includes(chapter.file) && !['pvz', 'sudoku', 'colorsort', 'tangram'].includes(id)) {
    try {
      V.toy = (await import('./toys.js')).makeToys(V.ctx);
    } catch {
      V.toy = null; // The original illustrated pieces are always available.
    }
  }
  const rules = V.rules[id],
    canvas = $('scene'),
    c = canvas.getContext('2d', { alpha: false }),
    dialog = document.querySelector('dialog');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)'),
    back = document.createElement('canvas');
  // Track only the artwork that is travelling. The puzzle state, undo
  // history and save data already describe the new cell.
  const paths = new Map(), overlay = [];
  let owner;
  V.depart = (s, key, from, height=20, duration=.22) => {
    if (reduced.matches || s !== state) return;
    if (owner !== s) paths.clear();
    owner = s;
    paths.set(key, {from, height, duration, start:s.t});
  };
  V.place = (s,key,x,y,paint) => {
    const move = owner===s && paths.get(key);
    if (!move) return paint(x,y);
    const q = Math.min(1,Math.max(0,(s.t-move.start)/move.duration));
    const u = move.height<0 ? q*q : q*q*(3-2*q);
    const [a,b] = move.from;
    overlay.push(()=>paint(a+(x-a)*u,b+(y-b)*u-Math.max(0,move.height)*Math.sin(q*Math.PI)));
  };
  const prefix = 'childgame.chapter.' + id,
    storage = {
      get(name) {
        try {
          return JSON.parse(localStorage.getItem(prefix + '.' + name));
        } catch {
          return null;
        }
      },
      remove(name) {
        try {localStorage.removeItem(prefix+'.'+name);}catch {available=false;}
      },
      put(name, value) {
        try {
          localStorage.setItem(prefix + '.' + name, JSON.stringify(value));
        } catch {
          available = false;
        }
      },
    };
  let available = true,
    wins = ChapterCatalog.read(id),
    sound = storage.get('sound') !== false;
  const audio = createGameAudio({
    game: id,
    music: false,
    isEnabled: () => sound,
    isPlaying: () => false,
    isPaused: () => dialog.open,
  });
  let state,
    history = [],
    owners = new Map(),
    held = {},
    drag = null,
    frame = 0,
    last = 0,
    checkpoint = 0,
    shown = '',
    buttons = '',
    effects = [],
    active = false,
    settled = false;
  const copy = (s) => JSON.parse(JSON.stringify(s));
  document.title = game.title + ' · ' + chapter.title;
  document.querySelector('h1').textContent = game.title;
  document.querySelector('aside h2').textContent = chapter.title;
  document.body.dataset.zone = chapter.zone;
  document.body.style.setProperty('--cover', 'url("../../' + game.cover + '")');
  $('classic').href = '../../' + game.entry;
  $('loading').hidden = true;
  document.querySelector('main').hidden = false;
  canvas.setAttribute('aria-label', game.title + ' · ' + chapter.title);
  for (const type of ['contextmenu', 'dragstart', 'gesturestart', 'selectstart'])
    document.addEventListener(type, (e) => e.preventDefault());
  function save() {
    if (!state) return;
    const stage = state.phase === 'won' && wins.length < 8 ? nextLevel(state.l) : state.l;
    // Only the active level occupies the original save slot. Park a previous
    // round on a deliberate level change so a return trip never erases it.
    storage.put('save', { version: 1, stage, run: state.phase === 'play' ? state : null });
    checkpoint = state.t;
  }
  function clear() {
    held = {};
    owners.clear();
    drag = null;
    for (const b of document.querySelectorAll('.held')) b.classList.remove('held');
  }
  function stop() {
    if (state?.phase === 'play' && active) rules.cancel?.(state);
    clear();
    cancelAnimationFrame(frame);
    frame = last = 0;
    active = false;
  }
  function nextLevel(l) {
    for (let i = 1; i < 8; i++) {
      const n = ((l + i - 1) % 8) + 1;
      if (!wins.includes(n)) return n;
    }
    return l;
  }
  // A touch that finishes a level may dispatch a synthetic click after the dialog opens.
  let pressedButton = null;
  dialog.addEventListener('pointerdown', (e) => {
    pressedButton = e.target.closest('button');
  });
  dialog.addEventListener(
    'click',
    (e) => {
      if (e.detail && pressedButton !== e.target.closest('button')) {
        e.preventDefault();
        e.stopPropagation();
      }
      pressedButton = null;
    },
    true,
  );
  function modal(kind, title, text, actions, extra = []) {
    stop();
    save();
    shown = kind;
    pressedButton = null;
    dialog.dataset.mode = kind;
    $('title').textContent = title;
    $('message').textContent = text;
    $('tag').textContent = chapter.title + '　 /　 第 ' + state.l + ' 关';
    function render(el, items) {
      el.replaceChildren(
        ...items.map(([label, fn, cls = '']) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = label;
          b.className = cls;
          b.onclick = fn;
          return b;
        }),
      );
    }
    render($('extra'), extra);
    render(document.querySelector('.actions'), actions);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function play() {
    shown = '';
    dialog.close();
    last = 0;
    active = true;
    clear();
    canvas.focus({ preventScroll: true });
    wake();
  }
  function setLevel(l, saved) {
    stop();
    history = [];
    effects = [];
    buttons = '';
    settled = false;
    state = saved || V.fresh(id, l);
    if (rules.restore) rules.restore(state);
    V.use(back.getContext('2d'));
    V.scene(state, chapter.zone);
    V.use(c);
    paint(0);
    save();
  }
  function resumeLevel(l,run) {
    const kind=x=>Array.isArray(x)?'array':typeof x;
    let saved=run?.id===id && run.l===l && run.phase==='play' && Number.isFinite(run.t) && run.t>=0 ? run : null;
    if(saved && Object.entries(V.fresh(id,l)).some(([k,v])=>v!=null&&(saved[k]==null||kind(v)!==kind(saved[k]))))saved=null;
    try {setLevel(l,saved);}
    catch(error) {
      if(!saved)throw error;
      saved=null;
      setLevel(l);
    }
    // Remove the parked copy only after the regular save succeeds.
    if(available) storage.remove('parked.'+l);
    return !!saved;
  }
  function start(l) {
    const old=state;
    const changing=l!==old.l;
    if(changing && available && old.phase==='play' && (old.moves||old.t>1)){
      storage.put('parked.'+old.l,old);
      if(!available){confirmLevel(l);return;}
    }
    resumeLevel(l,changing ? storage.get('parked.'+l) : null);
    play();
    audio.effect('start');
  }
  function intro(resume) {
    modal(
      'start',
      chapter.title,
      (resume ? '继续第 ' + state.l + ' 关　' : '') + chapter.blurb + '。\n' + rules.guide,
      [
        ['选关', map],
        [resume ? '继续挑战' : '开始挑战', play, 'primary'],
      ],
    );
  }
  function map() {
    modal(
      'map',
      '选择关卡',
      '已通关 ' + wins.length + ' / 8　 ·　 '+(available?'带 ▶ 的关卡可以续玩':'本机存储不可用'),
      [['返回', backToPlay]],
      V.range(8, (i) => {
        const l = i + 1,
          done = wins.includes(l);
        return [
          (l!==state.l && storage.get('parked.'+l)?.phase==='play' ? '▶ ' : done ? '★ ' : '') + String(l).padStart(2, '0'),
          () => {
            if (l === state.l && state.phase === 'play') play();
            else confirmLevel(l);
          },
          (done ? 'done ' : '') + (state.l === l ? 'current' : ''),
        ];
      }),
    );
  }
  function confirmLevel(l) {
    if (state.phase !== 'play' || (!state.moves && state.t < 1) || (available && l!==state.l)) {
      start(l);
      return;
    }
    modal(
      'reset',
      l === state.l ? '重新挑战？' : '切换到第 ' + l + ' 关？',
      '会重新开始这一关。已经得到的星星会保留。',
      [
        ['取消', play],
        ['开始', () => start(l), 'primary'],
      ],
    );
  }
  function backToPlay() {
    if (state.phase === 'play') play();
    else result();
  }
  function pause() {
    if (!active) return;
    modal(
      'pause',
      '休息一下',
      state.goal || chapter.blurb,
      [['继续', play, 'primary']],
      [
        [
          '声音　' + (sound ? '开' : '关'),
          () => {
            sound = !sound;
            storage.put('sound', sound);
            audio.sync();
            if (sound) {
              audio.unlock(true);
              audio.effect('collect');
            }
            document.querySelector('#extra button').textContent = '声音　' + (sound ? '开' : '关');
          },
          'wide',
        ],
        ['选择关卡', map, 'wide'],
        ['回到大厅', () => $('home').click(), 'wide'],
      ],
    );
  }
  function help() {
    const hint = rules.hint?.(state) || rules.tip || chapter.blurb;
    modal('hint', '过关提示', rules.guide + '\n\n' + hint, [['继续挑战', play, 'primary']]);
  }
  function result() {
    const s = state,
      won = s.phase === 'won';
    modal(
      'result',
      won ? (wins.length === 8 ? '八关全通！' : '获得一颗星') : '再试一次',
      (s.note || chapter.blurb) +
        '\n已通关 ' +
        wins.length +
        ' / 8　 ·　 ' +
        (rules.live ? Math.ceil(s.t) + ' 秒' : s.moves + ' 次操作'),
      [
        ['选关', map],
        ['重玩', () => start(s.l), won ? '' : 'primary'],
        ...(won && wins.length < 8
          ? [['去第 '+nextLevel(s.l)+' 关', () => start(nextLevel(s.l)), 'primary']]
          : won
            ? [['回大厅', () => $('home').click(), 'primary']]
            : []),
      ],
    );
  }
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    if (shown === 'result') map();
    else backToPlay();
  });
  $('pause').onclick = pause;
  $('map').onclick = map;
  $('retry').onclick = () => confirmLevel(state.l);
  $('help').onclick = help;
  $('undo').hidden = !!rules.live || !!rules.noUndo;
  $('undo').onclick = () => {
    if (!active || !history.length) return;
    state = history.pop();
    clear();
    effects = [];
    save();
    paint(0);
    wake();
  };
  V.onEffect(({ x, y, color, sound: effect, label }) => {
    audio.effect(effect, { volume: 0.32 });
    if (!reduced.matches) effects.push({ x, y, color, label, age: 0, success: effect === 'finish' });
    if (effects.length > 18) effects.shift();
  });
  function paint(dt) {
    const s = state;
    c.save();
    c.setTransform(1.5, 0, 0, 1.5, 0, 0);
    c.drawImage(back, 0, 0);
    c.save();
    if(owner!==s || reduced.matches || s.phase!=='play') paths.clear();
    for(const [key,p] of paths) if(s.t-p.start>=p.duration) paths.delete(key);
    overlay.length=0;
    V.still = reduced.matches;
    V.artTime = V.still ? 0 : s.t;
    rules.draw(s, drag);
    for (const paint of overlay) paint();
    if (drag?.drop && Math.hypot(drag.x - drag.a, drag.y - drag.b) > 30) {
      c.setLineDash([8, 12]);
      V.L(drag.a, drag.b, drag.x, drag.y, '#fffbc1c4', 5);
      c.setLineDash([]);
      V.O(drag.x, drag.y, 26, '#ffffff2e', V.gold, 4);
    }
    c.restore();
    effects = effects.filter((e) => (e.age += dt) < 0.55);
    for (const e of effects) {
      const k = e.age / 0.55;
      c.globalAlpha = 1 - k;
      for (let i = 0; i < (e.success ? 40 : 9); i++) {
        let a = i * 2.4,
          r = (e.success ? 330 : 85) * (1 - (1 - k) ** 2) * (0.56 + (i % 4) / 6);
        V.star(
          e.x + r * Math.cos(a),
          e.y + r * Math.sin(a) + 68 * k * k,
          9 - k * 4,
          e.success ? V.colors[i % 6] : e.color,
          a + k * 3,
        );
      }
      if (e.label) V.T(e.label, e.x, e.y - 26 - k * 58, 32, V.white);
    }
    c.restore();
    function label(el, t) {
      if (el.textContent !== t) el.textContent = t;
    }
    label($('num'), '第 ' + String(s.l).padStart(2, '0') + ' 关');
    label($('total'), '★ ' + wins.length + ' / 8');
    label($('goal'), s.goal || chapter.blurb);
    label($('guide'), rules.guide);
    $('undo').disabled = !history.length;
    label($('foot'), available ? '自动保存　 ·　 进度保存在本机' : '本机存储不可用');
    if (canvas.getAttribute('aria-description') !== (s.goal || chapter.blurb))
      canvas.setAttribute('aria-description', s.goal || chapter.blurb);
    const controls = typeof rules.buttons === 'function' ? rules.buttons(s) : rules.buttons || [];
    const track = $('route');
    if (track.dataset.stage !== s.l + '-' + wins.join(',')) {
      track.dataset.stage = s.l + '-' + wins.join(',');
      track.replaceChildren(
        ...V.range(8, (i) => {
          const el = document.createElement('button');
          el.type='button';
          el.setAttribute('aria-label','第 '+(i+1)+' 关'+(wins.includes(i+1)?'，已通过':''));
          el.setAttribute('aria-pressed',String(i+1===s.l));
          el.onclick=()=>{if(active && i+1!==state.l){stop();confirmLevel(i+1);}};
          el.className = wins.includes(i + 1) ? 'complete' : i + 1 === s.l ? 'here' : '';
          el.textContent = wins.includes(i + 1) ? '★' : i + 1;
          return el;
        }),
      );
    }
    const sig = JSON.stringify(controls);
    if (buttons !== sig) {
      buttons = sig;
      $('controls').replaceChildren(
        ...controls.map(([key, text, on]) => {
          let b = document.createElement('button');
          b.dataset.key = key;
          b.textContent = text;
          if (on !== undefined) b.setAttribute('aria-pressed', !!on);
          return b;
        }),
      );
    }
    $('loading').hidden = true;
    const out = document.querySelector('output');
    out.hidden = !(s.ttl > 0);
    if (!out.hidden) label(out, s.msg);
  }
  function wake() {
    if (!frame && active && !document.hidden) frame = requestAnimationFrame(loop);
  }
  function finish() {
    if (settled) return;
    settled = true;
    if (state.phase === 'won') {
      wins = [...new Set([...wins, ...ChapterCatalog.read(id), state.l])];
      storage.put('wins', wins);
    }
    save();
    if (state.phase !== 'won' || wins.length === 8) {
      result();
      return;
    }
    const completed = state;
    stop();
    GameUX.queueNext({
      valid: () => state === completed && !active && !dialog.open,
      next: () => start(nextLevel(completed.l)),
      onCancel: () => {
        if (state === completed && !active && !dialog.open) result();
      },
    });
  }
  function loop(now) {
    frame = 0;
    if (!active || document.hidden) return;
    const dt = last ? Math.min(0.085, (now - last) / 1000) : 0;
    last = now;
    const s = state;
    if (s.phase === 'play') V.tick(s, dt, held);
    if (s.t - checkpoint > 3) save();
    paint(dt);
    if (s.phase !== 'play') {
      finish();
      return;
    }
    if (rules.live || effects.length || paths.size || s.ttl > 0 || rules.moving?.(s) || drag) wake();
    else last = 0;
  }
  function act(kind, ...args) {
    if (!active || state.phase !== 'play') return;
    const before = !rules.live && !rules.noUndo && (kind === 'tap' || kind === 'key') ? copy(state) : null;
    const ok = V.input(state, kind, ...args);
    if (ok && before) {
      history.push(before);
      if (history.length > 12) history.shift();
    }
    if (ok && kind !== 'move') {
      if (state.phase === 'play') save();
      if (kind !== 'up' && kind !== 'release') audio.effect('move', { volume: 0.13 });
    }
    if (state.phase !== 'play') {
      paint(0);
      finish();
      return;
    }
    wake();
    return ok;
  }
  function locate(e) {
    let b = canvas.getBoundingClientRect();
    return [
      V.clamp(((e.clientX - b.x) * 720) / b.width, 0, 719.99),
      V.clamp(((e.clientY - b.y) * 720) / b.height, 0, 719.99),
    ];
  }
  canvas.onpointerdown = (e) => {
    if (!active || drag || e.button !== 0) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = locate(e);
    drag = { x, y, a: x, b: y, id: e.pointerId };
    // Resolve swipes on release, so touching an adjacent tile cannot also move.
    if (!rules.swipe && !rules.aim && act('tap', x, y) && rules.drop && drag)
      drag.drop = rules.drop(state, x, y);
    wake();
  };
  canvas.onpointermove = (e) => {
    if (drag?.id === e.pointerId) {
      [drag.x, drag.y] = locate(e);
      act('move', drag.x, drag.y, drag.a, drag.b);
    }
  };
  function press(k, p, b) {
    if (!active || owners.has(p)) return;
    owners.set(p, k);
    held[k] = true;
    b?.classList.add('held');
    act('key', k);
  }
  function release(p) {
    const k = owners.get(p);
    if (!k) return;
    owners.delete(p);
    if ([...owners.values()].includes(k)) return;
    delete held[k];
    for (const b of $('controls').children) if (b.dataset.key === k) b.classList.remove('held');
    act('release', k);
  }
  $('controls').onpointerdown = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    press(b.dataset.key, e.pointerId, b);
  };
  $('controls').onclick = (e) => {
    if (e.detail === 0 && e.target.dataset.key) act('key', e.target.dataset.key);
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    document.addEventListener(type, (e) => {
      if (drag?.id === e.pointerId) {
        let d = drag;
        drag = null;
        if (type === 'pointerup') {
          const [x, y] = locate(e);
          const dx = x - d.a, dy = y - d.b, moved = Math.hypot(dx, dy) > 30;
          if (rules.swipe && moved)
            act('key', Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : (dy < 0 ? 'U' : 'D'));
          else if (rules.swipe || rules.aim || (moved && d.drop && d.drop(x, y))) act('tap', x, y);
          else act('up', x, y, d.a, d.b);
        } else act('cancel');
      }
      release(e.pointerId);
    });
  const code = {
    ArrowUp: 'U',
    ArrowDown: 'D',
    ArrowLeft: 'L',
    ArrowRight: 'R',
    KeyA: 'L',
    KeyD: 'R',
    KeyW: 'U',
    KeyS: 'D',
    Space: 'A',
    KeyX: 'B',
    KeyZ: 'A',
    Digit1: '1',
    Digit2: '2',
    Digit3: '3',
  };
  addEventListener('keydown', (e) => {
    if (!active) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      pause();
      return;
    }
    if (!code[e.code] || (e.target.tagName === 'BUTTON' && e.code === 'Space')) return;
    e.preventDefault();
    press(code[e.code], e.code);
  });
  addEventListener('keyup', (e) => release(e.code));
  addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  addEventListener('pagehide', () => {
    stop();
    save();
  });
  addEventListener('pageshow', (e) => {
    if (e.persisted && !dialog.open) intro(true);
  });
  back.width = back.height = 720;
  const data = storage.get('save');
  let l = Number.isInteger(data?.stage) && data.stage >= 1 && data.stage <= 8 ? data.stage : 1;
  const saved = resumeLevel(l, (data?.version===1 && data.run) || storage.get('parked.'+l));
  intro(!!saved && (state.moves > 0 || state.t > 1));
  window.ChapterGame = { snapshot: () => copy(state), status: () => shown, won: () => wins.slice() };
})().catch((e) => {
  document.getElementById('loading').textContent = '未能打开新篇章，请返回大厅重新进入。';
  console.error(e);
});
