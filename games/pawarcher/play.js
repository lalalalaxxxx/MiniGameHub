import { Stage } from './stage.js';
import { Battle } from './battle.js';
import { zones } from './land.js';
import { icon } from './icons.js';

const $ = (q) => document.querySelector(q),
  world = $('#world'),
  labels = $('#labels'),
  panel = $('#sheet'),
  box = $('article');
const key = 'childgame.pawarcher.v1';
let meta = Paw.profile(),
  storageOK = true,
  lastSave = null;
try {
  lastSave = localStorage.getItem(key);
  meta = Paw.decode(lastSave);
} catch {
  storageOK = false;
}
let game = null,
  drag = null,
  timer = 0,
  elapsed = 0,
  prev = 0,
  pointerX = 0,
  pointerZ = 0,
  clock = 1,
  settle = 0,
  menu = false;
const keys = new Set();
const audio = createGameAudio({
  game: 'pawarcher',
  music: false,
  isEnabled: () => meta.sound,
  isPlaying: () => !!game,
  isPaused: () => menu,
});
const sound = (name, volume = 0.35) => audio.effect(name, { volume });
for (const i of document.querySelectorAll('[data-icon]')) i.innerHTML = icon(i.dataset.icon);
const stage = init(),
  battle = new Battle(stage, labels);

