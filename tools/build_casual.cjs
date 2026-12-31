'use strict';
const fs=require('node:fs'),path=require('node:path'),C=require('../assets/js/casual-core.js');
const root=path.resolve(__dirname,'..');
const descriptions={bubblepop:'瞄准彩色泡泡，救出萌宠，体验整片掉落的连消',brickball:'发射一串弹球，反弹连击，打碎数字砖块',goldminer:'看准时机放钩，抓金块、钻石和神秘宝箱',ropefeast:'划断绳子，借助泡泡和风，把糖果送进嘴里',snailquest:`开桥、换门、乘升降台，陪小蜗牛走过 ${C.LEVELS} 个机关关卡`};
const tags={bubblepop:['泡泡龙','射击','宠物','消除'],brickball:['弹球','打砖块','反弹','射击','反应'],goldminer:['黄金矿工','抓取','宝藏','反应'],ropefeast:['割绳子','物理','糖果','解谜'],snailquest:['蜗牛','鲍勃','机关','冒险','闯关']};
for(const [id,m]of Object.entries(C.META)){
 const folder=path.join(root,'games',id);fs.mkdirSync(folder,{recursive:true});
 fs.writeFileSync(path.join(folder,'index.html'),`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#d0e9e6"><meta name="apple-mobile-web-app-capable" content="yes"><title>${m.title} · 软软游戏屋</title><link rel="icon" href="../../assets/img/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="../../assets/img/apple-touch-icon.png"><link rel="manifest" href="../../manifest.webmanifest"><link rel="stylesheet" href="../../assets/css/casual.css"></head>
<body data-game="${id}"><header><a href="../../index.html">‹ 回大厅</a><h1>${m.title}<small>LITTLE PLAY · 大大的好奇心</small></h1><button id="sound" aria-pressed="false">开启声音</button></header>
<main><section class="play-panel" aria-label="游戏区域"><div class="stage"><div class="canvas-wrap"><canvas id="board" width="720" height="800" tabindex="0" aria-label="${m.title}游戏画面。${m.note}"></canvas><div class="overlay" id="overlay"><span class="badge" aria-hidden="true">✦</span><h2 id="overlay-title">${m.title}</h2><p id="overlay-text">${m.note}</p><div class="result-actions"><button id="resume">开始游戏</button><button id="retry" hidden>再练这一关</button></div></div></div></div><p id="feedback" role="status" aria-live="polite">${m.note}</p></section>
<aside class="side" aria-label="游戏控制"><div class="intro"><span class="eyebrow">SMALL STEPS, HAPPY DISCOVERIES</span><h2 id="mode-title">第 1 关</h2><p id="mode-note">${m.note}</p></div><label class="level-picker">关卡<select id="levels" aria-label="选择关卡"></select></label><div class="stats"><div class="stat"><span id="score-label">得分</span><strong id="score">0</strong></div><div class="stat"><span id="count-label">本关记录</span><strong id="count">0</strong></div><div class="stat wide"><span id="target-label">目标</span><strong id="target">准备出发</strong><div class="meter"><i id="progress"></i></div></div></div><div id="mechanisms" class="mechanisms" aria-label="机关与道具"></div><div class="actions"><button id="primary" class="primary">开始</button><button id="secondary">道具</button><div class="action-row"><button id="pause">暂停</button><button id="hint">提示</button><button id="undo">撤销</button><button id="restart">重来</button><button id="help">玩法</button></div></div><p id="best" class="bottom-note">每次尝试都有新发现</p></aside></main>
<footer><span>${C.LEVELS} 个关卡 · 触摸操作 · 离线可玩</span><span id="save-status">进度自动保存</span></footer><dialog id="dialog" aria-labelledby="dialog-title"><h2 id="dialog-title"></h2><p id="dialog-text"></p><div class="dialog-actions"><button id="cancel">继续玩</button><button id="confirm" class="primary">确定</button></div></dialog><script src="../../assets/js/audio.js"></script><script src="../../assets/js/casual-core.js"></script><script src="../../assets/js/arcade-3d.js"></script><script src="../../assets/js/casual-sculptures.js"></script>${id==='goldminer'?'<script src="../../assets/js/miner-rig.js"></script>':''}<script src="../../assets/js/casual-ui.js"></script><script src="../../assets/js/offline.js"></script></body></html>
`);
}
const manifestFile=path.join(root,'games/manifest.json');
const games=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
for(const [id,m] of Object.entries(C.META)){
  const i=games.findIndex(game=>game.id===id);
  const old=games[i]||{};
  const entry={...old,id,title:m.title,blurb:descriptions[id],
    tags:[...new Set(['3D',...tags[id],...(old.tags||[])])],category:m.category,
    cover:`games/${id}/cover.webp`,entry:`games/${id}/index.html`};
  if(i<0)games.push(entry);
  else games[i]=entry;
}
fs.writeFileSync(manifestFile,JSON.stringify(games,null,2)+'\n');
const missing=Object.keys(C.META).filter(id=>!fs.existsSync(path.join(root,'games',id,'cover.webp')));
if(missing.length)require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'build_arcade_covers.cjs'),...missing],{stdio:'inherit'});
console.log('Generated five casual game pages and updated their gallery entries.');

require('node:child_process').execFileSync(process.platform==='win32'?'python':'python3',[require('node:path').join(__dirname,'build_game_ux.py')],{stdio:'inherit'});
