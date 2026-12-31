/* Original slingshot physics: impulses, falling supports and breakable towers. */
(function(root){'use strict';const id='slingblocks',FLOOR=690,ANCHOR={x:145,y:578},GRAVITY=570;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));function rand(s,n){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return Math.floor(s.rng/4294967296*n);}
const LEVEL_COUNT=20;
function create(level=0,seed=1){level=clamp(Math.floor(level),0,LEVEL_COUNT-1);const s={v:1,id,level,seed:seed>>>0,rng:seed>>>0,phase:'playing',score:0,stars:0,moves:0,t:0,uid:0,bodies:[],ball:null,ammo:Math.min(7,4+Math.floor(level/3)),used:0,burst:1,settling:0,targets:0,total:0,trail:[],flash:0};function body(type,x,y,w,h){const hp=type==='target'?1:type==='glass'?45:90;s.bodies.push({uid:++s.uid,type,x,y,w,h,vx:0,vy:0,angle:0,spin:0,hp,maxhp:hp,hit:0});if(type==='target')s.targets++;}
const count=level<3?1:level<7?2:3;for(let j=0;j<count;j++){const cx=count===1?490:count===2?425+j*170:365+j*140-(level>=15?14+(level-15)*4:0);const floors=level<10?1+((level+j)%3===2?1:0):[[2,1,2],[1,2,2],[2,2,1],[1,1,2],[2,2,2],[2,2,1],[1,2,1],[2,1,2],[1,2,2],[2,2,2]][level-10][j];body('target',cx,FLOOR-24,42,46);for(let k=0;k<floors;k++){const base=FLOOR-k*112;body((level+j+k)%3===0?'glass':'wood',cx-47,base-46,20,92);body((level+j+k)%3===1?'glass':'wood',cx+47,base-46,20,92);body('wood',cx,base-102,124,20);if(k===0&&floors===2)body('target',cx,base-136,42,46);}if(level>=5&&j===count-1)body('target',cx,FLOOR-floors*112-23,42,46);}
s.total=s.targets;return s;}
function act(s,type,p={}){if(s.phase!=='playing')return{ok:false,events:[]};const e=[];
if(type==='pointerup'&&s.ball&&s.burst&&p.start&&Math.hypot(p.x-p.start.x,p.y-p.start.y)<12)type='burst';
if(type==='burst'&&s.ball&&s.burst>0){s.burst--;const p=s.ball;for(const b of s.bodies){const dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy);if(d<125){const force=(1-d/125)*470;b.vx+=dx/Math.max(d,1)*force;b.vy+=dy/Math.max(d,1)*force-100;b.spin+=(dx>=0?1:-1)*2;b.hp-=b.type==='target'?1:45;e.push({type:'hit',x:b.x,y:b.y,color:'#f5b764',count:5});}}s.flash=.4;e.push({type:'burst',x:p.x,y:p.y,color:'#ffcd71',count:22});}
else if((type==='pointerup'||type==='launch')&&!s.ball&&s.ammo>0){const start=p.start||ANCHOR;if(Math.hypot(start.x-ANCHOR.x,start.y-ANCHOR.y)>105)return{ok:false,events:[]};let dx=ANCHOR.x-(p.x??ANCHOR.x),dy=ANCHOR.y-(p.y??ANCHOR.y),n=Math.hypot(dx,dy);if(n<15||dx<5)return{ok:false,events:[]};const scale=Math.min(n,112)/n;dx*=scale;dy*=scale;s.ball={x:ANCHOR.x-dx,y:ANCHOR.y-dy,vx:dx*7.3,vy:dy*7.3,r:19,age:0,heavy:s.used%3===2};s.ammo--;s.used++;s.trail=[];s.settling=0;e.push({type:'shoot',x:s.ball.x,y:s.ball.y,color:'#f29a4b',count:4});}else return{ok:false,events:[]};s.moves++;return{ok:true,events:e};}
function damage(b,power,e){if(power<100)return;b.hp-=b.type==='target'?power/150:power*.24;b.hit=.16;e.push({type:'hit',x:b.x,y:b.y,color:b.type==='glass'?'#8ed7ea':'#edb87a',count:Math.min(7,Math.floor(power/90)+2)});}
function ballContact(s,b,e){const ball=s.ball;if(!ball)return;const ca=Math.cos(b.angle),sa=Math.sin(b.angle),dx=ball.x-b.x,dy=ball.y-b.y,lx=dx*ca+dy*sa,ly=-dx*sa+dy*ca,qx=clamp(lx,-b.w/2,b.w/2),qy=clamp(ly,-b.h/2,b.h/2);let nx=lx-qx,ny=ly-qy,n=Math.hypot(nx,ny);if(n>=ball.r)return;if(n<.01){nx=lx>=0?1:-1;ny=0;n=1;}nx/=n;ny/=n;const wx=nx*ca-ny*sa,wy=nx*sa+ny*ca;ball.x+=wx*(ball.r-n+1);ball.y+=wy*(ball.r-n+1);const relative=(ball.vx-b.vx)*wx+(ball.vy-b.vy)*wy;if(relative>=0)return;const impact=-relative,force=ball.heavy?.8:.55;ball.vx-=wx*relative*1.2;ball.vy-=wy*relative*1.2;b.vx-=wx*relative*force;b.vy-=wy*relative*force;b.spin+=clamp((dx*wy-dy*wx)*-relative/5500,-4,4);damage(b,impact*(ball.heavy?1.8:1.2),e);}
function step(s,dt){const e=[];if(s.phase!=='playing')return e;s.t+=dt;s.flash=Math.max(0,s.flash-dt);const spinDrag=Math.pow(.25,dt),airDrag=Math.pow(.75,dt),floorDrag=Math.pow(.03,dt),floorSpin=Math.pow(.02,dt);for(const b of s.bodies){b.hit=Math.max(0,b.hit-dt);b.vy+=GRAVITY*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.angle+=b.spin*dt;b.spin*=spinDrag;b.vx*=airDrag;b.angle=clamp(b.angle,-1.1,1.1);if(b.y+b.h/2>FLOOR){const speed=b.vy;b.y=FLOOR-b.h/2;b.vy=0;b.vx*=floorDrag;b.spin*=floorSpin;if(speed>190)damage(b,speed,e);}if(b.x<18||b.x>702){b.x=clamp(b.x,18,702);b.vx*=-.25;}}
// Stacked bodies transfer impact into supports; two solver passes stabilize resting towers.
for(let pass=0;pass<2;pass++)for(let i=0;i<s.bodies.length;i++)for(let j=i+1;j<s.bodies.length;j++){const a=s.bodies[i],b=s.bodies[j],ox=(a.w+b.w)/2-Math.abs(a.x-b.x),oy=(a.h+b.h)/2-Math.abs(a.y-b.y);if(ox<=0||oy<=0)continue;if(oy<=ox){const top=a.y<b.y?a:b,bottom=top===a?b:a,impact=top.vy-bottom.vy;top.y-=oy+.01;if(impact>0){top.vy=bottom.vy;bottom.vy+=impact*.12;if(impact>160){damage(bottom,impact*.8,e);damage(top,impact*.5,e);}}top.vx+=bottom.vx*.04;top.vx*=.996;if(Math.abs(top.x-bottom.x)>bottom.w*.45)top.spin+=(top.x-bottom.x)*dt*.015;}else{const left=a.x<b.x?a:b,right=left===a?b:a,impact=left.vx-right.vx;left.x-=ox*.5;right.x+=ox*.5;if(impact>0){const avg=(left.vx+right.vx)*.5;left.vx=avg-impact*.08;right.vx=avg+impact*.08;if(impact>160){damage(left,impact*.7,e);damage(right,impact*.7,e);}}}}
if(s.ball){const b=s.ball;b.age+=dt;b.vy+=GRAVITY*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;for(const block of s.bodies)ballContact(s,block,e);if(b.y+b.r>FLOOR){b.y=FLOOR-b.r;b.vy=-Math.abs(b.vy)*.35;b.vx*=.92;if(Math.abs(b.vy)<18)b.vy=0;}if(Math.floor(b.age*20)>Math.floor((b.age-dt)*20)){s.trail.push({x:b.x,y:b.y});if(s.trail.length>32)s.trail.shift();}if(b.age>6||b.x>760||b.x< -40||b.y>820||(b.age>1.4&&Math.abs(b.vx)+Math.abs(b.vy)<35)){s.ball=null;s.settling=1.2;}}
const gone=s.bodies.filter(b=>b.hp<=0||b.y>850);for(const b of gone){e.push({type:b.type==='target'?'collect':'clear',x:b.x,y:b.y,color:b.type==='glass'?'#87cfe4':b.type==='target'?'#8bdc93':'#dfaa6a',count:b.type==='target'?12:8});s.score+=b.type==='target'?500:60;if(b.type==='target')s.targets--;}if(gone.length)s.bodies=s.bodies.filter(b=>b.hp>0&&b.y<=850);s.settling=Math.max(0,s.settling-dt);
if(!s.targets){s.phase='won';s.stars=s.used<=Math.ceil(s.total/2)+1?3:s.ammo>0?2:1;}else if(!s.ball&&s.ammo===0&&s.settling===0){s.phase='lost';}return e;}
function hud(s){return{scoreLabel:'得分',score:s.score,statLabel:'弹丸',stat:s.ammo,goal:`解救 ${s.total} 只积木小怪`,progress:1-s.targets/s.total,message:s.ball?'弹丸飞行中，试试「能量爆破」推倒附近积木！':'按住弹弓上的弹丸向左后方拖，松手发射。瞄准支柱会带倒上层。'};}
function controls(s){return[{id:'burst',label:`能量爆破 ${s.burst}`,disabled:!s.ball||!s.burst}];}
function hint(s){const b=s.bodies.filter(b=>b.type!=='target').sort((a,b)=>a.x-b.x)[0]||s.bodies[0];return{text:'拉长弹弓可以射得更远；向左下方拉会向右上方飞。优先打掉最左侧的支柱。',targets:b?[{x:b.x,y:b.y}]:[]};}
function paintBackground(c){
 const sky=c.createLinearGradient(0,0,0,700);sky.addColorStop(0,'#75c8ef');sky.addColorStop(.72,'#fff3d7');sky.addColorStop(1,'#ffdd93');
 c.fillStyle=sky;c.fillRect(0,0,720,800);
 c.fillStyle='#ffda69';c.beginPath();c.arc(522,207,68,0,7);c.fill();
 for(let i=0;i<9;i++){
  const x=113*i-72,y=370+124*Math.cos(i);
  c.fillStyle=i%2?'#8abcae':'#99d2b3';c.beginPath();c.ellipse(x,654,166,660-y,0,0,7);c.fill();
  c.fillStyle='#ffffff65';c.beginPath();c.ellipse(x-38,y+73,14,31,.41,0,7);c.fill();
 }
 if(root.Extra3D)for(let i=0;i<14;i++){
  const x=i*63-13,y=420+i*41%130;
  root.Extra3D.model(c,'tree',x,y,118,235,[-.2],m=>{
   m.cylinder(0,42,0,9,142,'#8a725e',[Math.PI/2]);
   for(let k=0;k<3;k++)m.cylinder(0,-k*29,0,58-k*10,93,['#42937b','#4fab75','#72c775'][k],[Math.PI/2],.05,9);
  });
 }c.fillStyle='#fff9';for(let i=0;i<4;i++){c.beginPath();c.ellipse(80+i*190,140+i%2*55,65,23,0,0,Math.PI*2);c.fill();}c.fillStyle='#c9dfa7';c.beginPath();c.moveTo(0,FLOOR);c.quadraticCurveTo(180,470,350,FLOOR);c.quadraticCurveTo(540,440,720,FLOOR);c.fill();c.fillStyle='#8bb767';c.fillRect(0,FLOOR,720,110);c.fillStyle='#bdd98e';c.fillRect(0,FLOOR,720,12);for(let i=0;i<18;i++){c.fillStyle='#77a453';c.beginPath();c.ellipse(i*43+14,736+i%3*15,5,3,0,0,Math.PI*2);c.fill();}
c.lineCap='round';c.strokeStyle='#8c613d';c.lineWidth=17;c.beginPath();c.moveTo(145,690);c.lineTo(145,606);c.moveTo(145,625);c.lineTo(119,570);c.moveTo(145,625);c.lineTo(174,570);c.stroke();}
function timber(c,b,reduced){
 const glass=b.type==='glass',lit=b.hit>0;
 const A=root.Extra3D;
 if(b.type==='target')A.animal(c,0,0,lit?'#fcf7be':'#adce3f','imp',2,.82,{reach:reduced?0:Math.min(1,b.hit*6+Math.abs(b.vy)*.003)});
 else{
  const w=Math.min(124,b.w),h=Math.min(100,b.h);
  A.model(c,[b.type,w,h,lit].join(':'),0,0,w+14,h+14,[-.18,.16],m=>{
   m.box(0,0,0,w,h,21,lit?'#fdfdfc':glass?'#3fc3e8':'#dd873d',3);
   m.box(0,0,11,w-5,h-5,2,glass?'#9bf9ff':'#fbb661',1);
   for(const sign of [-1,1]){
    m.cylinder(sign*(w/2-9),sign*(h/2-9),12,3,2,glass?'#e9ffff':'#924a34');
    if(glass)m.box(0,sign*h*.2,12,w*.47,2.5,1,'#dfffff',.5,[0,0,-.3]);
    else m.box(0,sign*h*.23,12,w*.42,1.7,1,'#e29242',.5);
   }
  });
  if(b.hit>0&&!reduced){
    const t=1-b.hit/.16;
    c.save();c.globalAlpha=1-t;
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      A.pivot(c,Math.cos(a)*(w*.36+t*20),Math.sin(a)*(h*.39+t*21)-35*t*(1-t),a+t*4,()=>{
        A.paint(c,-4,-2,8,4,1,glass?'#dbffff':'#ffc77a');
      });
    }
    c.restore();
  }
  if(b.hp<b.maxhp*.85){
   c.beginPath();c.strokeStyle='#573d4599';c.lineWidth=3;c.moveTo(-w*.4,-h*.45);c.lineTo(-w*.08,-h*.07);c.lineTo(-w*.21,h*.05);c.lineTo(w*.3,h*.45);
   if(b.hp<b.maxhp*.5){c.moveTo(-w*.1,h*.15);c.lineTo(w*.16,-h*.25);c.lineTo(w*.45,-h*.12);}
   c.stroke();
  }
 }
}
function draw(c,s,v={}){if(!root.ExtraRender?.layer(c,'slingblocks',paintBackground))paintBackground(c);c.lineCap='round';c.lineJoin='round';const pointer=v.pointer,drag=pointer&&Math.hypot(pointer.start.x-ANCHOR.x,pointer.start.y-ANCHOR.y)<105&&!s.ball&&s.ammo>0;let x=ANCHOR.x,y=ANCHOR.y;if(drag){const dx=pointer.target.x-ANCHOR.x,dy=pointer.target.y-ANCHOR.y,n=Math.hypot(dx,dy),k=Math.min(n,112)/Math.max(n,1);x+=dx*k;y+=dy*k;if(x<ANCHOR.x-5){c.fillStyle='#104e6d';let vx=(ANCHOR.x-x)*7.3,vy=(ANCHOR.y-y)*7.3;for(let i=1;i<15;i++){const t=i*.065,px=x+vx*t,py=y+vy*t+.5*GRAVITY*t*t;if(py>FLOOR)break;
  const contact=s.bodies.some(b=>Math.hypot(Math.max(0,Math.abs(px-b.x)-b.w/2),Math.max(0,Math.abs(py-b.y)-b.h/2))<19);
  c.beginPath();c.arc(px,py,contact?13:4,0,Math.PI*2);c.fill();
  if(contact)break;}}}{
 const release=s.ball&&!v.reduced?Math.max(0,1-s.ball.age/.32):0;
 const sx=s.ball?ANCHOR.x+Math.sin(s.ball.age*46)*release*23:x,sy=s.ball?ANCHOR.y:y;
 const tension=Math.hypot(sx-ANCHOR.x,sy-ANCHOR.y)/112;
 c.strokeStyle='#66412d';c.lineWidth=8-tension*3;c.beginPath();c.moveTo(119,570);c.lineTo(sx,sy);c.lineTo(174,570);c.stroke();
 c.lineWidth=2;c.strokeStyle='#ffb760';c.stroke();
}
for(const b of s.bodies){c.save();c.translate(b.x,b.y);c.rotate(b.angle);if(root.Extra3D){timber(c,b,v.reduced);c.restore();continue;}c.fillStyle=b.hit>0?'#fff':b.type==='glass'?'#8bd7e8aa':b.type==='target'?'#97ca73':'#d7a16a';c.strokeStyle=b.type==='glass'?'#5ca8c4':b.type==='target'?'#639147':'#986b43';c.lineWidth=3;c.beginPath();c.roundRect(-b.w/2,-b.h/2,b.w,b.h,b.type==='target'?18:4);c.fill();c.stroke();if(b.type==='target'){c.fillStyle='#fff';for(const xx of[-9,9]){c.beginPath();c.arc(xx,-6,7,0,Math.PI*2);c.fill();c.fillStyle='#31513d';c.beginPath();c.arc(xx+2,-6,3,0,Math.PI*2);c.fill();c.fillStyle='#fff';}c.strokeStyle='#42683f';c.lineWidth=2;c.beginPath();c.arc(0,7,7,0,Math.PI);c.stroke();}else{c.strokeStyle=b.type==='glass'?'#efffffaa':'#aa764e99';c.lineWidth=2;c.beginPath();c.moveTo(-b.w/2+4,-b.h/2+5);c.lineTo(b.w/2-4,b.h/2-5);if(b.hp<b.maxhp*.65){c.lineTo(-b.w*.2,b.h*.1);c.lineTo(b.w*.3,-b.h*.3);}c.stroke();}c.restore();}
for(let i=0;i<s.trail.length;i++){c.fillStyle=`rgba(247,156,73,${i/s.trail.length*.5})`;c.beginPath();c.arc(s.trail[i].x,s.trail[i].y,3+i/s.trail.length*3,0,Math.PI*2);c.fill();}function orb(px,py,r){if(root.Extra3D){
 const flying=s.ball&&r===s.ball.r;
 const heavy=flying&&s.ball.heavy;
 root.Extra3D.model(c,'orb'+!!heavy,px,py,42,42,[],m=>m.ball(0,0,0,19,19,19,heavy?'#a24ae0':'#ff692c'),r/19);
 root.Extra3D.pivot(c,px,py,flying&&!v.reduced?s.ball.age*13:0,()=>{
  c.fillStyle='#ffecab';c.beginPath();
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5-Math.PI/2,d=r*(i%2?.28:.61);c.lineTo(Math.cos(a)*d,Math.sin(a)*d);
  }
  c.fill();
 });return;
}c.fillStyle='#e79043';c.beginPath();c.arc(px,py,r,0,Math.PI*2);c.fill();c.fillStyle='#ffe3a5';c.beginPath();c.ellipse(px-5,py-6,r*.4,r*.23,-.4,0,Math.PI*2);c.fill();}if(s.ball)orb(s.ball.x,s.ball.y,s.ball.r);else if(s.ammo>0)orb(x,y,19);for(let i=0;i<s.ammo;i++)orb(50+i*24,674,9);if(s.flash>0&&s.ball){c.strokeStyle='#fff7';c.lineWidth=10;c.beginPath();c.arc(s.ball.x,s.ball.y,125*(1-s.flash/.4),0,Math.PI*2);c.stroke();}c.fillStyle='#1f4965';c.font='bold 21px sans-serif';c.textAlign='center';c.fillText(s.ball&&s.burst?'点画面引爆弹丸':'拉住弹弓向左拖，松手发射',360,75);
 if(root.Extra3D){
  root.Extra3D.paint(c,206,727,308,46,20,'#1b4641b0');c.fillStyle='#fff4bf';
  c.fillText('解救 '+(s.total-s.targets)+' / '+s.total+' 只小怪',360,758);
 }}
