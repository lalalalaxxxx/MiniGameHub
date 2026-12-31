/* Grid bubble arena: timed cross blasts, chain reactions and curious garden sprites. */
(function(root){'use strict';const id='bombergarden',N=11,CELL=56,X=52,Y=103,DIRS=[[0,-1],[1,0],[0,1],[-1,0]],KEYS=['up','right','down','left'];const key=(x,y)=>y*N+x,xy=k=>({x:k%N,y:Math.floor(k/N)}),screen=(x,y)=>({x:X+x*CELL+CELL/2,y:Y+y*CELL+CELL/2});function rand(s,n){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return Math.floor(s.rng/4294967296*n);}
const LEVEL_COUNT=20;
function create(level=0,seed=1){level=Math.max(0,Math.min(LEVEL_COUNT-1,Math.floor(level)));const s={v:1,id,level,seed:seed>>>0,rng:seed>>>0,phase:'playing',score:0,stars:0,moves:0,t:0,uid:0,grid:Array(N*N).fill(0),player:{x:1,y:1,fx:1,fy:1,move:0,face:2},enemies:[],bombs:[],flames:[],held:[],cooldown:0,hearts:3,invuln:2,shields:2,range:2+(level>=5?1:0),capacity:2,killed:0,total:Math.min(6,2+Math.floor(level/2)),power:0};for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=key(x,y);if(!x||!y||x===10||y===10||x%2===0&&y%2===0)s.grid[k]=1;else if(x+y>4&&rand(s,100)<27+level)s.grid[k]=2;}const homes=[[9,1],[9,9],[1,9],[5,5],[5,1],[1,5]];
if(level>=10)homes[3]=[[7,3],[3,7],[5,7],[7,5],[7,7],[5,3],[3,5],[3,3],[5,9],[9,5]][level-10];
for(let i=0;i<s.total;i++){const [x,y]=homes[i];s.grid[key(x,y)]=0;for(const [dx,dy]of DIRS)if(s.grid[key(x+dx,y+dy)]===2&&i%2===0)s.grid[key(x+dx,y+dy)]=0;s.enemies.push({uid:++s.uid,x,y,fx:x,fy:y,move:0,homeX:x,homeY:y,clock:.7+i*.15,face:2,color:i%4});}return s;}
function walkable(s,x,y){return x>=0&&x<N&&y>=0&&y<N&&s.grid[key(x,y)]===0&&!s.bombs.some(b=>b.x===x&&b.y===y);}
function move(s,dir,e){const p=s.player,[dx,dy]=DIRS[dir],x=p.x+dx,y=p.y+dy;if(s.cooldown>0||!walkable(s,x,y))return false;p.fx=p.x;p.fy=p.y;p.x=x;p.y=y;p.move=.14;p.face=dir;s.cooldown=.15;s.moves++;e.push({type:'move',...screen(x,y),count:0});return true;}
function act(s,type,p={}){if(s.phase!=='playing')return{ok:false,events:[]};const e=[];const dir=KEYS.indexOf(type);if(dir>=0){if(p.pressed===false){s.held=s.held.filter(k=>k!==type);return{ok:true,events:e};}if(p.pressed===true&&!s.held.includes(type))s.held.push(type);return{ok:move(s,dir,e),events:e};}if(type==='pointercancel'){s.held=[];return{ok:false,events:e};}if(type==='pointerup'){const start=p.start||screen(s.player.x,s.player.y),dx=p.x-start.x,dy=p.y-start.y;if(Math.hypot(dx,dy)<15){const pos=screen(s.player.x,s.player.y),tx=p.x-pos.x,ty=p.y-pos.y;if(Math.hypot(tx,ty)<CELL*.65)return act(s,'bomb');return{ok:move(s,Math.abs(tx)>Math.abs(ty)?tx>0?1:3:ty>0?2:0,e),events:e};}return{ok:move(s,Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0,e),events:e};}
if(type==='bomb'&&s.bombs.length<s.capacity&&!s.bombs.some(b=>b.x===s.player.x&&b.y===s.player.y)){s.bombs.push({uid:++s.uid,x:s.player.x,y:s.player.y,time:2.1,range:s.range});e.push({type:'drop',...screen(s.player.x,s.player.y),color:'#80c9ed',count:4});}else if(type==='shield'&&s.shields>0){s.shields--;s.invuln=4;e.push({type:'collect',...screen(s.player.x,s.player.y),color:'#8ce6e0',count:8});}else return{ok:false,events:e};s.moves++;return{ok:true,events:e};}
function ray(s,b){const out=[key(b.x,b.y)];for(const [dx,dy]of DIRS)for(let k=1;k<=b.range;k++){const x=b.x+dx*k,y=b.y+dy*k;if(x<0||x>=N||y<0||y>=N)break;const cell=key(x,y);if(s.grid[cell]===1)break;out.push(cell);if(s.grid[cell]===2)break;}return out;}
function explode(s,b,e){const cells=ray(s,b);s.bombs=s.bombs.filter(a=>a.uid!==b.uid);for(const k of cells){const p=xy(k);s.flames.push({...p,time:.48});if(s.grid[k]===2){s.grid[k]=0;dirtyTerrain(s);s.score+=30;e.push({type:'clear',...screen(p.x,p.y),color:'#d8b473',count:5});}for(const other of s.bombs)if(other.x===p.x&&other.y===p.y)other.time=0;}e.push({type:'burst',...screen(b.x,b.y),color:'#80d9f3',count:16});}
function step(s,dt){const e=[];if(s.phase!=='playing')return e;s.t+=dt;s.cooldown=Math.max(0,s.cooldown-dt);s.invuln=Math.max(0,s.invuln-dt);s.player.move=Math.max(0,s.player.move-dt);s.flames=s.flames.filter(f=>(f.time-=dt)>0);for(const b of s.bombs)b.time-=dt;let pending=s.bombs.find(b=>b.time<=0);while(pending){explode(s,pending,e);pending=s.bombs.find(b=>b.time<=0);}if(s.held.length&&s.cooldown<=0)move(s,KEYS.indexOf(s.held.at(-1)),e);
for(const m of s.enemies){m.move=Math.max(0,m.move-dt);m.clock-=dt;if(m.clock<=0){m.clock=1.05-Math.min(14,s.level)*.035;const options=DIRS.map(([dx,dy],i)=>({x:m.x+dx,y:m.y+dy,i})).filter(p=>walkable(s,p.x,p.y)&&!s.enemies.some(a=>a!==m&&a.x===p.x&&a.y===p.y)&&!s.flames.some(a=>a.x===p.x&&a.y===p.y));if(options.length){const lure=s.bombs.slice().sort((a,b)=>Math.abs(a.x-m.x)+Math.abs(a.y-m.y)-Math.abs(b.x-m.x)-Math.abs(b.y-m.y))[0];let p;if(lure&&Math.abs(lure.x-m.x)+Math.abs(lure.y-m.y)<7)p=options.sort((a,b)=>Math.abs(a.x-lure.x)+Math.abs(a.y-lure.y)-Math.abs(b.x-lure.x)-Math.abs(b.y-lure.y))[0];else{const near=options.filter(p=>Math.abs(p.x-m.homeX)+Math.abs(p.y-m.homeY)<=2);p=(near.length?near:options)[rand(s,near.length||options.length)];}m.fx=m.x;m.fy=m.y;m.x=p.x;m.y=p.y;m.face=p.i;m.move=.24;}}}
const hit=new Set(s.flames.map(f=>key(f.x,f.y)));for(const m of s.enemies.filter(m=>hit.has(key(m.x,m.y)))){s.score+=300;s.killed++;e.push({type:'collect',...screen(m.x,m.y),color:['#b995e4','#ef9abb','#edba74','#8ecda0'][m.color],count:10});}s.enemies=s.enemies.filter(m=>!hit.has(key(m.x,m.y)));if(!s.invuln&&(hit.has(key(s.player.x,s.player.y))||s.enemies.some(m=>m.x===s.player.x&&m.y===s.player.y))){s.hearts--;s.invuln=2.6;s.player={x:1,y:1,fx:1,fy:1,move:0,face:2};s.held=[];e.push({type:'hit',...screen(1,1),color:'#ffc3b6',count:8});}
if(!s.enemies.length){s.phase='won';s.held=[];s.stars=s.hearts===3?3:s.hearts===2?2:1;}else if(s.hearts<=0){s.phase='lost';s.held=[];}return e;}
function hud(s){return{scoreLabel:'得分',score:s.score,statLabel:'爱心',stat:'♥'.repeat(s.hearts),goal:`用泡泡抓住 ${s.total} 只捣蛋小怪`,progress:s.killed/s.total,message:s.bombs.length?'泡泡两秒后变成十字水花，赶快绕到墙后！':'按方向键移动，点泡泡放置。木箱能炸开，石墙会挡住水花。'};}
function controls(s){return[{id:'up',label:'↑',hold:true},{id:'left',label:'←',hold:true},{id:'down',label:'↓',hold:true},{id:'right',label:'→',hold:true},{id:'bomb',label:`泡泡 ${s.capacity-s.bombs.length}`,disabled:s.bombs.length>=s.capacity},{id:'shield',label:`护盾 ${s.shields}`,disabled:!s.shields}];}
function hint(s){const m=s.enemies.slice().sort((a,b)=>Math.abs(a.x-s.player.x)+Math.abs(a.y-s.player.y)-Math.abs(b.x-s.player.x)-Math.abs(b.y-s.player.y))[0];return{text:'先放泡泡炸开木箱，再绕过拐角躲开水花。小怪会好奇地靠近泡泡，借助石墙保护自己。',targets:m?[screen(m.x,m.y)]:[]};}
const terrainStates=new WeakMap();let terrainSerial=0;
function terrainKey(s){let value=terrainStates.get(s);if(!value){value={key:'bombergarden:'+(++terrainSerial),revision:0};terrainStates.set(s,value);}return value.key+':'+value.revision;}
function dirtyTerrain(s){const value=terrainStates.get(s);if(value)value.revision++;}
function garden(c,s,chapterLevel){
 const A=root.Extra3D;
 A.park(c,s.level,{x:X,w:N,h:N},Y,CELL,Math.floor(s.level/5)%3);
 A.title(c,'躲开十字水花',chapterLevel?chapterLevel-1:s.level,50);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const p=screen(x,y),value=s.grid[key(x,y)];
  if(value===2)A.crate(c,p.x,p.y,.84);
  if(value===1){
   const border=x===0||y===0||x===10||y===10,flowers=(x+y*2+s.level)%5===0;
   A.shadow(c,p.x+3,p.y+9,37,28);
   A.model(c,'garden'+border+flowers,p.x,p.y-1,62,70,[.44],m=>{
    const top=border?'#488e69':'#6594a4';
    m.box(0,0,0,54,52,26,border?'#235b59':'#45627c',7);
    m.box(0,0,11,54,50,19,top,8);
    for(const dx of [-1,1])for(const dy of [-1,1]){
     if(border)m.ball(dx*11,dy*10,18,15,14,8,dy<0?'#78c75d':'#5fac62');
     else m.box(dx*12,dy*11,21,20,19,7,'#97beca',3);
    }
    if(flowers&&border){
     for(let k=0;k<5;k++)m.ball(Math.cos(k*1.256)*7,Math.sin(k*1.256)*7,27,5,5,3,'#ffefd2');
     m.ball(0,0,29,5,5,4,'#ffad43');
    }
   });
  }
 }
}
function paintTerrain(c,s,chapterLevel){if(root.Extra3D)return garden(c,s,chapterLevel);c.fillStyle='#e9f0d6';c.fillRect(0,0,720,800);c.fillStyle='#425c50';c.font='bold 22px sans-serif';c.textAlign='center';c.fillText('泡泡花园 · 躲到拐角后面',360,65);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const p=screen(x,y),tile=s.grid[key(x,y)];c.fillStyle=(x+y)%2?'#dce8bf':'#e3edcc';c.fillRect(p.x-CELL/2,p.y-CELL/2,CELL,CELL);if(tile){c.fillStyle=tile===1?'#9baa9a':'#d6ad73';c.beginPath();c.roundRect(p.x-25,p.y-25,50,50,tile===1?12:6);c.fill();c.fillStyle=tile===1?'#bfcbb8':'#ebca93';c.beginPath();c.roundRect(p.x-22,p.y-24,44,14,5);c.fill();c.strokeStyle=tile===1?'#899985':'#af8550';c.lineWidth=3;if(tile===2){c.strokeRect(p.x-20,p.y-20,40,40);c.beginPath();c.moveTo(p.x-18,p.y-18);c.lineTo(p.x+18,p.y+18);c.moveTo(p.x+18,p.y-18);c.lineTo(p.x-18,p.y+18);c.stroke();}else{c.beginPath();c.moveTo(p.x-24,p.y+3);c.lineTo(p.x+24,p.y+3);c.moveTo(p.x,p.y+3);c.lineTo(p.x,p.y+24);c.stroke();}}}}
function draw(c,s,v={}){if(!root.ExtraRender?.layer(c,terrainKey(s),g=>paintTerrain(g,s,v.chapterLevel)))paintTerrain(c,s,v.chapterLevel);c.textAlign='center';for(const f of s.flames){const p=screen(f.x,f.y),q=f.time/.48;c.fillStyle=`rgba(126,217,244,${.25+q*.6})`;c.beginPath();c.roundRect(p.x-26,p.y-26,52,52,15);c.fill();c.strokeStyle='#e8ffff';c.lineWidth=3;c.beginPath();c.arc(p.x,p.y,25*(1-q)+4,0,Math.PI*2);c.stroke();
 if(!v.reduced)for(let i=0;i<5;i++){
  const a=i*1.2566+f.x+f.y,d=(1-q)*32;
  c.fillStyle=i%2?'#eefcff':'#affbff';c.beginPath();
  c.ellipse(p.x+Math.cos(a)*d,p.y+Math.sin(a)*d-42*q*(1-q),3*q,6*q,a+1.57,0,7);c.fill();
 }
}
for(const b of s.bombs){
 // Use the collision rays, including the first crate but never tiles behind it.
 for(const k of ray(s,b)){
  if(k===key(b.x,b.y))continue;
  const g=xy(k),target=screen(g.x,g.y);
  c.fillStyle=b.time<.75?'#f0543970':'#fff9da80';c.strokeStyle=b.time<.75?'#c03825':'#497594';c.lineWidth=2;
  c.beginPath();c.roundRect(target.x-21,target.y-21,42,42,9);c.fill();c.stroke();
 }
 const p=screen(b.x,b.y),pulse=v.reduced?1:1+Math.sin(s.t*(b.time<.7?23:9))*.07;c.save();c.translate(p.x,p.y);c.scale(pulse,pulse);const g=c.createRadialGradient(-9,-10,2,0,0,23);g.addColorStop(0,'#faffff');g.addColorStop(.35,'#aeeaf4');g.addColorStop(1,b.time<.7?'#87c4ed':'#62bddd');c.fillStyle=g;c.beginPath();c.arc(0,0,22,0,Math.PI*2);c.fill();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();c.fillStyle='#336b90';c.font='bold 17px sans-serif';c.fillText(Math.ceil(b.time),0,6);c.restore();}
function creature(m,color,player){const amount=m.move/(player?.14:.24),px=m.x+(m.fx-m.x)*amount,py=m.y+(m.fy-m.y)*amount,p=screen(px,py),bob=0;c.save();c.translate(p.x,p.y+bob);if(player&&s.invuln>0){c.strokeStyle='#6cc6dbaa';c.lineWidth=3;c.beginPath();c.arc(0,0,27+(v.reduced?0:Math.sin(s.t*6)*2),0,Math.PI*2);c.stroke();}if(root.Extra3D){
 root.Extra3D.animal(c,0,0,player?'#2ab9fb':color,player?'pilot':'imp',m.face,1,{
  stride:v.reduced?0:-Math.sin(amount*Math.PI*2),lift:v.reduced?0:Math.sin(amount*Math.PI),
  reach:player&&!v.reduced&&s.bombs.some(b=>b.time>1.8&&m.x===b.x&&m.y===b.y)?1:0
 });
 if(player&&s.bombs.some(b=>m.x===b.x&&m.y===b.y)){
  c.fillStyle='#bf4b31';c.font='bold 21px system-ui';c.fillText('!',0,-26);
 }
 c.restore();return;
}c.fillStyle='#48614a22';c.beginPath();c.ellipse(0,21,21,8,0,0,Math.PI*2);c.fill();c.fillStyle=color;c.beginPath();c.roundRect(-20,-23,40,44,17);c.fill();c.fillStyle='#fff';for(const xx of[-8,8]){c.beginPath();c.ellipse(xx,-4,6,8,0,0,Math.PI*2);c.fill();c.fillStyle='#3c4b5b';c.beginPath();c.arc(xx+DIRS[m.face][0]*2,-4+DIRS[m.face][1]*2,2.5,0,Math.PI*2);c.fill();c.fillStyle='#fff';}if(player){c.fillStyle='#f4c45f';c.beginPath();c.roundRect(-22,-25,44,10,5);c.fill();}else{c.fillStyle=color;c.beginPath();c.moveTo(-15,-17);c.lineTo(-17,-32);c.lineTo(-3,-19);c.moveTo(15,-17);c.lineTo(17,-32);c.lineTo(3,-19);c.fill();}c.strokeStyle='#544f66';c.lineWidth=2;c.beginPath();c.arc(0,8,5,0,Math.PI);c.stroke();c.restore();}
for(const m of s.enemies)creature(m,['#b995e4','#ef9abb','#edba74','#8ecda0'][m.color],false);creature(s.player,'#67b5d1',true);root.Extra3D?.paint(c,123,749,474,43,20,'#173957bb');c.fillStyle=root.Extra3D?'#ffffe5':'#445953';c.font='bold 20px sans-serif';c.fillText(s.bombs.length?'离开标记的格子，躲进拐角':'点自己放泡泡  ·  抓到 '+s.killed+' / '+s.total,360,778);}
function validate(s){try{if(!s||['seed','rng','score','stars','moves','uid'].some(k=>!Number.isInteger(s[k])||s[k]<0)||s.seed>4294967295||s.rng>4294967295)return false;if(!s||s.id!==id||s.v!==1||!Number.isInteger(s.level)||s.level<0||s.level>=LEVEL_COUNT||!['playing','won','lost'].includes(s.phase))return false;if(['seed','rng','score','stars','moves','t','uid','cooldown','hearts','invuln','shields','range','capacity','killed','total','power'].some(k=>!Number.isFinite(s[k])||s[k]<0||s[k]>1e12)||s.stars>3||s.hearts>3||s.shields>2||![2,3].includes(s.range)||s.capacity!==2)return false;if(!Array.isArray(s.grid)||s.grid.length!==121||s.grid.some((v,i)=>![0,1,2].includes(v)||((i%11===0||i%11===10||i<11||i>=110)&&v!==1)))return false;const validPos=p=>p&&['x','y','fx','fy'].every(k=>Number.isInteger(p[k])&&p[k]>=1&&p[k]<=9)&&Number.isFinite(p.move)&&p.move>=0&&p.move<=.3&&Number.isInteger(p.face)&&p.face>=0&&p.face<4;if(!validPos(s.player)||s.grid[key(s.player.x,s.player.y)]!==0)return false;if(!Array.isArray(s.enemies)||s.enemies.length>6||s.enemies.some(m=>!validPos(m)||!Number.isInteger(m.uid)||m.uid<1||m.uid>s.uid||!Number.isFinite(m.clock)||Math.abs(m.clock)>10||!Number.isInteger(m.color)||m.color<0||m.color>3||!Number.isInteger(m.homeX)||!Number.isInteger(m.homeY)))return false;if(!Array.isArray(s.bombs)||s.bombs.length>2||s.bombs.some(b=>!Number.isInteger(b.uid)||b.uid<1||b.uid>s.uid||!Number.isInteger(b.x)||!Number.isInteger(b.y)||b.x<1||b.x>9||b.y<1||b.y>9||!Number.isFinite(b.time)||b.time<0||b.time>2.1||![2,3].includes(b.range)))return false;if(new Set([...s.enemies,...s.bombs].map(b=>b.uid)).size!==s.enemies.length+s.bombs.length)return false;if(!Array.isArray(s.flames)||s.flames.length>60||s.flames.some(f=>!Number.isInteger(f.x)||!Number.isInteger(f.y)||f.x<1||f.x>9||f.y<1||f.y>9||!Number.isFinite(f.time)||f.time<0||f.time>.48))return false;if(!Array.isArray(s.held)||s.held.length>4||s.held.some(k=>!KEYS.includes(k))||new Set(s.held).size!==s.held.length)return false;return s.killed+s.enemies.length===s.total;}catch{return false;}}
const G={id,meta:{title:'欢乐泡泡堂',category:'策略',blurb:'放下泡泡，躲到拐角后，连锁水花抓住捣蛋小怪！',tags:['泡泡堂','迷宫','策略'],color:'#6bb6cf',instructions:'轻扫屏幕或按住方向按钮移动，点击自己或「泡泡」放置。两秒后泡泡变成十字水花：石墙会挡住水花，木箱可以炸开，碰到其他泡泡会连锁爆开。躲在拐角后，抓住全部小怪即可过关。每关有三颗爱心和两次护盾。'},levels:LEVEL_COUNT,create,act,step,draw,hud,controls,hint,validate,blastCells:ray,cellPosition:screen};if(typeof module!=='undefined'&&module.exports)module.exports=G;else(root.ExtraGames||={})[id]=G;
})(typeof window!=='undefined'?window:globalThis);
