/* Articulated surface rig, shared by the timed mine and the expedition.
 * World units match the collision plane. Only rigid parts are rasterized
 * and cached. The hand, crank, rope and jaw joints are solved each frame. */
(() => {
  'use strict';
  const {image,paint,outline}=Arcade3D;
  const {PI,sin,cos,sqrt}=Math, tau=PI*2;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const ease=t=>{const a=clamp(t);return a*a*(3-2*a);};
  const brass=['#ac5028','#ffc142','#fff5ad'], iron=['#243453','#5983a1','#c3e2e8'];
  const sleeves=['#105162','#049b95','#57e2bf'];
  function oval(g,x,y,rx,ry,color,a=0){
    g.beginPath();g.ellipse(x,y,rx,ry,a,0,tau);g.fillStyle=color;g.fill();
  }
  function rod(g,x,y,X,Y,r,color){
    g.beginPath();g.lineCap='round';g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=color;g.lineWidth=r;g.stroke();
  }
  function tube(g,x,y,X,Y,w,palette){
    const length=Math.hypot(X-x,Y-y)||1,dx=(Y-y)/length,dy=(x-X)/length;
    const n=dy<0||(!dy&&dx<0)?1:-1;
    for(let i=0;i<3;i++){
      const v=n*w*[0,.09,.26][i];
      rod(g,x+dx*v,y+dy*v,X+dx*v,Y+dy*v,w*[1,.76,.18][i],palette[i]);
    }
  }
  function rivet(g,x,y,r,p=brass){
    oval(g,x,y,r,r,p[0]);oval(g,x,y-r*.13,r*.83,r*.8,p[1]);oval(g,x-r*.2,y-r*.42,r*.42,r*.23,p[2]);
  }
  function mineral(kind){
    return image('lode:'+kind,166,({ball,hull})=>{
      if(kind==='chest'){
        hull(0,0,outline(.81,.62,.12),[[.93,-.28],[1,.12],[.92,.41]],0xaa4026);
        for(let j=-2;j<=2;j++)
          hull(0,j*.232,outline(.79,.109,.034),[[1,.38],[.96,.45]],j%2?0xe56120:0xd64c1d);
        for(const side of [-1,1]){
          hull(side*.54,0,outline(.091,.64,.05),[[1,-.28],[1,.48],[.75,.52]],0xffbc30);
          for(const y of [-.43,.43])ball(side*.54,y,.52,.048,.048,.05,0xfff1aa);
        }
        hull(0,-.08,outline(.80,.067,.04),[[1,.42],[1,.5]],0x783023);
        hull(0,.04,outline(.20,.22,.05),[[1,.44],[.91,.56]],0xffd641);
        ball(0,.04,.56,.079,.099,.05,0x551e31);
      }else if(kind==='gem'||kind==='violet'){
        const purple=kind==='violet';
        const cut=[[-.96,-.19],[-.51,-.74],[.48,-.74],[.96,-.19],[0,1.02]];
        hull(0,0,cut,[[.32,-.47],[1,0,purple?0x863cd7:0x166bcc],[.65,.38,purple?0xb161ff:0x27dfef],
          [.43,.48,purple?0xf295ff:0x8bfcff],[0,.63,purple?0xb469fc:0x39cdef]],0x08a9cd);
      }else{
        const gold=kind==='gold';
        const facets=[[-.71,.48],[-.93,-.15],[-.53,-.7],[.07,-.88],[.62,-.56],[.92,.08],[.56,.67],[-.31,.8]];
        hull(0,0,facets,[[.55,-.68],[1,-.10],[.93,.27],[.61,.54,gold?0xffc019:0x9ba3b0],
          [.44,.65,gold?0xffdb34:0xbac2c9],[0,.69]],gold?0xf69912:0x788097);
        const shard=facets.map(([x,y])=>[x*.36,y*.38]);
        for(const i of [-1,1])hull(.5*i,.39,shard,[[1,.1],[.91,.35],[.48,.52],[0,.58]],gold?0xffab09:0x687891);
      }
    },.18,-.1);
  }
  // Separate cranium and visor let the eyes follow the actual grab point.
  function head(){
    return image('prospector:head',246,({ball})=>{
      for(const i of [-1,1]){
        ball(i*.68,.05,0,.19,.23,.16,0xf58e53);
        ball(i*.719,.069,.13,.099,.128,.05,0xcb5530);
        ball(i*.49,-.05,-.12,.27,.44,.35,0x793c24);
        ball(i*.59,.013,.18,.114,.20,.18,0x8d4020,i*.25);
      }
      ball(0,.019,0,.68,.613,.659,0xffb379,0,18);
      for(let i=0;i<9;i++){
        const a=(i-4)*.344;
        ball(.491*sin(a),.166+.398*cos(a),.292,.189,.186,.173,i%2?0xad5120:0x9c4621);
      }
      for(const i of [-1,1])ball(.434*i,.195,.477,.13,.079,.073,0xff7848);
    },-.055,.07);
  }
  function helmet(){
    return image('prospector:hat',246,({ball})=>{
      ball(0,-.017,0,.76,.614,.788,0xffad04,0,67);
      ball(0,-.103,0,.179,.586,.793,0xffc30a);
      for(const i of [-1,1]){
        ball(i*.47,-.084,.009,.057,.405,.592,0xf89909,-.35*i);
        ball(i*.68,.117,.13,.129,.124,.20,0xff9e13);
      }
      ball(0,.094,.005,.798,.148,.808,0x493848);
      ball(.033,.216,.188,.897,.124,.79,0xffac07,0,79);
      ball(.143,-.008,.75,.299,.301,.153,0x273753);
      ball(.143,-.008,.833,.239,.241,.14,0x7797a6);
      ball(.143,-.008,.877,.195,.197,.146,0xfcce59);
      ball(.143,-.016,.931,.163,.163,.109,0xfffbc5);
    },-.068,.12);
  }
  function suit(){
    return image('prospector:suit',178,({ball,hull})=>{
      ball(0,0,0,.75,.797,.599,0x06887d);
      hull(.04,.348,outline(.59,.399,.194),[[.85,.1],[1,.42],[.9,.6]],0x214b80);
      for(const i of [-1,1]){
        ball(.43*i,-.27,.415,.13,.583,.109,0x235085,.11*i);
        ball(.394*i,-.047,.58,.079,.079,.05,0xffc74a);
      }
      hull(.02,.325,outline(.32,.199,.067),[[1,.59],[.96,.639]],0x3678ac);
      ball(.02,.384,.634,.076,.081,.049,0xffbe38);
      ball(.03,-.551,.298,.651,.222,.48,0xce3524,.08);
    },.1,.16);
  }
  function glove(){
    return image('prospector:mitt',98,({ball})=>{
      ball(0,0,0,.741,.709,.626,0xc0642a);
      for(let i=0;i<3;i++)ball((i-1)*.362,-.08,.284,.256,.549,.423,0xffaf36,-.13);
      ball(-.5,.21,.49,.289,.427,.293,0xffc64c,-.76);
    },-.12,-.11);
  }
  function face(g,x,y,angle,look,t,strain,joy){
    g.save();g.translate(x,y);g.rotate(angle);
    paint(g,head(),0,0,61);
    const blink=Math.pow(Math.max(0,cos(t*2.42-2)),142);
    const gaze=5+look*4;
    for(const i of [-1,1]){
      const X=gaze+i*17,Y=4+(i===1?1:0);
      const height=Math.max(.9,7.5*(1-blink)*(1-joy*.72));
      oval(g,X,Y,5.1,height,'#221e35');
      if(height>3)oval(g,X-.94,Y-height*.37,1.93,1.91,'#fffce3');
      oval(g,X-1,Y-11+strain*2,6.7,2.35,'#823423',i*(.04-strain*.45));
      for(let p=0;p<3;p++)oval(g,X+i*(6+3*p),Y+9+p%2*2,1.13,.98,'#b9542b');
    }
    oval(g,gaze+1,24,7+joy*3,4+strain*2+joy*3,'#5e2523');
    oval(g,gaze+1,26,4+joy*2,2+joy*2,'#ff8064');
    for(const i of [-1,1]){
      oval(g,gaze+i*11,18,14,6.8,'#703118',.17*i);
      oval(g,gaze+i*10,16.5,13,5.6,'#a64a1f',.17*i);
    }
    oval(g,gaze+1,12,8,6,'#ec6934');oval(g,gaze,10.5,7.4,5.2,'#ff9c5a');
    oval(g,gaze-1,9,3,1.5,'#ffd594');
    g.save();g.beginPath();g.rect(-64,-110,128,100);g.clip();
    paint(g,helmet(),0,-34,64);g.restore();
    const glow=g.createRadialGradient(15,-30,6,15,-30,36);
    glow.addColorStop(0,'#fffbad9c');glow.addColorStop(1,'#ffe88800');
    oval(g,15,-30,36,36,glow);
    g.restore();
  }
  // Two-link planar IK. Elbow bends down even when the handle crosses
  // the top of the wheel. The far arm is occluded by the beard.
  function arm(g,x,y,X,Y,L){
    const dx=X-x,dy=Y-y,len=Math.max(.01,Math.hypot(dx,dy));
    const bend=sqrt(Math.max(0,L*L-len*len*.25))/len;
    const a=x+dx*.5-dy*bend,b=y+dy*.5+dx*bend;
    tube(g,x,y,a,b,24,sleeves);
    tube(g,a,b,X,Y,18,['#b95830','#ffac68','#ffc480']);
    tube(g,a,b,a+(X-a)*.24,b+(Y-b)*.24,23,sleeves);
    tube(g,X+(a-X)*.21,Y+(b-Y)*.21,X,Y,22,brass);
    paint(g,glove(),X,Y,19);
  }
  function crew(g,{angle,length,t,load,joy,still}){
    const turn=still?0:(length-45)/39;
    const sway=still?0:sin(t*3.3),look=still?0:sin(angle);
    const lean=still?0:load*(.7+.3*cos(turn));
    const x=250+look*4-lean*5, y=188+sway*1.6+lean*3-joy*6;
    oval(g,251,241,76,7,'#381d365e');
    for(const i of [-1,1]){
      const a=248+i*25;
      tube(g,x+i*17,y+17,a,230,22,['#162747','#284d77','#3d78a1']);
      oval(g,a+3,235,23,9,'#241f33');oval(g,a+2,231,22,10,'#713d32');
      oval(g,a+8,230,12,7,'#a7552c');oval(g,a+10,227,6,2,'#da8e4a');
    }
    for(const i of [-1,1])tube(g,360+i*31,237,360,145,16,iron);
    tube(g,317,236,402,236,14,iron);
    // The drum turns according to the cable paid out, including boost.
    g.save();g.translate(360,145);g.rotate(turn);
    for(let i=0;i<12;i++){g.rotate(tau/12);tube(g,0,-24,0,-29,10,iron);}
    for(const [r,c] of [[30,'#233550'],[26,'#90bfc0'],[23,'#446380'],[19,'#183048']])oval(g,0,0,r,r,c);
    for(let i=0;i<6;i++){g.rotate(PI/3);rod(g,0,0,0,20,6,'#7ba0b4');rivet(g,0,22,2.9);}
    g.restore();
    // A smaller geared crank keeps the grip on a circle within reach.
    rivet(g,360,145,10);rivet(g,360,145,5,iron);
    const phase=2.4-turn*1.3;
    const hx=326+15*cos(phase),hy=163+15*sin(phase);
    rivet(g,326,163,19,iron);
    tube(g,326,163,hx,hy,9,brass);
    rivet(g,326,163,6);
    arm(g,x+22,y-12,hx,hy,49);
    paint(g,suit(),x,y,47);
    const brake=still?0:look*6+load*8;
    tube(g,302,234,286-brake,190+lean*4,10,iron);rivet(g,302,234,8);
    arm(g,x-20,y-6,286-brake,190+lean*4,34);
    face(g,x+3-lean*3,y-54+sway*.53,.052+look*.094-lean*.15-joy*.14,look,t,lean,joy);
  }
function ore(g,kind,x,y,r,t,seed=0){
    oval(g,x+3,y+r*.68,r*.89,r*.27,'#1e0e3059');
    paint(g,mineral(kind),x,y,r);
    if(kind==='stone')return;
    const k=cos(t*3.12+seed*7.7);
    if(k>.53){
      const d=r*(k-.53)*.75;
      g.save();g.translate(x-r*.36,y-r*.52);g.rotate((k-.5)*.64);
      for(let i=0;i<4;i++){g.rotate(PI/2);oval(g,0,d*.4,d*.12,d*.77,'#fffbd7');}
      g.restore();
    }
  }
  // The cargo starts at the exact impact position, even for a glancing
  // hit. A damped pendulum carries it below the moving hinge.
  const motion=new WeakMap();
  function cart(g,earned){
    tube(g,448,238,600,238,6,iron);
    for(const x of [488,557]){
      rivet(g,x,222,16,iron);
      rivet(g,x,222,8);
      rivet(g,x,222,3,iron);
    }
    for(const [y,w,p] of [[213,41,iron],[197,48,iron],[183,51,iron]]){
      tube(g,522-w,y,522+w,y,19,p);
    }
    for(const d of [-1,1]){
      tube(g,522+46*d,184,522+36*d,214,8,brass);
      rivet(g,522+38*d,210,3,iron);
    }
    if(earned){
      for(let i=0;i<Math.min(7,1+Math.floor(earned/85));i++)
        paint(g,mineral('gold'),495+i%4*18+Math.floor(i/4)*8,182-Math.floor(i/4)*13,17);
    }
    tube(g,462,183,582,183,10,brass);
    rivet(g,522,202,12);
  }
  function draw(g,s,chapter,still){
    const h=chapter?s:s.hook,length=chapter?h.len:h.length,angle=h.angle;
    const cargo=chapter?s.cargo:s.items.find(b=>b.uid===h.item);
    const rest=chapter?47:45,pivot=chapter?113:145,scale=chapter?.56:1;
    const x=360+sin(angle)*length,y=pivot+cos(angle)*length;
    const state=motion.get(s)||{start:-10,delivery:-10,last:null};
    motion.set(s,state);
    if(cargo!==state.last){
      if(cargo)state.start=s.t;
      if(state.last&&!cargo&&length===rest){
        state.delivery=s.t;
        state.delivered=state.last;
      }
      state.last=cargo;
    }
    const t=still?0:s.t,dt=still?10:s.t-state.start;
    const since=still?10:s.t-state.delivery;
    const close=cargo?ease(dt*6):0;
    const load=cargo?close*(chapter?[1,.65,.4][cargo.k]:Math.min(1,cargo.weight/3)):
      (state.weight||0)*(1-ease(since*6));
    if(cargo)state.weight=load;
    if(!chapter)cart(g,s.earned-(since<.31?state.delivered.value:0));
    g.save();g.translate(360,pivot);g.scale(scale,scale);g.translate(-360,-145);
    if(chapter){
      tube(g,179,252,406,252,24,['#693441','#bd6531','#ffcd66']);
      for(const px of [195,282,386])rivet(g,px,253,7,iron);
    }
    crew(g,{angle,length,t,load,joy:sin(PI*clamp(since*2.75)),still});
    g.restore();
    // A braided cable. Dashes move with the line, not the frame clock.
    rod(g,360,pivot,x,y,6,'#242239');rod(g,360,pivot,x,y,3.6,'#a96d42');
    g.save();g.setLineDash([3,6]);g.lineDashOffset=still?0:-length;
    rod(g,360,pivot,x,y,2.65,'#ffdf91');g.restore();
    rivet(g,360,pivot,8*scale);
    const radius=cargo?.r||23,reach=radius*.87+4;
    const sway=still?0:sin(dt*13)*Math.exp(-dt*3)*.29;
    const a=angle*(1-close*.74)+sway*close;
    let dx=sin(a)*reach,dy=cos(a)*reach;
    const kind=b=>chapter?['stone','gold','violet'][b.k]:b.kind;
    if(cargo){
      dx+=(cargo.x-x-dx)*(1-close);dy+=(cargo.y-y-dy)*(1-close);
      ore(g,kind(cargo),x+dx,y+dy,radius,t);
    }
    g.save();g.translate(x,y);g.rotate(-Math.atan2(dx,dy));
    const spread=21+6*ease((length-rest)/45);
    for(const d of [-1,1]){
      const b=d*(spread+(radius*.9-spread)*close),z=9+close*(radius*.55-5);
      const c=b*(1-.15*close),end=z+13+close*(radius*.52-6);
      tube(g,0,0,b,z,9,iron);tube(g,b,z,c,end,8,iron);
      tube(g,c,end,c-d*(7+close*3),end+5,6,brass);rivet(g,b,z,4.4);
    }
    tube(g,0,-9,0,2,14,iron);rivet(g,0,0,7);g.restore();
    if(cargo)state.release={x:x+dx,y:y+dy};
    if(since<.31){
      const q=since/.31;
      const origin=state.release;
      const endX=chapter?435:522,endY=chapter?105:178;
      g.save();g.globalAlpha=1-q**6;
      paint(g,mineral(kind(state.delivered)),origin.x+(endX-origin.x)*q,
        origin.y+(endY-origin.y)*q-54*sin(PI*q),state.delivered.r*(1-q*.67));
      g.restore();
    }
  }
  function terrain(g){
    const band=(y,h,a,b)=>{
      const grad=g.createLinearGradient(0,y,0,y+h);
      grad.addColorStop(0,a);grad.addColorStop(1,b);return grad;
    };
    g.fillStyle=band(0,249,'#73cbea','#fff0b2');g.fillRect(0,0,720,250);
    for(const [x,y] of [[112,94],[587,74],[686,121]]){
      for(let i=-1;i<=1;i++)oval(g,x+i*29,y+Math.abs(i)*8,34,29-Math.abs(i)*12,'#fffde5c0');
    }
    for(let j=0;j<2;j++)for(let i=0;i<7;i++){
      const x=i*134-j*74,y=253-j*2;
      oval(g,x,y,140,65+cos(i*2+j)*45,j?'#5db694':'#88bdad');
    }
    for(let i=0;i<18;i++){
      const x=i*43, h=24+31*(.5+.5*sin(i*49));
      for(let k=0;k<3;k++){
        const y=248-k*h*.37;
        g.beginPath();g.moveTo(x-h*.44,y);g.lineTo(x,y-h*.84);g.lineTo(x+h*.44,y);
        g.fillStyle=['#267e71','#30967e','#4eb380'][k];g.fill();
      }
    }
    g.fillStyle=band(245,555,'#8f5044','#2c263e');g.fillRect(0,245,720,555);
    for(let i=0;i<7;i++){
      g.beginPath();g.moveTo(0,289+i*81);
      for(let x=0;x<=730;x+=10)g.lineTo(x,285+i*81+17*sin(x*.015+i*3)+7*sin(x*.034+i));
      g.lineTo(720,810);g.lineTo(0,810);
      g.fillStyle=band(286+i*81,94,'#291a354a','#bb75532c');g.fill();
    }
    for(let i=1;i<=195;i++){
      const x=360+344*sin(i*517),y=533+248*sin(i*157),r=2+4*(1+cos(i*3));
      oval(g,x,y,r,r*.56,i%3?'#ffc28a13':'#2e213c47',sin(i)*.7);
    }
    for(const x of [12,708]){
      tube(g,x,260,x,787,31,['#462739','#794037','#a76342']);
      for(let y=323;y<790;y+=178){
        tube(g,x,y,x,y+10,35,iron);rivet(g,x,y+4,4);
      }
    }
    for(let x=0;x<720;x+=90){
      g.fillStyle='#432135';g.fillRect(x,242,90,36);
      g.fillStyle=band(243,28,'#ffbe60','#9e4d2e');
      g.beginPath();g.roundRect(x+2,242,86,29,4);g.fill();
      rod(g,x+6,245,x+83,245,3,'#ffd879');rod(g,x+15,262,x+54,263,2,'#77312550');
      rivet(g,x+11,255,4.5,iron);rivet(g,x+78,255,4.5,iron);
    }
  }
  window.MinerRig={mineral,ore,terrain,draw,crew};
})();
