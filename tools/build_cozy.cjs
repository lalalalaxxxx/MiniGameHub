const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
const games=[
  ['toyblast','玩具点点消','点击相连玩具，轻松收集好朋友',['点点消','消除','玩具','幼儿园']],
  ['fruitgarden','水果三消花园','交换消除赚种子，离线种花装饰花园',['三消','种植','放置','花园','消消乐']],
  ['icecream','小熊冰淇淋店','招待小熊顾客，自由搭配冰淇淋作品',['冰淇淋','经营','厨房','自由创作']],
  ['aquarium','我的水族馆','邀请小鱼，喂食、布置安静的水底世界',['鱼','放置','水族馆','装饰']]
].filter(([id])=>!Object.hasOwn(require('./retired-games.json'),id));
for(const [id,title] of games){
  const dir=path.join(root,'games',id);fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'index.html'),`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#faf7ef"><meta name="apple-mobile-web-app-capable" content="yes"><title>${title} · 软软游戏屋</title><link rel="icon" href="../../assets/img/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="../../assets/img/apple-touch-icon.png"><link rel="manifest" href="../../manifest.webmanifest"><link rel="stylesheet" href="../../assets/css/cozy.css"><link rel="stylesheet" href="../../assets/css/screen-fit.css"></head>
<body data-game="${id}"><header><a href="../../index.html">‹ 回大厅</a><div><span>慢慢玩 · 发现小小快乐</span><h1>${title}</h1></div><button id="sound">开启声音</button></header><div class="toolbar"><nav id="tabs" aria-label="游戏玩法"></nav><div class="tools"><button id="undo">撤销</button><button id="help">怎么玩</button><button id="restart">重新开始</button></div></div><main><div id="activity" class="layout"></div></main><footer><p id="feedback" role="status"></p><span id="save-status"></span></footer><dialog id="dialog" aria-labelledby="dialog-title"><h2 id="dialog-title"></h2><p id="dialog-text"></p><div><button id="cancel">继续玩</button><button id="confirm" class="primary">确定</button></div></dialog><script src="../../assets/js/cozy-core.js"></script><script src="../../assets/js/audio.js"></script>${id==='aquarium'?'<script src="../../assets/js/aquarium.js"></script>':''}<script src="../../assets/js/game-feedback.js"></script><script src="../../assets/js/cozy-ui.js"></script><script src="../../assets/js/offline.js"></script><script src="../../assets/js/screen-fit.js"></script></body></html>
`);
}
// Render covers from the actual models with build_miniature_covers.cjs.
const file=path.join(root,'games/manifest.json'),manifest=JSON.parse(fs.readFileSync(file,'utf8'));
for(const [id,title,blurb,tags] of games){
  const entry=manifest.find(g=>g.id===id);
  const cover=`games/${id}/cover.webp`;
  if(entry){
    entry.cover=cover;
    if(!entry.tags.includes('3D'))entry.tags.unshift('3D');
  }else manifest.push({id,title,blurb,tags:['3D',...tags],category:'休闲',cover,entry:`games/${id}/index.html`});
}
fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');
console.log('Generated '+games.length+' cozy games and lobby entries.');

require('node:child_process').execFileSync(process.platform==='win32'?'python':'python3',[require('node:path').join(__dirname,'build_game_ux.py')],{stdio:'inherit'});
