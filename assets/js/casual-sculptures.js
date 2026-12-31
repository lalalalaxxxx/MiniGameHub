/* Geometry for the five touch arcades. Units are local to each model.
 * Keep the orbit samples finite so an idle game never needs a render loop. */
(() => {
  'use strict';
  const {image,paint,outline}=Arcade3D;
  const ink=0x263445, cream=0xfff7d8;
  const colors=[0xf15165,0xffbb1f,0x43aaee,0x6dbe44,0xaf69db];
  const ring=(n,r,short=1)=>Array.from({length:n},(_,i)=>{
    const a=i*2*Math.PI/n-Math.PI/2, length=r*(i%2?short:1);
    return [Math.cos(a)*length, Math.sin(a)*length];
  });
  function bubble(color,pet) {
    const rainbow=(x,y)=>colors[Math.min(4,Math.floor((x*.7+y*.7+1)*2.5))];
    const shape=image('bubble:'+color+':'+pet,124,({ball,hull})=>{
      ball(0,0,0,.92,.92,.92,color===-1?rainbow:colors[color],0,115);
      if(pet) {
        ball(0,.06,.8,.54,.49,.29,0xfff0b9);
        for(const s of [-1,1]) {
          ball(s*.21,.04,1.07,.083,.124,.06,ink);
          ball(s*.19,.014,1.13,.029,.036,.02,cream);
          ball(s*.34,.17,1.025,.09,.05,.035,0xff8084);
        }
        ball(0,.18,1.09,.106,.08,.052,0xf98012);
      } else if(color===0) {
        ball(0,0,.875,.31,.31,.09,cream);
      } else if(color===3) {
        for(const s of [-1,1])ball(.1*s,0,.9,.19,.33,.06,cream,s*.63);
      } else {
        const shape=color<0?ring(10,.56,.5):ring(color===1?4:3,.40);
        hull(0,.035,shape,[[1,.89],[.86,.95]],cream);
      }
    });
    return shape;
  }
  function mineral(kind) {
    return image("ore:"+kind,140,({ball,hull})=>{
      if(kind==='chest') {
        hull(0,0,outline(.81,.62,.12),[[.93,-.28],[1,.12],[.92,.41]],0xc55a24);
        for(const side of [-1,1]){
          hull(side*.52,0,outline(.087,.625,.05),[[1,-.28],[1,.42]],0xf6c35b);
        }
        hull(0,0,outline(.80,.067,.04),[[1,.34],[1,.43]],0x803922);
        hull(0,.04,outline(.17,.21,.05),[[1,.42],[.91,.5]],0xffca33);
        ball(0,.04,.5,.073,.088,.055,0x76382f);
      } else if(kind==='gem'){
        hull(0,-.14,[[-.85,-.12],[-.46,-.61],[.46,-.61],[.85,-.12],[0,1.06]],
          [[.3,-.36],[1,0],[.47,.52],[0,.75]],0x49e5fe);
      } else {
        const gold=kind==='gold';
        const facets=[[-.71,.48],[-.91,-.15],[-.53,-.7],[.07,-.88],[.62,-.56],[.92,.08],[.56,.67],[-.31,.8]];
        hull(0,0,facets,[[.55,-.68],[1,-.10],[.89,.27],[.52,.65],[0,.69]],gold?0xffb31f:0x8595a4);
      }
    },.22,-.2);
  }
  function miner(ctx,angle) {
    const pose=Math.round(angle*3);
    const shape=image('miner'+pose,162,({ball,hull})=>{
      ball(0,.48,0,.46,.42,.37,0x1d8888);
      hull(0,.58,outline(.33,.31,.09),[[1,.21],[.99,.38]],0x235886);
      for(const side of [-1,1]){
        ball(.39*side,-.07,.07,.117,.18,.14,0xe58641);
        ball(.19*side,.54,.39,.05,.05,.03,0xfabb4e);
      }
      ball(0,-.08,0,.435,.481,.47,0xffb077);
      for(const side of [-1,1]){
        ball(.174*side,0,.434,.044,.073,.034,ink);
        ball(.228*side,.12,.384,.094,.046,.032,0xf4765b);
      }
      ball(0,.149,.405,.066,.062,.061,0x633638);
      ball(0,-.41,0,.48,.404,.52,0xffad13);
      ball(0,-.226,.31,.56,.087,.438,0xf8a022);
      ball(0,-.46,.51,.221,.224,.136,0x536284);
      ball(0,-.46,.59,.162,.163,.135,0xffed95);
    },-.12,.23+pose*.07);
    paint(ctx,shape,294,156,85);
  }
  function star(ctx,x,y,r) {
    const shape=image("star",76,({hull})=>{
      hull(0,0,ring(10,.96,.56),[[.92,-.22],[1,0],[.88,.23],[0,.44]],0xffbf1e);
    },.3,.27,-.16);
    paint(ctx,shape,x,y,r*1.16);
  }
  function sweet(ctx,x,y,r){
    const shape=image("sweet",128,({ball})=>{
      ball(0,0,0,.94,.94,.94,(x,y)=>Math.sin(4*Math.atan2(y,x)-7*(x*x+y*y))>0?0xff425c:0xffefc3,0,114);
    });
    paint(ctx,shape,x,y,r*1.08);
  }
  function monster(ctx,m,chew,blink,near,happy,look) {
    const tilt=Math.round(look*3);
    const toy=image(['frog',blink,near,happy,tilt].join(':'),170,({ball})=>{
      ball(0,.14,0,.795,.691,.67,0x4dcc8a);
      for(const side of [-1,1]){
        ball(side*.36,-.36,.06,.334,.42,.38,0x60d576);
        ball(side*.36,-.36,.36,.255,.286,.204,cream);
        ball(side*.36,-.4,.558,.102,blink ? .025:.143,.072,ink);
        ball(side*.51,.046,.495,.137,.064,.065,0xff8975);
        ball(side*.47,.761,.26,.291,.136,.206,0x31b88c);
      }
      const width=near ? .49:.36;
      ball(0,.226,.61,width,happy ? .069:near ? .36:.211,.142,0x431e4a);
      if(!happy)ball(0,near ? .43:.33,.706,width*.6,.087,.058,0xff6571);
    },.12,tilt*.087);
    ctx.save();ctx.translate(m.x,m.y);ctx.scale(1+chew/58,1-chew/60);
    paint(ctx,toy,0,0,72);ctx.restore();
  }
  function snail(ctx,x,y,step) {
    const tilt=Math.round(step*2);
    const toy=image('snail'+tilt,152,({ball})=>{
      ball(0,.48,0,.799,.212,.32,0xf0cf69);
      ball(.538,.225,.20,.31,.42,.28,0xf9da76);
      for(const side of [-1,1]){
        ball(.56+side*.12,.127,.457,.041,.069,.045,ink);
        ball(.56+side*.16,.225,.414,.065,.04,.041,0xff7867);
      }
      ball(.55,.29,.463,.067,.044,.042,ink);
      ball(-.181,-.092,0,.598,.598,.55,(x,y)=>Math.sin(Math.atan2(y,x)+Math.sqrt(x*x+y*y)*12)>-.68?0xdc5c31:0xffce69);
      for(const s of [-1,1]){
        ball(.55+s*.13,-.212,.16,.038,.19,.04,0xc79f38,s*.2);
        ball(.55+s*.166,-.386,.179,.071,.071,.071,0xf6ab22);
      }
    },.04*tilt,.06*tilt,-.037);
    paint(ctx,toy,x,y-39,58);
  }
  window.CasualToys={bubble,mineral,miner,star,sweet,monster,snail,colors};
})();
