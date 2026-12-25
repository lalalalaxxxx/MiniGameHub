// Original vector illustrations for the three merge games. No network assets.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const C=require('../assets/js/merge-core.js');
const svg=(w,h,inner)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const g=(tr,s)=>`<g transform="${tr}">${s}</g>`;
const e=(x,y,a,b,c,extra='')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" ${extra}/>`;
const circ=(x,y,r,c,extra)=>e(x,y,r,r,c,extra);
const p=(d,c,extra='')=>`<path d="${d}" fill="${c}" ${extra}/>`;
const line=(d,c,w)=>p(d,'none',`stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`);
const pair=s=>s+g('scale(-1 1)',s);
const stops=colors=>colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('');
const grad=(id,...colors)=>`<linearGradient id="${id}" x2="0" y2="1">${stops(colors)}</linearGradient>`;
const radial=(id,...colors)=>`<radialGradient id="${id}" cx=".39" cy=".25" r=".78">${stops(colors)}</radialGradient>`;
const ink='#402d46',cream='#fff6df',white='#ffffff';
function star(x,y,r,color) {
  return g(`translate(${x} ${y}) scale(${r/10})`,p('M0 -10Q2 -2 9 0Q2 2 0 10Q-2 2 -9 0Q-2 -2 0 -10',color));
}
const palettes=[
  ['ffe373 eea036','b1e788 63b579','ffaebe e57891','ffb261 d67449','fff9fc e7b5d5','ff8954 c6503b','c58b5c 8c4c3b','fffcf5 ccbcd2','ffce63 f08039'],
  ['ffb9b6 e16681','ffe576 e8a33c','c9aaff 886ad8','ff9963 dc5048','ff91c2 c84d97','99ec9a 2baf94','fff6ee c4b5cd','7dccff 565db3','6ddced 2270bb'],
  ['efeaff 9695cd','86ecca 35aca0','ff9475 d84c68','6dc8ff 4753bf','ffdb81 ea8552','d69eff 8853cb','b4ed8e 398e87','ff9cde bf5692','ffe56e ff8533']
];
function animal(k,light,dark) {
  const snout=e(0,29,36,26,cream);
  const ears=pair(circ(57,-59,31,dark)+circ(57,-59,18,'#ffb7a6'));
  const triangles=pair(p('M27 -52Q68 -104 77 -82L78 -18Z',light)+p('M46 -51L66 -72L69 -36Z','#f88385'));
  const stripes=pair(line('M18 -75L14 -52',dark,10));
  const features=[
    [circ(-9,-79,13,'#ed6564')+circ(7,-83,16,'#ff8071'),'',p('M-18 23Q0 5 18 23Q0 48 -18 23','#ea8830')],
    [pair(circ(42,-58,33,light)),pair(circ(36,-22,21,'#e1ffc0'))+e(0,62,53,22,'#e0f6a1'),line('M-18 18Q0 36 18 18',ink,5)],
    [ears,'',e(0,23,28,20,'#f26f90')+pair(e(10,23,4,7,'#a54569'))],
    [triangles,stripes+line('M0 -81L0 -47',dark,10)+snout,pair(line('M48 13L74 7M49 22L70 26',ink,4))],
    [pair(g('rotate(20 39 -60)',e(39,-71,20,32,light)+e(39,-76,10,23,'#ffb3cd'))),pair(e(48,-21,23,25,white)),circ(0,16,6,'#ed7694')],
    [triangles,pair(p('M0 26Q48 -14 80 -18Q94 37 36 74L0 82Z',cream)),e(0,19,10,7,ink)],
    [ears,snout+pair(e(46,-35,10,5,'#ffddb3')),e(0,13,12,8,ink)],
    [pair(circ(55,-55,37,ink)),pair(g('rotate(25)',e(30,-15,24,32,'#483e55')))+snout,e(0,16,10,7,ink)],
    [many(12,i=>g('rotate('+30*i+')',circ(0,-68,29,i%2?'#ec6737':'#ed7940'))),circ(0,0,69,'#ffdb76')+snout+stripes,p('M-12 12H12L0 24Z',ink)+p('M-23 -61L-28 -89L-11 -78L0 -98L12 -78L29 -89L23 -61Z','#ffe467','stroke="#c47129" stroke-width="4"')]
  ];
  return features[k];
}
function aquatic(k,light,dark) {
  const fins=pair(p('M65 -18Q111 -31 89 23Q80 42 64 26Z',dark));
  const belly=e(0,51,56,26,'#fff4dc');
  const waves=many(3,i=>line('M'+(-58+i*38)+' 53q10 14 20 0',white,6));
  const dots=pair(circ(41,-44,7,white)+circ(53,-29,4,white));
  return [
    [pair(line('M9 -57Q2 -99 45 -86',dark,5)),pair(line('M56 -29L68 -24M60 -12L71 -10',dark,7))+belly,e(0,16,10,6,dark)],
    [fins+many(9,i=>g('rotate('+40*i+')',p('M-10 -67L0 -90L11 -67',dark))),dots+belly,e(0,16,11,8,'#d8734b')],
    [many(5,i=>line('M'+(-44+i*22)+' 34q-18 23 2 41',dark,13)),dots+waves,''],
    [fins,pair(p('M35 -64Q72 0 36 65L56 46Q85 0 55 -47Z',cream))+line('M0 -72V-43',cream,17),''],
    [many(5,i=>g('rotate('+((i-2)*29)+')',e(0,68,21,17,dark))),dots,e(0,21,16,12,dark)+e(0,21,8,5,ink)],
    [pair(g('rotate(28)',e(77,-8,17,33,dark)))+pair(e(42,-60,13,22,dark)),p('M-27 -58L0 -72L27 -58L18 -36H-18Z',dark)+belly,line('M-15 21Q0 30 15 21',ink,4)],
    [fins,e(0,25,32,23,white),pair(line('M41 18L65 13M41 26L62 31',ink,3))+e(0,14,10,7,ink)],
    [fins+p('M-17 -60Q1 -92 31 -86L19 -57',dark),belly,p('M-22 13Q0 25 22 13Q12 46 -13 34Z',ink)+p('M-14 16L-7 26L-2 18L6 26L14 16',white)],
    [fins+pair(p('M0 -65Q-2 -95 33 -95Q35 -77 0 -65','#b3faff')),belly+waves+star(0,-39,18,cream),line('M-13 18Q0 30 13 18',ink,5)]
  ][k];
}
function planet(k,light,dark) {
  const twinkle=star(38,-43,14,cream);
  const band=(c,y)=>line('M-82 '+y+'q78 31 164 0',c,16);
  const rings=e(0,0,98,29,'none','stroke="#ffe591" stroke-width="11"');
  const tilted=s=>g('rotate(-19)',s);
  const spots=pair(circ(48,-32,12,dark)+circ(23,-55,6,dark));
  return [
    ['',spots+circ(-32,46,12,dark)+circ(32,39,7,dark),''],
    ['',band('#c6ffcb',-65)+band(dark,34)+twinkle,''],
    ['',spots+band('#ffa564',40)+circ(35,44,10,dark),''],
    ['',p('M-66 -43Q-21 -87 4 -53T-7 -22L-50 -15L-35 16L-75 7M32 -65L84 -25L38 -16L24 -40M19 55L64 12L78 66L39 88','#7ade9c')+twinkle,''],
    ['',band('#fff0ae',-58)+band('#df664d',31)+band('#fcc181',54)+e(-40,-29,17,8,'#ed7d51'),''],
    [tilted(rings),band('#fcb7f9',-67)+twinkle,tilted(line('M-98 0a98 29 0 0 0 196 0','#ffed99',11))],
    ['',many(6,i=>g('rotate('+i*60+')',p('M-19 -71L13 -70L0 -43Z',dark)))+twinkle,''],
    ['',many(5,i=>line('M-80 '+(-24-i*10)+'Q0 '+(-76-i*10)+' 80 '+(-24-i*10),['#8bcaff','#85eed6','#ffe686','#ffa161','#fa7d95'][i],11))+twinkle+star(-39,37,15,white),''],
    [many(12,i=>g('rotate('+30*i+')',p('M-14 -70L0 -97L14 -70','#ffae48'))),star(-27,-43,16,white)+star(18,-53,8,white),line('M-18 15Q0 48 18 15',ink,6)]
  ][k];
}
function portrait(theme,k,suffix) {
  const id='f'+suffix,[light,dark]=palettes[theme][k].split(' ').map(c=>'#'+c);
  const [rear,detail,top]=[animal,aquatic,planet][theme](k,light,dark);
  const sea=theme===1,orbit=theme===2,r=sea?74:orbit?78:84;
  const eyeY=!theme&&k===1?-20:0;
  const eyes=pair(g('translate(29 '+eyeY+')',e(0,0,8,11,ink)+circ(-2,-4,3.4,white)));
  const catMouth=pair(line('M0 17Q7 30 15 21',ink,4));
  const smile=line('M-11 16Q0 29 11 16',ink,5);
  const mouth=theme===0?([3,4,5,6,7,8].includes(k)?catMouth:''):top?'':smile;
  return `<defs>${radial(id,white,light,light,dark)}<clipPath id="c${id}">${circ(0,0,r,white)}</clipPath></defs>`
    +(sea?circ(0,0,96,'#bcfeff55','stroke="#edffff" stroke-width="4"'):'')
    +rear+circ(0,0,r,'url(#'+id+')','stroke="'+dark+'" stroke-width="3"')
    +'<g clip-path="url(#c'+id+')">'+detail+'</g>'
    +pair(e(44,16,11,6,'#ff6f8c99'))+eyes+mouth+top
    +(sea?line('M-75 -47Q-63 -68 -39 -78',white,8)+circ(-78,-30,4,white):'');
}