function init() {
  try {
    return new Stage(world);
  } catch (error) {
    $('#load').innerHTML =
      '<article><h2>无法打开 3D 画面</h2><p>请在支持 WebGL 的浏览器中开启硬件加速，再打开游戏。</p><a href="../../index.html">返回大厅</a></article>';
    throw error;
  }
}
function save() {
  try {
    // A second tab may have made progress while this one was suspended.
    if (localStorage.getItem(key) !== lastSave) {
      storageOK = false;
      return;
    }
    const data = JSON.stringify(meta);
    localStorage.setItem(key, data);
    lastSave = data;
    storageOK = true;
  } catch {
    storageOK = false;
  }
}
function cancel() {
  keys.clear();
  drag = null;
  pointerX = pointerZ = 0;
  $('#stick').hidden = true;
}
function hide() {
  settle = 0;
  panel.hidden = true;
  box.replaceChildren();
  $('header').inert = false;
  $('#lobby').inert = false;
  cancel();
  elapsed = 0;
  prev = performance.now();
}
function popup(name, content, actions) {
  cancel();
  panel.hidden = false;
  $('header').inert = true;
  $('#lobby').inert = true;
  box.innerHTML = '<h2 id="heading">' + name + '</h2>' + content;
  box.scrollTop = 0;
  for (const b of box.querySelectorAll('button')) b.onclick = () => actions[b.dataset.do]();
}
function button(id, text, cls = '') {
  return '<button data-do="' + id + '" class="' + cls + '">' + text + '</button>';
}
function home() {
  game = null;
  battle.reset();
  hide();
  document.body.classList.remove('playing');
  for (const id of ['hud', 'pause', 'labels', 'view']) $('#' + id).hidden = true;
  for (const id of ['gear', 'lobby', 'shade']) $('#' + id).hidden = false;
  $('#gems').textContent = meta.gems;
  const i = meta.zone;
  $('#title').textContent = zones[i].title;
  $('#chapter').textContent =
    '第 ' + (i + 1) + ' 章 · ' + (meta.best[i] === 10 ? '已通关' : '最佳 ' + meta.best[i] + ' / 10');
  const resume = meta.run && meta.run.zone === i;
  $('#start span').textContent = resume ? '继续第 ' + meta.run.room + ' 关' : '开始冒险';
  $('#difficulty span').textContent = meta.easy ? '轻松模式' : '挑战模式';
  stage.load(i, meta.weapon);
  stage.lobby(clock);
  save();
  $('#load').hidden = true;
}
function select(dir) {
  meta.zone = (meta.zone + dir + zones.length) % zones.length;
  sound('move');
  home();
}
function atlas() {
  const handlers = { back: hide };
  const path = zones.map((zone, i) => {
    handlers['zone' + i] = () => select(i - meta.zone);
    const progress = meta.best[i];
    const label = meta.run?.zone === i ? '进行中' : progress === 10 ? '已通关' : progress + '/10';
    return button(
      'zone' + i,
      '<i style="background:#' +
        zone.rock.toString(16) +
        '">' +
        icon(zone.symbol) +
        '</i>' +
        '<span><strong>' +
        (i + 1) +
        ' · ' +
        zone.title +
        '</strong><small>' +
        zone.boss +
        '　' +
        label +
        '</small>' +
        '<b><em style="width:' +
        10 * progress +
        '%"></em></b></span>',
      i === meta.zone ? 'is-current' : '',
    );
  });
  popup(
    '选择章节',
    '<p>已通过 ' +
      meta.best.reduce((a, b) => a + b, 0) +
      ' / ' +
      zones.length * 10 +
      ' 关 · 每章可独立出发</p><div class="atlas">' +
      path.join('') +
      '</div>' +
      button('back', '返回营地', 'primary'),
    handlers,
  );
}
function book(tab = 'pairs', from = hide) {
  const skills = game?.skills || meta.run?.skills || {};
  const handlers = { back: from };
  const tabs = [
    ['pairs', '组合技'],
    ['attack', '箭术'],
    ['magic', '元素'],
    ['pet', '伙伴'],
    ['guard', '生存'],
  ];
  const groups = {
    attack:
      'fork repeat power quick pierce reflect critical spirit brave volley compass far rhythm close hunt charge rush',
    magic: 'storm ice fire blast orbit nova poison mark comet',
    pet: 'pal flutter twin',
    guard: 'feet heart heal guard drain safe thorns phoenix shell ripple bloom',
  };
  const nav = tabs.map(([key, title]) => {
    handlers[key] = () => book(key, from);
    return button(key, title, key === tab ? 'selected' : '');
  });
  const row = (symbol, name, detail, tag = '') =>
    '<div>' +
    icon(symbol) +
    '<span><strong>' +
    name +
    '</strong>' +
    tag +
    '<small>' +
    detail +
    '</small></span></div>';
  const content =
    tab === 'pairs'
      ? Paw.pairs.map(([a, b, name, detail]) =>
          row(
            Paw.cards[a][2],
            name,
            '<b>' + Paw.cards[a][0] + ' ＋ ' + Paw.cards[b][0] + '</b><br>' + detail,
            skills[a] && skills[b] ? '<em>已激活</em>' : '',
          ),
        )
      : groups[tab].split(' ').map((k) => {
          const [name, detail, symbol] = Paw.cards[k];
          return row(symbol, name, detail, skills[k] ? '<em>已获得 ×' + skills[k] + '</em>' : '');
        });
  popup(
    '技能图鉴',
    '<p>' +
      Object.keys(Paw.cards).length +
      ' 个技能 · 集齐一对自动触发组合技</p>' +
      '<div class="tabs">' +
      nav.join('') +
      '</div><div class="codex">' +
      content.join('') +
      '</div>' +
      button('back', game ? '返回暂停菜单' : '返回营地', 'primary'),
    handlers,
  );
}
function fresh() {
  game = meta.run = Paw.start(meta);
  setup();
}
function start() {
  if (!meta.run) return fresh();
  if (meta.run.zone === meta.zone) {
    game = meta.run;
    setup();
    return;
  }
  confirmNew();
}
function confirmNew() {
  if (!meta.run) return fresh();
  popup(
    '重新出发？',
    '<p>将结束' +
      zones[meta.run.zone].title +
      '第 ' +
      meta.run.room +
      ' 关的冒险。<br>已获得的水晶和装备都会保留。</p>' +
      button('yes', '开启新冒险', 'primary') +
      button('back', '保留进度'),
    { yes: fresh, back: () => (game ? pause() : hide()) },
  );
}
function setup() {
  hide();
  document.body.classList.add('playing');
  for (const id of ['lobby', 'gear', 'shade']) $('#' + id).hidden = true;
  for (const id of ['hud', 'pause', 'labels', 'view']) $('#' + id).hidden = false;
  const s = game;
  battle.load(s);
  battle.draw(s, 0);
  $('#track strong').textContent = zones[s.zone].title + '　' + s.room + ' / 10';
  $('#dots').setAttribute('aria-label','第 ' + s.room + ' 关，共 10 关');
  $('#dots').innerHTML = Array.from(
    { length: 10 },
    (_, i) => '<b class="' + (i === s.room - 1 ? 'here' : i < s.room ? 'past' : '') + '"></b>',
  ).join('');
  save();
  hud();
  sound('start');
  showMode();
}
function hud() {
  const s = game,
    p = s.p;
  $('#health b').style.width = (100 * p.hp) / p.max + '%';
  $('#health strong').textContent = p.hp + ' / ' + p.max;
  $('#energy b').style.width = Math.min(100, (100 * s.xp) / s.goal) + '%';
  $('#energy em').textContent = 'Lv.' + s.level;
  $('#gems').textContent = meta.gems;
  let tip = '';
  if (s.room === 1 && s.age < 6)
    tip = [
      '拖动走位，松手射箭',
      '拖动走位，松手射箭',
      '拖动走位，松手射箭',
      '留意炮草的红圈',
      '从贝壳的弹幕间隙穿过',
      '注意红圈，躲开冲锋',
      '灵狐会发射双弹',
      '先消灭放红圈的炮草',
      '借助石柱躲避红球',
      '保持走位，逐个击破',
    ][s.zone];
  else if (s.room === 10 && s.age < 3) tip = '首领来啦 · ' + zones[s.zone].boss;
  else if (s.room === 5 && s.age < 3)
    tip = s.zone < 3 || s.zone === 5 ? '精英守卫 · 躲开红线' : '精英守卫 · 当心范围攻击';
  else if (!p.walk && !Paw.nearest(s, p) && s.enemies.length) tip = '被石柱挡住啦，换个位置';
  if (!tip && s.clean && s.age<4) tip = '无伤过关  ·  额外获得 2 颗水晶';
  $('#tip').textContent = tip;
}
function summary(s) {
  return (
    '<p>' +
    zones[s.zone].title +
    ' · 第 ' +
    s.room +
    ' 关<br>打败 ' +
    s.kills +
    ' 只怪物　获得 ' +
    s.gems +
    ' 颗水晶</p>' +
    (s.clean && !s.enemies.length ? '<p class="clean-bonus">✦ 无伤守护　水晶 +2</p>' : '')
  );
}
function list(s) {
  return (
    '<div class="skills">' +
    Object.entries(s.skills)
      .filter(([k]) => Paw.cards[k])
      .map(
        ([k, n]) =>
          '<span>' +
          Paw.cards[k][0] +
          (k === 'phoenix' && s.p.revived ? ' · 已用' : n > 1 ? ' ×' + n : '') +
          '</span>',
      )
      .concat(
        Paw.pairs
          .filter(([a, b]) => s.skills[a] && s.skills[b])
          .map(([, , name]) => '<span class="bonus">✦ ' + name + '</span>'),
      )
      .join('') +
    '</div>'
  );
}
function showMode(advance = true) {
  const s = game;
  if (advance && (s.mode === 'clear' || (s.mode === 'won' && s.zone + 1 < zones.length))) {
    cancel();
    GameUX.queueNext({
      valid: () => game === s && panel.hidden && !menu,
      next: () => {
        if (s.mode === 'clear') {
          Paw.enter(s);
          setup();
        } else {
          meta.zone = s.zone + 1;
          fresh();
        }
      },
      onCancel: () => { if (game === s && panel.hidden) showMode(false); },
    });
    return;
  }
  if (s.mode === 'pick') {
    const handlers = {
        refresh: () => {
          if (!Paw.refresh(s)) return;
          save();
          showMode();
        },
      },
      cards = s.choices.map((k) => {
        const [name, detail, symbol] = Paw.cards[k];
        handlers[k] = () => {
          if (!Paw.choose(s, k)) return;
          sound('merge');
          hide();
          save();
          hud();
          showMode();
        };
        const combo = !s.skills[k] && Paw.partner(s.skills, k);
        return button(
          k,
          icon(symbol) +
            '<strong>' +
            name +
            '</strong><small>' +
            detail +
            (combo ? '<b class="bonus">✦ ' + combo[2] + ' · ' + combo[3] + '</b>' : '') +
            '</small>',
          combo ? 'card paired' : 'card',
        );
      });
    popup(
      '升级啦！选一个技能',
      '<p>等级 ' +
        s.level +
        '　·　本次冒险有效</p><div class="choices">' +
        cards.join('') +
        '</div>' +
        (s.refreshed ? '<p>本次升级已换过一批</p>' : button('refresh', icon('turn') + '免费换一批 · 1 次')),
      handlers,
    );
  } else if (s.mode === 'clear') {
    popup(
      '第 ' + s.room + ' 关通过！',
      summary(s) +
        (s.room === 5 || (s.zone >= 3 && s.room === 9) ? '<p>营地补给已恢复生命</p>' : '') +
        button(
          'go',
          s.room === 9 ? '挑战' + zones[s.zone].boss : '前往第 ' + (s.room + 1) + ' 关',
          'primary',
        ) +
        button('back', '回营地休息'),
      {
        go: () => {
          Paw.enter(s);
          setup();
        },
        back: home,
      },
    );
  } else if (s.mode === 'lost' || s.mode === 'won') {
    const win = s.mode === 'won';
    popup(
      win ? '守护成功！' : '栗栗需要休息啦',
      summary(s) +
        list(s) +
        button(
          'again',
          win && s.zone === zones.length - 1
            ? '选择章节'
            : win
              ? '出发去' + zones[(s.zone + 1) % zones.length].title
              : '再试一次',
          'primary',
        ) +
        button('back', '返回营地'),
      {
        again: () => {
          if (win && s.zone === zones.length - 1) {
            home();
            atlas();
            return;
          }
          if (win) meta.zone = (s.zone + 1) % zones.length;
          fresh();
        },
        back: home,
      },
    );
  }
}
function pause() {
  if (!game || game.mode !== 'play') return;
  save();
  popup(
    '冒险暂停',
    summary(game) +
      list(game) +
      (!storageOK ? '<p>未能写入本机存档，当前进度只保留在本页。</p>' : '') +
      '<p>' +
      Paw.sets[game.weapon][0] +
      ' · ' +
      (game.easy ? '轻松模式' : '挑战模式') +
      '</p>' +
      button('resume', '继续冒险', 'primary') +
      '<div class="row">' +
      button('skills', '技能图鉴') +
      button('guide', '玩法') +
      button('back', storageOK ? '保存并回营地' : '返回营地') +
      '</div>' +
      button('reset', '重新开始', 'minor'),
    { resume: hide, guide: help, skills: () => book('pairs', pause), back: home, reset: confirmNew },
  );
}
function help() {
  popup(
    '栗栗的冒险手册',
    '<p>按住画面，向任意方向拖动来走位。<br>松开手，自动瞄准最近的可见怪物。</p>' +
      '<p>红球、红圈和冲锋路线都要躲开。<br>石柱能挡住两边的箭，绕过去再攻击。</p>' +
      '<p>点章节名可选 10 章，每章第 10 关有首领。<br>升级可免费换一批，组合技在图鉴中查看。<br>水晶可以在营地换弓、提升能力。</p>' +
      '<p>点左上角的方块可切换立体和俯视视角。<br>键盘可用方向键或 WASD，空格暂停。</p>' +
      button('ok', '明白了', 'primary'),
    { ok: () => (game ? pause() : hide()) },
  );
}
function gear() {
  const handlers = { back: hide };
  const items = Paw.sets.map(([name, pet, info, cost], i) => {
    handlers['set' + i] = () => {
      if (!meta.owned[i]) {
        if (meta.gems < cost) return;
        meta.gems -= cost;
        meta.owned[i] = true;
      }
      meta.weapon = i;
      sound('collect');
      home();
      gear();
    };
    return button(
      'set' + i,
      icon(['leaf', 'snow', 'fire'][i]) +
        '<div>' +
        name +
        ' · ' +
        pet +
        '<small>' +
        info +
        '</small></div><em>' +
        (i === meta.weapon ? '已装备' : meta.owned[i] ? '换上' : cost + ' 水晶') +
        '</em>',
      'weapon',
    );
  });
  const price = (meta.rank + 1) * 24;
  handlers.train = () => {
    if (meta.rank >= 6 || meta.gems < price) return;
    meta.gems -= price;
    meta.rank++;
    sound('merge');
    save();
    $('#gems').textContent = meta.gems;
    gear();
  };
  popup(
    '弓手小屋',
    '<p>拥有 ' +
      meta.gems +
      ' 水晶 · 新冒险生效</p>' +
      items.join('') +
      button(
        'train',
        meta.rank === 6
          ? '训练已满级'
          : '训练 ' + meta.rank + '/6 · ' + price + ' 水晶<small>生命 +7　攻击 +1.5</small>',
      ) +
      button('back', '返回营地', 'primary'),
    handlers,
  );
  for (let i = 0; i < 3; i++)
    box.querySelector('[data-do="set' + i + '"]').disabled =
      i === meta.weapon || (!meta.owned[i] && meta.gems < Paw.sets[i][3]);
  box.querySelector('[data-do=train]').disabled = meta.rank === 6 || meta.gems < price;
}
function changeMode() {
  popup(
    '冒险难度',
    '<p>轻松模式有更多生命，适合第一次玩。<br>挑战模式的怪物更强，受到的伤害更高。</p>' +
      (meta.run ? '<p>更改后会从当前章节第一关重新开始。</p>' : '') +
      button('switch', meta.easy ? '切换到挑战模式' : '切换到轻松模式', 'primary') +
      button('back', '保持当前难度'),
    {
      switch: () => {
        meta.easy = !meta.easy;
        meta.run = null;
        home();
      },
      back: hide,
    },
  );
}
function event(type, o, n, crit) {
  battle.event(type, o, n, crit);
  if (type === 'clear') {
    Stamps.earn(game.zone + ':' + game.room);
    meta.best[game.zone] = Math.max(game.room, meta.best[game.zone]);
    sound(game.mode === 'won' ? 'finish' : 'clear');
  } else if (type === 'hurt') sound('hit');
  else if (type === 'pop') sound('collect', 0.19);
  else if (type === 'shoot') sound('shoot', 0.15);
  else if (type === 'lost') sound('over');
  else if (type === 'level') sound('merge');
}
function active() {
  return !menu && panel.hidden && !document.hidden && !GameUX.transitioning();
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min((now - prev) / 1000, 0.09));
  prev = now;
  if (!active()) return;
  if (!game) {
    clock += dt;
    stage.lobby(clock);
    return;
  }
  const s = game;
  // Finish the final impact without advancing the simulation under a result dialog.
  if (settle > 0) {
    settle = Math.max(0, settle - dt);
    battle.draw(s, dt);
    if (!settle) showMode();
    return;
  }
  const before = s.gems;
  const x =
    pointerX +
    Number(keys.has('ArrowRight') || keys.has('KeyD')) -
    Number(keys.has('ArrowLeft') || keys.has('KeyA'));
  const z =
    pointerZ +
    Number(keys.has('ArrowDown') || keys.has('KeyS')) -
    Number(keys.has('ArrowUp') || keys.has('KeyW'));
  elapsed += dt;
  while (elapsed >= 1 / 60 && s.mode === 'play') {
    Paw.step(s, 1 / 60, x, z, event);
    elapsed -= 1 / 60;
  }
  meta.gems += s.gems - before;
  battle.draw(s, dt);
  if (timer < now || s.mode !== 'play' || s.gems !== before) {
    hud();
    timer = now + 110;
  }
  if (s.mode !== 'play') {
    if (s.mode === 'won' || s.mode === 'lost') meta.run = null;
    save();
    if (s.mode === 'clear' || (s.mode === 'won' && s.zone + 1 < zones.length)) showMode();
    else if (s.enemies.length === 0) {
      settle = 0.39;
      cancel();
      $('header').inert = true;
    } else showMode();
  } else if (s.gems !== before) save();
}
world.onpointerdown = (e) => {
  if (!active() || settle > 0 || drag || e.button !== 0) return;
  world.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, z: e.clientY, angle: stage.turn };
  if (!game) return;
  const stick = $('#stick');
  stick.hidden = false;
  stick.style.left = drag.x + 'px';
  stick.style.top = drag.z + 'px';
  $('#stick i').style.transform = 'none';
};
world.onpointermove = (e) => {
  if (!active() || e.pointerId !== drag?.id) return;
  const x = e.clientX - drag.x,
    z = e.clientY - drag.z;
  if (!game) {
    stage.turn = drag.angle + x * 0.012;
    return;
  }
  const len = Math.max(40, Math.hypot(x, z));
  pointerX = x / len;
  pointerZ = z / len;
  $('#stick i').style.transform = 'translate(' + pointerX * 35 + 'px,' + pointerZ * 35 + 'px)';
};
world.onpointercancel =
  world.onpointerup =
  world.onlostpointercapture =
    (e) => {
      if (e.pointerId === drag?.id) cancel();
    };
