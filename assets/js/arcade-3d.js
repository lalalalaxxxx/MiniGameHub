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
  // Rasterize only on cache misses. Dynamic poses use a smaller sample
  // multiplier than the reusable faces and gallery illustrations.
  function image(key, output, model, pitch=0, yaw=0, roll=0, samples=1.5) {
    const cached = poses.get(key);
    if (cached) {
      if(area>capacity*.8){poses.delete(key);poses.set(key,cached);}
      return cached;
    }
    const size=Math.ceil(output*(output>=300?2:samples));
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=output;
    const g=canvas.getContext('2d'), target=g.createImageData(size,size), data=target.data;
    const depth=new Float32Array(size*size).fill(-Infinity);
    const m=rotation(pitch,yaw,roll), h=size/2;
    function pixel(i,z,nx,ny,nz,rgb,shine) {
      if (depth[i] >= z) return;
      depth[i]=z;
      // Warm top-left key, cool floor bounce and a rear softbox.
      // Two specular lobes keep the small toys readable at phone scale.
      const light=Math.max(0,-.44*nx-.65*ny+.62*nz);
      const half=Math.max(0,-.26*nx-.38*ny+.887*nz);
      const h2=half*half,h4=h2*h2,h8=h4*h4,h16=h8*h8;
      const gloss=(h16*.39+h16*h16*h16*.73)*shine;
      const rim=1-Math.min(1,Math.max(0,nz));
      const back=Math.max(0,.89*nx-.44*ny-.30*nz);
      const edge=back*back*45+rim*rim*30, bounce=Math.max(0,ny-.3);
      const diffuse=.602+.463*light-.066*ny+.1*nz;
      const j=i*4;
      data[j]=(rgb>>16)*diffuse+gloss+edge*.775+6;
      data[j+1]=(rgb>>8&255)*diffuse+gloss+edge*.92+6*bounce;
      data[j+2]=(rgb&255)*(diffuse+.034)+gloss+edge+14*bounce;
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
    // Feather the contact between adjoining parts (muzzle, eyelids,
    // panels). Ignore steep outlines and silhouettes facing the backdrop.
    const offset=Math.max(1,Math.round(.009*size)),row=offset*size;
    for(let y=offset;y<size-offset;y++)for(let x=offset;x<size-offset;x++){
      const i=y*size+x,z=depth[i]+.045;
      if(z===-Infinity)continue;
      const occlusion=(depth[i-offset]>z)+(depth[i+offset]>z)+(depth[i-row]>z)+(depth[i+row]>z);
      if(!occlusion)continue;
      const j=i*4,ao=1-.077*occlusion;
      data[j]*=ao;data[j+1]*=ao;data[j+2]*=ao;
    }
    if(size===output)g.putImageData(target,0,0);
    else{
      const source=document.createElement('canvas');
      source.width=source.height=size;
      source.getContext('2d').putImageData(target,0,0);
      g.imageSmoothingQuality='high';
      g.drawImage(source,0,0,output,output);
      source.width=source.height=0;
    }
    while (area+output*output>capacity && poses.size) {
      const oldest=poses.keys().next().value;
      area-=poses.get(oldest).width**2;
      poses.delete(oldest);
    }
    poses.set(key,canvas);
    area+=output*output;
    return canvas;
  }

  function outline(w,h,r) {
    const vertices=[];
    for(let i=0;i<4;i++)for(let j=0;j<=8;j++) {
      const a=(i+j/8)*Math.PI*.5;
      vertices.push([(i===0||i===3?w-r:r-w)+Math.cos(a)*r,
        (i<2?h-r:r-h)+Math.sin(a)*r]);
    }
    return vertices;
  }
  function block(rgb,aspect=1,pitch=.39,yaw=-.12) {
    return image('block:'+rgb+':'+aspect+':'+pitch+':'+yaw,128,({hull})=>{
      const shape=outline(.90,.87/aspect,.18);
      const tint=((rgb&0xfefefe)>>>1)+0x7f7f7f;
      const base=rgb-((rgb&0xfcfcfc)>>>2);
      hull(0,0,shape,[[.9,-.28],[.97,-.24,base],[1,-.16,base],[1,.116],
        [.989,.17],[.956,.21],[.925,.232,tint],[.888,.245],[.83,.251],[.59,.264],[0,.272]],rgb);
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
  // The same family of animal heads appears on the link tiles. Each
  // species has a distinct silhouette, markings and ear attachment.
  function animal(k,turn=0,tilt=0,smile=false) {
    const fur=[0xffc432,0x96db50,0xff91ad,0xffbd72,0xffeef7,0xfa7645,0xb58055,0xf3f6ff,0xffbb38,
      0xe5aa69,0x4a719b,0xadbfdf,0xa590bc][k];
    const dark=0x28223d,cream=0xfff3d5;
    return Arcade3D.image(['pet',k,turn,tilt,+smile].join(':'),k<4?146:182,({ball,hull})=>{
      const chick=k===0,frog=k===1,pig=k===2,cat=k===3,bunny=k===4,fox=k===5,
        bear=k===6,panda=k===7,lion=k===8,dog=k===9,penguin=k===10,koala=k===11,raccoon=k===12;
      if(lion)for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        ball(.69*Math.cos(a),.69*Math.sin(a),0,.29,.272,.33,i%2?0xe37329:0xf48429);
      }
      const body=lion ? .74:.838, action=smile?.08:0;
      ball(0,.032,0,body,body*.966,body,fur,0,23);
      if(cat)for(const s of [-1,0,1])ball(.16*s,-.484,.617,.054,.147,.067,0xd47832,s*.3);
      if(penguin)ball(0,.252,.604,.586,.45,.243,cream);
      if(dog)ball(-.313,-.071,.656,.262,.337,.168,0xb76137,.28);
      for(const s of [-1,1]){
        if(cat||fox||raccoon){
          const tip=s*.166;
          hull(s*.451,-.55,[[-.265,.2],[tip,-.378+action],[.265,.2]],
            [[.94,-.102],[1,.18],[.95,.29],[.77,.364],[.591,.41,0xf78882]],raccoon?dark:fur);
          if(fox)ball(s*.567,-.806,.264,.058,.096,.044,dark,s*.35);
        }else if(frog){
          ball(.348*s,-.49,.45,.303,.344,.245,fur);
          ball(.348*s,-.5,.607,.217,.245,.174,cream);
        }else if(bunny) {
          ball(.54*s,-.404,.475,.22,.52,.219,0xffefdc,s*(.36+action*2));
          ball(.568*s,-.46,.6,.121,.37,.127,0xff9fae,s*(.36+action*2));
        }else if(chick) {
          for(let i=0;i<3;i++)ball((.696+i*.038)*s,.234-i*.071-action,.255,.14,.238,.145,0xffab1a,s*(.57+action*3));
          ball(.076*s,-.762,.19,.08,.19,.07,0xff931e,s*.5);
        }else if(dog){
          ball(s*.683,-.184-action,.23,.232,.474,.264,0x9d5636,s*(.24+action*3));
          ball(s*.741,-.105-action,.41,.133,.278,.109,0xba7244,s*.24);
        }else if(!lion&&!penguin) {
          const ear=panda?dark:fur,r=koala?.32:.26;
          ball(.579*s,-.55-action,.15,r,r+.01,.235,ear);
          ball(.579*s,-.574-action,.277,r*.65,r*.655,.166,koala?cream:panda?0x55445f:bear?0xffb78d:0xe25584);
        }
        if(fox||cat||raccoon)ball(.31*s,.263,.604,.36,.241,.193,cream,-s*.5);
        if(panda||raccoon)ball(.323*s,.003,.666,raccoon?.31:.206,raccoon?.178:.251,.156,raccoon?0x473554:dark,s*(panda?.34:-.245));
        if(penguin)ball(.237*s,-.046,.688,.276,.29,.164,cream);
        if(panda||raccoon)ball(.308*s,0,.815,.104,.132,.046,cream);
        const x=s*(frog?.347:.304),y=frog?-.495:-.003,z=frog?.775:panda||raccoon?.86:penguin?.848:dog&&s<0?.823:lion?.691:.789;
        if(smile){
          for(const d of [-1,1])ball(x+d*.043,y,z,.066,.028,.034,dark,d*.64,6);
        }else{
          ball(x,y,z,.081,.111,.065,dark,0,13);
          ball(x-.021,y-.041,z+.06,.03,.034,.02,0xffffff);
          ball(x+.027,y+.039,z+.058,.013,.015,.009,0xb0e6ff);
        }
        ball(s*(frog?.445:.415),.18,lion?.58:penguin?.776:cat||fox||raccoon?.79:.727,.113,.058,.054,0xff837f);
        if(cat)for(const d of [-1,1])ball(s*.61,.25+d*.065,.725,.149,.018,.021,0x844532,s*d*.18);
      }
      if(pig) {
        ball(0,.225,.814,.246,.172,.103,0xff5472);
        for(const s of [-1,1])ball(s*.088,.224,.91,.038,.058,.018,0x853148);
      }else if(chick||penguin) {
        ball(0,.205+action,.838,.127,.071,.089,0xdd6223);
        ball(0,.153,.858,.163,.078,.12,0xff9c11);
      }else if(frog) {
        ball(0,.15,.829,.232,.103+action,.04,dark);
        ball(0,.202+action,.864,.132,.06,.04,0xff6782);
        for(const s of [-1,1])ball(s*.056,-.055,.849,.018,.022,.013,0x507848);
      }else{
        const base=lion?.704:.786;
        for(const s of [-1,1])ball(s*.088,.243,base,.176,.145,.097,cream);
        if(smile||dog){
          ball(0,.345,base+.06,.08,.088,.042,0xeb5470);
          ball(0,.337,base+.1,.008,.043,.008,0xa3425b);
        }
        ball(0,.154,base+.106,koala?.128:.094,koala?.16:.067,.071,bunny?0xd85d74:dark);
        if(!koala)for(const s of [-1,1])ball(.054*s,.26,base+.096,.063,.017,.019,dark,-s*.36);
      }
    },tilt*.091,turn*.112,0,turn||tilt||smile?1.25:1.55);
  }

  function songbird(color,lift=false) {
    const plumage=[0xf04d43,0xffc12c,0x32aff0,0x88d43e,0xb971ee,0xff80b8,0xfff4d7,0xff8420][color];
    const crest=[0xc92438,0xf58620,0x1362be,0x258858,0x8e31b0,0xe44b82,0x90bed4,0xf74e28][color];
    return Arcade3D.image('songbird:'+color+':'+(+lift),176,({ball,hull})=>{
      const w=color===1 ? .69:.78, h=color===2 ? .66:.76;
      ball(0,.095,0,w,h,.72,plumage,0,32);
      ball(0,.42,.37,.48,.36,.28,0xffecd5);
      for (const d of [-1,1]) {
        // Folded primaries separate and rotate at the shoulder when held.
        for(let i=0;i<3;i++){
          const a=lift?1.71+i*.36:.13+i*.29;
          const x=.667+Math.sin(a)*.106,y=.096+Math.cos(a)*.238-i*.021;
          ball(d*x,y,.177+i*.086,.133,.236,.158,i===2?plumage:crest,-d*a);
          if(!lift)ball(d*(.232+i*.063),.815-Math.abs(i-1)*.022,.266,.073,.09,.149,0xf68d28);
        }
        if(lift)ball(d*.341,.749,.196,.177,.073,.148,0xf68d28,d*.52);
        if(color===4||color===3)ball(d*.4,-.59,0,.16,.35,.19,crest,d*.55);
        if(color===4)ball(d*.29,-.065,.58,.37,.4,.18,0x8955bd);
        ball(d*.28,-.06,.64,.245,.281,.18,0xfff9ed);
        ball(d*.26+.018,lift?-.002:-.042,.78,.121,.161,.118,0x112038,0,22);
        ball(d*.26-.015,lift?-.069:-.107,.881,.043,.049,.031,0xffffff);
        ball(d*.26+.048,lift?.044:.012,.89,.018,.018,.017,0xc5f5ff);
        ball(d*.192,.55,.603,.064,.028,.025,0xffd0a2,-d*.47);
        ball(d*.48,.219,.55,.111,.059,.045,0xfe846a);
      }
      if(color!==3&&color!==4)for(let i=0;i<1+color%3;i++)
        ball(i*.18-.1,-.678,i*.05,.119,.305-i*.042,.12,crest,i*.54-.47);
      ball(0,lift?.314:.269,.728,.145,.087,.144,0xe85f1b);
      if(lift)ball(0,.249,.741,.124,.067,.088,0x471431);
      hull(0,.197,[[-.19,-.005],[0,-.115],[.19,-.005],[0,.097]],[[.93,.64],[1,.763],[.56,.898],[0,.993]],0xffad21);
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
      if(shape){
        const glaze=[0xff8298,0xffefab,0x8deeff,0xdbff87,0xe2aaff][color];
        hull(0,0,shape,[[.88,-.25],[.968,-.16],[1,-.064],[.996,.061],[.967,.134],
          [.919,.197],[.88,.223,glaze],[.793,.285],[.615,.355],[.406,.395],[.2,.417],[0,.424]],rgb);
        const [x,y]=color===4?[-.104,-.522]:color===2?[-.382,-.238]:[-.427,-.396];
        ball(x,y,.343,.125,.042,.028,0xfff1ed,-.56);
        ball(x+.158,y-.074,.379,.038,.03,.028,0xfff8f0);
      }
    },.065,-.077);
  }

  function berry(kind){
    return Arcade3D.image("berry"+kind,128,({ball})=>{
      const tint=[0xf14556,0xff8435,0xae59d4,0xffcb22][kind];
      for(const side of [-1,1]) {
        ball(side*.185,.08,0,.51,.61,.59,tint,side*.14);
        ball(side*.17,-.58,.3,.13,.28,.095,0x3f973e,.93*side);
      }
      ball(0,-.611,.14,.052,.27,.05,0x77432d,.14);
      for(const s of [-1,1]){
        ball(s*.192,-.6,.386,.013,.198,.012,0xc0eb70,.933*s);
        if(kind===0)for(let i=0;i<3;i++)ball(s*(.25+i*.102),.116+i*.033,.585-i*.031,.025,.041,.024,0xffde71,s*.19);
      }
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
        for(const s of [-1,1]){
          ball(.55,s*.22,.551,.044,.033,.033,0x31514b);
          ball(.186,s*.4-.04,.813,.044,.036,.03,0xffffff);
        }
        ball(.628,0,.506,.083,.144,.058,0x502340);
        ball(.67,0,.557,.044,.102,.029,0xff6a87);
      }
    },0,0,direction);
  }

  function drone(rank,lean=0){
    return Arcade3D.image('drone'+rank+':'+lean,rank===2?228:124,({ball,hull})=>{
      const armor=[0xf7746d,0xc994ff,0xf69c34][rank];
      for(const side of [-1,1]){
        ball(side*.66,-.06,0,.27,.46,.27,armor,side*.38);
        ball(side*.697,-.13,.208,.136,.334,.113,0x3d4376,side*.38);
        for(let i=0;i<3;i++){
          ball(side*(.627+.062*i),.028-.134*i,.313,.101,.043,.034,i===2?0xfffaaf:0x77f0e4,side*.38);
        }
        if(rank===2)ball(side*.57,.385,.16,.209,.197,.182,0xffdb48);
        if(rank>0)hull(side*.48,-.46,[[0,-.38],[.16,.11],[-.16,.11]],[[1,-.02],[.6,.24]],0xffc858);
      }
      ball(0,0,0,.71,.69,.59,armor);
      ball(0,.11,.36,.58,.41,.36,0x202048,0,96);
      for(const side of [-1,1])ball(side*.2,.1,.7,.055,.13,.04,0x98fff1,-side*.24);
      ball(0,-.45,.42,.177,.164,.138,0x474071);
      ball(0,-.46,.499,.116,.114,.113,0xffdb48);
      ball(-.027,-.49,.595,.044,.04,.026,0xfffaaf);
      for(const s of [-1,1])ball(s*.315,-.29,.512,.113,.034,.029,0xffeca2,s*.281);
    },-.16,lean*.105,lean*.06);
  }

  function pilot(bank=0){
    return Arcade3D.image('pilot'+bank,196,({ball,hull})=>{
      for(const side of [-1,1]) {
        const wing=[[-.34,-.36],[.4,.18],[.4,.36],[-.34,.20]].map(([x,y])=>[side*x,y]);
        hull(side*.49,.065,wing,[[.92,-.17],[1,-.025,0x205394],[.932,.052],[.87,.077,0xdaffff],[.69,.098]],0x5bd3ef);
        ball(side*.791,.274,.087,.044,.099,.045,0xff7257);
        ball(side*.54,.485,.048,.122,.162,.147,0x2c4078);
        for(let i=0;i<3;i++)ball(side*.538,.429+i*.061,.159,.108,.019,.033,i===2?0x75ecff:0x4177a5);
        ball(side*.55,.23,.08,.14,.32,.16,0xeefaff);
        ball(side*.55,.27,.18,.09,.17,.09,0xff7457);
        ball(side*.55,.51,0,.1,.12,.1,0x2c4078);
      }
      ball(0,.03,0,.35,.83,.35,0xff7857);
      ball(0,.18,.065,.36,.49,.38,0xffeddd);
      ball(0,-.142,.248,.305,.433,.269,0x67dff6);
      ball(0,-.14,.278,.28,.392,.28,0x224080,0,97);
      ball(-.13,-.263,.495,.051,.094,.023,0xb6faff,.462);
      for(const side of [-1,1])ball(side*.106,-.11,.52,.032,.075,.035,0x99f6ff);
      ball(0,.46,.32,.11,.11,.1,0xffba3d);
    },-.11,.094*bank,.025*bank);
  }

  const rinds={melon:0x77cd42,orange:0xff9322,peach:0xff8487,plum:0x9e5dda,kiwi:0xb58042,bomb:0x232335};
  function skin(kind,x,y,z){
    if(kind==='melon')return Math.sin(Math.atan2(x,z)*12+.42*Math.sin(12*y))<-.14?0x138455:0x84d649;
    if(kind==='peach'&&Math.abs(x)<.04)return 0xe7566b;
    if(kind==='orange'&&Math.sin(39*y)*Math.sin(44*x)>.85)return 0xe98118;
    if(kind==='plum'&&x<-.33&&y<0)return 0xae73e1;
    if(kind==='kiwi'&&Math.cos(101*x-7*z)*Math.sin(53*y+5*z)>.86)return 0xdaa66a;
    return rinds[kind];
  }
  function flesh(kind,x,y){
    const d=x*x+y*y,a=Math.atan2(y,x);
    if(d>.958)return rinds[kind];
    if(d>.89)return 0xfff2b4;
    if(d>.854)return kind==='melon'?0xff9e82:0xffdf9e;
    if(kind==='orange'&&Math.cos(a*9)>.887&&Math.cos(a*9)<.965)return 0xffcc59;
    if(kind==='melon')return Math.cos(a*11)>.8&&Math.abs(d-.38)<.07?0x44223e:0xfa3850;
    if(kind==='kiwi')return d<.11?0xf4f7bb:Math.cos(a*18)>.76&&Math.abs(d-.25)<.054?0x332333:0x9ada39;
    if(kind==='orange')return d<.02||Math.cos(a*9)>.965?0xffefd5:0xffac13;
    return d<.12?0x984835:kind==='peach'?0xffc791:0xff729f;
  }
  function fruit(f,half=false,still=false,size=f.r>55?222:126){
    const kind=f.kind,side=half?f.side:0;
    const step=half ? Math.min(8,Math.max(0,Math.floor((1.1-f.life)*12))) :
      still||kind==='bomb'?0:Math.round(Math.sin(f.angle)*7);
    return Arcade3D.image([kind,side,step,size].join(':'),size,({ball,pixel,size})=>{
      if(!half) {
        ball(0,0,0,.76,.76,.76,(x,y,z)=>skin(kind,x,y,z),0,66);
        if(kind==='bomb'){
          ball(0,-.77,0,.06,.18,.06,0xd99333);
          ball(0,-.9,0,.1,.1,.1,0xffba32);
          for(const s of [-1,1])ball(0,0,.75,.075,.4,.07,0xffbc45,s*.78);
        } else {
          ball(0,-.71,.06,.045,.2,.04,0x875023,.1);
          ball(.16,-.798,.08,.231,.098,.085,0x47ac48,-.49);
          ball(.157,-.796,.158,.165,.014,.015,0xb3e471,-.49);
          ball(-.106,-.723,.044,.13,.067,.063,0x6ab748,.51);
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
    },0,step*.10,0,1.25);
  }
  window.ArcadeModels={animal,songbird,bonbon,berry,segment,drone,pilot,fruit};
})();
