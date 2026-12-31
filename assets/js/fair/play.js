'use strict';
(() => {
  const el = (id) => document.getElementById(id);
  const id = document.body.dataset.game,
    game = Arcade.games[id],
    board = el('board'),
    context = board.getContext('2d');
  const key = 'childgame.fair.' + id + '.v1';
  const showLives = (game.step && id !== 'bankshot') || ['flagduel', 'breeze'].includes(id);
  const stages = ['cushion','twinhike','den','leapfrog','fourfall','campfire','minnows','mooninn'].includes(id) ? 12 : 6;
  const levels = Arcade.range(stages,i=>i+1);
  let render3d, start, aim;
  let sound = true,
    level = 1,
    passed = [],
    paused = false,
    history = [],
    s,
    owner = null,
    raf = 0,
    last = 0,
    previous = '',
    result = '',
    effects = [];
  try {
    let saved = JSON.parse(localStorage.getItem(key));
    if (saved && Number.isInteger(saved.level) && saved.level >= 1 && saved.level <= stages) level = saved.level;
    if (Array.isArray(saved?.passed))
      passed = [...new Set(saved.passed.filter((x) => Number.isInteger(x) && x > 0 && x <= stages))];
    sound = saved?.sound !== false;
  } catch {}
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify({ level, passed, sound }));
    } catch {}
  };
  const blocked = () => paused || document.hidden || GameUX.isMenuOpen();
  const audio = createGameAudio({
    game: id,
    music: false,
    isEnabled: () => sound,
    isPlaying: () => s?.phase === 'play',
    isPaused: blocked,
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  Arcade.setContext(context);
  context.scale(board.width / 600, board.height / 600);
  function info() {
    el('level').textContent = '第 ' + level + ' 关';
    el('pins').innerHTML = Arcade.range(
      stages,
      (i) =>
        '<button type="button" aria-label="第 ' + (i + 1) + ' 关' +
        (passed.includes(i + 1) ? '，已完成' : '') + '" aria-pressed="' + (level === i + 1) + '" class="' +
        (passed.includes(i + 1) ? 'done' : '') +
        (level === i + 1 ? ' current' : '') +
        '">' +
        (passed.includes(i + 1) ? '★' : i + 1) +
        '</button>',
    ).join('');
    el('levels').innerHTML = Arcade.range(
      stages,
      (i) =>
        '<option value="' +
        (i + 1) +
        '">第 ' +
        (i + 1) +
        ' 关' +
        (passed.includes(i + 1) ? '  ★' : '') +
        '</option>',
    ).join('');
    el('levels').value = level;
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = last = 0;
    owner = null;
    start = aim = null;
    effects = [];
    audio.sync();
  }
  function reset(l) {
    GameUX.cancelNext();
    stop();
    history = [];
    paused = false;
    level = l;
    s = Arcade.fresh(id, l);
    previous = result = '';
    save();
    info();
    draw();
  }
  function undo() {
    if (!history.length || blocked()) return;
    GameUX.cancelNext();
    stop();
    s = JSON.parse(history.pop());
    result = '';
    draw();
  }
  function next() {
    reset(destination());
  }
  function destination() {
    return levels.find(n=>n>level&&!passed.includes(n)) || levels.find(n=>!passed.includes(n)) || 1;
  }
  function overlay() {
    const pending = GameUX.transitioning();
    const key = s.phase + paused + pending;
    if (result === key) return;
    result = key;
    const won = s.phase === 'won',
      lost = s.phase === 'lost';
    el('pause').disabled = lost || won;
    el('pause').textContent = paused ? '继续' : '暂停';
    el('overlay').hidden = pending || !(won || lost || paused);
    if (el('overlay').hidden) return;
    el('outcome').textContent = paused
      ? '休息一下'
      : won
        ? passed.length === stages
          ? '全部通关啦！'
          : '闯关成功！'
        : '再试一次';
    el('detail').textContent = paused
      ? el('guide').textContent
      : won
        ? '已经点亮 ' + passed.length + ' / ' + stages + ' 颗星'
        : s.note;
    el('resume').textContent = paused
      ? '继续游戏'
      : won && passed.length < stages
        ? '去第 ' + destination() + ' 关'
        : won
          ? '从头再玩'
          : '再来一次';
    el('retry').hidden = !won;
    el('backstep').hidden = !lost || !history.length;
  }
  function finish() {
    // A tap can win while the previous frame is still queued.
    cancelAnimationFrame(raf);
    raf = last = 0;
    effects = [];
    if (s.phase === 'won') {
      if (!passed.includes(level)) passed.push(level);
      Stamps.earn(level);
      save();
      info();
      audio.effect('finish', { volume: 0.16 });
      if (passed.length < stages) {
        const winner = s;
        GameUX.queueNext({
          next,
          valid: () => s === winner && s.phase === 'won' && !blocked(),
          onCancel: () => { if (s === winner) overlay(); },
        });
      }
    } else audio.effect('over', { volume: 0.1 });
  }
  function draw() {
    const display = [s.note, s.n, s.lives, history.length, s.phase, paused].join('|');
    if (previous !== display) {
      previous = display;
      el('message').textContent = s.note;
      el('count').textContent =
        s.goal === 1 ? (s.phase === 'won' ? '已完成' : '挑战中') : Math.min(s.goal, s.n) + ' / ' + s.goal;
      el('meter').style.width = 100 * Math.min(1, s.phase === 'won' ? 1 : s.n / s.goal) + '%';
      el('hearts').textContent = showLives ? '♥'.repeat(Math.max(0, s.lives)) : '';
      el('undo').disabled = !history.length || paused;
      overlay();
    }
    context.save();
    if(!render3d?.(s,aim)) game.draw(s);
    context.restore();
    for (let p of effects) Arcade.star(p.x + p.vx * p.age, p.y - 108 * p.age, 12 * (1 - p.age / 0.45));
    const moving = game.step && s.started && (!game.moving || game.moving(s));
    if (!raf && !blocked() && s.phase === 'play' && (effects.length || moving || render3d?.moving))
      raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    raf = 0;
    if (blocked()) return;
    const d = last ? Math.min(0.075, (now - last) / 1000) : 0;
    last = now;
    const n = s.n,
      lives = s.lives;
    Arcade.advance(s, d);
    effects = effects.filter((p) => (p.age += d) < 0.45);
    feedback(n, lives);
    draw();
    if (!raf) last = 0;
  }
  function feedback(n, lives, x, y) {
    if (s.phase !== 'play') {
      finish();
      return;
    }
    if (s.n > n) {
      audio.effect('collect', { volume: 0.14 });
      if (x && !reduced.matches) effects = [-95, 0, 95].map((vx) => ({ x, y, vx, age: 0 }));
    } else if (s.lives < lives) audio.effect('hit', { volume: 0.12 });
    else if (x) audio.effect('move', { volume: 0.07 });
  }
  function act(x, y, drag = false) {
    if (blocked() || s.phase !== 'play') return;
    const before = game.step || drag ? null : JSON.stringify(s);
    const n = s.n,
      lives = s.lives;
    Arcade.play(s, x, y, drag);
    if(before && render3d && !reduced.matches && s.phase==='play') render3d.move(s,JSON.parse(before));
    // Selecting a piece is not a move. A single undo restores both sides.
    if (before && before !== JSON.stringify(s) && (!game.targets || s.sel < 0)) {
      history.push(before);
      if (history.length > 48) history.shift();
    }
    feedback(n, lives, drag && s.n === n ? null : x, y);
    draw();
  }
  function pointer(e) {
    const rect = board.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * 600) / rect.width,
      y = ((e.clientY - rect.top) * 600) / rect.height;
    if (x >= 0 && x < 600 && y >= 0 && y < 600) return {x,y};
    return null;
  }
  // A winning touch can synthesize a click on the newly revealed replay
  // button. Require the press to have started inside the result panel.
  let resultPress = false;
  document.addEventListener(
    'pointerdown',
    (e) => {
      resultPress = el('result').contains(e.target);
    },
    true,
  );
  el('overlay').addEventListener(
    'click',
    (e) => {
      if (e.detail && !resultPress) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  board.onpointerdown = (e) => {
    if (owner !== null || blocked() || e.button !== 0) return;
    owner = e.pointerId;
    board.setPointerCapture(owner);
    start=pointer(e);
    if(!start) return;
    if(id==='cushion'||id==='twinhike'||id==='fourfall') {
      aim=start; draw(); return;
    }
    act(start.x,start.y);
  };
  board.onpointermove = (e) => {
    if(e.pointerId!==owner || !start) return;
    const pos=pointer(e);
    if(game.drag && pos) act(pos.x,pos.y,true);
    else if(id==='cushion'||id==='fourfall'){aim=pos;draw();}
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    board.addEventListener(type, (e) => {
      if (e.pointerId !== owner) return;
      owner=null;
      const pos=type==='pointerup' ? pointer(e) : null;
      const from=start;
      aim=start=null;
      if(!pos||!from){draw();return;}
      const dx=pos.x-from.x, dy=pos.y-from.y;
      if(id==='twinhike' && Math.hypot(dx,dy)>32) {
        const dir=Math.abs(dx)>Math.abs(dy)?dx<0?0:3:dy<0?1:2;
        act(98+dir*135,537);
      } else if(['cushion','twinhike','fourfall'].includes(id)) act(pos.x,pos.y);
      else if(game.targets && s.sel>=0 && Math.hypot(dx,dy)>48) act(pos.x,pos.y);
    });
  function pause(value) {
    if (s.phase !== 'play') return;
    paused = value;
    stop();
    draw();
  }
  GameUX.configure({
    suspend: stop,
    resume: () => {
      if (!document.hidden) draw();
    },
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause(true);
  });
  for (const event of ['blur', 'pagehide']) addEventListener(event, () => pause(true));
  el('pause').onclick = () => pause(!paused);
  el('resume').onclick = () => (paused ? pause(false) : s.phase === 'won' ? next() : reset(level));
  el('levels').onchange = (e) => reset(+e.target.value);
  el('restart').onclick = el('retry').onclick = () => reset(level);
  el('sound').onclick = () => {
    sound = audio.toggle();
    if (sound) audio.unlock();
    audio.sync();
    save();
  };
  el('undo').onclick = el('backstep').onclick = undo;
  el('undo').hidden = !!game.step;
  document.addEventListener('keydown', (e) => {
    if (e.target.closest?.('button,a,select') || e.repeat || GameUX.isMenuOpen()) return;
    const d = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'].indexOf(e.key);
    if (d >= 0 && (game.directions || id === 'busbay')) {
      e.preventDefault();
      act(98 + d * 135, 537);
    }
    if (e.code === 'Space' && game.step) {
      e.preventDefault();
      act(300, 300);
    }
    if (e.key === 'Escape') pause(!paused);
  });
  window.FairGame = { snapshot: () => JSON.parse(JSON.stringify(s)), paused: blocked };
  reset(level);
  if(stages===12) {
    el('pins').onclick=e=>{
      const pin=e.target.closest('button');
      if (!pin || blocked()) return;
      const dest=[...el('pins').children].indexOf(pin)+1;
      if (dest!==level) reset(dest);
    };
    import('./islands.js').then(({islands})=>{
      render3d=islands(board,context,id,draw);
      draw();
    }).catch(error=>{
      console.warn('3D board unavailable',error);
      render3d=null;
      board.parentNode.querySelector('.miniatures')?.remove();
      draw();
    });
  }
})();
