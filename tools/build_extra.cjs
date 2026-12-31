'use strict';
const fs=require('node:fs'),path=require('node:path');
const riddles=['mirrorlight','firefly','boxtrail','colorsort','starpath'];
const root=path.resolve(__dirname,'..'),ids=[...riddles,'zumapath','slingblocks','tripletown','tankguard','bombergarden','waterworks','trafficpark','fireice','buildracer','mushroomwar'];
const catalogs=fs.readdirSync(__dirname).filter(f=>/^(extra|riddle)-.*-catalog\.(cjs|json)$/.test(f)).flatMap(f=>require(path.join(__dirname,f)));
const entries=[...catalogs.filter(m=>riddles.includes(m.id)).sort((a,b)=>riddles.indexOf(a.id)-riddles.indexOf(b.id)),...catalogs.filter(m=>ids.includes(m.id)&&!riddles.includes(m.id))];
if(new Set(entries.map(m=>m.id)).size!==entries.length)throw new Error('Duplicate extra game catalog');
if(!process.argv.includes('--partial')&&entries.length!==ids.length)throw new Error('Missing catalogs: '+ids.filter(id=>!entries.some(m=>m.id===id)).join(', '));
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const file=path.join(root,'games/manifest.json');
const old=JSON.parse(fs.readFileSync(file,'utf8'));
const existing=new Map(old.map(g=>[g.id,g]));
const covers=[];
for(const m of entries){
 const G=require('../assets/js/extras/'+m.id+'.js');if(G.id!==m.id||!Number.isInteger(G.levels)||G.levels<1||!G.validate(G.create(0,37)))throw new Error('Invalid module '+m.id);
 // Lobby editors may have changed the title, description or category.
 const current=existing.get(m.id);
 const dir=path.join(root,'games',m.id),title=escape(current?.title??m.title),note=escape(current?.blurb??m.blurb);
 fs.mkdirSync(dir,{recursive:true});
 if(process.argv.includes('--covers')||!fs.existsSync(path.join(dir,'cover.webp')))covers.push(m.id);
 fs.writeFileSync(path.join(dir,'index.html'),`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#d0e9e6"><meta name="apple-mobile-web-app-capable" content="yes"><title>${title} · 软软游戏屋</title><link rel="icon" href="../../assets/img/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="../../assets/img/apple-touch-icon.png"><link rel="manifest" href="../../manifest.webmanifest"><link rel="stylesheet" href="../../assets/css/extra.css"><link rel="stylesheet" href="../../assets/css/touch-controls.css"></head>
<body data-game="${m.id}"><header><a href="../../index.html">‹ 回大厅</a><h1>${title}<small>LITTLE PLAY · 大大的好奇心</small></h1><button id="sound" aria-pressed="false">开启声音</button></header>
<main><section class="play-panel" aria-label="游戏区域"><div class="stage"><div class="canvas-wrap"><canvas id="board" width="720" height="800" tabindex="0" aria-label="${title}游戏画面。${note}"></canvas><div class="overlay" id="overlay"><span class="badge" aria-hidden="true">✦</span><h2 id="overlay-title">${title}</h2><p id="overlay-text">${note}</p><div class="result-actions"><button id="resume">开始游戏</button><button id="retry" hidden>再练这一关</button></div></div></div></div><p id="feedback" role="status" aria-live="polite">${note}</p><div id="touch-controls" hidden></div><p id="touch-note"></p></section>
<aside class="side" aria-label="游戏控制"><div class="intro"><span class="eyebrow">SMALL STEPS, HAPPY DISCOVERIES</span><h2 id="mode-title">第 1 关</h2><p id="mode-note">${note}</p></div><label class="level-picker">关卡<select id="levels" aria-label="选择关卡"></select></label><div class="stats"><div class="stat"><span id="score-label">得分</span><strong id="score">0</strong></div><div class="stat"><span id="count-label">本关记录</span><strong id="count">0</strong></div><div class="stat wide"><span id="target-label">目标</span><strong id="target">准备出发</strong><div class="meter"><i id="progress"></i></div></div></div><div id="mechanisms" class="mechanisms" aria-label="游戏操作与道具"></div><div class="actions"><div class="action-row"><button id="pause">暂停</button><button id="hint">提示</button><button id="undo">撤销</button><button id="restart">重来</button><button id="help">玩法</button></div></div><p id="best" class="bottom-note">每次尝试都有新发现</p></aside></main>
<footer><span>${G.levels} 个关卡 · 触摸操作 · 离线可玩</span><span id="save-status">进度自动保存</span></footer><dialog id="dialog" aria-labelledby="dialog-title"><h2 id="dialog-title"></h2><p id="dialog-text"></p><div class="dialog-actions"><button id="cancel">继续玩</button><button id="confirm" class="primary">确定</button></div></dialog><script src="../../assets/js/audio.js"></script><script src="../../assets/js/extras/${m.id}.js"></script><script src="../../assets/js/touch-controls.js"></script><script src="../../assets/js/extra-3d.js"></script>${m.id==='buildracer'?'<script src="../../assets/js/extra-racer.js"></script>':''}<script src="../../assets/js/extra-shell.js"></script><script src="../../assets/js/offline.js"></script></body></html>
`);
}
if(covers.length)require('node:child_process').execFileSync(process.execPath,
 [path.join(__dirname,'build_extra_covers.cjs'),...covers],{stdio:'inherit'});
const aliases={zumapath:['祖玛','Zuma'],slingblocks:['愤怒的小鸟','弹弓'],tripletown:['三合镇','Triple Town'],tankguard:['坦克大战','守基地'],bombergarden:['泡泡堂','炸弹人'],waterworks:['小鳄鱼爱洗澡','引水'],trafficpark:['华容道','挪车'],fireice:['冰火人','森林冰火人'],buildracer:['捣蛋猪','Bad Piggies'],mushroomwar:['蘑菇战争','占领']};
Object.assign(aliases,{mirrorlight:['镜子','光线','反射'],firefly:['萤火虫','点灯','翻灯'],boxtrail:['推箱子','Sokoban','搬箱子'],colorsort:['倒水','分色','瓶子','Water Sort'],starpath:['一笔画','连线','星座']});
const categories={'冒险闯关':'冒险','物理':'益智','解谜':'益智','创意建造':'益智','策略经营':'策略'};
const updates=new Map();
for(const m of entries){
 const g=existing.get(m.id);
 const tags=[...new Set(g?.tags||[...(m.tags||[]),...(aliases[m.id]||[])])].filter(tag=>tag!=='3D');
 if(!['colorsort','starpath'].includes(m.id))tags.unshift('3D');
 updates.set(m.id,{
  ...g,id:m.id,title:g?.title??m.title,blurb:g?.blurb??m.blurb,
  category:g?.category??(riddles.includes(m.id)?'解谜':categories[m.category]||m.category),
  tags,cover:`games/${m.id}/cover.webp`,entry:`games/${m.id}/index.html`,
 });
}
// Preserve the hand-curated release order and unrelated fields. A no-op build
// leaves the existing format untouched, including its compact tag lists.
const next=old.map(g=>updates.get(g.id)||g);
for(const [id,g] of updates)if(!existing.has(id))next.push(g);
if(JSON.stringify(next)!==JSON.stringify(old))fs.writeFileSync(file,JSON.stringify(next,null,2)+'\n');
console.log(`Generated ${entries.length} game pages and ${covers.length} WebP covers. Use --covers to regenerate all banners.`);

require('node:child_process').execFileSync(process.platform==='win32'?'python':'python3',[require('node:path').join(__dirname,'build_game_ux.py')],{stdio:'inherit'});