function validate(s){try{if(!s||['seed','rng','score','stars','moves','uid'].some(k=>!Number.isInteger(s[k])||s[k]<0)||s.seed>4294967295||s.rng>4294967295)return false;if(!s||s.id!==id||s.v!==1||!Number.isInteger(s.level)||s.level<0||s.level>=LEVEL_COUNT||!['playing','won','lost'].includes(s.phase))return false;if(['seed','rng','score','stars','moves','t','uid','ammo','used','burst','settling','targets','total','flash'].some(k=>!Number.isFinite(s[k])||s[k]<0||s[k]>1e12)||s.stars>3||s.ammo>7||s.burst>1)return false;if(!Array.isArray(s.bodies)||s.bodies.length>40||new Set(s.bodies.map(b=>b.uid)).size!==s.bodies.length)return false;if(s.bodies.some(b=>!['wood','glass','target'].includes(b.type)||!Number.isInteger(b.uid)||b.uid<1||b.uid>s.uid||['x','y','w','h','vx','vy','angle','spin','hp','maxhp','hit'].some(k=>!Number.isFinite(b[k])||Math.abs(b[k])>10000)||b.w<=0||b.h<=0))return false;if(s.targets!==s.bodies.filter(b=>b.type==='target').length)return false;if(!Array.isArray(s.trail)||s.trail.length>32||s.trail.some(b=>!Number.isFinite(b.x)||!Number.isFinite(b.y)))return false;if(s.ball&&['x','y','vx','vy','r','age'].some(k=>!Number.isFinite(s.ball[k])||Math.abs(s.ball[k])>10000))return false;return JSON.stringify(s).length<60000;}catch{return false;}}
const G={id,meta:{title:'弹弓砸积木',category:'物理',blurb:'拉动弹弓，抛物线飞行，撞倒支柱解救小怪！',tags:['弹弓','物理','闯关'],color:'#d89a53',instructions:'按住弹弓上的弹丸向左后方拉，松手发射。拉得越长力量越大，向左下拉会朝右上方飞。撞倒积木支柱，解救所有绿色小怪即可过关。每关弹丸有限，飞行中可以使用一次能量爆破。'},levels:LEVEL_COUNT,create,act,step,draw,hud,controls,hint,validate};if(typeof module!=='undefined'&&module.exports)module.exports=G;else(root.ExtraGames||={})[id]=G;
})(typeof window!=='undefined'?window:globalThis);
