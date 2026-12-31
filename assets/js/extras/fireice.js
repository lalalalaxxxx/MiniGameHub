(function(root){'use strict';
const ID='fireice',W=720,H=800,FLOOR=670,JUMP_GRACE=.12,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const meta={title:'森林冰火伙伴',category:'冒险闯关',blurb:'切换冰火伙伴，跳过元素池，合作踩机关，一起走出森林神殿。',tags:['双角色','机关','闯关'],color:'#48c7d3',instructions:['左手拖摇杆移动，右手点跳跃；可以同时操作。点「换伙伴」切换角色，摇杆方向会继续保持。','火伙伴可以走过红色火池，冰伙伴可以走过蓝色水池；绿色池对两人都有危险。','每点一次跳跃只跳一下。快落地时可以提前再点；刚离开平台也能补跳。','一人站在金色压力板上，另一人穿过闸门，触碰远端开关就能锁定开启。','分别进入对应颜色的出口过关；收集钻石可以得到更多星星。']};
const layouts = root.Voyage?.courses?.[ID] || [
 {pools:[[245,72,'fire'],[390,72,'ice']],shelves:[],gate:false},
 {pools:[[220,78,'ice'],[380,78,'fire']],shelves:[[315,552,88]],gate:false},
 {pools:[[225,72,'fire'],[355,66,'green']],shelves:[[425,552,95]],gate:true},
 {pools:[[210,78,'ice'],[350,75,'fire']],shelves:[[285,554,85],[420,444,105]],gate:true},
 {pools:[[218,90,'green'],[405,75,'ice']],shelves:[[340,552,94]],gate:true},
 {pools:[[205,75,'fire'],[335,85,'green'],[450,66,'ice']],shelves:[[290,554,85],[425,444,85]],gate:true},
 {pools:[[210,90,'ice'],[390,98,'fire']],shelves:[[320,552,90]],gate:true,lift:true},
 {pools:[[210,90,'green'],[350,75,'fire'],[455,60,'ice']],shelves:[[305,552,90],[430,442,95]],gate:true},
 {pools:[[215,88,'fire'],[350,88,'ice']],shelves:[[285,552,85],[425,442,95]],gate:true,lift:true},
 {pools:[[205,90,'ice'],[340,85,'green'],[450,65,'fire']],shelves:[[295,552,88],[425,442,95]],gate:true,lift:true},
 {pools:[[206,80,'fire'],[348,76,'green'],[452,62,'ice']],shelves:[[298,550,87],[435,445,84]],gate:true},
 {pools:[[220,88,'ice'],[390,96,'green']],shelves:[[315,550,104]],gate:true,lift:true},
 {pools:[[207,89,'green'],[339,80,'ice'],[450,62,'fire']],shelves:[[290,552,90],[425,446,92]],gate:true},
 {pools:[[210,86,'green'],[373,95,'fire']],shelves:[[300,550,90],[445,442,100]],gate:true,lift:true},
 {pools:[[207,85,'fire'],[339,88,'green'],[455,60,'ice']],shelves:[[288,552,95],[422,442,94]],gate:true,lift:true},
 {pools:[[222,75,'ice'],[361,81,'fire']],shelves:[[315,551,72],[409,448,110]],gate:true,lift:true},
 {pools:[[204,87,'green'],[351,73,'fire'],[458,56,'ice']],shelves:[[280,550,86],[422,445,83]],gate:true},
 {pools:[[210,81,'fire'],[346,87,'ice']],shelves:[[280,550,82],[428,440,90]],gate:true},
 {pools:[[209,79,'green'],[373,95,'fire']],shelves:[[320,554,91],[430,440,93]],gate:true,lift:true},
 {pools:[[210,78,'ice'],[342,80,'green'],[452,64,'fire']],shelves:[[298,550,93],[418,441,100]],gate:true,lift:true}
];
const geometry=layouts.map(a=>({...a,plate:110,gateX:554,leverX:600,exits:[640,684]})),shelves=layouts.map(a=>a.shelves.map(b=>({x:b[0],y:b[1],w:b[2],dy:0}))),platformCache=new WeakMap();
function layout(level){return {...geometry[level],exits:[640,684]};}
function gems(level){const a=layout(level),out=[{x:172,y:632,kind:0},{x:600,y:628,kind:0},{x:190,y:606,kind:1},{x:620,y:600,kind:1}];if(a.shelves.length){const p=a.shelves[a.shelves.length-1];out.push({x:p[0]+23,y:p[1]-36,kind:0},{x:p[0]+p[2]-23,y:p[1]-36,kind:1});}return out;}
const jewels=layouts.map((_,i)=>gems(i));
function create(level=0,seed=1){level=clamp(level|0,0,layouts.length-1);return {v:1,id:ID,level,seed:seed>>>0,rng:seed>>>0,phase:'playing',score:0,stars:0,moves:0,t:0,active:0,latched:false,plate:false,gate:!layout(level).gate,keys:{left:false,right:false,jump:false},chars:[{x:78,y:FLOOR,vx:0,vy:0,face:1,ground:true,platform:-1,done:false,coyote:JUMP_GRACE,jumpBuffer:0},{x:110,y:FLOOR,vx:0,vy:0,face:1,ground:true,platform:-1,done:false,coyote:JUMP_GRACE,jumpBuffer:0}],gems:gems(level).map(()=>false),deaths:0,checkpoint:0};}
function jumpState(c){if(c.coyote===undefined)c.coyote=c.ground?JUMP_GRACE:0;if(c.jumpBuffer===undefined)c.jumpBuffer=0;}
function release(s){s.keys.left=s.keys.right=s.keys.jump=false;s.chars.forEach(c=>{c.vx=0;if(c.jumpBuffer!==undefined)c.jumpBuffer=0;});}
function jump(s,k,events){const c=s.chars[k];if(c.done||(!c.ground&&c.coyote<=0)||c.jumpBuffer<=0)return false;c.vy=-600;c.ground=false;c.platform=-1;c.coyote=0;c.jumpBuffer=0;events.push({type:'drop',x:c.x,y:c.y-20,color:k?'#65e3ff':'#ffab47'});return true;}
function switchPartner(s,other,events){const previous=s.chars[s.active];if(s.chars[other].done)return false;if(previous.ground)previous.vx=0;s.active=other;for(const c of s.chars)if(c.jumpBuffer!==undefined)c.jumpBuffer=0;events.push({type:'rotate',x:s.chars[other].x,y:s.chars[other].y-30});return true;}
function act(s,type,p={}){const events=[];if(s.phase!=='playing')return {ok:false,events};if(type==='pointercancel'){release(s);return {ok:false,events};}if(type==='left'||type==='right'){const pressed=!!p.pressed;if(s.keys[type]===pressed)return {ok:false,events};s.keys[type]=pressed;if(pressed)s.moves++;return {ok:true,events};}if(type==='jump'){const pressed=p.pressed!==false;if(s.keys.jump===pressed)return {ok:false,events};s.keys.jump=pressed;if(!pressed)return {ok:true,events};const c=s.chars[s.active];if(c.done)return {ok:false,events};jumpState(c);c.jumpBuffer=JUMP_GRACE;s.moves++;jump(s,s.active,events);return {ok:true,events};}if(type==='switch'){const ok=switchPartner(s,1-s.active,events);if(ok)s.moves++;return {ok,events};}if(type==='pointerup'&&Number.isFinite(p.x)&&Number.isFinite(p.y)){const other=1-s.active,c=s.chars[other],moved=p.start&&Math.hypot(p.x-p.start.x,p.y-p.start.y)>24;if(!moved&&Math.hypot(p.x-c.x,p.y-(c.y-25))<40){const ok=switchPartner(s,other,events);if(ok)s.moves++;return {ok,events};}
 if(!moved&&!s.keys.jump){
  const result=act(s,'jump',{pressed:true});act(s,'jump',{pressed:false});return result;
 }
}return {ok:false,events};}
function platforms(s){if(!geometry[s.level].lift)return shelves[s.level];let p=platformCache.get(s);if(!p){p=[...shelves[s.level],{x:390,y:0,w:90,dy:0}];platformCache.set(s,p);}const lift=p[p.length-1];lift.y=558+35*Math.sin(s.t*1.35);lift.dy=47.25*Math.cos(s.t*1.35);return p;}
function lose(s,c,events){s.phase='lost';s.stars=0;s.deaths++;release(s);events.push({type:'burst',x:c.x,y:c.y-18,color:'#a7dc7b',count:18});}
function step(s,dt){const ev=[];if(s.phase!=='playing')return ev;dt=clamp(dt,0,.04);s.t+=dt;const a=geometry[s.level],p=platforms(s);s.plate=a.gate&&s.chars.some(c=>!c.done&&c.ground&&c.platform===-1&&Math.abs(c.x-a.plate)<27);s.gate=!a.gate||s.plate||s.latched;
 for(let k=0;k<2;k++){const c=s.chars[k];if(c.done)continue;jumpState(c);c.jumpBuffer=Math.max(0,c.jumpBuffer-dt);c.coyote=c.ground?JUMP_GRACE:Math.max(0,c.coyote-dt);if(k===s.active)jump(s,k,ev);const oldY=c.y,oldX=c.x,dir=k===s.active?(Number(s.keys.right)-Number(s.keys.left)):0;c.vx+=(dir*205-c.vx)*Math.min(1,dt*17);if(Math.abs(c.vx)>5)c.face=c.vx>0?1:-1;c.x=clamp(c.x+c.vx*dt,24,W-22);c.vy=Math.min(850,c.vy+1100*dt);c.y+=c.vy*dt;c.ground=false;
  if(!s.gate&&Math.abs(c.x-a.gateX)<27&&c.y>500&&c.y-44<FLOOR){c.x=oldX<a.gateX?a.gateX-27:a.gateX+27;c.vx=0;}
  c.platform=-1;if(c.vy>=0){for(let i=0;i<p.length;i++){const b=p[i];if(c.x>b.x-9&&c.x<b.x+b.w+9&&oldY<=b.y+3&&c.y>=b.y){c.y=b.y;c.vy=0;c.ground=true;c.platform=i;break;}}if(c.y>=FLOOR){c.y=FLOOR;c.vy=0;c.ground=true;c.platform=-1;}}
  if(c.ground&&c.platform===-1){for(const q of a.pools){if(c.x>q[0]+4&&c.x<q[0]+q[1]-4&&(q[2]==='green'||q[2]!==['fire','ice'][k])){lose(s,c,ev);return ev;}}}
  if(c.ground){c.coyote=JUMP_GRACE;if(k===s.active)jump(s,k,ev);}
  if(a.gate&&!s.latched&&c.x>a.leverX-18&&c.ground){s.latched=true;s.gate=true;s.checkpoint=1;ev.push({type:'clear',x:a.leverX,y:620,color:'#ffd975',count:9});}
  const gs=jewels[s.level];gs.forEach((g,i)=>{if(!s.gems[i]&&g.kind===k&&Math.hypot(c.x-g.x,c.y-27-g.y)<35){s.gems[i]=true;s.score+=100;ev.push({type:'collect',x:g.x,y:g.y,color:k?'#63eaff':'#ff975b',count:6});}});
  if(Math.abs(c.x-a.exits[k])<21&&c.ground&&c.platform===-1){c.done=true;c.vx=c.vy=0;c.jumpBuffer=0;ev.push({type:'merge',x:c.x,y:c.y-25,color:k?'#7ceaff':'#ffb06e',count:14});if(s.active===k&&!s.chars[1-k].done)switchPartner(s,1-k,ev);}
 }
 if(s.chars.every(c=>c.done)){s.phase='won';s.score+=500;s.stars=s.gems.every(Boolean)?3:s.gems.filter(Boolean).length>=4?2:1;release(s);}return ev;}
function hud(s){const n=s.gems.filter(Boolean).length;return {scoreLabel:'钻石分',score:s.score,statLabel:'已收集',stat:n+'/'+s.gems.length,goal:'两位伙伴分别进入同色出口',progress:s.chars.filter(c=>c.done).length/2,message:s.latched?'远端开关已锁定，闸门保持开启':s.plate?'压力板踩住了！切换伙伴穿过闸门':['正在控制火伙伴','正在控制冰伙伴'][s.active]};}
function controls(s){return [{id:'left',label:'◀ 左移',hold:true,active:s.keys.left},{id:'right',label:'右移 ▶',hold:true,active:s.keys.right},{id:'jump',label:'↑ 跳跃',hold:true,active:s.keys.jump},{id:'switch',label:s.active?'换火伙伴 🔥':'换冰伙伴 💧',disabled:s.chars[1-s.active].done}];}
function hint(s){const a=geometry[s.level],c=s.chars[s.active];if(a.gate&&!s.latched){if(s.plate)return {text:'保持这个伙伴站在金色压力板上，切换另一个伙伴，越过水池后穿门，触碰右边开关。',targets:[{x:600,y:628}]};if(c.x<180)return {text:'先把一位伙伴留在金色压力板上，再切换另一位出发。',targets:[{x:110,y:666}]};}return {text:'左手推摇杆，右手点跳跃。快落地时可提前再点；每次松开后可以再跳。火走红池、冰走蓝池，绿池都要跳。',targets:a.pools.filter(q=>q[2]!==['fire','ice'][s.active]).map(q=>({x:q[0]+q[1]/2,y:658}))};}
function validate(raw){try{if(!raw||raw.id!==ID||raw.v!==1||!Number.isInteger(raw.level)||raw.level<0||raw.level>=layouts.length||JSON.stringify(raw).length>12000)return false;const s=raw;if(!['playing','won','lost'].includes(s.phase)||![s.score,s.stars,s.moves,s.t,s.seed,s.rng,s.deaths,s.checkpoint].every(Number.isFinite)||s.t<0||s.score<0||s.stars<0||s.stars>3||![0,1].includes(s.active)||!Array.isArray(s.chars)||s.chars.length!==2||!Array.isArray(s.gems)||s.gems.length!==gems(s.level).length||!s.gems.every(g=>typeof g==='boolean'))return false;if(!['latched','plate','gate'].every(k=>typeof s[k]==='boolean')||!s.keys||!['left','right','jump'].every(k=>typeof s.keys[k]==='boolean'))return false;return s.chars.every(c=>c&&[c.x,c.y,c.vx,c.vy,c.face,c.platform].every(Number.isFinite)&&c.x>=0&&c.x<=720&&c.y>=-100&&c.y<=800&&Math.abs(c.vx)<=250&&Math.abs(c.vy)<=1000&&[-1,1].includes(c.face)&&Number.isInteger(c.platform)&&c.platform>=-1&&c.platform<=4&&typeof c.ground==='boolean'&&typeof c.done==='boolean'&&['coyote','jumpBuffer'].every(k=>c[k]===undefined||(Number.isFinite(c[k])&&c[k]>=0&&c[k]<=JUMP_GRACE)));}catch{return false;}}
function round(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}}
function diamond(ctx,x,y,c,t){ctx.save();ctx.translate(x,y);ctx.scale(1+.08*Math.sin(t*4),1);ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(12,0);ctx.lineTo(0,17);ctx.lineTo(-12,0);ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle='#fff9';ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.moveTo(-6,-3);ctx.lineTo(3,-9);ctx.stroke();ctx.restore();}
function temple(c){
 const A=root.Extra3D;
 const g=c.createLinearGradient(0,0,0,760);g.addColorStop(0,'#15213d');g.addColorStop(.7,'#19616b');g.addColorStop(1,'#86ba7f');
 c.fillStyle=g;c.fillRect(0,0,720,800);
 const glow=c.createRadialGradient(366,262,10,366,262,270);
 glow.addColorStop(0,'#fff7c185');glow.addColorStop(1,'#84ffdf00');c.fillStyle=glow;c.fillRect(0,0,720,600);
 c.fillStyle='#fff4bb';c.beginPath();c.arc(365,244,74,0,7);c.fill();
 for(let i=0;i<12;i++){
  const x=i*72,y=370+i*49%112;
  c.fillStyle=i%2?'#306e65':'#275463';c.beginPath();c.moveTo(x-119,700);c.lineTo(x,y);c.lineTo(x+133,700);c.fill();
 }
 for(let i=0;i<65;i++){
  c.fillStyle=i%3?'#ffea9766':'#ffea97';c.beginPath();c.arc(i*129%720,i*71%630,1+i%3,0,7);c.fill();
 }
 for(const x of [29,161,559,691]){
  A.model(c,'pillar',x,400,116,566,[-.025,-.32],m=>{
   m.box(0,0,0,56,519,57,'#28545c',8);
   for(const sign of [-1,1])m.box(sign*16,0,29,7,482,3,'#477471',2);
   for(let j=0;j<6;j++)m.box(0,j*98-246,0,64,14,62,'#346967',4);
   for(const sign of [-1,1])m.box(0,sign*250,0,79,32,75,'#42796c',6);
  });
 }
 for(let i=0;i<34;i++){
  const x=i*83%760-25,y=i*137%76;
  c.fillStyle=i%3?'#234f4f':'#1b394b';c.beginPath();c.ellipse(x,y,61,53,i,0,7);c.fill();
  if(i%3===0)for(let j=1;j<=8;j++){c.fillStyle='#307568';c.beginPath();c.ellipse(x+Math.sin(i+j)*3,y+47+j*15,7,14,j%2?.5:-.5,0,7);c.fill();}
 }
 A.paint(c,69,34,582,64,24,'#12304acf');c.textAlign='center';c.fillStyle='#fff9db';c.font='bold 23px system-ui';
 c.fillText('火走红池，冰走蓝池，绿池都要跳',360,75);
 c.fillStyle='#122937';c.fillRect(0,FLOOR,720,150);
 for(let i=0;i<13;i++)A.model(c,'floor',i*60,FLOOR+29,68,80,[-.16],m=>{
  m.box(0,0,0,59,55,40,'#477075',6);m.box(0,-23,0,60,14,41,'#87be57',5);
 });
}
function friend(c,k,p,time,reduced){
 const A=root.Extra3D,body=k?'#39d7fd':'#ff742a',tip=k?'#8cfcff':'#ffd653';
 const speed=reduced?0:Math.abs(p.vx)/205,angle=p.x*.09*p.face;
 const air=!p.ground&&!reduced,vertical=clamp(p.vy/600,-1,1);
 const press=A.follow(p,'contact',air?1:0,time,18,reduced);
 const stride=air?.9:Math.sin(angle)*speed;
 const lift=air?0:Math.abs(Math.cos(angle))*speed;
 const crouch=p.ground?press*.24:0;
 A.shadow(c,0,-1,22,6);
 for(const d of [-1,1]){
  const foot=air?(d<0?4:8)-vertical*3:Math.max(0,d*Math.cos(angle))*speed*7;
  A.pivot(c,d*(7+stride*6),-4-foot,(air?-.3:stride*.5)*d,()=>{
   A.model(c,'shoe'+k,0,0,22,14,[-.2],m=>{
    m.ball(0,0,0,8,5,6,tip);m.ball(2,2,2,7,2.5,5,k?'#408fc6':'#c6462d');
   });
  });
 }
 c.save();c.scale(1+crouch*.55,1-crouch);
 c.translate(speed*1.7,-25-lift*3);c.rotate(speed*.1);
 const drag=air?vertical*.2:stride*.08;
 A.pivot(c,0,-11,-.3*speed+drag,()=>{
  A.model(c,'tip'+k,0,-4,46,46,[-.08],m=>{
   m.cylinder(0,1,0,16,23,body,[Math.PI/2],.04,16);
   m.ball(k?0:5,-6,1,6,12,7,tip,[0,0,k?0:.28]);
   if(!k)m.ball(-9,-2,0,5,11,6,body,[0,0,-.5]);
  });
 });
 A.model(c,'friend'+k,0,0,50,50,[-.12,.12],m=>{
  m.ball(0,1,0,19,20,17,body);
  for(const d of [-1,1]){
   m.ball(d*7,0,15,5.2,7,3.8,'#fffff1');m.ball(d*7+1,0,18,2.7,4,2,'#203553');
   m.ball(d*7,-1.5,19.8,1,1.1,.8,'#ffffff');m.ball(d*13,5,12,3.5,2,1.5,'#ffad9f');
  }
  m.ball(0,8,15,3,2.6,1.5,'#22394b');
 });
 for(const d of [-1,1]){
  A.pivot(c,d*16,4,air?-d*(1.55-vertical*.75):d*(stride*.85-.35),()=>{
   A.model(c,'glove'+k,0,6,16,22,[0],m=>{
    m.ball(0,0,0,5,8,5,body);m.ball(0,4,2,5.5,5,5,tip);
   });
  });
 }
 c.restore();
}
function paintBackground(ctx){if(root.Extra3D)return temple(ctx);const bg=ctx.createLinearGradient(0,0,0,800);bg.addColorStop(0,'#163e43');bg.addColorStop(1,'#32664a');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);ctx.fillStyle='#d7f6d210';for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(100+i*150,0);ctx.lineTo(180+i*150,0);ctx.lineTo(350+i*150,800);ctx.lineTo(210+i*150,800);ctx.fill();}
 for(let i=0;i<6;i++){round(ctx,30+i*135,110,54,550,14,'#234d46');round(ctx,23+i*135,92,68,32,8,'#46785c');ctx.fillStyle='#9ac28355';for(let j=0;j<4;j++)ctx.fillRect(38+i*135,180+j*115,38,4);}
 ctx.font='bold 25px system-ui';ctx.textAlign='center';ctx.fillStyle='#d8f2d3';ctx.fillText('森 林 元 素 神 殿',360,62);ctx.font='16px system-ui';ctx.fillStyle='#a5cfb6';ctx.fillText('火走红池 · 冰走蓝池 · 绿池要跳',360,91);
 round(ctx,0,FLOOR,720,130,10,'#53785d');for(let i=0;i<12;i++)round(ctx,i*66,FLOOR+15,62,41,7,'#4b6c54','#658765');ctx.fillStyle='#8cc784';ctx.fillRect(0,FLOOR,720,9);
}
function draw(ctx,s,view={}){const t=view.reduced?0:s.t,a=geometry[s.level];if(!root.ExtraRender?.layer(ctx,'fireice',paintBackground))paintBackground(ctx);ctx.textAlign='center';
 for(const q of a.pools){const color=q[2]==='fire'?'#ff9655':q[2]==='ice'?'#56d6f4':'#a4d857';round(ctx,q[0],FLOOR-6,q[1],20,8,'#163e43');ctx.beginPath();ctx.moveTo(q[0],FLOOR+4);for(let x=0;x<=q[1];x+=4)ctx.lineTo(q[0]+x,FLOOR+3+Math.sin(x*.16+t*5)*3);ctx.lineTo(q[0]+q[1],FLOOR+17);ctx.lineTo(q[0],FLOOR+17);ctx.fillStyle=color;ctx.fill();for(let i=0;i<4;i++){const x=q[0]+12+i*(q[1]-24)/3,y=FLOOR-13-7*Math.sin(t*3+i);ctx.globalAlpha=.7;ctx.fillStyle=color;if(q[2]==='fire'){ctx.beginPath();ctx.moveTo(x-5,y+7);ctx.quadraticCurveTo(x-7,y-4,x+2,y-15);ctx.quadraticCurveTo(x+1,y-4,x+7,y+7);ctx.fill();}else{ctx.beginPath();ctx.arc(x,y,q[2]==='ice'?2:4,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;}}
 const ps=platforms(s);ps.forEach((b,i)=>{if(root.Extra3D)root.Extra3D.model(ctx,'platform'+b.w+(i>=a.shelves.length),b.x+b.w/2,b.y+10,b.w+14,46,[-.22],m=>{
  m.box(0,2,0,b.w,20,28,'#346975',4);m.box(0,-6,0,b.w,10,28,i>=a.shelves.length?'#ffbd56':'#8fe265',3);
 });else round(ctx,b.x,b.y,b.w,20,7,i>=a.shelves.length?'#dcba69':'#79947b','#a1bc87');ctx.fillStyle='#aecf8b';ctx.fillRect(b.x+4,b.y,b.w-8,4);if(i>=a.shelves.length){ctx.setLineDash([6,6]);ctx.strokeStyle='#d4ca8a66';ctx.beginPath();ctx.moveTo(b.x+b.w/2,490);ctx.lineTo(b.x+b.w/2,620);ctx.stroke();ctx.setLineDash([]);}});
 if(a.gate){round(ctx,85,FLOOR-(s.plate?4:8),50,s.plate?5:9,4,s.plate?'#ffe68b':'#c9a55d');round(ctx,a.gateX-24,493,48,177,8,'#183c3655','#60846e');ctx.fillStyle=s.gate?'#8ce4ac66':'#dfc274';const up=root.Extra3D?.follow(s,'gate',+s.gate,s.t,22,view.reduced)??+s.gate;
 for(let i=0;i<4;i++)ctx.fillRect(a.gateX-18+i*11,500,5,165-153*up);
 round(ctx,a.gateX-22,657-up*153,44,10,3,s.gate?'#7dd0b4':'#b38a50');round(ctx,584,620,30,46,8,'#466c55','#b1d7a0');ctx.strokeStyle=s.latched?'#8af3b6':'#ffc974';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(599,643);ctx.lineTo(s.latched?610:589,626);ctx.stroke();ctx.font='13px system-ui';ctx.fillStyle='#ffe49f';ctx.fillText(s.latched?'已打开':'开关',600,608);}
 [0,1].forEach(k=>{const x=a.exits[k];round(ctx,x-22,593,44,77,19,k?'#173c55':'#633f33',k?'#7eeaff':'#ffc17c');ctx.fillStyle=k?'#76e5ff':'#ffc07a';ctx.font='24px system-ui';ctx.fillText(k?'❄':'♨',x,635);});
 jewels[s.level].forEach((g,i)=>{if(!s.gems[i])diamond(ctx,g.x,g.y+Math.sin(t*2+i)*4,g.kind?'#71eaff':'#ff9c65',t+i);});
 [1-s.active,s.active].forEach(k=>{const c=s.chars[k];ctx.save();ctx.translate(c.x,c.y);const bob=c.ground?Math.sin(t*14)*Math.min(.9,Math.abs(c.vx)/120):0;ctx.globalAlpha=c.done?.45:1;if(s.active===k&&!c.done){ctx.strokeStyle=k?'#b0f7ff':'#ffde9b';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,-3,24,8,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff7';ctx.beginPath();ctx.moveTo(-5,-67);ctx.lineTo(5,-67);ctx.lineTo(0,-59);ctx.fill();}ctx.scale(c.face,1);if(root.Extra3D){
  friend(ctx,k,c,s.t,view.reduced);ctx.restore();return;
 }ctx.fillStyle=k?'#74dcf5':'#ffa35b';ctx.strokeStyle=k?'#2998ba':'#d96439';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-17,-11);if(k){ctx.bezierCurveTo(-27,-36,-7,-40,0,-56);ctx.bezierCurveTo(7,-40,27,-36,17,-11);}else{ctx.bezierCurveTo(-26,-30,-12,-45,-11,-50);ctx.lineTo(1,-42);ctx.lineTo(8,-60);ctx.bezierCurveTo(10,-39,27,-32,17,-11);}ctx.quadraticCurveTo(0,0,-17,-11);ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(-5,-27+bob,6,8,0,0,7);ctx.ellipse(8,-27+bob,6,8,0,0,7);ctx.fill();ctx.fillStyle='#23454d';ctx.beginPath();ctx.arc(-3,-26+bob,2.7,0,7);ctx.arc(10,-26+bob,2.7,0,7);ctx.fill();ctx.strokeStyle='#38514b';ctx.lineWidth=2;ctx.beginPath();ctx.arc(3,-16,4,0,Math.PI);ctx.stroke();const gait=c.ground?Math.sin(t*17)*Math.min(5,Math.abs(c.vx)/24):0;ctx.fillStyle=k?'#2998ba':'#d96439';ctx.beginPath();ctx.ellipse(-8,-3+gait,7,4,0,0,7);ctx.ellipse(9,-3-gait,7,4,0,0,7);ctx.fill();ctx.restore();});
 ctx.textAlign='left';ctx.fillStyle='#e0f3d6';ctx.font='17px system-ui';ctx.fillText('第 '+(s.level+1)+' 座神殿',24,752);ctx.textAlign='right';ctx.fillStyle='#c5e9d0';ctx.fillText(view.chapterLevel?'方向键移动 · 点画面也能跳':'左手摇杆 · 点画面也能跳',694,752);}
const G={id:ID,meta,levels:layouts.length,create,act,step,draw,hud,controls,hint,validate,layout,gems};if(typeof module==='object'&&module.exports)module.exports=G;else(root.ExtraGames||(root.ExtraGames={}))[ID]=G;
})(typeof globalThis!=='undefined'?globalThis:this);
