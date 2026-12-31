import { View } from './view.js';
import { Hud, icon } from './hud.js';
const C = Storm,
  $ = (q) => document.querySelector(q),
  world = $('#world'),
  hud = new Hud(),
  panel = $('#modal'),
  box = $('article');
const key = 'childgame.storm.v1',
  saveKey = key + '.mission';
let state = null,
  mode = 'title',
  screen = '',
  touch = matchMedia('(pointer:coarse)').matches;
let automaticSet = false;
let options = { sound: true, assist: true, auto: touch, reload: true, hard: false, done: [], chosen: 0 };
let resumeData = null,
  storageOK = true,
  latestSave = null;
function read() {
  try {
    const saved = localStorage.getItem(key);
    let data;
    try {
      data = JSON.parse(saved);
    } catch {
      /* Ignore damaged preferences without blocking future saves. */
    }
    if (data) {
      automaticSet = data.autoSet === true;
      for (const k of ['sound', 'assist', 'auto', 'reload', 'hard'])
        if (typeof data[k] === 'boolean') options[k] = data[k];
      if (Array.isArray(data.done))
        options.done = [...new Set(data.done.filter((v) => Number.isInteger(v) && C.missions[v]))];
      if (Number.isInteger(data.chosen) && C.missions[data.chosen] && unlocked(data.chosen))
        options.chosen = data.chosen;
    }
    latestSave = localStorage.getItem(saveKey);
    resumeData = restore(latestSave);
    if (resumeData) {
      options.chosen = resumeData.level;
      options.hard = resumeData.hard;
    }
  } catch {
    storageOK = false;
  }
}
function unlocked(i) {
  return !i || options.done.includes(i - 1) || options.done.includes(i);
}
function restore(text) {
  try {
    const s = JSON.parse(text);
    if (
      !s ||
      !Number.isInteger(s.level) ||
      !C.missions[s.level] ||
      !unlocked(s.level) ||
      !['play', 'pick'].includes(s.phase) ||
      !Number.isInteger(s.wave) ||
      !Number.isInteger(s.squad) ||
      !C.missions[s.level].waves[s.wave]?.split(' ')[s.squad]
    )
      return null;
    const original = C.create(s.level);
    const numbers = (a, f) => f.split(' ').every((k) => Number.isFinite(a[k]));
    const pos = (a) => numbers(a, 'x y z') && Math.max(Math.abs(a.x), Math.abs(a.z)) <= 17;
    if (
      !pos(s.p) ||
      !numbers(s.p, 'hp armor maxArmor yaw pitch vy hurt walk speed timer magnet reload') ||
      !numbers(s, 't waveClock serial seed progress shots kills hit heading squad arrival') ||
      s.p.hp <= 0 ||
      !Number.isInteger(s.p.weapon) ||
      !C.guns[s.p.weapon]
    )
      return null;
    if (
      ![s.p.ammo, s.p.stock].every(
        (a) => Array.isArray(a) && a.length === 4 && a.slice(0, 3).every(Number.isFinite),
      ) ||
      !Number.isFinite(s.p.ammo[3])
    )
      return null;
    if (
      !s.p.ammo.every((n, i) => Number.isInteger(n) && n >= 0 && n <= C.guns[i].cap) ||
      s.p.hp > 100 ||
      s.p.maxArmor <= 0 ||
      s.p.pitch > 1.6 ||
      s.p.pitch < -1.6
    )
      return null;
    if (
      !pos(s.tower) ||
      !Number.isFinite(s.tower.hp) ||
      !Array.isArray(s.units) ||
      s.units.length > 50 ||
      !s.units.every(
        (e) =>
          pos(e) &&
          Object.hasOwn(C.types, e.k) &&
          numbers(e, 'hp r max speed yaw cool wind hit slow phase walk charge flash'),
      )
    )
      return null;
    if (
      !s.drops.every((e) => pos(e) && ['med', 'ammo', 'cell'].includes(e.k)) ||
      ![s.mods, s.choices].every(Array.isArray)
    )
      return null;
    const upgrades = [...s.mods, ...s.choices];
    if (
      !upgrades.every((i) => Number.isInteger(i) && C.mods[i]) ||
      new Set(upgrades).size !== upgrades.length
    )
      return null;
    if (
      s.phase === 'pick'
        ? s.choices.length !== 3 || !C.missions[s.level].waves[s.wave + 1]
        : s.choices.length !== 0
    )
      return null;
    if (
      typeof s.hard !== 'boolean' ||
      s.units.some((e) => !Number.isInteger(e.id) || (e.wind > 0 && !Number.isFinite(e.pitch)))
    )
      return null;
    if (!s.bullets.every((b) => pos(b) && pos(b.from) && numbers(b.v, 'x y z') && numbers(b, 'n spd life')))
      return null;
    // Older missions stored only a cosmetic gun offset.
    const r = s.p.recoil;
    if (
      !r ||
      !numbers(r, 'age burst up side pendingUp pendingSide strength twist') ||
      r.age < 0 ||
      r.age > 2 ||
      !Number.isInteger(r.burst) ||
      r.burst < 0 ||
      r.strength < 0 ||
      r.strength > 1.2 ||
      Math.abs(r.twist) > 1 ||
      [r.up, r.side, r.pendingUp, r.pendingSide].some((v) => Math.abs(v) > 0.5)
    )
      s.p.recoil = original.p.recoil;
    delete s.p.kick;
    s.p.stock[3] = Infinity;
    s.boxes = original.boxes;
    s.exit = original.exit;
    delete s.nav;
    return s;
  } catch {
    return null;
  }
}
function write() {
  try {
    let prev;
    try {
      prev = JSON.parse(localStorage.getItem(key) || 'null');
    } catch {}
    if (Array.isArray(prev?.done))
      for (const i of prev.done)
        if (Number.isInteger(i) && C.missions[i] && !options.done.includes(i)) options.done.push(i);
    localStorage.setItem(key, JSON.stringify({ ...options, autoSet: automaticSet }));
  } catch {
    storageOK = false;
  }
}
let savedAt = -1;
function checkpoint() {
  if (!state || !['play', 'pick'].includes(state.phase)) return;
  try {
    const { nav, boxes, ...run } = state;
    savedAt = state.t;
    if (localStorage.getItem(saveKey) !== latestSave) {
      storageOK = false;
      return;
    }
    const bytes = JSON.stringify(run);
    localStorage.setItem(saveKey, bytes);
    latestSave = bytes;
  } catch {
    storageOK = false;
  }
}
function clearSave() {
  resumeData = null;
  try {
    if (localStorage.getItem(saveKey) === latestSave) {
      localStorage.removeItem(saveKey);
      latestSave = null;
    }
  } catch {
    storageOK = false;
  }
}
read();
const audio = createGameAudio({
  game: 'storm',
  music: false,
  isEnabled: () => options.sound,
  isPlaying: () => false,
  isPaused: () => mode === 'pause',
});
const fx = (k, v = 0.24, rate = 1) => audio.effect(k, { volume: v, rate });
let view;
try {
  view = new View(world);
} catch (err) {
  $('#load').innerHTML =
    '<div>需要开启 WebGL 硬件加速才能进入工厂。<a href="../../index.html">返回大厅</a></div>';
  throw err;
}
const controls = { x: 0, z: 0, scope: false, fire: false, jump: false, pulse: false, reload: false };
let mouse = false,
  locked = false,
  drag = null,
  stick = null,
  last = 0,
  clock = 0,
  lookWait = 0,
  hold = false,
  tapShot = false,
  celebration = 0;