function sky(theme,w,h,board) {
  const colors=[['#83d9df','#fff4c3','#f8db88'],['#55dfdb','#269cd1','#144686'],['#191d53','#423370','#275493']][theme];
  const bg=`<defs>${grad('sky',...colors)}</defs><rect width="${w}" height="${h}" fill="url(#sky)"/>`;
  const rand=i=>Math.abs(Math.sin(i*543.2345+3.6)*98765.4321)%1;
  const stars=many(74,i=>{
    const x=rand(i)*w,y=rand(i+103)*h;
    return i%7?circ(x,y,rand(i+51)*1.9,'#fffad0aa'):star(x,y,3+rand(i+59)*5,cream);
  });
  if(theme===0){
    const cloud=(x,y,z)=>g(`translate(${x} ${y}) scale(${z})`,p('M-85 0Q-88 -26 -47 -24Q-23 -79 16 -37Q54 -45 54 -14Q103 -10 80 0Z','#fffef1c9'));
    const tree=(x,y,z,c)=>g(`translate(${x} ${y}) scale(${z})`,line('M0 0V-90','#84684a',10)+p('M0 -155Q-31 -154 -38 -86T0 -19Q39 -19 36 -82T0 -155',c)+line('M-13 -119L-16 -104','#ffffff4d',6));
    const flowers=many(52,i=>g(`translate(${rand(i)*w} ${h-6-rand(i+6)*38})`,i%4?line('M-2 1L-4 -6M1 1L6 -4','#367565',3):many(5,j=>g('rotate('+j*72+')',circ(0,-5,3.5,cream)))+circ(0,0,3,'#ffb042')));
    const ground=board?'<rect x="0" y="525" width="420" height="15" fill="#a9744a"/>'+line('M0 530H420','#88c953',10):'';
    return bg+circ(w*.74,h*.25,55,'#fff9cf55')+circ(w*.74,h*.25,43,'#fff6ad')+cloud(51,h*.33,1.12)+cloud(w-34,h*.34,.83)+cloud(w*.46,h*.46,.47)
      +p(`M0 ${h*.72}Q${w*.28} ${h*.37} ${w*.65} ${h*.7}T${w} ${h*.62}V${h}H0Z`,'#96d4b0')
      +p(`M0 ${h*.65}Q${w*.33} ${h} ${w*.59} ${h*.76}T${w} ${h*.66}V${h}H0Z`,'#68bda5')
      +tree(23,h-32,.96,'#408e7e')+tree(74,h-40,.6,'#50ad84')+tree(w-18,h-44,1.25,'#468f76')+tree(w-75,h-17,.72,'#80c55d')
      +p(`M0 ${h-70}Q${w/2} ${h-21} ${w} ${h-75}V${h}H0Z`,'#adde6e')
      +p(`M0 ${h-36}Q${w/2} ${h-60} ${w} ${h-44}V${h}H0Z`,'#6ab557')+flowers+ground
      +many(14,i=>e(w*i/13,0,26,10+rand(i)*18,i%2?'#439d75':'#65b868'));
  }
  if(theme===1) {
    const coral=(x,y,a,c)=>g(`translate(${x} ${y}) rotate(${a})`,line('M0 0V-94M-1 -59Q-27 -58 -22 -86M0 -32Q30 -31 30 -62',c,12)+line('M-3 -89V-71','#ffffff55',3));
    const kelp=(x,hue)=>g('translate('+x+' '+h+')',many(7,i=>g('rotate('+(i*18-54)+')',e(0,-50,8,15+rand(i)*56,hue))));
    return bg+many(6,i=>p(`M${i*108} 0h${15+i*5}l-154 ${h}h-96Z`,'#ebffff16'))
      +many(14,i=>e(i*w/13,0,45,11+rand(i)*12,'#d6ffea88'))
      +many(28,i=>circ(rand(i+42)*w,rand(i)*h,2+rand(i+2)*8,'#c4fdff19','stroke="#e7ffff66" stroke-width="1.7"'))
      +many(6,i=>g(`translate(${w*.72+rand(i)*70} ${h*.35+i*14}) scale(.7)`,p('M-20 0Q-6 -16 14 0L25 -10V10L14 0Q-6 16 -20 0','#0878a755')))
      +kelp(9,'#40c6a9')+kelp(w-23,'#359fba')+coral(46,h-5,12,'#fb8e94')+coral(w-55,h-14,-12,'#ffbd74')
      +many(13,i=>e(i*w/12,h,45,12+rand(i+33)*24,i%2?'#32679f':'#3586aa'));
  }
  return bg+p(`M0 ${h*.6}Q${w*.5} ${h*.25} ${w} 0V${h*.3}Q${w*.52} ${h*.3} 0 ${h}Z`,'#757bf628')
    +p(`M0 ${h*.48}Q${w*.4} ${h*.05} ${w} ${h*.26}Q${w*.6} ${h*.1} 0 ${h*.72}Z`,'#d66dc622')
    +stars+many(3,i=>g(`translate(${[w*.18,w*.9,w*.87][i]} ${[.25,.13,.75][i]*h})`,p('M0 0L75 -48L4 5Z','#ffd2ed4c')+star(0,2,9,'#ffdeac')))
    +(board?g('translate(250 270)',many(3,i=>circ(0,0,73+i*48,'none','stroke="#cfbaff44" stroke-width="1.3" stroke-dasharray="6 9"'))
      +circ(0,0,49,'#fffbc117')+circ(0,0,39,'#f6aaff33')+circ(0,0,31,'#ffab66')+circ(0,-3,27,'#ffdf83')+star(0,0,22,white)):'');
}
function make(id,t) {
  const dir=path.join(__dirname,'..','games',id);
  fs.mkdirSync(dir,{recursive:true});
  const write=(name,s)=>fs.writeFileSync(path.join(dir,name),s+'\n');
  const w=C.width({id}),h=C.height;
  write('scene.svg',svg(w,h,sky(t,w,h,true)));
  write('friends.svg',svg(9*216,216,many(9,i=>g('translate('+(108+i*216)+' 108)',portrait(t,i,i)))));
  const hero=[[3,4,7,1,8],[1,4,8,2,3],[1,5,8,3,2]][t];
  const poses=[[53,102,.48,-12],[430,109,.52,17],[240,113,1.08,-5],[125,175,.62,-12],[355,172,.64,14]];
  write('cover.svg',svg(480,240,sky(t,480,240,false)+many(5,i=>{
    const [x,y,z,a]=poses[i];
    return e(x,y+83*z,z*65,9,'#21364a29')+g(`translate(${x} ${y}) rotate(${a}) scale(${z})`,portrait(t,hero[i],i));
  })+star(137,58,15,cream)+star(338,40,11,white)));
  write('index.html',page(id,C.games[id].title));
}

