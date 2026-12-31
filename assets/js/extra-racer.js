// Perspective chase view. The track, trophies, and car use the same camera.
// The longitudinal profile and suspension are the ones used by the simulation.
(() => {
  'use strict';
  const A=window.Extra3D,G=window.ExtraGames.buildracer;
  const {sin,cos,PI,max,min,abs}=Math;
  function polygon(c,points,fill){
    c.beginPath();for(const p of points)c.lineTo(p.x,p.y);c.closePath();c.fillStyle=fill;c.fill();
  }
  function label(c,text,x,y,size,color='#24425c'){
    c.textAlign='center';c.fillStyle=color;c.font='bold '+size+'px system-ui';c.fillText(text,x,y);
  }
  function body(m,type,x,y,spin=0,boost=0){
    if(type==='wheel'){
      m.cylinder(x,y,0,4,59,'#546177');
      m.box(x,y-14,0,9,27,21,'#4d6e8b',3);
      for(let j=1;j<=3;j++)m.box(x,y-5*j,0,13,2,23,'#c0dde2',1);
      for(const side of [-1,1]){
        m.cylinder(x,y,26*side,17,14,'#202c42',null,1,24);
        m.cylinder(x,y,33*side,11,2,'#70e1e3');
        for(let i=0;i<3;i++)m.box(x,y,34*side,3,18,2,'#e9f6ef',1,[0,0,spin+i*PI/3]);
        m.cylinder(x,y,35*side,4,3,'#f6903b');
      }
    }else if(type==='motor'){
      m.box(x,y,0,43,34,42,'#38465e',5);
      for(let i=-1;i<=1;i++)m.box(x,y+i*9,22,35,5,5,'#c5dee8',2);
      m.box(x+7,y-21,0,10,15,15,'#c6e4ee',2);
      for(let j=-1;j<=1;j++)m.box(x-20,y,j*12,4,22,6,'#6f8c98',2);
    }else if(type==='frame'){
      m.box(x,y,0,45,45,47,'#ff9c35',5);
      m.box(x,y,24,33,31,4,'#de5b22',2);
      m.box(x,y,26,39,7,4,'#ffd563',2,[0,0,-.71]);
      m.box(x-23,y,0,3,30,36,'#ffc549',1);
      for(const j of [-12,12])m.box(x-25,y+7,j,4,8,11,'#ff513d',2);
      for(const j of [-15,15])m.ball(x-24,y,j,2,2,2,'#a0693e');
    }else if(type==='cab'){
      m.box(x,y+11,0,46,23,50,'#1a8299',6);
      m.ball(x,y-7,0,20,21,21,'#8ac847');
      for(const side of [-1,1]){
        m.ball(x+side*11,y-25,1,6,8,6,'#acd869');
        m.ball(x+side*8,y-10,18,3,4,3,'#273453');
      }
      m.ball(x,y,19,10,7,4,'#c4f589');
      for(const j of [-4,4])m.ball(x+j,y,23,2,2,1,'#3d6b4f');
      m.box(x,y+15,25,28,5,3,'#ffd667',1);
    }else if(type==='rocket'){
      const axis=[0,PI/2];
      m.cylinder(x-4,y,0,15,37,'#f8e6cd',axis);
      m.cylinder(x+19,y,0,15,14,'#ff5449',axis,.1);
      m.cylinder(x-22,y,0,17,7,'#ff5142',axis);
      m.cylinder(x-26,y,0,12,4,'#512f48',axis);
      if(boost)m.cylinder(x-27-boost/2,y,0,13,boost,'#ffc52e',[0,-PI/2],.02);
    }
  }
  function landscape(c,level){
    const tone=Math.floor(level/5)%3;
    const sky=c.createLinearGradient(0,0,0,800);
    sky.addColorStop(0,['#5ec4f2','#9576d8','#f19270'][tone]);sky.addColorStop(.39,'#fff5d1');sky.addColorStop(1,'#70ddd9');
    c.fillStyle=sky;c.fillRect(0,0,720,800);
    c.fillStyle='#ffed9c';c.beginPath();c.arc(550,170,59,0,7);c.fill();
    for(let i=0;i<10;i++){
      const x=i*83-40,y=74+(i*71)%156;
      A.paint(c,x,y,92,21,11,'#fffbe5b0');A.paint(c,x+27,y-12,49,27,17,'#fffbe59b');
    }
    for(let layer=0;layer<2;layer++)for(let i=0;i<7;i++){
      const x=i*152-45-layer*64,y=150+(i*97+level*5)%98+98*layer;
      polygon(c,[{x:x-149,y:400},{x,y},{x:x+160,y:400}],layer?'#78bca3':'#9cc5d3');
      polygon(c,[{x:x-149,y:400},{x,y},{x:x-22,y:400}],layer?'#67a5a0':'#8db1c2');
      if(!layer)polygon(c,[{x:x-32,y:y+(400-y)*.214},{x,y},{x:x+34,y:y+(400-y)*.214},{x:x+6,y:y+(400-y)*.15},{x:x-8,y:y+(400-y)*.22}], '#f1fcfc');
    }
    c.fillStyle='#52bdc3';c.fillRect(0,373,720,427);
    for(let i=0;i<95;i++)A.paint(c,i*79%715,385+i*107%415,18+i%5*10,3,2,'#fff7dc70');
  }
  function background(c,s){
    const paint=ctx=>landscape(ctx,s.level);
    if(!window.ExtraRender?.layer(c,'racer'+s.level,paint))paint(c);
  }
  function workshop(c,s){
    background(c,s);
    A.title(c,'拼装小赛车',s.level,61);
    A.paint(c,92,126,536,376,38,'#174c70');A.paint(c,92,115,536,376,38,'#fff9df');
    label(c,'选零件，点格子安装',360,156,25);
    label(c,'最下面装轮子，其他零件连在一起',360,187,17,'#546579');
    for(let i=0;i<15;i++){
      const x=200+i%5*80,y=245+Math.floor(i/5)*80,part=s.parts[i];
      const eligible=(s.tool==='wheel')===(i>=10)&&s.tool!=='erase';
      A.paint(c,x-37,y-35,74,74,12,'#c8c9bb');
      A.paint(c,x-37,y-38,74,74,12,eligible?'#c7eaf1':'#ede6ce');
      if(part){
        A.shadow(c,x+1,y+24,36,10);
        A.model(c,'part'+part,x,y,86,86,[-.35,-.34],m=>body(m,part,0,0),1.06);
      }else label(c,i>=10?'◯':'+',x,y+8,25,eligible?'#4c9bb1':'#ada98e');
    }
    label(c,G.check(s)?'自己设计，或点下方样车一键装好':'准备好啦，点「出发」试车',360,473,21);
    for(const wide of [false,true]){
      const x=wide?497:221;
      A.paint(c,x-125,535,250,175,26,'#226482');A.paint(c,x-125,528,250,175,26,'#ecfbfb');
      A.shadow(c,x,646,102,14);
      const parts=G.blueprint(wide);
      A.model(c,'demo'+wide,x,597,280,168,[-.26,.57],m=>{
        parts.forEach((part,i)=>{if(part)body(m,part,(i%5-2)*46,(Math.floor(i/5)-1)*46);});
      },.79);
      label(c,wide?'宽轮距  ·  跨沟':'轻巧型  ·  爬坡',x,682,21);
    }
    label(c,'试车后点「改装」可以保留零件',360,757,21);
  }
  const pitch=-.46,yaw=1.04,D=382,zoom=1.32;
  const X=202,Y=532,C=cos(yaw),S=sin(yaw),U=cos(pitch),V=sin(pitch);
  let studio;
  function camera(s){
    const car=s.car;
    const y=groundAt(s,car.x)*.65+groundAt(s,car.x+140)*.35-58;
    return (a,b,z=0)=>{
      const x=a-car.x,height=b-y,depth=-x*S+z*C,k=zoom*D/max(40,D-depth*U-height*V);
      return {x:X+(x*C+z*S)*k,y:Y+(height*U-depth*V)*k,k};
    };
  }
  function groundAt(s,x){
    const cfg=G.config(s.level);
    const gap=cfg.gaps.find(([a,b])=>x>a&&x<b);
    if(gap){
      const [a,b]=gap,f=(x-a)/(b-a);
      return (1-f)*G.ground(s.level,a).y+f*G.ground(s.level,b).y;
    }
    return G.ground(s.level,x).y;
  }
  function track(c,s,project){
    const cfg=G.config(s.level),cam=s.car.x;
    const xs=[...cfg.points.map(p=>p[0]),...cfg.gaps.flat()];
    for(let i=-300;i<=cfg.goal+1200;i+=50)xs.push(i);
    const stops=[...new Set(xs)].filter(x=>x>=cam-310).sort((a,b)=>b-a);
    for(let i=1;i<stops.length;i++){
      const b=stops[i-1],a=stops[i],g=G.ground(s.level,(a+b)*.5);
      if(!g)continue;
      const ya=groundAt(s,a),yb=groundAt(s,b);
      function strip(lo,hi,color){
        polygon(c,[project(a-.3,ya,lo),project(b+.3,yb,lo),project(b+.3,yb,hi),project(a-.3,ya,hi)],color);
      }
      const block=Math.floor(a/50);
      polygon(c,[project(a,ya,134),project(b,yb,134),project(b,yb+190,134),project(a,ya+190,134)],block%2?'#ac6b4d':'#91533c');
      polygon(c,[project(a,ya,-134),project(a,ya,134),project(a,ya+190,134),project(a,ya+190,-134)],'#744334');
      strip(-134,134,block%2?'#80c866':'#8ed165');
      strip(-96,96,block%2?'#666981':'#62647a');
      for(const sign of [-1,1]){
        strip(95*sign,108*sign,block%2?'#ff624a':'#fff4e8');
        if(block%2)strip(65*sign,68*sign,'#fff9df');
      }
      if(a===cfg.goal){
        for(let n=-5;n<5;n++)for(let row=0;row<2;row++){
          const z=n*19,x=a+row*19;
          polygon(c,[project(x,ya,z),project(x+19,ya,z),project(x+19,ya,z+19),project(x,ya,z+19)],(n+row)%2?'#283554':'#f8ffff');
        }
      }
      if(a%100===0){
        const p=project(a,ya,-116);
        A.model(c,'pine',p.x,p.y-44*p.k,88,112,[-.28,.44],m=>{
          m.box(0,30,0,10,38,10,'#7e5349',2);
          for(let i=0;i<3;i++)m.cylinder(0,9-i*19,0,37-i*6,48,['#257c67','#339d6a','#78cf6c'][i],[PI/2],.06,10);
        },p.k);
      }
    }
    if(cam<cfg.goal+80){
      const a=cfg.goal,y=groundAt(s,a);
      for(const z of [-112,112]){
        const p=project(a,y,z),q=project(a,y-175,z);
        c.strokeStyle='#fff6cd';c.lineWidth=p.k*6;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke();
        polygon(c,[q,project(a,y-175,z+45),project(a,y-145,z)],'#ed524c');
      }
    }
  }
  function race(c,s,v){
    background(c,s);
    const car=s.car,parts=G.model(s),project=camera(s),center=project(car.x,car.y);
    track(c,s,project);
    const goal=G.config(s.level).goal;
    [.28,.55,.81].forEach((fraction,i)=>{
      const x=fraction*goal;if(s.collected[i]||x<car.x-120)return;
      const p=project(x,(G.ground(s.level,x)?.y??560)-78);
      c.save();c.translate(p.x,p.y);c.scale(p.k,p.k);c.font='bold 52px system-ui';c.textAlign='center';
      c.strokeStyle='#d77b25';c.lineWidth=5;c.strokeText('★',0,17);
      c.fillStyle='#ffe443';c.fillText('★',0,17);c.restore();
    });
    for(const wheel of parts.wheels){
      const x=car.x+wheel.x*cos(car.angle)-wheel.y*sin(car.angle),g=G.ground(s.level,x);
      if(g){const p=project(x,g.y);A.shadow(c,p.x,p.y,48*p.k,17*p.k);}
    }
    if(!studio)studio=new A.Studio(384,364,1.4);
    studio.clear(pitch,yaw,car.angle,D*zoom/center.k);
    for(const part of parts.body)body(studio,part.type,part.x,part.y,0,car.boosting?38+(v.reduced?0:sin(s.t*40)*9):0);
    for(const wheel of parts.wheels)body(studio,'wheel',wheel.x,wheel.y,car.spin);
    const k=center.k;
    c.drawImage(studio.finish(),center.x-192*k,center.y-182*k,384*k,364*k);
    A.paint(c,30,28,660,101,26,'#173553dd');
    label(c,'第 '+(s.level+1)+' 关',110,70,24,'#fff7da');
    label(c,s.collected.map(g=>g?'★':'☆').join(' '),350,70,28,'#ffda64');
    label(c,'还剩 '+Math.max(0,Math.ceil((goal-car.x)/10))+' 米',570,70,23,'#eaffff');
    A.paint(c,65,90,590,14,8,'#4b687c');A.paint(c,65,90,590*min(1,max(.01,(car.x-100)/(goal-100))),14,8,'#7af5c4');
    A.paint(c,152,715,416,57,24,'#1c3453e8');label(c,'火箭',216,752,21,'#fff1c1');
    A.paint(c,265,735,256,16,8,'#496179');
    if(car.fuel>0)A.paint(c,265,735,256*car.fuel/4,16,8,'#ffb840');
  }
  G.draw=(c,s,v={})=>s.mode==='build'?workshop(c,s):race(c,s,v);
  G.project=(s,x,y)=>camera(s)(x,y);
})();
