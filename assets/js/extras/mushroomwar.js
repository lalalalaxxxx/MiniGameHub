(function(root){'use strict';
const ID='mushroomwar',clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),COLORS=['#bfae84','#67cdd5','#f4939b'];
const meta={title:'蘑菇小岛争夺战',category:'策略经营',blurb:'拖动派出蘑菇小队，抢占产兵小岛，升级据点并拦截对手。',tags:['策略','占领','即时'],color:'#78bba6',instructions:['按住蓝色据点，拖到目标后松手派兵；拖动时会显示出发人数。也可以先点蓝岛，再点中立或对手的岛。','点击另一座蓝岛只会选中，不会派兵；给自己的岛增援要从出发岛拖过去。点空白处可以取消选中。','蓝色是自己，粉色是对手。中立岛守军不会增长，占领后就会自动增加小队。','队伍在途中相遇会抵消。攻下对方最后一座岛并清掉在途队伍即可胜利。','点「升级」花费 20 / 35 小队增加产量；「派全部」也会留下 1 名守卫。']};
function rnd(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296;}
const patterns=[
 [[150,570],[570,210],[360,400],[160,240],[550,560]],
 [[130,580],[580,200],[340,560],[340,225],[185,370],[535,390]],
 [[130,560],[590,210],[340,620],[360,180],[180,350],[540,440],[360,400]],
 [[140,600],[575,190],[145,230],[575,570],[360,600],[360,180],[360,385]],
 [[120,510],[600,270],[320,640],[400,150],[145,270],[575,510],[360,390]],
 [[120,600],[590,180],[335,610],[385,185],[165,365],[545,425],[350,405]],
 [[110,550],[610,220],[300,650],[425,130],[165,300],[570,510],[340,440],[360,285]],
 [[130,620],[585,180],[325,620],[390,180],[140,365],[580,420],[350,405],[505,610]],
 [[110,560],[610,210],[300,650],[400,145],[155,310],[580,490],[345,440],[360,290]],
 [[110,610],[605,170],[300,635],[415,170],[130,350],[590,410],[345,465],[370,310],[535,625]],
 [[135,560],[590,210],[320,620],[515,570],[115,300],[310,200],[360,410],[600,400]],
 [[115,400],[605,400],[200,600],[395,610],[520,570],[350,400],[145,190],[315,180],[505,210]],
 [[180,620],[520,190],[130,420],[280,270],[395,520],[545,630],[590,380],[390,340],[115,170]],
 [[135,200],[590,595],[295,160],[575,190],[130,405],[355,390],[375,620],[540,395],[175,640]],
 [[115,600],[615,175],[325,610],[415,195],[135,350],[555,430],[315,430],[235,175],[505,635]],
 [[120,610],[610,190],[300,615],[435,190],[140,360],[590,410],[345,465],[370,310],[540,625]],
 [[130,200],[575,575],[300,350],[180,450],[355,185],[565,250],[420,610],[415,470]],
 [[175,595],[565,195],[180,390],[110,185],[356,195],[600,405],[332,635],[369,406],[573,618]],
 [[590,600],[150,200],[410,570],[285,220],[180,600],[370,390],[580,230],[165,400]],
 [[150,620],[590,195],[300,595],[460,255],[180,220],[410,420],[190,410],[560,380],[574,613]]
];
function create(level=0,seed=1){level=clamp(level|0,0,patterns.length-1);const s={v:1,id:ID,level,seed:seed>>>0,rng:seed>>>0,phase:'playing',score:0,stars:0,moves:0,t:0,selected:0,fraction:.5,ai:4.5,nextId:1,issued:0,lost:0,captured:0,waves:[],nodes:[]};s.nodes=patterns[level].map((p,i)=>({id:i,x:p[0],y:p[1],team:i===0?1:i===1?2:0,troops:i===0?(level>=10?[76,76,76,80,82,82,84,84,85,102][level-10]:72):i===1?32+Math.min(9,level)*2:9+(i*5+level*2)%15,tier:i<2?2:1,pulse:0,cooldown:0}));if(level>=6){const n=s.nodes[s.nodes.length-1];n.team=2;n.troops=14+Math.min(9,level);n.tier=1;}if(level>=6){s.nodes[2].team=1;s.nodes[2].troops=25;}return s;}
function nodeAt(s,p){if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;let nearest=null,best=58;for(const n of s.nodes){const d=Math.hypot(n.x-p.x,n.y-p.y);if(d<best){best=d;nearest=n;}}return nearest;}
function send(s,from,to,fraction,ev,player){if(!from||!to||from===to||from.team===0||from.cooldown>0||s.waves.length>=100)return false;const count=Math.min(Math.floor(from.troops)-1,Math.floor(from.troops*fraction));if(count<2)return false;from.troops-=count;from.cooldown=.32;const distance=Math.hypot(to.x-from.x,to.y-from.y);s.waves.push({id:s.nextId++,from:from.id,to:to.id,team:from.team,count,x:from.x,y:from.y,progress:0,distance,speed:73+(from.tier-1)*5,alive:true});if(player){s.moves++;s.issued+=count;}ev.push({type:'shoot',x:from.x,y:from.y,color:COLORS[from.team],count:4});return true;}
function act(s,type,p={}){const ev=[];if(s.phase!=='playing')return {ok:false,events:ev};if(type==='half'||type==='all'){s.fraction=type==='half'?.5:1;return {ok:true,events:ev};}if(type==='upgrade'){const n=s.nodes[s.selected];if(!n||n.team!==1||n.tier>=3||n.troops<(n.tier===1?20:35))return {ok:false,events:ev};n.troops-=n.tier===1?20:35;n.tier++;n.pulse=1;s.moves++;ev.push({type:'merge',x:n.x,y:n.y,color:COLORS[1],count:14});return {ok:true,events:ev};}if(type==='pointerdown'){const n=nodeAt(s,p);if(n?.team===1){s.selected=n.id;n.pulse=Math.max(n.pulse,.4);return {ok:true,events:ev};}return {ok:false,events:ev};}if(type==='pointerup'){const dest=nodeAt(s,p),origin=nodeAt(s,p.start),was=s.nodes[s.selected],dragged=p.start&&Math.hypot(p.x-p.start.x,p.y-p.start.y)>16;if(dragged){if(!origin||origin.team!==1||!dest||dest===origin)return {ok:false,events:ev};s.selected=origin.id;return {ok:send(s,origin,dest,s.fraction,ev,true),events:ev};}if(!dest){s.selected=-1;return {ok:true,events:ev};}if(dest.team===1){s.selected=dest.id;dest.pulse=Math.max(dest.pulse,.4);return {ok:true,events:ev};}if(was?.team===1)return {ok:send(s,was,dest,s.fraction,ev,true),events:ev};return {ok:false,events:ev};}if(type==='send'&&Number.isInteger(p.from)&&Number.isInteger(p.to)){const from=s.nodes[p.from];return {ok:from?.team===1&&send(s,from,s.nodes[p.to],s.fraction,ev,true),events:ev};}return {ok:false,events:ev};}
function incoming(s,id,team){let n=0;for(const w of s.waves)if(w.alive&&w.to===id&&w.team===team)n+=w.count;return n;}
function think(s,ev){const own=s.nodes.filter(n=>n.team===2&&n.troops>12&&n.cooldown<=0).sort((a,b)=>b.troops-a.troops);if(!own.length)return;const from=own[Math.floor(rnd(s)*Math.min(2,own.length))];let best=null,bestV=-Infinity;for(const n of s.nodes){if(n.team===2)continue;const distance=Math.hypot(n.x-from.x,n.y-from.y),already=incoming(s,n.id,2),defend=n.troops+(n.team===1?distance/80*(.7+n.tier*.35):0);if(already>defend+3)continue;const force=from.troops*.76;if(force+already<defend*.9+3)continue;const value=(n.team===1?24:19)+n.tier*7-defend*.65-distance*.036+rnd(s)*4;if(value>bestV){bestV=value;best=n;}}if(best)send(s,from,best,.76,ev,false);else{const danger=s.nodes.filter(n=>n.team===2&&incoming(s,n.id,1)>n.troops+incoming(s,n.id,2));if(danger.length&&danger[0]!==from){send(s,from,danger[0],.6,ev,false);return;}const target=s.nodes.filter(n=>n.team===1).sort((a,b)=>a.troops-b.troops)[0],allies=s.nodes.filter(n=>n.team===2&&n.cooldown<=0&&n.troops>50);if(target&&from.troops>95&&allies.reduce((v,n)=>v+n.troops*.76,0)>target.troops*1.35+25){for(const n of allies)send(s,n,target,.76,ev,false);return;}if(from.tier<3&&from.troops>65){from.troops-=from.tier===1?20:35;from.tier++;from.pulse=1;}}}
function step(s,dt){const ev=[];if(s.phase!=='playing')return ev;dt=clamp(dt,0,.04);s.t+=dt;for(const n of s.nodes){n.pulse=Math.max(0,n.pulse-dt*2);n.cooldown=Math.max(0,n.cooldown-dt);if(n.team)n.troops=Math.min(180,n.troops+dt*(.75+n.tier*.45)*(n.team===2?(.68+Math.min(9,s.level)*.025):1));}s.ai-=dt;if(s.ai<=0){think(s,ev);s.ai=clamp(4.4-s.level*.22,2.4,4.4)+rnd(s)*.7;}
 for(const w of s.waves){const a=s.nodes[w.from],b=s.nodes[w.to];w.progress=Math.min(1,w.progress+w.speed*dt/w.distance);w.x=a.x+(b.x-a.x)*w.progress;w.y=a.y+(b.y-a.y)*w.progress;}
 const teams=[[],[],[]];for(let i=0;i<s.waves.length;i++)if(s.waves[i].alive)teams[s.waves[i].team].push(i);
 for(let i=0;i<s.waves.length;i++){const a=s.waves[i];if(!a.alive)continue;for(const j of teams[3-a.team]){if(j<=i)continue;const b=s.waves[j];if(!b.alive||Math.abs(a.x-b.x)>20||Math.abs(a.y-b.y)>20||Math.hypot(a.x-b.x,a.y-b.y)>19)continue;const hit=Math.min(a.count,b.count);a.count-=hit;b.count-=hit;s.lost+=hit*2;ev.push({type:'hit',x:(a.x+b.x)/2,y:(a.y+b.y)/2,color:'#fff2b7',count:Math.min(10,hit)});if(a.count===0)a.alive=false;if(b.count===0)b.alive=false;if(!a.alive)break;}}
 for(const w of s.waves){if(!w.alive||w.progress<1)continue;w.alive=false;const n=s.nodes[w.to];n.pulse=1;if(n.team===w.team){n.troops=Math.min(180,n.troops+w.count);ev.push({type:'drop',x:n.x,y:n.y,color:COLORS[w.team],count:3});}else if(w.count>n.troops){const old=n.team;n.troops=w.count-n.troops;n.team=w.team;if(w.team===1){s.score+=old===2?250:100;s.captured++;}ev.push({type:'clear',x:n.x,y:n.y,color:COLORS[w.team],count:18});}else{n.troops-=w.count;s.lost+=w.count*2;ev.push({type:'hit',x:n.x,y:n.y,color:COLORS[w.team],count:8});}}
 s.waves=s.waves.filter(w=>w.alive);const player=s.nodes.some(n=>n.team===1)||s.waves.some(w=>w.team===1),enemy=s.nodes.some(n=>n.team===2)||s.waves.some(w=>w.team===2);if(!player){s.phase='lost';s.stars=0;}else if(!enemy){s.phase='won';s.score+=500+Math.max(0,Math.round(300-s.t));s.stars=s.t<100?3:s.t<210?2:1;}if(s.selected>=0&&s.nodes[s.selected].team!==1)s.selected=s.nodes.findIndex(n=>n.team===1);return ev;}
function hud(s){const own=s.nodes.filter(n=>n.team===1),enemy=s.nodes.filter(n=>n.team===2);return {scoreLabel:'占领分',score:s.score,statLabel:'我方 / 对手',stat:own.length+' / '+enemy.length,goal:'夺取所有粉色据点，留意途中的敌方队伍',progress:own.length/s.nodes.length,message:'当前派出'+(s.fraction===1?'全部（留 1 名守卫）':'一半')+' · 选中蓝岛可升级'};}
function controls(s){const n=s.nodes[s.selected],cost=n?.tier===1?20:35;return [{id:'half',label:'派一半',active:s.fraction===.5},{id:'all',label:'派全部',active:s.fraction===1},{id:'upgrade',label:n?.tier>=3?'已满级':'升级 −'+cost,disabled:!n||n.team!==1||n.tier>=3||n.troops<cost}];}
function hint(s){const own=s.nodes.filter(n=>n.team===1).sort((a,b)=>b.troops-a.troops);if(!own.length)return {text:'小队正在路上，抵达据点后就可以继续派遣。'};const n=own[0],target=s.nodes.filter(q=>q.team!==1).sort((a,b)=>(a.troops+Math.hypot(a.x-n.x,a.y-n.y)*.03)-(b.troops+Math.hypot(b.x-n.x,b.y-n.y)*.03))[0];return target?{text:'先占守军少的近岛增加产量。发兵前，比较小队数量与对方守军；保留守军能防止偷袭。',targets:[{x:n.x,y:n.y},{x:target.x,y:target.y}]}:{text:'把兵力集中到前线，清掉在途的粉色小队即可获胜。'};}
function validate(s){try{if(!s||s.id!==ID||s.v!==1||!Number.isInteger(s.level)||s.level<0||s.level>=patterns.length||JSON.stringify(s).length>60000)return false;const nums=['seed','rng','score','stars','moves','t','selected','fraction','ai','nextId','issued','lost','captured'];if(!nums.every(k=>Number.isFinite(s[k]))||s.t<0||s.score<0||s.stars<0||s.stars>3||!['playing','won','lost'].includes(s.phase)||![.5,1].includes(s.fraction)||!Array.isArray(s.nodes)||s.nodes.length!==patterns[s.level].length||!Array.isArray(s.waves)||s.waves.length>100)return false;if(!Number.isInteger(s.selected)||s.selected< -1||s.selected>=s.nodes.length||!Number.isInteger(s.nextId)||s.nextId<1)return false;const ns=s.nodes.every((n,i)=>n&&n.id===i&&n.x===patterns[s.level][i][0]&&n.y===patterns[s.level][i][1]&&[0,1,2].includes(n.team)&&[1,2,3].includes(n.tier)&&[n.troops,n.pulse,n.cooldown].every(Number.isFinite)&&n.troops>=0&&n.troops<=180&&n.pulse>=0&&n.pulse<=1&&n.cooldown>=0&&n.cooldown<=.33);if(!ns)return false;const ids=new Set();return s.waves.every(w=>{if(!w||![w.id,w.from,w.to,w.count,w.x,w.y,w.progress,w.distance,w.speed].every(Number.isFinite)||!Number.isInteger(w.id)||w.id<1||w.id>=s.nextId||ids.has(w.id)||!Number.isInteger(w.from)||!Number.isInteger(w.to)||!s.nodes[w.from]||!s.nodes[w.to]||w.from===w.to||![1,2].includes(w.team)||!Number.isInteger(w.count)||w.count<1||w.count>180||w.progress<0||w.progress>1||w.speed<70||w.speed>90||w.distance<1||w.distance>1000||w.x<0||w.x>720||w.y<0||w.y>800||w.alive!==true)return false;ids.add(w.id);const a=s.nodes[w.from],b=s.nodes[w.to];return Math.abs(w.distance-Math.hypot(a.x-b.x,a.y-b.y))<.001&&Math.abs(w.x-(a.x+(b.x-a.x)*w.progress))<.001&&Math.abs(w.y-(a.y+(b.y-a.y)*w.progress))<.001;});}catch{return false;}}
function rounded(c,x,y,w,h,r,fill,stroke){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}}
function mushroom(c,x,y,scale,color,t,face=true){c.save();c.translate(x,y);c.scale(scale,scale);const bob=Math.sin(t*6)*1.5;c.fillStyle='#fff1ce';c.beginPath();c.roundRect(-12,-3+bob,24,31,9);c.fill();c.fillStyle=color;c.beginPath();c.moveTo(-30,0+bob);c.bezierCurveTo(-31,-37,31,-37,30,0+bob);c.quadraticCurveTo(0,10+bob,-30,0+bob);c.fill();c.fillStyle='#fff9';for(const q of [[-14,-10,5],[5,-20,7],[18,-7,4]]){c.beginPath();c.arc(q[0],q[1]+bob,q[2],0,7);c.fill();}if(face){c.fillStyle='#38565a';c.beginPath();c.arc(-4,12,2,0,7);c.arc(5,12,2,0,7);c.fill();c.strokeStyle='#38565a';c.lineWidth=1.5;c.beginPath();c.arc(1,16,3,0,Math.PI);c.stroke();}c.restore();}
// Rasterize the original vector art once. Dense battles then draw bounded sprites,
// rather than rebuilding thousands of cap, spot and stem paths every frame.
const art={sea:null,islands:[],buildings:[],units:[],labels:new Map()};
function raster(w,h,paint,scale=2){const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w*scale,h*scale):document.createElement('canvas');canvas.width=w*scale;canvas.height=h*scale;const c=canvas.getContext('2d');c.scale(scale,scale);paint(c);return canvas;}
function island(c,team,tier){
 const A=root.Extra3D;
 A.model(c,'mushroom'+team+tier,60,51,130,111,[-.44],m=>{
  const cap=['#ce9452','#18add7','#ee5064'][team];
  for(let i=0;i<tier;i++){
   const x=(i-(tier-1)/2)*(tier===2?31:26),z=i%2?-14:7,r=tier===1?26:tier===2?21:16;
   m.ball(x,8,z,r*.62,r*.65,r*.6,'#ffefd2');
   m.ball(x,-2,z,r*.97,r*.35,r*.97,'#ffdb91');m.ball(x,-5,z,r,r*.56,r,cap);
   for(const side of [-1,1]){
    m.ball(x+side*r*.23,9,z+r*.54,1.7,2.4,1.7,'#34293b');
    m.ball(x+side*r*.52,-r*.34-5,z+r*.45,r*.18,r*.14,r*.18,'#fff2d5');
   }
   m.ball(x,-r*.52-5,z,r*.22,r*.11,r*.22,'#fff7e5');
  }
 });
 c.fillStyle=['#6e4c28','#165373','#9f254a'][team];c.font='bold 18px system-ui';c.textAlign='center';
 c.fillText(team?'★'.repeat(tier):'中立',60,18);
}
function march(team,frame){
 const step=Math.sin(frame*Math.PI/4),foot=Math.cos(frame*Math.PI/4),A=root.Extra3D;
 return raster(26,26,c=>{
  if(!A)return mushroom(c,13,14,.25,COLORS[team],0,false);
  c.translate(13,14);
  for(const d of [-1,1])A.paint(c,d*(3+step*2)-3,7-Math.max(0,foot*d)*3,6,4,2,'#754645');
  c.translate(0,-Math.abs(foot)*1.5);
  A.model(c,'marchbody',0,3,20,19,[-.2],m=>{
   m.ball(0,1,0,6,6,6,'#ffedcf');
   for(const d of [-1,1])m.ball(d*2,1,6,1,1.6,1,'#44324c');
  });
  A.pivot(c,step,-3,step*.14,()=>{
   A.model(c,'cap'+team,0,0,25,18,[-.32],m=>{
    m.ball(0,0,0,10,6,10,team===1?'#11b3e0':'#ff5a69');
    for(const d of [-1,1])m.ball(d*5,-2,6,2,2,2,'#fff9dc');
    m.ball(0,-5,0,3,2,3,'#fff9dc');
   });
  });
 });
}
function prepareArt(){if(art.sea&&art.withModels===!!root.Extra3D)return;art.withModels=!!root.Extra3D;art.sea=raster(720,800,c=>{const bg=c.createLinearGradient(0,0,0,800);bg.addColorStop(0,'#b2f2f4');bg.addColorStop(1,'#48b9cd');c.fillStyle=bg;c.fillRect(0,0,720,800);c.strokeStyle='#ffffff45';c.lineWidth=2;for(let i=0;i<9;i++){c.beginPath();for(let x=-30;x<760;x+=15){const y=120+i*77+Math.sin(x*.014+i)*12;if(x===-30)c.moveTo(x,y);else c.lineTo(x,y);}c.stroke();}for(let i=0;i<105;i++)rounded(c,i*193%740-5,82+i*79%720,7+i%6*4,3,2,'#fcfffa77');
  c.fillStyle='#184a6c';c.textAlign='center';c.font='bold 19px system-ui';c.fillStyle='#3c746b';c.font='15px system-ui';c.fillText('拖动蓝岛派兵 · 占岛扩产 · 相遇拦截',360,755);},1.5);
 for(let team=0;team<3;team++){art.islands[team]=raster(150,115,c=>{c.translate(75,44);if(root.Extra3D){
    const A=root.Extra3D;A.shadow(c,0,25,75,42);
    A.model(c,'island',0,1,143,102,[-.59],m=>{
      m.cylinder(0,10,0,51,22,'#9d7360',[Math.PI/2],1.1,24);
      m.cylinder(0,1,0,58,11,'#ffcc75',[Math.PI/2],1.03,24);
      m.cylinder(0,-6,0,53,8,'#7ec654',[Math.PI/2],.93,24);
      for(const sign of [-1,1]){
        m.ball(sign*44,-11,1,10,10,11,'#48a461');m.ball(sign*42,-17,4,4,5,4,'#ffe888');
      }
    });
    rounded(c,-32,24,64,31,15,['#816045','#145589','#b5264d'][team]);return;
  }for(const [y,rx,ry,color]of [[27,61,28,'#609f9e33'],[10,56,36,'#a1b892'],[0,56,35,'#e1df9f'],[-5,47,27,'#8ac382']]){c.fillStyle=color;c.beginPath();c.ellipse(0,y,rx,ry,0,0,7);c.fill();}rounded(c,-28,24,56,30,13,team===1?'#197b94':team===2?'#bb596e':'#887c61');});
  for(let tier=1;tier<=3;tier++)art.buildings[team*3+tier-1]=raster(120,100,c=>{if(root.Extra3D)return island(c,team,tier);c.translate(60,75);for(let k=0;k<tier;k++)mushroom(c,(k-(tier-1)/2)*21,-18-(k%2)*10,tier===1?1.05:.8,COLORS[team],0);c.fillStyle=team?'#477561':'#80795d';c.font='12px system-ui';c.textAlign='center';c.fillText(team?'产量 '+('★'.repeat(tier)):'中立',0,-60);});
  if(team)art.units[team]=Array.from({length:8},(_,i)=>march(team,i));
 }
}
function armyLabel(team,count){const key=team*256+count;let canvas=art.labels.get(key);if(canvas)return canvas;canvas=raster(32,24,c=>{rounded(c,1,1,30,22,10,team===1?'#268eaa':'#bd6074');c.fillStyle='#fff';c.font='bold 12px system-ui';c.textAlign='center';c.fillText(count,16,16);});if(art.labels.size>=96)art.labels.delete(art.labels.keys().next().value);art.labels.set(key,canvas);return canvas;}
function draw(c,s,view={}){prepareArt();const t=view.reduced?0:s.t;c.drawImage(art.sea,0,0,720,800);c.fillStyle='#174463';c.font='bold 26px system-ui';c.textAlign='center';c.fillText('蓝队攻下粉岛  ·  第 '+(view.chapterLevel??s.level+1)+' 关',360,43);
 if(!view.reduced){c.fillStyle='#ffffff65';for(let i=0;i<5;i++){const x=45+i*151+Math.sin(t*.5+i)*12,y=172+(i%3)*187;c.globalAlpha=.2+.3*(Math.sin(t*1.5+i)+1);c.fillRect(x,y,18,2);}c.globalAlpha=1;}
 if(view.pointer){const from=nodeAt(s,view.pointer.start),p=view.pointer.target;if(from?.team===1&&p){const target=nodeAt(s,p),end=target&&target!==from?target:p,count=Math.max(0,Math.min(Math.floor(from.troops)-1,Math.floor(from.troops*s.fraction)));c.strokeStyle='#268fabb0';c.setLineDash([9,7]);c.lineWidth=5;c.beginPath();c.moveTo(from.x,from.y);c.lineTo(end.x,end.y);c.stroke();c.setLineDash([]);if(target&&target!==from){c.strokeStyle='#228eaa';c.lineWidth=3;c.beginPath();c.ellipse(target.x,target.y,65,44,0,0,7);c.stroke();}const lx=clamp((from.x+end.x)/2,64,656),ly=clamp((from.y+end.y)/2-27,115,710);rounded(c,lx-44,ly-20,88,28,12,'#f1fbf5e8');c.fillStyle='#217a8e';c.font='bold 15px system-ui';c.textAlign='center';c.fillText('派出 '+count,lx,ly);
   if(target&&target!==from){
    const advantage=count+(target.team===1?1:-1)*Math.floor(target.troops);
    const tip=target.team===1?'增援':advantage>0?'兵力领先 '+advantage:'还差 '+(1-advantage)+' 人';
    rounded(c,lx-56,ly+10,112,28,13,advantage>0?'#1f7268':'#a34643');c.fillStyle='#fff';c.fillText(tip,lx,ly+30);
   }}}
 for(const n of s.nodes){const pulse=view.reduced?0:n.pulse,bob=view.reduced?0:Math.sin(t*3+n.id)*1.4;c.drawImage(art.islands[n.team],n.x-75-pulse*3,n.y-44-pulse*2,150+pulse*6,115+pulse*4);if(s.selected===n.id){c.strokeStyle='#228eaa';c.lineWidth=4;c.setLineDash([8,5]);c.beginPath();c.ellipse(n.x,n.y,64,43,0,0,7);c.stroke();c.setLineDash([]);}c.drawImage(art.buildings[n.team*3+n.tier-1],n.x-60,n.y-75+bob,120,100);c.fillStyle='#fff';c.font='bold 20px system-ui';c.fillText(Math.floor(n.troops),n.x,n.y+46);}
 const representatives=s.waves.length>24?3:5;for(const w of s.waves){const a=s.nodes[w.from],b=s.nodes[w.to],dx=(b.x-a.x)/w.distance,dy=(b.y-a.y)/w.distance,ct=Math.min(representatives,Math.ceil(w.count/6));for(let j=0;j<ct;j++){const behind=(j%3)*14,side=(Math.floor(j/3)-.5)*15,x=w.x-dx*behind-dy*side,y=w.y-dy*behind+dx*side;
   const pose=view.reduced?2:(Math.floor(w.progress*w.distance*.5)+j*3)%8;
   c.drawImage(art.units[w.team][pose],x-12,y-13,24,24);}c.drawImage(armyLabel(w.team,w.count),w.x-16,w.y-32,32,24);}}
const G={id:ID,meta,levels:patterns.length,create,act,step,draw,hud,controls,hint,validate};if(typeof module==='object'&&module.exports)module.exports=G;else(root.ExtraGames||(root.ExtraGames={}))[ID]=G;
})(typeof globalThis!=='undefined'?globalThis:this);
