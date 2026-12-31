const fs = require('node:fs'), path = require('node:path'), root = path.resolve(__dirname, '..');
const games = [
  ['gardenwatch', '花园守卫队', '花朵组队破甲减速，三档难度挑战首领', ['塔防', '花园', '守护', '策略', '幼儿园']],
  ['toydefense', '玩具城堡塔防', '搭配箭塔、泡泡与冰雪，守住波次突袭', ['塔防', '城堡', '建造', '策略', '二年级']]
].filter(([id]) => !Object.hasOwn(require('./retired-games.json'), id));
for (const [id, title] of games) {
  const garden = id === 'gardenwatch', dir = path.join(root, 'games', id); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#faf7ef"><meta name="apple-mobile-web-app-capable" content="yes"><title>${title} · 软软游戏屋</title><link rel="icon" href="../../assets/img/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="../../assets/img/apple-touch-icon.png"><link rel="manifest" href="../../manifest.webmanifest"><link rel="stylesheet" href="../../assets/css/defense.css"><link rel="stylesheet" href="../../assets/css/screen-fit.css"></head>
<body data-game="${id}"><header><a href="../../index.html">‹ 回大厅</a><div><span>小小策略家 · 一起守护</span><h1>${title}</h1></div><button id="sound">开启声音</button></header>
<div class="toolbar"><label class="difficulty">玩法 <select id="difficulty"><option value="easy">轻松入门 · 6 波</option><option value="normal">策略挑战 · 10 波</option><option value="hard">高手守护 · 12 波</option></select></label><div class="tools"><button id="help">怎么玩</button><button id="restart">重新开始</button></div></div>
<main><div class="defense-layout"><section class="battle-card"><div class="stats" aria-label="本轮状态"><span id="coins"></span><span id="hearts"></span><span id="wave"></span></div><h2>${garden ? '花朵排排站，守护小花园' : '弯弯小路旁，搭起玩具塔'}</h2><div class="field-labels"><span>${garden ? '🏡 守住左边的家' : '↘ 上方左侧出发'}</span><span>${garden ? '毛毛虫从右边来 ←' : '🏰 下方右侧是城堡'}</span></div><div class="battlefield" aria-label="${garden ? '五行花园地图' : '弯曲道路塔防地图'}"><div id="cells" class="cells"></div><svg id="actors" viewBox="0 0 800 500" aria-hidden="true"></svg><div id="veil" class="pause-veil" hidden><span>已经暂停 ☁️</span></div></div><div class="battle-buttons"><button id="start" class="primary">开始守护</button><button id="pause">暂停</button><button id="speed">速度 1×</button></div><p id="wave-note" class="wave-note"></p><div id="finish" class="finish-box" role="status" hidden></div></section>
<aside class="defense-side"><h2>${garden ? '选择花朵伙伴' : '选择守护塔'}</h2><div id="choices" class="tower-choices"></div><div id="inspector" class="inspector"></div><p class="note">${garden ? '🌱 同一行的花朵会自动攻击右边。先照顾好每一行，再升级伙伴。' : '🧩 塔放在草地上，小熊沿沙色道路前进。选择已有塔可查看攻击范围。'}<br>首波自由布置，之后间隔 10 秒自动出发；想多思考可暂停。</p></aside></div></main>
<footer><p id="feedback" role="status"></p><span id="save-status"></span></footer><dialog id="dialog" aria-labelledby="dialog-title"><h2 id="dialog-title"></h2><p id="dialog-text"></p><div><button id="cancel">继续玩</button><button id="confirm" class="primary">确定</button></div></dialog><script src="../../assets/js/defense-core.js"></script><script src="../../assets/js/audio.js"></script><script src="../../assets/js/defense-fx.js"></script><script src="../../assets/js/defense-renderer.js"></script><script src="../../assets/js/defense-ui.js"></script><script src="../../assets/js/offline.js"></script><script src="../../assets/js/screen-fit.js"></script></body></html>
`);
}
// Keep the existing catalog order. The 3D tower cover is made with build_showcase.cjs.
const manifest = path.join(root, 'games/manifest.json');
const entries = JSON.parse(fs.readFileSync(manifest, 'utf8'));
const before = JSON.stringify(entries);
for (const [id, title, blurb, tags] of games) {
  const entry = { id, title, blurb, tags: ['3D', ...tags], category: '塔防', cover: 'games/' + id + '/cover.webp', entry: 'games/' + id + '/index.html' };
  const previous = entries.find(g => g.id === id);
  if (previous) Object.assign(previous, entry);
  else entries.push(entry);
}
if (JSON.stringify(entries) !== before) fs.writeFileSync(manifest, JSON.stringify(entries, null, 2) + '\n');
console.log('Generated ' + games.length + ' defense games and lobby entries.');

require('node:child_process').execFileSync(process.platform==='win32'?'python':'python3',[require('node:path').join(__dirname,'build_game_ux.py')],{stdio:'inherit'});
