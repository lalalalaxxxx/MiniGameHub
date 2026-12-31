/* Original path-marble game: continuous chain, insertion and gap-closing combos. */
(function(root){'use strict';
const id='zumapath',COLORS=['#f06c7d','#61c9a8','#f6cb61','#72aef3','#bc87e0'],R=19,SPACE=40;
const PATH=[{x:60,y:190},{x:640,y:190},{x:640,y:320},{x:80,y:320},{x:80,y:440},{x:560,y:440},{x:620,y:520},{x:620,y:650},{x:460,y:650}],lengths=[];let LENGTH=0;
for(let i=1;i<PATH.length;i++){const n=Math.hypot(PATH[i].x-PATH[i-1].x,PATH[i].y-PATH[i-1].y);lengths.push(n);LENGTH+=n;}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function pos(d){if(d<0)return{x:PATH[0].x+d,y:PATH[0].y,dx:1,dy:0};for(let i=0;i<lengths.length;i++){if(d<=lengths[i]){const a=PATH[i],b=PATH[i+1],t=d/lengths[i];return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,dx:(b.x-a.x)/lengths[i],dy:(b.y-a.y)/lengths[i]};}d-=lengths[i];}return{...PATH.at(-1),dx:-1,dy:0};}
function rand(s,n){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return Math.floor(s.rng/4294967296*n);}
function next(s){const colors=[...new Set(s.chain.map(b=>b.color))];return colors.length?colors[rand(s,colors.length)]:0;}
const LEVEL_COUNT=20;
function create(level=0,seed=1){level=clamp(Math.floor(level),0,LEVEL_COUNT-1);const s={v:1,id,level,seed:seed>>>0,rng:seed>>>0,phase:'playing',score:0,stars:0,moves:0,t:0,uid:0,chain:[],shot:null,current:0,next:0,aim:-Math.PI/2,combo:0,comboTime:0,slow:2,slowTime:0,total:18+level*3,cleared:0};const colors=Math.min(5,3+Math.floor(level/4));for(let i=0;i<s.total;i++)s.chain.push({uid:++s.uid,d:1040-i*SPACE,color:(Math.floor(i/2)+level+(level>=10?Math.floor(i/(8+2*(level-10))):0))%colors});s.current=next(s);s.next=next(s);return s;}
function clearGroup(s,index,e){if(!s.chain[index])return false;const color=s.chain[index].color;let lo=index,hi=index;while(lo>0&&s.chain[lo-1].color===color&&s.chain[lo-1].d-s.chain[lo].d<=SPACE+4)lo--;while(hi<s.chain.length-1&&s.chain[hi+1].color===color&&s.chain[hi].d-s.chain[hi+1].d<=SPACE+4)hi++;if(hi-lo+1<3)return false;const removed=s.chain.splice(lo,hi-lo+1);s.combo=s.comboTime>0?s.combo+1:1;s.comboTime=2.2;s.score+=removed.length*100*s.combo;s.cleared+=removed.length;for(const b of removed){const p=pos(b.d);e.push({type:'clear',...p,color:COLORS[color],count:5});}if(s.combo>1)e.push({type:'merge',...pos(removed[0].d),count:s.combo});return true;}
function insert(s,hit,shot,e){const b=s.chain[hit],p=pos(b.d),dot=(shot.x-p.x)*p.dx+(shot.y-p.y)*p.dy;let at=dot>=0?hit:hit+1;const d=at===0?s.chain[0].d+SPACE:s.chain[at-1].d-SPACE;for(let i=at;i<s.chain.length;i++)if(s.chain[i].d>d-(i-at+1)*SPACE)s.chain[i].d=d-(i-at+1)*SPACE;s.chain.splice(at,0,{uid:++s.uid,d,color:shot.color});e.push({type:'hit',x:shot.x,y:shot.y,color:COLORS[shot.color],count:4});clearGroup(s,at,e);}
function act(s,type,p={}){if(s.phase!=='playing')return{ok:false,events:[]};const e=[];
 if(type==='pointerup'&&p.start&&Math.hypot(p.start.x-p.x,p.start.y-p.y)<12&&Math.hypot(p.x-350,p.y-678)<32)type='swap';
 if(type==='swap'){[s.current,s.next]=[s.next,s.current];e.push({type:'rotate',x:350,y:620});}else if(type==='slow'&&s.slow>0){s.slow--;s.slowTime=7;e.push({type:'collect',x:350,y:620});}else if((type==='pointerup'||type==='fire')&&!s.shot){const x=p.x??350,y=p.y??200,dx=x-350,dy=y-620,n=Math.hypot(dx,dy);if(n<45)return{ok:false,events:[]};s.aim=Math.atan2(dy,dx);s.shot={x:350,y:620,vx:dx/n*850,vy:dy/n*850,color:s.current};s.current=s.next;s.next=next(s);e.push({type:'shoot',x:350,y:620,color:COLORS[s.shot.color]});}else return{ok:false,events:[]};s.moves++;return{ok:true,events:e};}
function step(s,dt){const e=[];if(s.phase!=='playing')return e;s.t+=dt;s.comboTime=Math.max(0,s.comboTime-dt);s.slowTime=Math.max(0,s.slowTime-dt);const speed=s.chain[0]?.d<100?160:(9+Math.min(14,s.level)*1.7)*(s.slowTime>0?.32:1);for(const b of s.chain)b.d+=speed*dt;
// A same-colour boundary pulls the leading chain backward to join the rear.
for(let i=0;i<s.chain.length-1;i++){const a=s.chain[i],b=s.chain[i+1],gap=a.d-b.d-SPACE;if(gap>1){const retract=a.color===b.color?190:48,delta=Math.min(gap,retract*dt);for(let j=0;j<=i;j++)s.chain[j].d-=delta;if(gap-delta<=1&&a.color===b.color){clearGroup(s,i,e);break;}}}
if(s.shot){const b=s.shot;b.x+=b.vx*dt;b.y+=b.vy*dt;let hit=-1;for(let i=0;i<s.chain.length;i++){const p=pos(s.chain[i].d);if(p.x>-25&&Math.hypot(p.x-b.x,p.y-b.y)<R*2-2){hit=i;break;}}if(hit>=0){insert(s,hit,b,e);s.shot=null;}else if(b.x<0||b.x>720||b.y<0||b.y>800)s.shot=null;}
if(!s.chain.length){s.phase='won';s.stars=s.t<80?3:s.t<130?2:1;}else if(s.chain[0].d>=LENGTH){s.phase='lost';s.shot=null;}else{if(!s.chain.some(b=>b.color===s.current))s.current=next(s);if(!s.chain.some(b=>b.color===s.next))s.next=next(s);}return e;}
function hud(s){return{scoreLabel:'得分',score:s.score,statLabel:'珠珠',stat:s.chain.length,goal:'消除整条珠链，别让它进入洞口',progress:clamp(s.cleared/s.total,0,1),message:s.comboTime>0&&s.combo>1?`${s.combo} 连击！断链回缩会继续消除`:s.slowTime>0?'时间泡泡生效中，慢慢瞄准':'点住瞄准，松手发射；相邻三个同色就消除'};}
function controls(s){return[{id:'swap',label:'交换颜色'},{id:'slow',label:`慢速泡泡 ${s.slow}`,disabled:!s.slow}];}
function hint(s){const candidates=s.chain.map((b,i)=>({b,i,p:pos(b.d)})).filter(a=>a.p.x>20&&a.b.color===s.current);let best=candidates.find(a=>s.chain[a.i+1]?.color===s.current)||candidates[0];return{text:best?'瞄准这颗同色珠的边缘，插入后凑成三个。若被挡住，先交换颜色。':'当前颜色难以拼接，试试交换下一颗。',targets:best?[best.p]:[]};}
function paintBall(c,x,y,color,r=R){
 if(root.Extra3D){
  root.Extra3D.model(c,'orb'+color,x,y,43,43,[],m=>m.ball(0,0,0,19,19,19,color),r/19);
  c.textAlign='center';c.fillStyle='#fffdf2';c.font='bold '+Math.max(12,r*.83)+'px sans-serif';
  c.fillText(['♥','◆','★','▲','✦'][COLORS.indexOf(color)],x,y+r*.32);
  return;
 }c.save();c.translate(x,y);c.fillStyle='rgba(30,65,51,.2)';c.beginPath();c.ellipse(2,r*.8,r*.88,r*.35,0,0,Math.PI*2);c.fill();const g=c.createRadialGradient(-r*.3,-r*.4,1,0,0,r);g.addColorStop(0,'#fff5');g.addColorStop(.35,color);g.addColorStop(1,color);c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.strokeStyle='#fff9';c.lineWidth=2;c.stroke();c.fillStyle='#fff';c.beginPath();c.ellipse(-r*.3,-r*.4,r*.3,r*.14,-.4,0,Math.PI*2);c.fill();c.restore();}
const marbleSprites=new Map();function ball(c,x,y,color,r=R){const doc=c.canvas?.ownerDocument;if(!doc){paintBall(c,x,y,color,r);return;}const key=color+':'+r;let sprite=marbleSprites.get(key);if(!sprite){sprite=doc.createElement('canvas');sprite.width=sprite.height=(r+5)*4;const ctx=sprite.getContext('2d');ctx.scale(2,2);paintBall(ctx,r+5,r+5,color,r);marbleSprites.set(key,sprite);}c.drawImage(sprite,x-r-5,y-r-5,(r+5)*2,(r+5)*2);}
function paintBackground(c){
 const bg=c.createLinearGradient(0,0,0,800);bg.addColorStop(0,'#143d55');bg.addColorStop(1,'#218778');c.fillStyle=bg;c.fillRect(0,0,720,800);for(let i=0;i<40;i++){c.fillStyle=i%2?'#4fcb7930':'#16695860';c.beginPath();c.ellipse((i*173)%720,(i*219)%800,80,44,i,0,Math.PI*2);c.fill();}c.lineCap='round';c.lineJoin='round';c.beginPath();PATH.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.strokeStyle='#d5b772';c.lineWidth=56;c.stroke();c.strokeStyle='#153e42';c.lineWidth=50;c.stroke();c.strokeStyle='#375d5e';c.lineWidth=43;c.stroke();c.strokeStyle='#e8f0d0';c.lineWidth=2;c.setLineDash([3,15]);c.stroke();c.setLineDash([]);const end=PATH.at(-1);c.fillStyle='#355546';c.beginPath();c.ellipse(end.x,end.y,32,39,0,0,Math.PI*2);c.fill();c.fillStyle='#142d2b';c.beginPath();c.ellipse(end.x-3,end.y,22,29,0,0,Math.PI*2);c.fill();}
function sight(c,s,aim){
 const vx=Math.cos(aim),vy=Math.sin(aim);let distance=860;
 for(const b of s.chain){
  const p=pos(b.d),x=p.x-350,y=p.y-620;
  const along=x*vx+y*vy,across=x*vy-y*vx;
  if(p.x<-R||along<0||Math.abs(across)>36)continue;
  distance=Math.min(distance,along-Math.sqrt(36*36-across*across));
 }
 c.fillStyle='#fff7d9';
 for(let d=60;d<distance;d+=17){c.beginPath();c.arc(350+d*vx,620+d*vy,3,0,7);c.fill();}
 c.strokeStyle=COLORS[s.current];c.lineWidth=4;c.beginPath();c.arc(350+distance*vx,620+distance*vy,16,0,7);c.stroke();
}
function draw(c,s,v={}){const t=v.time||s.t;if(!root.ExtraRender?.layer(c,'zumapath',paintBackground))paintBackground(c);c.lineCap='round';c.lineJoin='round';for(let i=s.chain.length-1;i>=0;i--){const b=s.chain[i],p=pos(b.d);if(p.x>=-R){
 ball(c,p.x,p.y,COLORS[b.color]);
 if(!v.reduced){
  const a=b.d/R;
  c.strokeStyle='#fff9c9a6';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,R*.78,a,a+.9);c.stroke();
 }
}}const target=v.pointer?.target;const aim=target?Math.atan2(target.y-620,target.x-350):s.aim;const A=root.Extra3D,kick=!v.reduced&&s.shot?Math.max(0,1-Math.hypot(s.shot.x-350,s.shot.y-620)/148):0;
 c.save();c.translate(350,620);c.rotate(aim+Math.PI/2);if(A){
 A.shadow(c,0,11,69,50);
 for(const d of [-1,1]){
  A.pivot(c,43*d,13,d*(.3+kick*.6),()=>{
    A.model(c,'frogLeg',0,7,43,56,[-.2],m=>{
     m.ball(0,1,0,14,19,13,'#3e9752');
     for(let i=-1;i<=1;i++)m.ball(i*8,16,5,5,9,5,'#93e850',[0,0,-i*.3]);
    });
  });
 }
 c.translate(0,kick*6);

 root.Extra3D.model(c,'frog',0,0,130,118,[-.25],m=>{
  m.ball(0,2,0,55,43,27,'#64c35c');
  m.ball(0,25,8,43,19,17,'#daee79');m.ball(0,26,23,19,4,3,'#387c64');
  for(const d of [-1,1]){
   m.ball(d*31,-25,0,20,20,15,'#69ce42');m.ball(d*31,-26,12,14,14,9,'#fffbde');m.ball(d*31,-30,19,7,8,4,'#163959');
   m.ball(d*31-2,-33,23,2.5,2.5,2,'#f2ffff');m.ball(d*38,-8,21,7,4,4,'#ffbd8c');
  }
  m.box(0,-19,20,41,41,26,'#147b64',10);
 });
 A.model(c,'frogJaw',0,-32+kick*10,52,34,[-.18],m=>{
  m.box(0,0,0,46,20,25,'#22885a',7);
  m.box(0,-6,0,48,9,29,'#96e450',4);
 });
}else{c.fillStyle='#4caa83';c.beginPath();c.ellipse(0,0,52,43,0,0,Math.PI*2);c.fill();c.fillStyle='#fff';for(const x of[-28,28]){c.beginPath();c.arc(x,-27,15,0,Math.PI*2);c.fill();c.fillStyle='#345e50';c.beginPath();c.arc(x,-31,6,0,Math.PI*2);c.fill();c.fillStyle='#fff';}c.fillStyle='#267c67';c.beginPath();c.roundRect(-23,-44,46,38,10);c.fill();}c.restore();if(target&&!s.shot)sight(c,s,aim);ball(c,350+Math.cos(aim)*(11-kick*8),620+Math.sin(aim)*(11-kick*8),COLORS[s.current],18-kick*6);ball(c,350,678,COLORS[s.next],13);if(s.shot)ball(c,s.shot.x,s.shot.y,COLORS[s.shot.color],18);if(s.slowTime>0){c.strokeStyle='#6fc8ee99';c.lineWidth=5;c.beginPath();c.arc(350,620,64+(v.reduced?0:Math.sin(t*3)*3),0,Math.PI*2);c.stroke();}c.fillStyle='#ffedb9';c.font='bold 21px sans-serif';c.textAlign='center';c.fillText('点这里换珠',350,728);c.font='18px sans-serif';if(root.Extra3D)root.Extra3D.title(c,'瞄准同色的珠珠',v.chapterLevel?v.chapterLevel-1:s.level,73);else c.fillText('瞄准珠链 · 三颗同色消除',350,95);}
function validate(s){try{if(!s||['seed','rng','score','stars','moves','uid'].some(k=>!Number.isInteger(s[k])||s[k]<0)||s.seed>4294967295||s.rng>4294967295)return false;if(!s||s.id!==id||s.v!==1||!Number.isInteger(s.level)||s.level<0||s.level>=LEVEL_COUNT||!['playing','won','lost'].includes(s.phase))return false;const nums=['seed','rng','score','stars','moves','t','uid','current','next','aim','combo','comboTime','slow','slowTime','total','cleared'];if(nums.some(k=>!Number.isFinite(s[k])||Math.abs(s[k])>1e12)||s.stars<0||s.stars>3||s.moves<0||s.t<0||s.slow<0||s.slow>2||s.chain.length>160)return false;if(!Array.isArray(s.chain)||new Set(s.chain.map(b=>b.uid)).size!==s.chain.length)return false;if(s.chain.some((b,i)=>!Number.isInteger(b.uid)||b.uid<1||b.uid>s.uid||!Number.isInteger(b.color)||b.color<0||b.color>4||!Number.isFinite(b.d)||b.d< -10000||b.d>LENGTH+100||i&&b.d>s.chain[i-1].d))return false;if(!Number.isInteger(s.current)||s.current<0||s.current>4||!Number.isInteger(s.next)||s.next<0||s.next>4)return false;if(s.shot&&['x','y','vx','vy','color'].some(k=>!Number.isFinite(s.shot[k])||Math.abs(s.shot[k])>5000))return false;return JSON.stringify(s).length<60000;}catch{return false;}}
const G={id,meta:{title:'珠珠祖玛',category:'消除',blurb:'沿着花园小径滚动的珠链，瞄准插珠，回缩连击！',tags:['祖玛','瞄准','连击'],color:'#599d78',instructions:'点住画面瞄准，松手射出珠珠。三个以上同色相连就消除；断开的珠链会回缩并触发连击。交换颜色可以换用下一颗，每关还有两次慢速泡泡。清空珠链即可过关，别让它进入洞口。'},levels:LEVEL_COUNT,create,act,step,draw,hud,controls,hint,validate,pathPosition:pos,pathLength:LENGTH};if(typeof module!=='undefined'&&module.exports)module.exports=G;else(root.ExtraGames||={})[id]=G;
})(typeof window!=='undefined'?window:globalThis);