const keys = new Set(),
  pointers = new Map();
function reset() {
  keys.clear();
  pointers.clear();
  stick = null;
  drag = null;
  mouse = hold = tapShot = false;
  Object.assign(controls, {
    x: 0,
    z: 0,
    scope: false,
    fire: false,
    jump: false,
    pulse: false,
    reload: false,
  });
  $('#stick div').style.transform = '';
}
function running() {
  return mode === 'play' && !screen && !document.hidden && !GameUX.isMenuOpen();
}
function lock() {
  if (!running() || touch || !world.requestPointerLock || document.pointerLockElement) return;
  const fail = () => hud.note('按住鼠标拖动转向，方向键也能瞄准', 3);
  try {
    world.requestPointerLock()?.catch(fail);
  } catch {
    fail();
  }
}
function unlock() {
  locked = false;
  if (document.pointerLockElement) document.exitPointerLock?.();
}
function show(id, title, html, symbol = 'mark') {
  reset();
  screen = id;
  unlock();
  panel.hidden = false;
  box.innerHTML = `<h2 id="heading">${icon(symbol)}${title}</h2>${html}`;
  box.scrollTop = 0;
}
function close() {
  screen = '';
  panel.hidden = true;
  box.replaceChildren();
  last = 0;
}
function btn(action, name, gold = false) {
  return `<button data-do="${action}" class="${gold ? 'gold' : ''}">${name}</button>`;
}
// Keep a personal best for each mission and difficulty. Combat time excludes pauses.
function record(level, hard, seconds) {
  const id=key+'.time.'+level+(hard?'.hard':'.normal');
  try {
    const best=Number(localStorage.getItem(id));
    if(seconds && (!(best>0) || seconds<best)) {
      localStorage.setItem(id,String(seconds));
      return seconds;
    }
    return Number.isFinite(best) && best>0 ? best : 0;
  } catch { return 0; }
}
function mission(i) {
  options.chosen = i;
  write();
  const m = C.missions[i];
  $('#number').textContent = '0' + (i + 1);
  $('#mission').textContent = m.name;
  $('#area').textContent = m.area;
  $('#brief').textContent = storageOK ? m.brief : '本机存储不可用，进度仅保留到关闭页面。';
  $('#route').innerHTML = C.missions
    .map(
      (g, j) =>
        `<button data-mission="${j}" aria-label="第 ${j + 1} 关 ${g.name}${unlocked(j) ? '' : ' 未解锁'}" title="${g.name}" aria-pressed="${i === j}" ${unlocked(j) ? '' : 'disabled'}><small class="${options.done.includes(j) ? 'cleared' : ''}">${options.done.includes(j) ? '✓' : '0' + (j + 1)}</small>${icon(unlocked(j) ? g.icon : 'lock')}</button>`,
    )
    .join('');
  const canResume = resumeData?.level === i && resumeData.hard === options.hard;
  $('#start').innerHTML = (canResume ? '继续任务' : '开始任务') + icon('play');
  const best=record(i,options.hard);
  if(best && storageOK) $('#brief').textContent+='　★ 最快 '+best+' 秒';
  $('#start').disabled = false;
  $('#hard').innerHTML = icon(options.hard ? 'boss' : 'shield') + (options.hard ? '挑战' : '普通');
}
function title() {
  unlock();
  reset();
  close();
  mode = 'title';
  state = null;
  $('header').hidden = false;
  document.body.classList.remove('playing');
  $('#combat').hidden = $('#pause').hidden = true;
  $('#wash').hidden = $('#menu').hidden = false;
  mission(options.chosen);
  view.title(clock);
}
function start(fresh = false) {
  if (!fresh && resumeData && (resumeData.level !== options.chosen || resumeData.hard !== options.hard)) {
    show(
      'replace',
      '切换任务？',
      '<p>新任务会替换上次未完成的进度。已通关的记录会保留。</p><div class="row">' +
        btn('saved', '继续上次任务') +
        btn('new', '开始新任务', true) +
        '</div>',
    );
    return;
  }
  state = (!fresh && resumeData) || C.create(options.chosen, Date.now() >>> 0, options.hard);
  resumeData = null;
  close();
  reset();
  mode = 'play';
  last = 0;
  $('header').hidden = false;
  document.body.classList.add('playing');
  document.body.classList.toggle('touch', touch);
  $('#combat').hidden = $('#pause').hidden = false;
  $('#wash').hidden = $('#menu').hidden = true;
  view.reset(state.level);
  view.pose(state, 0);
  hud.damage = hud.hit = 0;
  hud.note(
    touch
      ? '左侧移动，右侧滑动瞄准，按住准星开火'
      : 'WASD 移动  ·  左键射击  ·  右键开镜  ·  Q 磁力  ·  Esc 暂停',
    4.8,
  );
  if (state.phase === 'pick') pick();
  else lock();
  checkpoint();
  fx('start');
  render(0);
}
function pause() {
  if (mode !== 'play' || state.phase !== 'play') return;
  mode = 'pause';
  checkpoint();
  unlock();
  const upgrades = state.mods.map((i) => C.mods[i][0]).join(' · ');
  show(
    'pause',
    '任务暂停',
    `<p>第 ${state.level + 1} 关　${C.missions[state.level].name}　 ·　击毁 ${state.kills}</p><p>${C.missions[state.level].brief}</p>${upgrades ? '<p>强化　' + upgrades + '</p>' : ''}
 <div class="row">${btn('settings', '操作设置')}${btn('exit', '返回基地')}${btn('resume', '继续游戏', true)}</div>`,
    'pause',
  );
}
function resume() {
  close();
  mode = 'play';
  reset();
  lock();
  last = 0;
}
function settings() {
  const rows = [
    ['assist', '瞄准辅助', '靠近目标时轻微修正准星', 'aim'],
    ['auto', '自动开火', '对准可见敌人或反应堆时开火', 'ammo'],
    ['reload', '自动换弹', '弹匣打空后自动填装', 'reload'],
  ];
  show(
    'settings',
    '操作设置',
    rows
      .map(
        ([k, n, t, ic]) =>
          `<button class="tile" data-toggle="${k}" aria-pressed="${options[k]}">${icon(ic)}<b>${n}<small>${t}</small></b><em>${options[k] ? '开启' : '关闭'}</em></button>`,
      )
      .join('') +
      '<div class="row">' +
      btn('help', '操作指南') +
      btn('back', '返回', true) +
      '</div>',
    'cog',
  );
}
function help() {
  show(
    'help',
    '操作指南',
    `<p><strong>电脑</strong>　WASD 移动，鼠标瞄准，左键射击，右键开镜。Shift 加速，空格跳跃，R 换弹，数字 1～4 或滚轮换枪。Esc / P 暂停。无法锁定鼠标时可拖动或用方向键。</p>
 <p><strong>触屏</strong>　左手推摇杆，右手拖动画面瞄准，按住开火键也能转向。点弹药切换武器。靠近补给和电芯自动拾取。</p>
 <p><strong>压枪</strong>　步枪连射时向下拖动，远处目标试试短点射。手枪回正快，霰弹枪和狙击枪上跳大。站稳开镜更准，跑跳时弹着点更分散。</p>
 <p><strong>磁力手套</strong>　按 Q 或点磁铁，震退近敌并清除子弹。蓝色导弹靠近时可抓取，再对准敌人按一次反射。打中发光弱点伤害更高。</p>
 <p>雷达红点是敌人，黄点是反应堆。护盾脱战后恢复，4 号手枪有无限备用弹药。局内强化只在本关有效。</p><div class="row">${btn('settings', '操作设置')}${btn('back', '知道了', true)}</div>`,
    'book',
  );
}
function pick() {
  mode = 'pick';
  checkpoint();
  show(
    'pick',
    '选择一项强化',
    `<p>本关持续生效，选择后继续战斗。</p>` +
      state.choices
        .map((i) => {
          const [n, b, k] = C.mods[i];
          return `<button data-mod="${i}" class="tile">${icon(k)}<b>${n}<small>${b}</small></b>${icon('play')}</button>`;
        })
        .join(''),
    'bolt',
  );
}
// Commit the outcome immediately, even if the tab closes during the explosion.
function finishMission(s) {
  clearSave();
  if (s.phase !== 'won') return;
  record(s.level,s.hard,Math.ceil(s.t));
  if (!options.done.includes(s.level)) options.done.push(s.level);
  if (C.missions[s.level + 1]) options.chosen = s.level + 1;
  write();
  Stamps.earn(s.level + 1);
}
function result() {
  const s = state,
    won = s.phase === 'won',
    next = won && !!C.missions[s.level + 1];
  mode = 'result';
  $('header').hidden = false;
  const best=record(s.level,s.hard);
  const medals=won ? [
    '完成任务',s.p.hp>=75 && '稳健防守',s.shots>0 && s.hit/s.shots>=.5 && '精准射击'
  ].filter(Boolean) : [];
  const badge=won ? '<div class="mission-medals">'+medals.map(m=>'<span>★ '+m+'</span>').join('')+'</div>' : '';
  const label = won ? (next ? '任务完成' : '工厂已夺回') : s.tower.hp <= 0 ? '中继塔失守' : '行动中断';
  const tip = won
    ? next
      ? '已解锁下一关　' + C.missions[s.level + 1].name
      : '钢铁巨兽已击毁。可以在基地选择挑战难度。'
    : '可以利用掩体恢复护盾，或用 Q 震退近身的敌人。';
  show(
    'result',
    label,
    `${badge}<p>击毁 <strong>${s.kills}</strong>　用时 <strong>${Math.ceil(s.t)} 秒</strong>　命中率 <strong>${s.shots ? Math.round((100 * s.hit) / s.shots) : 0}%</strong></p><p>${tip}${won&&best?`　·　最快 ${best} 秒`:""}</p><div class="row">${btn('exit', '返回基地')}${btn('retry', '重新挑战', !next)}${next ? btn('next', '下一关', true) : ''}</div>`,
    won ? 'check' : 'shield',
  );
  fx(won ? 'finish' : 'over');
}
function back() {
  if (!state) {
    close();
    mission(options.chosen);
  } else if (state.phase === 'pick') pick();
  else if (state.phase === 'play') {
    mode = 'play';
    pause();
  } else title();
}
box.onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.toggle) {
    const k = b.dataset.toggle;
    options[k] = !options[k];
    if (k === 'auto') automaticSet = true;
    write();
    settings();
    return;
  }
  if (b.dataset.mod) {
    C.choose(state, +b.dataset.mod);
    resume();
    fx('collect');
    checkpoint();
    hud.note(C.objective(state));
    return;
  }
  switch (b.dataset.do) {
    case 'settings':
      settings();
      break;
    case 'help':
      help();
      break;
    case 'resume':
      resume();
      break;
    case 'exit':
      if (state.phase === 'play') {
        checkpoint();
        resumeData = state;
      }
      title();
      break;
    case 'next':
    case 'new':
      start(true);
      break;
    case 'saved':
      options.chosen = resumeData.level;
      options.hard = resumeData.hard;
      start();
      break;
    case 'retry':
      options.chosen = state.level;
      start(true);
      break;
    case 'back':
      back();
      break;
  }
};
$('#route').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) mission(+b.dataset.mission);
};
$('#hard').onclick = () => {
  options.hard = !options.hard;
  mission(options.chosen);
};
$('#start').onclick = () => start();
$('#pause').onclick = () => {
  if (running()) pause();
};
$('#settings').onclick = settings;
$('#sound').onclick = () => {
  options.sound = audio.toggle();
  write();
  audio.unlock(true);
  audio.sync();
};
$('#help').onclick = help;
$('#restart').onclick = () => {
  if (state) options.chosen = state.level;
  if (state || resumeData)
    show(
      'restart',
      '重新开始？',
      '<p>将从本关起点重新出发。</p><div class="row">' +
        btn('back', '取消') +
        btn('new', '重新开始', true) +
        '</div>',
    );
  else start(true);
};
GameUX.configure({
  suspend() {
    if (running() || mode === 'play') pause();
    reset();
  },
  resume() {
    last = 0;
  },
});
function suspend() {
  reset();
  if (mode === 'play') pause();
  checkpoint();
  last = 0;
}
addEventListener('blur', suspend);
addEventListener('pagehide', suspend);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend();
  last = 0;
});
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === world) {
    if (!running()) {
      unlock();
      return;
    }
    locked = true;
  } else if (locked) {
    locked = false;
    if (running()) pause();
  }
});
function turn(dx, dy, sensitivity) {
  const p = state.p,
    rate = sensitivity * (p.scoped ? (p.weapon === 2 ? 0.28 : 0.57) : 1);
  C.look(p, dx * rate, -dy * rate);
  lookWait = 0.12;
}
function axis(e) {
  const r = $('#stick').getBoundingClientRect(),
    x = (e.clientX - r.left - r.width * 0.5) / (r.width * 0.39),
    y = (e.clientY - r.top - r.height * 0.5) / (r.height * 0.39);
  const f = Math.max(1, Math.hypot(x, y));
  controls.x = x / f;
  controls.z = -y / f;
  $('#stick div').style.transform = 'translate(' + controls.x * 70 + '%,' + -controls.z * 70 + '%)';
}
document.addEventListener('pointerdown', (e) => {
  if (
    e.target.closest('#start,[data-do=resume],[data-do=next],[data-do=retry]') ||
    (e.pointerType === 'touch' && !touch)
  ) {
    touch = e.pointerType !== 'mouse';
    if (!automaticSet) options.auto = touch;
    document.body.classList.toggle('touch', touch);
  }
  if (!running()) return;
  const b = e.target.closest('button'),
    id = e.pointerId;
  if (e.target.closest('header,article,dialog')) return;
  if (e.pointerType === 'mouse' && !b) {
    if (e.button === 2) {
      controls.scope = true;
      return;
    }
    if (e.button === 0) {
      tapShot = mouse = true;
      if (!locked) {
        lock();
        drag = { id, x: e.clientX, y: e.clientY };
      }
    }
    return;
  }
  if (e.target.closest('#stick')) {
    if (stick === null) {
      stick = id;
      axis(e);
      pointers.set(id, 'move');
    }
  } else if (b) {
    pointers.set(id, b.id);
    switch (b.id) {
      case 'jump':
        controls.jump = true;
        break;
      case 'scope':
        controls.scope = !controls.scope;
        break;
      case 'magnet':
        controls.pulse = true;
        break;
      case 'reload':
        controls.reload = true;
        break;
      case 'weapon':
        C.swap(state, (state.p.weapon + 1) % 4);
        break;
      case 'fire':
        if (!drag) drag = { id, x: e.clientX, y: e.clientY };
        tapShot = hold = true;
        break;
    }
  } else if (!drag) drag = { id, x: e.clientX, y: e.clientY };
  if (e.target.setPointerCapture) e.target.setPointerCapture(id);
});
document.addEventListener('pointermove', (e) => {
  if (!running() || locked) return;
  if (stick === e.pointerId) axis(e);
  if (drag?.id === e.pointerId) {
    turn(e.clientX - drag.x, e.clientY - drag.y, 3.6 / Math.max(490, innerWidth));
    drag.x = e.clientX;
    drag.y = e.clientY;
  }
});
document.addEventListener('mousemove', (e) => {
  if (locked && running()) turn(e.movementX, e.movementY, 0.00255);
});
function release(e) {
  if (e.pointerType === 'mouse') {
    if (e.button === 0 || e.type === 'pointercancel') mouse = false;
    if (e.button === 2 || e.type === 'pointercancel') controls.scope = false;
  }
  const id = e.pointerId;
  if (stick === id) {
    stick = null;
    controls.x = controls.z = 0;
    $('#stick div').style.transform = '';
  }
  if (drag?.id === id) drag = null;
  pointers.delete(id);
  hold = [...pointers.values()].includes('fire');
}
for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(k, release);
document.addEventListener('mousedown', (e) => {
  if (locked && running()) {
    if (e.button === 0) mouse = true;
    if (e.button === 2) controls.scope = true;
  }
});
document.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouse = false;
  if (e.button === 2) controls.scope = false;
});
addEventListener('keydown', (e) => {
  if (GameUX.isMenuOpen()) return;
  if(screen==='pick' && !e.repeat && /^Digit[1-3]$/.test(e.code)) {
    box.querySelectorAll('[data-mod]')[Number(e.code.at(-1))-1]?.click();
    return;
  }
  if (['Escape', 'KeyP'].includes(e.code) && !e.repeat) {
    if (running()) pause();
    else if (screen === 'pause') resume();
    else if (['help', 'settings', 'restart', 'replace'].includes(screen)) back();
    return;
  }
  if (!running()) return;
  keys.add(e.code);
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (e.repeat) return;
  if (/^Digit[1-4]$/.test(e.code)) C.swap(state, Number(e.code.slice(-1)) - 1);
  if (e.code === 'Space') controls.jump = true;
  if (e.code === 'KeyQ') controls.pulse = true;
  if (e.code === 'KeyR') controls.reload = true;
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener(
  'wheel',
  (e) => {
    if (running()) C.swap(state, (state.p.weapon + (e.deltaY > 0 ? 1 : 3)) % 4);
  },
  { passive: true },
);
function event(k, a, n, w) {
  view.event(k, a, n, w);
  switch (k) {
    case 'fire':
      fx(['rifle', 'scatter', 'sniper', 'pistol'][a], 0.34);
      break;
    case 'phase':
      hud.note(a === 2 ? '导弹舱已开启，准备磁力反射' : '装甲已破碎，注意冲撞', 3);
      break;
    case 'enemy':
      fx('shoot', 0.084, n ? 0.42 : 1.66);
      break;
    case 'reload':
      fx('rotate', 0.28, 0.62);
      break;
    case 'ready':
      fx('drop');
      break;
    case 'hurt':
      hud.damage = 0.48;
      fx('hit', 0.26, 0.63);
      break;
    case 'hit':
      hud.hit = 0.12;
      if (w) fx('hit', 0.11, 1.53);
      break;
    case 'boom':
      fx('crash', 0.34, 0.62);
      break;
    case 'pulse':
    case 'return':
      fx('merge');
      break;
    case 'take':
      fx('collect');
      hud.note(a.k === 'med' ? '生命补给  +42' : a.k === 'cell' ? C.objective(state) : '弹药补给', 1.3);
      break;
    case 'catch':
      fx('collect');
      hud.note('抓取成功！瞄准后再次使用磁力手套');
      break;
    case 'incoming':
      fx('start', 0.15, 0.78);
      hud.note('侦测到增援，注意雷达', 2.2);
      break;
  }
}
function assist(s, dt) {
  const p = s.p;
  let best = touch ? 0.325 : 0.118,
    goal;
  for (const e of s.units) {
    if (!e.hp || e.k === 'o') continue;
    const a = C.aim(p, e),
      dx = C.angle(a.yaw - p.yaw),
      dy = a.pitch - p.pitch;
    const r = Math.hypot(dx, dy);
    if (r < best && C.visible(s, p, e)) {
      best = r;
      goal = { dx, dy };
    }
  }
  if (goal) {
    // Keep short bursts accessible, but leave sustained fire for the player to control.
    const r = p.recoil;
    const control = r.age < 0.23 && (r.burst > 3 || p.weapon !== 0) ? (touch ? 0.51 : 0.23) : 1;
    const f = 1 - Math.exp(-dt * control * (lookWait > 0 ? 2.4 : touch ? 8.6 : 5));
    C.look(p, goal.dx * f, goal.dy * f);
  }
}
function simulate(dt) {
  const s = state,
    p = s.p,
    dir = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
  const dx = dir('ArrowRight', 'ArrowLeft'),
    dy = dir('ArrowDown', 'ArrowUp');
  if (dx || dy) turn(dx, dy, dt * 1.73);
  lookWait -= dt;
  if (options.assist) assist(s, dt);
  const automatic = options.auto && C.trace(s, C.direction(p.yaw, p.pitch)).unit;
  const input = {
    ...controls,
    x: controls.x + dir('KeyD', 'KeyA'),
    z: controls.z + dir('KeyW', 'KeyS'),
    run:
      keys.has('ShiftLeft') || keys.has('ShiftRight') || (touch && Math.hypot(controls.x, controls.z) > 0.96),
    fire: tapShot || mouse || hold || keys.has('KeyF') || (!!automatic && automatic.k !== 'o'),
    autoReload: options.reload,
  };
  if (input.fire && p.timer <= 0 && !p.reload && !p.ammo[p.weapon] && !p.stock[p.weapon])
    hud.note('弹药用尽，切换 4 号备用手枪', 1);
  C.tick(s, dt, input, event);
  tapShot = controls.jump = controls.pulse = controls.reload = false;
  if (s.phase === 'pick') pick();
  if (s.phase === 'won' || s.phase === 'lost') finishMission(s);
  if (s.phase === 'won' && C.missions[s.level + 1]) {
    mode = 'advance';
    reset();
    fx('finish');
    GameUX.queueNext({
      valid: () => state === s && mode === 'advance',
      next: () => start(true),
      onCancel: () => { if (state === s && mode === 'advance') result(); },
    });
  } else if (s.phase === 'won' && !view.reduced) {
    mode = 'celebrate';
    reset();
    unlock();
    celebration = 1.35;
    $('header').hidden = $('#combat').hidden = $('#pause').hidden = true;
    if (s.level === 4)
      for (let j = 0; j < 3; j++) {
        const e = view.pending.find(([k, a]) => k === 'boom' && a.k === 'b')?.[1];
        if (e) view.event('boom', { x: e.x + Math.sin(j * 2) * 1.48, y: 1.6 + j, z: e.z });
      }
  } else if (s.phase === 'won' || s.phase === 'lost') result();
}
function render(dt) {
  if (!state) return;
  view.frame(state, dt);
  hud.update(state, view, dt);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || GameUX.isMenuOpen()) {
    last = 0;
    return;
  }
  if (mode === 'title' && last && now - last < 50) return;
  const dt = last ? Math.min(0.09, (now - last) / 1000) : 0;
  last = now;
  if (running()) {
    for (let left = dt; left > 1e-7 && running(); left -= 1 / 90) simulate(Math.min(1 / 90, left));
    render(dt);
    if (state.t - savedAt >= 3) checkpoint();
  } else if (mode === 'celebrate') {
    celebration -= dt;
    view.frame(state, dt);
    if (celebration <= 0) result();
  } else if (mode === 'title' && !screen && !view.reduced) {
    clock += dt;
    view.title(clock);
  }
}
function resize() {
  hud.resize();
  view.resize();
  if (state) render(0);
  else view.title(clock);
}
addEventListener('resize', resize);
world.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  suspend();
});
world.addEventListener('webglcontextrestored', () => {
  view.r.shadowMap.needsUpdate = true;
  resize();
});
window.StormGame = {
  snapshot: () => state && structuredClone({ ...state, nav: undefined }),
  mode: () => mode,
  screen: () => screen,
};
hud.resize();
title();
$('#load').hidden = true;
requestAnimationFrame(frame);
