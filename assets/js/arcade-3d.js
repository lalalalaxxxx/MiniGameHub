/* Small orthographic renderer for the arcade games. A unit spans half a
 * texture. +Z points at the camera. Depth, lighting and material sampling
 * happen in camera space before the pose is cached for the 2D compositor.
 * This keeps the physics plane and pointer coordinates identical on devices
 * with or without WebGL. */
(() => {
  'use strict';
  const poses = new Map();
  const capacity = 4 * 1024 * 1024; // pixels, shared by all poses on this page
  let area = 0;

  function rotation(pitch, yaw, roll) {
    const u = Math.cos(pitch), v = Math.sin(pitch), a = Math.cos(yaw),
      b = Math.sin(yaw), c = Math.cos(roll), d = Math.sin(roll);
    return [
      c*a, c*b*v-d*u, c*b*u+d*v,
      d*a, d*b*v+c*u, d*b*u-c*v,
      -b, a*v, a*u
    ];
  }
  function transform(m, x, y, z) {
    return [x*m[0]+y*m[1]+z*m[2], x*m[3]+y*m[4]+z*m[5], x*m[6]+y*m[7]+z*m[8]];
  }
  function image(key, size, model, pitch=0, yaw=0, roll=0) {
    const cached = poses.get(key);
    if (cached) return cached;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const g=canvas.getContext('2d'), target=g.createImageData(size,size), data=target.data;
    const depth=new Float32Array(size*size).fill(-Infinity);
    const m=rotation(pitch,yaw,roll), h=size/2;
    function pixel(i,z,nx,ny,nz,rgb,shine) {
      if (depth[i] >= z) return;
      depth[i]=z;
      const light=Math.max(0,-.44*nx-.65*ny+.62*nz);
      const half=Math.max(0,-.24*nx-.36*ny+.9*nz);
      const gleam=half**24*shine, rim=1-Math.max(0,nz);
      const diffuse=.67+.43*light+.10*rim;
      const shineWhite=gleam+rim*rim*32;
      const j=i*4;
      data[j]=(rgb>>16)*diffuse+shineWhite+8;
      data[j+1]=(rgb>>8&255)*diffuse+shineWhite;
      data[j+2]=(rgb&255)*(diffuse+.04)+shineWhite+10*rim;
      data[j+3]=255;
    }

    // Intersect orthographic rays with a transformed ellipsoid in unit
    // sphere coordinates. Use inverse-transpose for nonuniform normals.
    function ball(x,y,z,rx,ry,rz,color,tilt=0,shine=38) {
      const [cx,cy,cz]=transform(m,x,y,z);
      const c=Math.cos(tilt), s=Math.sin(tilt);
      const ax=(m[0]*c+m[1]*s)/rx, ay=(m[3]*c+m[4]*s)/rx, az=(m[6]*c+m[7]*s)/rx;
      const bx=(m[1]*c-m[0]*s)/ry, by=(m[4]*c-m[3]*s)/ry, bz=(m[7]*c-m[6]*s)/ry;
      const dx=m[2]/rz,dy=m[5]/rz,dz=m[8]/rz;
      const radius=Math.max(rx,ry,rz), A=az*az+bz*bz+dz*dz;
      const top=Math.max(0,Math.floor((1+cy-radius)*h)),bottom=Math.min(size,(1+cy+radius)*h);
      const left=Math.max(0,Math.floor((1+cx-radius)*h)),right=Math.min(size,(1+cx+radius)*h);
      for(let py=top;py<bottom;py++) {
        const Y=(py+.5)/h-1-cy;
        for(let px=left;px<right;px++) {
          const X=(px+.5)/h-1-cx;
          const u=X*ax+Y*ay,v=X*bx+Y*by,w=X*dx+Y*dy;
          const B=az*u+bz*v+dz*w,D=B*B-A*(u*u+v*v+w*w-1);
          if(D<0)continue;
          const Z=(Math.sqrt(D)-B)/A,index=py*size+px;
          if(depth[index]>=cz+Z)continue;
          const lx=u+az*Z,ly=v+bz*Z,lz=w+dz*Z;
          const nx=lx*ax+ly*bx+lz*dx,ny=lx*ay+ly*by+lz*dy,nz=lx*az+ly*bz+lz*dz;
          const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz);
          const rgb=typeof color==='function'?color(lx,ly,lz):color;
          pixel(index,cz+Z,nx*inv,ny*inv,nz*inv,rgb,shine);
        }
      }
    }

    function triangle(a,b,c,rgb) {
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],
        ex=c[0]-a[0],ey=c[1]-a[1],ez=c[2]-a[2];
      const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex;
      if(Math.abs(nz)<1e-8)return;
      const inv=Math.sign(nz)/Math.hypot(nx,ny,nz);
      const top=Math.max(0,Math.floor((1+Math.min(a[1],b[1],c[1]))*h));
      const bottom=Math.min(size,(1+Math.max(a[1],b[1],c[1]))*h);
      const left=Math.max(0,Math.floor((1+Math.min(a[0],b[0],c[0]))*h));
      const right=Math.min(size,(1+Math.max(a[0],b[0],c[0]))*h);
      for(let y=top;y<bottom;y++)for(let x=left;x<right;x++) {
        const X=(x+.5)/h-1-a[0],Y=(y+.5)/h-1-a[1];
        const u=(X*ey-Y*ex)/nz,v=(Y*dx-X*dy)/nz;
        if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)pixel(y*size+x,a[2]+u*dz+v*ez,nx*inv,ny*inv,nz*inv,rgb,52);
      }
    }
    // Sweep a closed perimeter through [scale,depth] rings. Faces can
    // taper to a single vertex for gems, or form bevels on toys.
    function hull(x,y,outline,rings,color) {
      let back=null;
      for(let row=0;row<rings.length;row++) {
        const [scale,z,tint=color]=rings[row];
        const front=outline.map(([u,v])=>transform(m,x+u*scale,y+v*scale,z));
        if(back) for(let i=0;i<front.length;i++) {
          const j=(i+1)%front.length;
          triangle(back[i],back[j],front[i],tint);
          triangle(front[i],back[j],front[j],tint);
        }
        if((row===0||row===rings.length-1)&&scale>0) {
          const center=transform(m,x,y,z);
          for(let i=0;i<front.length;i++)triangle(center,front[i],front[(i+1)%front.length],tint);
        }
        back=front;
      }
    }
    model({ball,hull,pixel,size});
    g.putImageData(target,0,0);
    while (area+size*size>capacity && poses.size) {
      const oldest=poses.keys().next().value;
      area-=poses.get(oldest).width**2;
      poses.delete(oldest);
    }
    poses.set(key,canvas);
    area+=size*size;
    return canvas;
  }

  function outline(w,h,r) {
    const vertices=[];
    for(let i=0;i<4;i++)for(let j=0;j<=4;j++) {
      const a=(i+j/4)*Math.PI*.5;
      vertices.push([(i===0||i===3?w-r:r-w)+Math.cos(a)*r,
        (i<2?h-r:r-h)+Math.sin(a)*r]);
    }
    return vertices;
  }
  function block(rgb,aspect=1,pitch=.39,yaw=-.12) {
    return image('block:'+rgb+':'+aspect+':'+pitch+':'+yaw,128,({hull})=>{
      const shape=outline(.90,.87/aspect,.18);
      hull(0,0,shape,[[.9,-.28],[1,-.19],[1,.15],[.92,.24],[.82,.25]],rgb);
    },pitch,yaw);
  }

  function paint(ctx,canvas,x,y,r) {
    ctx.drawImage(canvas,x-r,y-r,r*2,r*2);
  }
  window.Arcade3D={image,paint,block,outline,cacheSize:()=>poses.size};
})();