window.addEventListener('keydown', (e) => {
  if (menu || !game) return;
  if (!e.repeat && !panel.hidden && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (/^Digit[1-3]$/.test(e.code)) box.querySelectorAll('.choices .card')[Number(e.code.at(-1))-1]?.click();
    if (e.code==='Enter' && !e.target.closest?.('button')) box.querySelector('[data-do=go]')?.click();
  }
  if (['Escape', 'Space', 'KeyP'].includes(e.code) && !e.repeat) {
    e.preventDefault();
    if (panel.hidden) pause();
    else box.querySelector('[data-do=resume]')?.click();
  } else if (/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(e.code) && active()) {
    e.preventDefault();
    keys.add(e.code);
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
function suspend() {
  cancel();
  if (game && panel.hidden) pause();
  save();
}
window.addEventListener('blur', suspend);
window.addEventListener('pagehide', suspend);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend();
});
world.addEventListener('webglcontextlost', suspend);
window.addEventListener('resize', () => {
  cancel();
  stage.setSize();
  if (game) {
    battle.draw(game, 0);
  } else stage.lobby(clock);
});
GameUX.configure({
  suspend() {
    menu = true;
    cancel();
    save();
  },
  resume() {
    menu = false;
    prev = performance.now();
  },
});
$('#guide').onclick = $('#help').onclick = help;
$('#gear').onclick = gear;
$('#atlas').onclick = atlas;
$('#skills').onclick = () => book();
$('#prev').onclick = () => select(-1);
$('#next').onclick = () => select(1);
$('#start').onclick = start;
$('#restart').onclick = confirmNew;
$('#difficulty').onclick = changeMode;
$('#pause').onclick = pause;
$('#view').onclick = () => {
  stage.overhead = !stage.overhead;
  $('#view').setAttribute('aria-pressed', String(stage.overhead));
  $('#view').setAttribute('aria-label', stage.overhead ? '切换立体视角' : '切换俯视视角');
  stage.setSize();
  battle.draw(game, 0);
};
$('#sound').onclick = () => {
  meta.sound = audio.toggle();
  if (meta.sound) audio.unlock(true);
  audio.sync();
  save();
};
home();
requestAnimationFrame(frame);