function page(id,title) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
  <title>${title} · 软软游戏屋</title>
  <link rel="manifest" href="../../manifest.webmanifest">
  <link rel="apple-touch-icon" href="../../assets/img/apple-touch-icon.png">
  <link rel="stylesheet" href="../../assets/css/game-ux.css">
  <link rel="stylesheet" href="../../assets/css/merges.css">
</head>
<body data-game="${id}">
  <header>
    <a href="../../index.html">‹ 大厅</a>
    <h1>${title}</h1>
    <button id="pause">暂停</button>
    <button id="sound">声音</button>
    <button id="help">怎么玩</button>
    <button id="restart">重新开始</button>
  </header>
  <main>
    <section id="play">
      <canvas id="board" tabindex="0" aria-label="${title}投放区，方向键瞄准，空格投放"></canvas>
    </section>
    <aside>
      <div class="stats">
        <div>得分<strong id="score">0</strong></div>
        <div>最高<strong id="record">0</strong></div>
        <div id="next">下一个<canvas width="124" height="124"></canvas></div>
      </div>
      <div class="collection">
        <h2>成长图鉴 <span id="total"></span></h2>
        <canvas id="album" width="570" height="190" role="img" aria-label="合成顺序"></canvas>
        <p id="goal"></p>
      </div>
      <div class="buttons">
        <button id="skill"></button>
        <button id="undo" disabled>撤回</button>
      </div>
      <p id="tip" role="status"></p>
    </aside>
  </main>
  <dialog id="notice" aria-labelledby="heading">
    <h2 id="heading"></h2><p id="message"></p>
    <div><button id="cancel">取消</button><button id="confirm">好的</button></div>
  </dialog>
  <script src="../../assets/js/game-ux.js"></script>
  <script src="../../assets/js/trail.js"></script>
  <script src="../../assets/js/audio.js"></script>
  <script src="../../assets/js/merge-core.js"></script>
  <script src="../../assets/js/merge-ui.js"></script>
  <script src="../../assets/js/offline.js"></script>
</body>
</html>`;
}
const retired = require('./retired-games.json');
Object.keys(C.games).forEach((id, i) => { if (!Object.hasOwn(retired, id)) make(id, i); });