// Shared sculptures. Classic play, eight-stage challenges and gallery
// illustrations all call these factories with their own camera poses.
(() => {
  'use strict';
  function animal(k,turn=0,tilt=0) {
    const fur=[0xffc432,0x9ad94e,0xf28fa2,0xffd19b,0xffe6e8,0xfc8147,0xb77c51,0xf2f4fd,0xffbd34][k];
    const dark=0x35263d;
    return Arcade3D.image("pet:"+k+":"+turn+":"+tilt,k<4?120:184,({ball,hull})=>{
      const panda=k===7,bunny=k===4,bear=k===6,fox=k===5,cat=k===3;
      if(k===8)for(let i=0;i<10;i++){
        const a=i*Math.PI/5;
        ball(.66*Math.cos(a),.66*Math.sin(a),0,.29,.29,.32,0xe77332);
      }
      const body=k===8 ? .74:.84;
      ball(0,.04,0,body,body*.985,body,fur);
      const eyeY=k===1?-.46:.02;
      for(const s of [-1,1]){
        if(cat||fox) {
          hull(s*.45,-.53,[[-.27,.2],[s*.17,-.39],[.26,.21]],[[1,-.1],[.9,.25],[.55,.4,0xf79087]],fur);
        }else if(k===1){
          ball(.35*s,-.5,.45,.29,.345,.22,fur);
          ball(.35*s,-.5,.6,.217,.245,.17,0xfffdeb);
        }else if(bunny) {
          ball(.58*s,-.36,.51,.228,.51,.19,0xffefdc,s*.48);
          ball(.61*s,-.36,.61,.14,.38,.12,0xffb1b2,s*.48);
        }else if(k===0) {
          ball(.72*s,.25,.28,.17,.28,.145,0xffb31e,s*.46);
          ball(.069*s,-.738,.19,.08,.185,.07,0xff931e,s*.4);
        }else if(k!==8) {
          const ear=panda?dark:fur;
          ball(.55*s,-.59,.15,.26,.275,.235,ear);
          if(!panda)ball(.55*s,-.62,.28,.167,.165,.166,bear?0xfba976:0xe25584);
        }
        if(fox||cat)ball(.28*s,.25,.63,.38,.27,.18,0xfff3d5,-s*.4);
        if(panda)ball(.32*s,.01,.68,.19,.232,.13,dark,s*.31);
        if(panda)ball(.3*s,eyeY,.8,.089,.117,.041,0xfffee8);
        ball(.30*s,eyeY,k===1 ? .765:panda ? .835:.787,.069,.091,.057,dark);
        ball(.30*s-.018,eyeY-.027,k===1 ? .817:panda ? .89:.842,.026,.03,.024,0xffffff);
        if(!panda)ball(s*.431,.195,.715,.118,.065,.054,0xff7775);
      }
      if(k===2) {
        ball(0,.225,.811,.235,.17,.086,0xff5472);
        for(const s of [-1,1])ball(s*.09,.225,.893,.038,.054,.018,0x853148);
      }else if(k===0) {
        ball(0,.162,.83,.15,.09,.11,0xf56b16);
      }else if(k===1) {
        ball(0,.15,.829,.229,.11,.04,dark);
        ball(0,.206,.869,.132,.061,.041,0xff6782);
      }else{
        ball(0,.23,.77,.246,.18,.088,0xffedce);
        ball(0,.166,.866,.097,.073,.045,dark);
        for(const s of [-1,1])ball(.05*s,.277,.859,.066,.017,.021,dark,-s*.34);
      }
    },tilt*.13,turn*.12);
  }

  function songbird(color) {
    const plumage=[0xf04d43,0xffc12c,0x32aff0,0x88d43e,0xb971ee,0xff80b8,0xfff4d7,0xff8420][color];
    const crest=[0xc92438,0xf58620,0x1362be,0x258858,0x8e31b0,0xe44b82,0x90bed4,0xf74e28][color];
    return Arcade3D.image('songbird:'+color,176,({ball,hull})=>{
      const w=color===1 ? .69:.78, h=color===2 ? .66:.76;
      ball(0,.095,0,w,h,.72,plumage,0,32);
      ball(0,.42,.37,.48,.36,.28,0xffecd5);
      for (const d of [-1,1]) {
        ball(d*.73,.27,.1,.18,.38,.21,crest,-d*.4);
        ball(d*.28,.8,.16,.2,.1,.22,0xf68d28);
        if(color===4||color===3)ball(d*.4,-.59,0,.16,.35,.19,crest,d*.55);
        if(color===4)ball(d*.29,-.065,.58,.37,.4,.18,0x8955bd);
        ball(d*.28,-.06,.64,.245,.281,.18,0xfff9ed);
        ball(d*.26+.018,-.042,.78,.121,.161,.118,0x112038,0,22);
        ball(d*.26-.015,-.107,.881,.043,.049,.031,0xffffff);
        ball(d*.48,.219,.55,.111,.059,.045,0xfe846a);
      }
      if(color!==3&&color!==4)for(let i=0;i<1+color%3;i++)
        ball(i*.18-.1,-.678,i*.05,.119,.305-i*.042,.12,crest,i*.54-.47);
      hull(0,.23,[[-.18,-.07],[0,-.138],[.18,-.07],[0,.177]],[[.93,.64],[1,.74],[0,.989]],0xff9f23);
    },.008,(color%2 ? .09:-.065),color===2 ? .055:0);
  }

  function bonbon(color){
    return Arcade3D.image('bonbon:'+color,196,({ball,hull})=>{
      const rgb=[0xff3865,0xffbc25,0x22b9f3,0x65d644,0xb062ff][color];
      let shape;
      if(color===0){
        shape=Array.from({length:56},(_,i)=>{
          const a=i*Math.PI/28;
          return [.88*Math.sin(a)**3,.06-(13*Math.cos(a)-5*Math.cos(a*2)-2*Math.cos(a*3)-Math.cos(a*4))*.05];
        });
      }else if(color===1){
        for(const d of [-1,1])for(const q of [-1,0,1])
          ball(d*.729,q*.177,0,.253,.117,.182,q===0?0xf88f1e:0xffc43a,d*q*.47);
        ball(0,0,0,.671,.598,.58,(x,y)=>Math.sin(11*x+5*y)>.8?0xffe47b:rgb,0,66);
      }else if(color===2){
        shape=Array.from({length:40},(_,i)=>{
          const a=i*Math.PI/20;
          return [.727*Math.sin(a)*(1-.33*Math.cos(a)),-.82*Math.cos(a)-.09*Math.cos(2*a)];
        });
      }else if(color===3){
        shape=Arcade3D.outline(.728,.722,.273);
      }else{
        shape=Array.from({length:10},(_,i)=>{
          const a=i*Math.PI/5,r=i%2 ? .55:.985;
          return [Math.sin(a)*r,-Math.cos(a)*r];
        });
      }
      if(shape)hull(0,0,shape,[[.91,-.25],[1,-.09],[1,.04],[.933,.19],[.8,.297],[.46,.39],[0,.43]],rgb);
    },.065,-.077);
  }

  function berry(kind){
    return Arcade3D.image("berry"+kind,128,({ball})=>{
      const tint=[0xf14556,0xff8435,0xae59d4,0xffcb22][kind];
      for(const side of [-1,1]) {
        ball(side*.185,.08,0,.51,.61,.59,tint,side*.14);
        ball(side*.17,-.58,.3,.13,.28,.095,0x3f973e,.93*side);
      }
      ball(0,-.5,.14,.045,.26,.04,0x77432d,.06);
    });
  }

  function segment(i,color,direction=0){
    return Arcade3D.image("snake"+color+":"+(!i?direction:"body"),112,({ball})=>{
      ball(0,0,0,.9,.84,.76,color);
      if(i) {
        ball(-.09,-.27,.675,.14,.115,.055,0xf2f7aa);
        ball(.09,.18,.735,.08,.075,.04,0xf2f7aa);
      } else {
        for(const sign of [-1,1]) {
          ball(.15,sign*.4,.51,.29,.25,.27,0xfffdee);
          ball(.22,sign*.4,.75,.135,.132,.07,0x282043,0,80);
          ball(-.16,sign*.59,.49,.12,.09,.058,0xff8e83);
        }
        ball(.59,0,.48,.115,.15,.085,0x502340);
      }
    },0,0,direction);
  }

  function drone(rank,lean=0){
    return Arcade3D.image('drone'+rank+':'+lean,rank===2?228:124,({ball,hull})=>{
      const armor=[0xf7746d,0xc994ff,0xf69c34][rank];
      for(const side of [-1,1]){
        ball(side*.66,-.06,0,.27,.46,.27,armor,side*.38);
        ball(side*.7,-.13,.21,.11,.24,.09,0xffeea0,side*.38);
        if(rank>0)hull(side*.48,-.46,[[0,-.38],[.16,.11],[-.16,.11]],[[1,-.02],[.6,.24]],0xffc858);
      }
      ball(0,0,0,.71,.69,.59,armor);
      ball(0,.11,.36,.58,.41,.36,0x202048,0,96);
      for(const side of [-1,1])ball(side*.2,.1,.7,.055,.13,.04,0x98fff1,-side*.24);
      ball(0,-.45,.42,.14,.13,.15,0xffeb65);
    },-.16,lean*.105,lean*.06);
  }

  function pilot(bank=0){
    return Arcade3D.image('pilot'+bank,196,({ball,hull})=>{
      for(const side of [-1,1]) {
        const wing=[[-.34,-.36],[.4,.18],[.4,.36],[-.34,.20]].map(([x,y])=>[side*x,y]);
        hull(side*.49,.065,wing,[[.92,-.17],[1,-.025],[.8,.07]],0x5bd3ef);
        ball(side*.55,.23,.08,.14,.32,.16,0xeefaff);
        ball(side*.55,.27,.18,.09,.17,.09,0xff7457);
        ball(side*.55,.51,0,.1,.12,.1,0x2c4078);
      }
      ball(0,.03,0,.35,.83,.35,0xff7857);
      ball(0,.18,.065,.36,.49,.38,0xffeddd);
      ball(0,-.14,.25,.28,.4,.28,0x224080,0,124);
      for(const side of [-1,1])ball(side*.106,-.11,.52,.032,.075,.035,0x99f6ff);
      ball(0,.46,.32,.11,.11,.1,0xffba3d);
    },-.11,.094*bank,.025*bank);
  }

  const rinds={melon:0x77cd42,orange:0xff9322,peach:0xff8487,plum:0x9e5dda,kiwi:0xb58042,bomb:0x232335};
  function skin(kind,x,y,z){
    if(kind==='melon')return Math.sin(Math.atan2(x,z)*12+.42*Math.sin(12*y))<-.14?0x138455:0x84d649;
    if(kind==='peach'&&Math.abs(x)<.04)return 0xe7566b;
    if(kind==='orange'&&Math.sin(39*y)*Math.sin(44*x)>.85)return 0xe98118;
    return rinds[kind];
  }
  function flesh(kind,x,y){
    const d=x*x+y*y,a=Math.atan2(y,x);
    if(d>.86)return 0xfff2b4;
    if(kind==='melon')return Math.cos(a*11)>.8&&Math.abs(d-.38)<.07?0x44223e:0xfa3850;
    if(kind==='kiwi')return d<.11?0xf4f7bb:Math.cos(a*18)>.76&&Math.abs(d-.25)<.054?0x332333:0x9ada39;
    if(kind==='orange')return d<.02||Math.cos(a*9)>.965?0xffefd5:0xffac13;
    return d<.12?0x984835:kind==='peach'?0xffc791:0xff729f;
  }
  function fruit(f,half=false,still=false,size=f.r>55?222:126){
    const kind=f.kind,side=half?f.side:0;
    const step=half ? Math.min(8,Math.max(0,Math.floor((1.1-f.life)*12))) :
      still||kind==='bomb'?0:Math.round(Math.sin(f.angle)*7);
    return Arcade3D.image([kind,side,step,size].join(':'),size,({ball,pixel})=>{
      if(!half) {
        ball(0,0,0,.76,.76,.76,(x,y,z)=>skin(kind,x,y,z),0,66);
        if(kind==='bomb'){
          ball(0,-.77,0,.06,.18,.06,0xd99333);
          ball(0,-.9,0,.1,.1,.1,0xffba32);
          for(const s of [-1,1])ball(0,0,.75,.075,.4,.07,0xffbc45,s*.78);
        } else {
          ball(0,-.71,.06,.045,.2,.04,0x875023,.1);
          ball(.14,-.79,.08,.21,.085,.08,0x47ac48,-.49);
        }
        return;
      }
      // Clip a sphere against the actual cutting plane and expose the
      // rotating face. Seeds and segments live in the plane's local UVs.
      const tilt=.1+step*.16, sn=Math.sin(tilt), cs=Math.cos(tilt);
      for(let py=0;py<size;py++)for(let px=0;px<size;px++){
        const x=(px+.5-size/2)/(.38*size), y=(py+.5-size/2)/(.38*size);
        const d=1-x*x-y*y;
        if(d<0)continue;
        const z=Math.sqrt(d),cap=side*y*cs/sn;
        if(cap < -z)continue;
        if(cap<z)pixel(py*size+px,cap,0,-side*cs,sn,flesh(kind,x,y/sn),10);
        else pixel(py*size+px,z,x,y,z,skin(kind,x,y,z),34);
      }
    },0,step*.10);
  }
  window.ArcadeModels={animal,songbird,bonbon,berry,segment,drone,pilot,fruit};
})();
