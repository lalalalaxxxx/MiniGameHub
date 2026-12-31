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
    const shape=image('bubble:'+color+':'+pet,144,({ball,hull})=>{
      ball(0,0,0,.93,.93,.93,(x,y,z)=>{
        if(z<.194||y>.685&&z>.36&&z<.45)return 0xccfaff;
        return color===-1?rainbow(x,y):colors[color];
      },0,125);
      ball(-.422,-.597,.594,.196,.064,.046,0xfffced,-.615);
      ball(-.593,-.361,.65,.066,.068,.048,0xfff8da);
      if(pet) {
        ball(0,.06,.8,.54,.49,.29,0xfff0b9);
        for(const s of [-1,1]) {
          ball(s*.32,-.315,.814,.149,.166,.129,0xffc776);
          ball(s*.32,-.332,.907,.086,.096,.058,0xfb9375);
          ball(s*.21,.04,1.07,.083,.124,.06,ink);
          ball(s*.19,.014,1.13,.029,.036,.02,cream);
          ball(s*.34,.17,1.025,.09,.05,.035,0xff8084);
          ball(s*.054,.28,1.065,.073,.017,.031,ink,-s*.37);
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
  function star(ctx,x,y,r) {
    const shape=image("star",96,({hull})=>{
      hull(0,0,ring(10,.96,.56),[[.92,-.22],[1,0,0xe28316],[.954,.158],[.86,.205,0xffee90],[.73,.255],[0,.44]],0xffbf1e);
    },.3,.27,-.16);
    paint(ctx,shape,x,y,r*1.16);
  }
  function sweet(ctx,x,y,r){
    const shape=image("sweet",152,({ball})=>{
      ball(0,0,0,.94,.94,.94,(x,y,z)=>{
        const stripe=Math.sin(4*Math.atan2(y,x)-6.7*(1-z));
        return stripe>.31?0xff365e:stripe>0?0xff8990:stripe<-.86?0xffcb68:0xfff5de;
      },0,124);
      ball(-.402,-.511,.697,.108,.042,.039,0xffffff,-.63);
    });
    paint(ctx,shape,x,y,r*1.08);
  }
  function monster(ctx,m,chew,blink,near,happy,look,reach=near?1:0) {
    const tilt=Math.round(look*3);
    const toy=image(['frog',blink,near,happy,tilt].join(':'),170,({ball})=>{
      ball(0,.14,0,.795,.691,.67,0x4dcc8a);
      ball(0,.427,.416,.54,.377,.218,0xd4ed72);
      for(const side of [-1,1]){
        ball(side*.36,-.36,.06,.334,.42,.38,0x60d576);
        ball(side*.36,-.36,.36,.255,.286,.204,cream);
        const eye=side*.36+tilt*.024;
        if(blink)for(const d of [-1,1])ball(eye+d*.063,-.39,.563,.089,.029,.037,ink,d*.44);
        else{
          ball(eye,-.409,.558,.119,.157,.072,ink);
          ball(eye-.042,-.462,.616,.041,.052,.029,0xffffff);
          ball(eye+.032,-.372,.624,.023,.026,.022,0xacede0);
        }
        ball(side*.071,-.078,.644,.026,.031,.028,0x3e956d);
        ball(side*.51,.046,.495,.137,.064,.065,0xff8975);
        ball(side*.47,.761,.26,.291,.136,.206,0x31b88c);
        for(let i=0;i<3;i++)ball(side*(.338+i*.125),.792,.419,.077,.086,.076,0x82de78);
      }
      const width=near ? .49:.36;
      ball(0,.226,.61,width,happy ? .069:near ? .36:.211,.142,0x431e4a);
      if(!happy){
        ball(0,near ? .43:.33,.706,width*.6,.087,.058,0xff6571);
        for(const d of [-1,1])ball(d*width*.53,near?-.033:.093,.731,.061,.078,.036,cream,d*.16);
      }
    },.12,tilt*.087);
    const paw=image('frog-paw',72,({ball})=>{
      ball(0,.105,0,.455,.654,.418,0x38be89);
      for(let i=-1;i<=1;i++)ball(i*.28,-.383+Math.abs(i)*.143,.147,.197,.342,.224,0x78d963,i*.29);
    });
    ctx.save();ctx.translate(m.x,m.y-5*reach);ctx.scale(1+chew/58,1-chew/60);
    paint(ctx,toy,0,0,72);
    for(const d of [-1,1]){
      ctx.save();ctx.translate(d*(46+6*reach),32-11*reach);
      ctx.rotate(d*(1.98-2.55*reach));
      paint(ctx,paw,0,-7,26);
      ctx.restore();
    }
    ctx.restore();
  }
  function snail(ctx,x,y,step,look=0) {
    const foot=image('snail-foot',76,({ball})=>{
      ball(0,0,0,.88,.514,.57,0xf3c65b);
      ball(0,.23,.191,.698,.187,.335,0xffdd8a);
    });
    const shell=image('snail-shell',156,({ball})=>{
      ball(0,0,0,.95,.95,.878,(x,y,z)=>{
        const a=Math.atan2(y,x),r=Math.sqrt(x*x+y*y);
        const curve=Math.sin(a+13*r);
        if(z<.31)return 0xb44430;
        if(curve<-.782)return 0xffcb69;
        if(curve<-.49)return 0xab422c;
        return 0xe36134;
      },0,54);
      for(let i=0;i<5;i++){
        const t=i*.26-1.3;
        ball(.757*Math.cos(t),.757*Math.sin(t),.544,.045,.054,.037,0xffdb7d);
      }
    });
    const head=image('snail-head',108,({ball})=>{
      ball(0,.05,0,.687,.87,.75,0xffdb71);
      for(const d of [-1,1]){
        ball(.327*d,.07,.635,.147,.084,.059,0xff8662);
        ball(.166*d,-.04,.742,.035,.044,.03,0xca8345);
      }
      ball(0,.21,.723,.139,.119,.063,ink);
      ball(0,.274,.779,.077,.048,.031,0xff9381);
    },.12,.15);
    const eye=image('snail-eye',52,({ball})=>{
      ball(0,0,0,.94,.94,.94,0xffbf3b);
      ball(.066,-.052,.518,.759,.776,.543,cream);
      ball(.242,-.131,1,.38,.485,.226,ink);
      ball(.135,-.32,1.23,.134,.131,.075,0xffffff);
    });
    // The travelling wave bends the foot under a rigid shell. The two
    // stalks flex separately and look up while the platform rises.
    for(let i=0;i<5;i++){
      const wave=step*Math.cos(i*1.47);
      paint(ctx,foot,x-36+16*i+wave*3,y-10-Math.max(0,wave)*4,19);
    }
    ctx.save();ctx.translate(x-11-step*2,y-43-Math.abs(step)*2);ctx.rotate(-.103*step);
    paint(ctx,shell,0,0,37);ctx.restore();
    const hx=x+31+step*3,hy=y-28+step*2-look*6;
    for(const d of [-1,1]){
      const ex=hx+d*10+step*(4+d*1.8)+4-look*4,ey=hy-30-d*step*2-look*3;
      ctx.beginPath();ctx.moveTo(hx+d*5,hy-9);ctx.quadraticCurveTo(hx+d*7+step*2,hy-22,ex,ey);
      ctx.lineWidth=4;ctx.strokeStyle='#e9ac43';ctx.stroke();
      paint(ctx,eye,ex,ey,9);
    }
    paint(ctx,head,hx,hy,27);
  }
  window.CasualToys={bubble,star,sweet,monster,snail,colors};
})();
