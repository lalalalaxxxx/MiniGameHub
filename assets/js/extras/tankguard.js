/* Original toy tank arena with destructible tiles, physical bullets and a protected base. */
(function(root){'use strict';const id='tankguard',N=13,CELL=44,X=74,Y=110,DIRS=[[0,-1],[1,0],[0,1],[-1,0]],KEYS=['up','right','down','left'];const cell=(x,y)=>y*N+x,point=(x,y)=>({x:X+x*CELL+CELL/2,y:Y+y*CELL+CELL/2}),tile=p=>({x:Math.max(0,Math.min(12,Math.floor((p.x-X)/CELL))),y:Math.max(0,Math.min(12,Math.floor((p.y-Y)/CELL)))});function rand(s,n){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return Math.floor(s.rng/4294967296*n);}function unit(s,x,y,enemy=false){return{uid:++s.uid,...point(x,y),dir:enemy?2:0,hp:enemy?1:3,fire:enemy?.9:0,track:0,recoil:0,target:null,think:0,enemy,flank:6};}
const LEVEL_COUNT=20;
// The longer bonus maps restart the pace curve to keep sessions manageable.
const pace=s=>s.level<10?s.level:[6,6.5,6.75,7.25,7.25,7.25,7.25,7.25,7.25,7.25][s.level-10];
function create(level=0,seed=1){level=Math.max(0,Math.min(LEVEL_COUNT-1,Math.floor(level)));const s={v:1,id,level,seed:seed>>>0,rng:seed>>>0,phase:'playing',score:0,stars:0,moves:0,t:0,uid:0,grid:Array(N*N).fill(0),player:null,enemies:[],bullets:[],held:[],tapDir:-1,tapTime:0,total:5+level*2,spawned:0,killed:0,spawn:1,baseHp:5,baseShield:0,invuln:3,shields:2,flash:0};for(let y=1;y<11;y++)for(let x=0;x<13;x++){if(y%3===2&&(x%4===2||x%4===3))s.grid[cell(x,y)]=3;else if((y===3||y===7)&&x!==1&&x!==6&&x!==11)s.grid[cell(x,y)]=2;else if(level>=3&&y===5&&(x===3||x===9))s.grid[cell(x,y)]=4;}if(level>=10){
  const y=[4,6,8,9,10,6,8,10,4,10][level-10];
  for(const x of [3,4,8,9])s.grid[cell(x,y)]=2;
  if(level>=15)for(const x of [0,12])for(const yy of [1,3,5,7,9])s.grid[cell(x,yy)]=yy===(level-15)*2+1?3:4;
}
for(const [x,y]of[[5,11],[7,11],[5,12],[7,12]])s.grid[cell(x,y)]=2;s.player=unit(s,6,10);return s;}
function shoot(s,u,e){if(u.fire>0)return false;const [dx,dy]=DIRS[u.dir];s.bullets.push({uid:++s.uid,x:u.x+dx*24,y:u.y+dy*24,dir:u.dir,enemy:u.enemy,life:2.6});u.fire=u.enemy?1.25-pace(s)*.035:.23;u.recoil=.1;e.push({type:'shoot',x:u.x+dx*25,y:u.y+dy*25,color:u.enemy?'#f5bc82':'#f8e789',count:2});return true;}
function act(s,type,p={}){const e=[];if(s.phase!=='playing')return{ok:false,events:e};if(type==='pointercancel'){s.held=[];s.tapTime=0;return{ok:false,events:e};}const d=KEYS.indexOf(type);if(d>=0||type==='fire'){if(p.pressed===false){s.held=s.held.filter(k=>k!==type);if(d>=0)s.tapTime=0;return{ok:true,events:e};}if(p.pressed===true&&!s.held.includes(type))s.held.push(type);if(d>=0){s.player.dir=d;s.tapDir=d;s.tapTime=.25;}else if(!shoot(s,s.player,e))return{ok:false,events:e};s.moves++;return{ok:true,events:e};}if(type==='pointerup'){const start=p.start||p,dx=p.x-start.x,dy=p.y-start.y;if(Math.hypot(dx,dy)<18){
 const tx=p.x-s.player.x,ty=p.y-s.player.y;
 if(Math.hypot(tx,ty)>32&&!s.held.some(k=>KEYS.includes(k))){
  s.player.dir=Math.abs(tx)>Math.abs(ty)?tx>0?1:3:ty>0?2:0;s.tapTime=0;
 }
 return act(s,'fire');
}return act(s,Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');}if(type==='shield'&&s.shields>0){s.shields--;s.invuln=6;s.baseShield=8;s.moves++;e.push({type:'collect',...point(6,12),color:'#8edddf',count:12});return{ok:true,events:e};}return{ok:false,events:e};}
function solid(s,x,y){if(x<X+17||x>X+N*CELL-17||y<Y+17||y>Y+N*CELL-17)return true;for(const xx of[x-15,x+15])for(const yy of[y-15,y+15]){const p=tile({x:xx,y:yy});if(s.grid[cell(p.x,p.y)]>0)return true;}return false;}
function move(s,u,dir,dt,speed){const [dx,dy]=DIRS[dir],old=tile(u),center=point(old.x,old.y);if(dx&&Math.abs(u.y-center.y)<13)u.y=center.y;if(dy&&Math.abs(u.x-center.x)<13)u.x=center.x;const x=u.x+dx*dt*speed,y=u.y+dy*dt*speed;if(solid(s,x,y))return false;if(u.enemy&&s.enemies.some(other=>other!==u&&other.dir===dir&&(other.x-u.x)*dx+(other.y-u.y)*dy>0&&Math.hypot(other.x-x,other.y-y)<32))return false;u.x=x;u.y=y;u.track+=dt*speed;return true;}
function route(s,u){const start=tile(u),goal=cell(u.flank,u.flank===6?11:12),startK=cell(start.x,start.y),cost=Array(169).fill(Infinity),previous=Array(169).fill(-1),open=[startK];cost[startK]=0;while(open.length){open.sort((a,b)=>cost[a]-cost[b]);const k=open.shift();if(k===goal)break;for(const [dx,dy]of DIRS){const x=k%13+dx,y=Math.floor(k/13)+dy;if(x<0||x>12||y<0||y>12)continue;const nk=cell(x,y),v=s.grid[nk];if(v===3||v===4)continue;const nc=cost[k]+1+(v===2?3:0);if(nc<cost[nk]){cost[nk]=nc;previous[nk]=k;if(!open.includes(nk))open.push(nk);}}}if(startK===goal)return point(6,12);if(previous[goal]===-1)return point(start.x,Math.min(12,start.y+1));let k=goal;while(previous[k]!==startK&&previous[k]>=0)k=previous[k];return point(k%13,Math.floor(k/13));}
function step(s,dt){const e=[];if(s.phase!=='playing')return e;s.t+=dt;s.invuln=Math.max(0,s.invuln-dt);s.baseShield=Math.max(0,s.baseShield-dt);s.flash=Math.max(0,s.flash-dt);s.tapTime=Math.max(0,s.tapTime-dt);s.spawn-=dt;const p=s.player;p.fire=Math.max(0,p.fire-dt);p.recoil=Math.max(0,p.recoil-dt);let dir=s.tapTime>0?s.tapDir:-1;for(let i=s.held.length-1;i>=0;i--){const next=KEYS.indexOf(s.held[i]);if(next>=0){dir=next;break;}}if(dir>=0){p.dir=dir;move(s,p,dir,dt,138);}if(s.held.includes('fire'))shoot(s,p,e);
if(s.spawn<=0&&s.spawned<s.total&&s.enemies.length<Math.min(5,3+Math.floor(s.level/4))){const lanes=[1,6,11],x=lanes[s.spawned%3],spawn=point(x,0);if(!s.enemies.some(u=>Math.hypot(u.x-spawn.x,u.y-spawn.y)<45)){const u=unit(s,x,0,true);u.hp=s.level>=6&&s.spawned%4===3?2:1;u.flank=s.level>=3&&s.spawned%4===3?(s.spawned%8===3?5:7):6;s.enemies.push(u);s.spawned++;s.spawn=2.9-pace(s)*.1;e.push({type:'drop',x:spawn.x,y:spawn.y,color:'#df9c7f',count:6});}}
for(const u of s.enemies){u.fire=Math.max(0,u.fire-dt);u.recoil=Math.max(0,u.recoil-dt);u.think-=dt;if(!u.target||Math.hypot(u.x-u.target.x,u.y-u.target.y)<2||u.think<=0){u.target=route(s,u);u.think=1.1;}const dx=u.target.x-u.x,dy=u.target.y-u.y;u.dir=Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0;const clearShot=Math.abs(u.x-p.x)<18||Math.abs(u.y-p.y)<18;if(clearShot&&Math.hypot(u.x-p.x,u.y-p.y)<260){const pdx=p.x-u.x,pdy=p.y-u.y,face=Math.abs(pdx)>Math.abs(pdy)?pdx>0?1:3:pdy>0?2:0;if(u.fire<=0){const old=u.dir;u.dir=face;shoot(s,u,e);u.dir=old;}}else shoot(s,u,e);if(Math.hypot(u.x-point(6,12).x,u.y-point(6,12).y)>44)move(s,u,u.dir,dt,48+pace(s)*2.2);}
const dead=new Set();for(const b of s.bullets){b.life-=dt;const [dx,dy]=DIRS[b.dir],speed=b.enemy?235+pace(s)*5:410;b.x+=dx*speed*dt;b.y+=dy*speed*dt;if(b.x<X||b.x>X+N*CELL||b.y<Y||b.y>Y+N*CELL||b.life<=0){dead.add(b.uid);continue;}const at=tile(b),k=cell(at.x,at.y),wall=s.grid[k];if(wall===2||wall===3){dead.add(b.uid);if(wall===2){s.grid[k]=0;dirtyTerrain(s);s.score+=15;e.push({type:'clear',...point(at.x,at.y),color:'#dca884',count:7});}else e.push({type:'hit',x:b.x,y:b.y,color:'#bbd3dd',count:3});continue;}const base=point(6,12);if(Math.hypot(b.x-base.x,b.y-base.y)<21){dead.add(b.uid);if(b.enemy&&s.baseShield<=0){s.baseHp=Math.max(0,s.baseHp-1);s.flash=.2;e.push({type:'hit',...base,color:'#edc974',count:8});}continue;}if(b.enemy){if(Math.hypot(b.x-p.x,b.y-p.y)<21){dead.add(b.uid);if(!s.invuln){p.hp--;s.invuln=2.7;e.push({type:'hit',x:p.x,y:p.y,color:'#7dc1c7',count:8});}}}else{const u=s.enemies.find(u=>Math.hypot(b.x-u.x,b.y-u.y)<21);if(u){dead.add(b.uid);u.hp--;e.push({type:'hit',x:u.x,y:u.y,color:'#edb491',count:6});}}}
for(let i=0;i<s.bullets.length;i++)for(let j=i+1;j<s.bullets.length;j++){const a=s.bullets[i],b=s.bullets[j];if(a.enemy!==b.enemy&&!dead.has(a.uid)&&!dead.has(b.uid)&&Math.hypot(a.x-b.x,a.y-b.y)<11){dead.add(a.uid);dead.add(b.uid);e.push({type:'hit',x:a.x,y:a.y,color:'#ffe7a7',count:3});}}
s.bullets=s.bullets.filter(b=>!dead.has(b.uid));for(const u of s.enemies.filter(u=>u.hp<=0)){s.killed++;s.score+=300;
 if(s.level>=15&&s.killed%12===0&&s.player.hp>0&&s.player.hp<3){
   s.player.hp++;e.push({type:'collect',x:s.player.x,y:s.player.y,color:'#77ffd9',label:'修复 +1'});
 }e.push({type:'burst',x:u.x,y:u.y,color:'#efb77c',count:14});}s.enemies=s.enemies.filter(u=>u.hp>0);if(s.baseHp<=0||p.hp<=0){s.phase='lost';s.held=[];}else if(s.killed===s.total){s.phase='won';s.held=[];s.stars=s.baseHp>=4&&p.hp>=2?3:s.baseHp>=2?2:1;}return e;}
function hud(s){return{scoreLabel:'得分',score:s.score,statLabel:'基地 / 坦克',stat:`${s.baseHp} / ${s.player.hp}`,goal:`守护基地，击退 ${s.total} 辆玩具坦克`,progress:s.killed/s.total,message:s.level>=15&&s.baseShield<=0?'每击退 12 辆修复 1 点装甲。点屏幕可转向开炮。':s.baseShield>0?'基地护盾生效中！钢墙挡住子弹，水面无法通行。':'点屏幕朝那个方向开炮，按住「发射」连射。红箭头提示来敌。'};}
function controls(s){return[{id:'up',label:'↑',hold:true},{id:'left',label:'←',hold:true},{id:'down',label:'↓',hold:true},{id:'right',label:'→',hold:true},{id:'fire',label:'发射',hold:true},{id:'shield',label:`护盾 ${s.shields}`,disabled:!s.shields}];}
function hint(s){return{text:'守在基地前方，优先阻拦靠近底部的敌人。砖墙可以打碎，钢墙可以做掩体；危急时护盾会同时保护你和基地。',targets:[point(6,10)]};}
const terrainStates=new WeakMap();let terrainSerial=0;
function terrainKey(s){let value=terrainStates.get(s);if(!value){value={key:'tankguard:'+(++terrainSerial),revision:0};terrainStates.set(s,value);}return value.key+':'+value.revision;}
function dirtyTerrain(s){const value=terrainStates.get(s);if(value)value.revision++;}
function arena(c,s,chapterLevel){
 const A=root.Extra3D;
 A.park(c,s.level,{x:X,w:N,h:N},Y,CELL,[2,0,1][Math.floor(s.level/5)%3]);
 A.title(c,'保护星星基地',chapterLevel?chapterLevel-1:s.level,54);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const p=point(x,y),v=s.grid[cell(x,y)];
  if(!v)continue;
  if(v===4){A.paint(c,p.x-22,p.y-22,44,44,6,'#32aff2');continue;}
  A.shadow(c,p.x+3,p.y+7,32,23);
  A.model(c,'wall'+v,p.x,p.y-2,54,56,[.38,-.025],m=>{
   if(v===2){
    m.box(0,0,0,41,40,16,'#a44939',2);
    for(const [x,y,w] of [[-11,-10,19],[10,-10,20],[0,10,21],[-16,10,9],[16,10,9]])
     m.box(x,y,7,w,18,12,'#f68a53',2);
   }else{
    m.box(0,0,0,43,41,19,'#586479',4);
    m.box(0,0,11,39,36,6,'#98afc5',3);
    m.box(0,0,14,26,22,5,'#70879d',2);
    for(const a of [-1,1])for(const b of [-1,1])m.ball(a*15,b*13,15,2,2,2,'#ebf1fa');
   }
  });
 }
}
function armor(c,s,u,reduced){
 const A=root.Extra3D,body=u.enemy?u.hp>1?'#b460df':'#ff6942':'#1a89d0',hood=u.enemy?'#ffb459':'#5cf5e8';
 const aim=u.dir*Math.PI/2,hull=A.follow(u,'turn',aim,s.t,15,reduced,true);
 const turret=A.follow(u,'aim',aim,s.t,34,reduced||u.recoil>0,true),kick=reduced?0:u.recoil*10;
 A.shadow(c,u.x+2,u.y+10,28,17);
 A.pivot(c,u.x,u.y,hull,()=>{
  A.model(c,'chassis'+body,0,0,54,58,[.22],m=>{
   for(const sign of [-1,1]){
    m.box(sign*15,0,0,11,43,13,'#263247',4);
    m.ball(sign*9,-15,8,3,3,3,'#fff8aa');
    m.box(sign*9,16,9,4,4,3,'#ff7161',1);
   }
   m.box(0,0,4,25,36,14,body,5);
   for(let i=0;i<3;i++)m.box(0,11+i*2.6,11,13,1.4,2,'#35405c',.6);
   m.cylinder(0,0,12,12,6,'#28415c');
  });
  for(const sign of [-1,1]){
   const slip=reduced?0:(u.track-sign*hull*15+1200)%6;
   for(let j=-22;j<14;j+=6){
    const y=j+slip;
    A.paint(c,sign*16-4,y,8,3.8,1,'#58647b');
    A.paint(c,sign*16-3,y,6,1.3,1,'#96a7b1');
   }
  }
 });
 A.pivot(c,u.x,u.y-3,turret,()=>{
  const recoil=kick*5.5;
  A.model(c,'barrel'+body,0,-16+recoil,18,32,[0],m=>{
    m.box(0,1,0,7,22,7,'#394660',2);
    m.box(0,-9,0,11,8,9,body,2);m.box(0,-13,0,7,2,5,'#233455',1);
    m.box(0,-4,0,9,2,8,hood,1);
  });
  if(kick>.4){
   c.fillStyle='#fff0a3';c.beginPath();c.moveTo(-4,-29+recoil);c.lineTo(0,-29-kick*10);c.lineTo(4,-29+recoil);c.fill();
  }
  A.model(c,'hatch'+body,0,recoil*.35,32,32,[.11],m=>{
    m.ball(0,0,0,11,11,6,body);
    m.cylinder(0,-1,5,7.8,3,hood);
    m.cylinder(0,-1,7,5.5,2,body);
    m.box(0,-2,9,6,2,2,'#fff5c1',.8);
  });
 });
 if(!u.enemy){
  c.strokeStyle=s.invuln>0?'#afffff':'#075b88';c.lineWidth=s.invuln>0?4:2;
  c.beginPath();c.arc(u.x,u.y,28,0,Math.PI*2);c.stroke();
  const [dx,dy]=DIRS[u.dir];
  for(let d=36;d<=216;d+=17){
   const x=u.x+dx*d,y=u.y+dy*d,t=tile({x,y});
   if(x<X||x>X+N*CELL||y<Y||y>Y+N*CELL||[2,3].includes(s.grid[cell(t.x,t.y)]))break;
   c.fillStyle='#007098a0';c.beginPath();c.arc(x,y,2.7,0,7);c.fill();
  }
 }
}
function paintTerrain(c,s,chapterLevel){if(root.Extra3D)return arena(c,s,chapterLevel);c.fillStyle='#ebefdb';c.fillRect(0,0,720,800);c.fillStyle='#536958';c.font='bold 22px sans-serif';c.textAlign='center';c.fillText('保护星星基地',360,66);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const p=point(x,y),value=s.grid[cell(x,y)];c.fillStyle=(x+y)%2?'#d6dfc0':'#dfe6c9';c.fillRect(p.x-22,p.y-22,44,44);if(value===2){c.fillStyle='#c9926e';c.beginPath();c.roundRect(p.x-21,p.y-21,42,42,4);c.fill();c.strokeStyle='#ecd0a7';c.lineWidth=3;c.beginPath();c.moveTo(p.x-20,p.y);c.lineTo(p.x+20,p.y);c.moveTo(p.x,p.y-20);c.lineTo(p.x,p.y);c.moveTo(p.x-10,p.y);c.lineTo(p.x-10,p.y+20);c.moveTo(p.x+12,p.y);c.lineTo(p.x+12,p.y+20);c.stroke();}if(value===3){c.fillStyle='#9caca6';c.beginPath();c.roundRect(p.x-21,p.y-21,42,42,5);c.fill();c.strokeStyle='#dbe7dc';c.lineWidth=3;c.strokeRect(p.x-16,p.y-16,32,32);c.fillStyle='#6a837c';for(const a of[-13,13])for(const b of[-13,13]){c.beginPath();c.arc(p.x+a,p.y+b,2,0,Math.PI*2);c.fill();}}if(value===4){c.fillStyle='#8ac5d5';c.fillRect(p.x-22,p.y-22,44,44);}}}
function draw(c,s,v={}){if(!root.ExtraRender?.layer(c,terrainKey(s),g=>paintTerrain(g,s,v.chapterLevel)))paintTerrain(c,s,v.chapterLevel);c.textAlign='center';for(let k=0;k<s.grid.length;k++)if(s.grid[k]===4){const p=point(k%N,Math.floor(k/N));c.strokeStyle='#d5f3f2';c.lineWidth=2;for(let j=0;j<3;j++){const shift=v.reduced?0:Math.sin(s.t*2+j)*4;c.beginPath();c.moveTo(p.x-14+shift,p.y-12+j*12);c.quadraticCurveTo(p.x,p.y-18+j*12,p.x+14+shift,p.y-12+j*12);c.stroke();}}if(s.spawned<s.total&&s.spawn<1.1){
 const next=point([1,6,11][s.spawned%3],0);
 c.fillStyle='#b33539';c.beginPath();c.moveTo(next.x-13,next.y-17);c.lineTo(next.x+13,next.y-17);c.lineTo(next.x,next.y-3);c.fill();
}
const base=point(6,12);c.fillStyle=s.flash?'#fff':'#e58115';c.beginPath();c.roundRect(base.x-20,base.y-21,40,42,10);c.fill();c.fillStyle='#fff5b9';c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?8:17;const x=base.x+Math.cos(a)*r,y=base.y+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.fill();if(s.baseShield>0){c.strokeStyle='#7ed6de';c.lineWidth=4;c.beginPath();c.arc(base.x,base.y,29,0,Math.PI*2);c.stroke();}
function tank(u){if(root.Extra3D)return armor(c,s,u,v.reduced);c.save();c.translate(u.x,u.y);c.rotate(u.dir*Math.PI/2);c.fillStyle='#53665d';c.beginPath();c.roundRect(-20,-21,12,42,5);c.roundRect(8,-21,12,42,5);c.fill();c.strokeStyle='#b6c8b8';c.lineWidth=2;for(let i=-20;i<22;i+=8){const y=i+u.track%8;c.beginPath();c.moveTo(-18,y);c.lineTo(-10,y);c.moveTo(10,y);c.lineTo(18,y);c.stroke();}c.fillStyle=u.enemy?'#db9c7c':'#69ad9d';c.beginPath();c.roundRect(-13,-17,26,35,7);c.fill();c.fillStyle=u.enemy?'#f0c39d':'#97d1b9';c.beginPath();c.arc(0,0,12,0,Math.PI*2);c.fill();c.strokeStyle=u.enemy?'#a36e55':'#467e72';c.lineWidth=9;c.lineCap='round';c.beginPath();c.moveTo(0,-4+u.recoil*35);c.lineTo(0,-25+u.recoil*35);c.stroke();if(u.enemy&&u.hp>1){c.fillStyle='#fff';c.fillRect(-4,4,8,3);}c.restore();if(!u.enemy&&s.invuln>0){c.strokeStyle='#98e5df99';c.lineWidth=3;c.beginPath();c.arc(u.x,u.y,28,0,Math.PI*2);c.stroke();}}
for(const u of s.enemies)tank(u);tank(s.player);for(const b of s.bullets){const [dx,dy]=DIRS[b.dir];c.strokeStyle=b.enemy?'#edb37e88':'#fff2a9aa';c.lineWidth=5;c.lineCap='round';c.beginPath();c.moveTo(b.x-dx*13,b.y-dy*13);c.lineTo(b.x,b.y);c.stroke();c.fillStyle=b.enemy?'#ed986b':'#fff9c3';c.beginPath();c.arc(b.x,b.y,4,0,Math.PI*2);c.fill();}root.Extra3D?.paint(c,122,716,476,56,27,'#173957bb');c.fillStyle=root.Extra3D?'#fffbe6':'#485647';c.font='bold 21px sans-serif';c.fillText('击退 '+s.killed+' / '+s.total+'    基地 '+s.baseHp+(v.chapterLevel?' / 6':' / 5')+'    坦克 '+s.player.hp+(v.chapterLevel?' / 4':' / 3'),360,752);}
function validate(s){try{if(!s||['seed','rng','score','stars','moves','uid'].some(k=>!Number.isInteger(s[k])||s[k]<0)||s.seed>4294967295||s.rng>4294967295)return false;if(!s||s.id!==id||s.v!==1||!Number.isInteger(s.level)||s.level<0||s.level>=LEVEL_COUNT||!['playing','won','lost'].includes(s.phase))return false;if(['seed','rng','score','stars','moves','t','uid','tapTime','total','spawned','killed','spawn','baseHp','baseShield','invuln','shields','flash'].some(k=>!Number.isFinite(s[k])||Math.abs(s[k])>1e12)||s.stars<0||s.stars>3||s.baseHp>5||s.baseHp<0||s.shields<0||s.shields>2||s.total!==5+s.level*2||s.killed+s.enemies.length!==s.spawned||s.spawned>s.total)return false;if(!Array.isArray(s.grid)||s.grid.length!==169||s.grid.some(v=>![0,2,3,4].includes(v)))return false;const validU=u=>u&&Number.isInteger(u.uid)&&u.uid>0&&u.uid<=s.uid&&['x','y','hp','fire','track','recoil','think'].every(k=>Number.isFinite(u[k])&&Math.abs(u[k])<1e9)&&u.x>=X&&u.x<=X+N*CELL&&u.y>=Y&&u.y<=Y+N*CELL&&Number.isInteger(u.dir)&&u.dir>=0&&u.dir<4&&(!u.target||Number.isFinite(u.target.x)&&Number.isFinite(u.target.y));if(!validU(s.player)||s.player.hp<0||s.player.hp>3||s.player.enemy!==false)return false;if(!Array.isArray(s.enemies)||s.enemies.length>5||s.enemies.some(u=>!validU(u)||!u.enemy||![5,6,7].includes(u.flank)||u.hp<1||u.hp>2))return false;if(!Array.isArray(s.bullets)||s.bullets.length>100||s.bullets.some(b=>!Number.isInteger(b.uid)||b.uid<1||b.uid>s.uid||!Number.isInteger(b.dir)||b.dir<0||b.dir>3||typeof b.enemy!=='boolean'||['x','y','life'].some(k=>!Number.isFinite(b[k])||Math.abs(b[k])>2000)))return false;const ids=[s.player,...s.enemies,...s.bullets].map(u=>u.uid);if(new Set(ids).size!==ids.length)return false;if(!Array.isArray(s.held)||s.held.length>5||s.held.some(k=>![...KEYS,'fire'].includes(k))||new Set(s.held).size!==s.held.length)return false;return Number.isInteger(s.tapDir)&&s.tapDir>=-1&&s.tapDir<4&&JSON.stringify(s).length<60000;}catch{return false;}}
const G={id,meta:{title:'玩具坦克守基地',category:'射击',blurb:'驾驶玩具坦克，打碎砖墙，挡住子弹保护星星基地！',tags:['坦克','射击','守基地'],color:'#6da895',instructions:'点屏幕朝那个方向开炮。拖摇杆或轻扫移动，按住「发射」连续射击。击退全部敌方玩具坦克并保护底部的星星基地。砖墙可以击碎，钢墙阻挡子弹，水面不能通行。你的子弹可以抵消敌方子弹，护盾会同时保护坦克和基地。'},levels:LEVEL_COUNT,create,act,step,draw,hud,controls,hint,validate,cellPosition:point};if(typeof module!=='undefined'&&module.exports)module.exports=G;else(root.ExtraGames||={})[id]=G;
})(typeof window!=='undefined'?window:globalThis);
