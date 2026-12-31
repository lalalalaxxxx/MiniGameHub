// Shared 3D toys. Only the four games with a 3D stage import Three.
// Keep one GPU context per page even though the game replaces the DOM on undo.
import * as T from '../../games/pawarcher/three.js';

const canvas=document.createElement('canvas');
canvas.className='miniature';
canvas.setAttribute('aria-hidden','true');
const gpu=canvas.getContext('webgl2',{alpha:true,antialias:true});
if(!gpu)throw Error('WebGL2 unavailable');
const renderer=new T.WebGLRenderer({canvas,context:gpu,alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(2,devicePixelRatio));
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,5000);
const sky=new T.HemisphereLight(0xfff9ed,0xdbd2f9,1.95);
const sun=new T.DirectionalLight(0xfff3d9,2.05),rim=new T.DirectionalLight(0xc3eeff,1.3);
sun.position.set(-4,7,4);rim.position.set(3,2,-5);
scene.add(sky,sun,rim);

const geometry=new Map(),materials=new Map();
function shared(key,make){
  if(!geometry.has(key))geometry.set(key,make());
  return geometry.get(key);
}
function part(parent,g,color,x,y,z,w,h,d){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.65}));
  const mesh=new T.Mesh(g,materials.get(color));
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
}
function ball(p,c,x,y,z,w,h=w,d=w){
  return part(p,shared('ball',()=>new T.SphereGeometry(1,22,14)),c,x,y,z,w,h,d);
}
function box(p,c,x,y,z,w,h,d){
  return part(p,shared('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d);
}
// Project the corners of a subdivided box onto a rounded inner core. Share
// the result, including smooth seam normals, across all sizes and scenes.
function rounded(p,c,x,y,z,w,h,d){
  const geo=shared('rounded',()=>{
    const mesh=new T.BoxGeometry(1,1,1,5,5,5);
    const {position,normal}=mesh.attributes;
    const v=new T.Vector3(),inner=new T.Vector3();
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i);
      inner.copy(v).clampScalar(-.27,.27);
      v.sub(inner).normalize();
      normal.setXYZ(i,v.x,v.y,v.z);
      inner.addScaledVector(v,.23);
      position.setXYZ(i,inner.x,inner.y,inner.z);
    }
    return mesh;
  });
  return part(p,geo,c,x,y,z,w,h,d);
}
function strand(p,c,name,points,r){
  const shape=shared('curve/'+name,()=>new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),12,r,6,false
  ));
  return part(p,shape,c,0,0,0,1,1,1);
}
function ease(t){return t*t*(3-2*t);}
function drum(p,c,x,y,z,r,h,taper=1,sides=32){
  return part(p,shared('drum'+taper+'/'+sides,()=>new T.CylinderGeometry(taper,1,1,sides)),c,x,y,z,r,h,r);
}
function ring(p,c,x,y,z,r,thick=.1){
  return part(p,shared('ring'+thick,()=>new T.TorusGeometry(1,thick,8,30)),c,x,y,z,r,r,r);
}
function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
const pen=document.createElement('canvas');
pen.width=pen.height=64;
const ctx=pen.getContext('2d'),wash=ctx.createRadialGradient(32,32,0,32,32,32);
wash.addColorStop(0,'#3822409e');wash.addColorStop(.58,'#38224056');wash.addColorStop(1,'#38224000');
ctx.fillStyle=wash;ctx.fillRect(0,0,64,64);
const shadowInk=new T.MeshBasicMaterial({map:new T.CanvasTexture(pen),depthWrite:false,transparent:true});
function shadow(parent,x,y,z,w,d=w){
  const m=new T.Mesh(shared('shadow',()=>new T.PlaneGeometry(1,1)),shadowInk);
  m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.scale.set(w,d,1);parent.add(m);return m;
}
let host,world,layout,width,height,onResize,redraw=0;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function paint(){
  if(!host?.isConnected||gpu.isContextLost()||!width||!height)return;
  renderer.render(scene,camera);
  host.classList.add('modeled');
}
function fit(){
  if(!host?.isConnected)return;
  width=host.clientWidth;height=host.clientHeight;
  if(!width||!height)return;
  const {w,h,angle,focus=0}=layout(width,height);
  const s=Math.max(w/width,h/height);
  camera.left=-width*s/2;camera.right=-camera.left;camera.top=height*s/2;camera.bottom=-camera.top;
  camera.position.set(0,focus+1400*Math.sin(angle),1400*Math.cos(angle));
  camera.lookAt(0,focus,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();
  renderer.setSize(width,height,false);
  onResize?.();
  paint();
}
const resize=new ResizeObserver(fit);
canvas.addEventListener('webglcontextlost',()=>host?.classList.remove('modeled'));
canvas.addEventListener('webglcontextrestored',fit);
function mount(el,profile){
  cancelAnimationFrame(redraw);resize.disconnect();
  if(world)scene.remove(world);
  host=el;layout=profile;onResize=null;world=group(scene);
  el.append(canvas);resize.observe(el);
  return world;
}
function tween(ms,frame){
  cancelAnimationFrame(redraw);
  const start=performance.now();
  function tick(){
    if(!host.isConnected)return;
    const t=reduced.matches||document.hidden||GameUX.isMenuOpen()?1:Math.min(1,(performance.now()-start)/ms);
    frame(t);paint();if(t<1)redraw=requestAnimationFrame(tick);
  }
  tick();
}

function tree(p,x,y,z,s,warm=false){
  const g=group(p,x,y,z);g.scale.setScalar(s);
  drum(g,0xb26e46,0,.18,0,.085,.36,.84,8);
  drum(g,warm?0xe77743:0x228674,0,.42,0,.36,.46,.18,9);
  drum(g,warm?0xffb641:0x57bc70,0,.68,0,.293,.52,.06,9);
  drum(g,warm?0xffda74:0xc2e970,0,.86,0,.171,.31,0,9);
}
function eyes(p,x,y,z,r){
  for(const s of [-1,1]){
    ball(p,0x362442,x*s,y,z,r,r*1.23,r);
    ball(p,0xffffff,x*s-r*.22,y+r*.42,z+r*.88,r*.3);
    ball(p,0xff8d95,x*s*1.5,y-r*1.5,z-r*.6,r*.98,r*.57,r*.56);
  }
}
function rabbit(base){
  const g=group(base),head=group(g,0,.49,.03),limbs=[];
  ball(g,0x129490,0,.22,0,.233,.23,.224);
  rounded(g,0xf66b25,0,.24,-.19,.38,.32,.226);
  rounded(g,0xffaf42,0,.307,-.29,.34,.126,.067);
  ball(g,0xffed93,0,.27,-.329,.032);
  ring(g,0xffae12,0,.312,0,.216,.184).rotation.x=Math.PI/2;
  ball(g,0xfff9f6,0,.122,-.292,.092);
  ball(head,0xfff7ef,0,0,0,.325,.285,.305);
  for(const s of [-1,1]){
    const ear=group(head,.107*s,.18,-.044);
    ball(ear,0xfff5e7,0,.122,0,.093,.234,.079);
    ball(ear,0xffa29f,0,.155,.042,.056,.158,.05);
    const paw=group(g,.115*s,.076,.011);
    ball(paw,0xfff5e7,0,0,.085,.109,.076,.139);
    ball(paw,0xfab5ad,0,-.046,.153,.06,.031,.057);
    const arm=group(g,.209*s,.266,.041);
    ball(arm,0xfff6ec,0,-.056,.06,.074,.119,.081);
    ball(head,0xfffefa,.053*s,-.002,.278,.089,.067,.052);
    strand(head,0xa65248,'bunny-smile',[[0,.004,.33],[.03,-.025,.33],[.07,-.008,.329]],.008).scale.x=s;
    limbs.push({ear,paw,arm,s});
  }
  eyes(head,.121,.085,.271,.044);
  ball(head,0xd75259,0,.014,.338,.038,.022,.025);
  return (yaw,lift,flight,tilt,land)=>{
    g.position.y=lift;
    g.rotation.set(0,-.34*Math.sin(yaw),0);
    g.scale.set(1+.056*land,1-.105*land+.045*flight,1+.045*land);
    head.rotation.x=-.385+.21*tilt-.085*land;
    head.rotation.y=-.16*Math.sin(yaw);
    for(const {ear,paw,arm,s} of limbs){
      ear.rotation.set(.14-.32*tilt+s*.084*flight,.09*s,-s*(.21+.13*flight+.12*land));
      arm.rotation.x=-.64*flight+.29*tilt;
      arm.rotation.z=s*(.12+.55*flight);
      paw.rotation.x=.62*tilt+.31*flight;
      paw.position.z=.011-.068*tilt;
    }
  };
}
const floor=new T.Plane(new T.Vector3(0,1,0),0);
export function robot(el,model,pos,route,tap){
  const p=mount(el,()=>({w:5.97,h:5.21,angle:.842,focus:.10}));
  const {walls,goal,key}=model.map;
  const autumn=model.map.warm;
  rounded(p,0xc88651,0,-.217,0,5.01,.35,5.01);
  box(p,0x84423b,0,-.375,0,4.91,.06,4.91);
  let collectible;
  for(let i=0;i<25;i++){
    const x=i%5-2,z=Math.floor(i/5)-2;
    const light=i%2===1;
    box(p,autumn?(light?0xffdf8a:0xffc566):(light?0xcbee86:0xb7e171),x,-.06,z,.984,.12,.984);
    if(walls.includes(i)){
      shadow(p,x,.007,z,.97);
      tree(p,x,.012,z,.845,autumn);
      ball(p,0x83a0a0,x+.23,.086,z+.19,.131,.126,.136);
      ball(p,0xb7c8ae,x+.07,.068,z+.27,.085);
    }else if(i===goal){
      const home=group(p,x,0,z);
      shadow(home,0,.01,0,1.18);
      rounded(home,0xffdd98,0,.253,0,.71,.506,.693);
      drum(home,0xd53438,0,.48,-.037,.629,.1,1,4).rotation.y=Math.PI/4;
      drum(home,0xf34f40,0,.671,-.037,.632,.381,.14,4).rotation.y=Math.PI/4;
      rounded(home,0xb45d4e,.237,.733,-.18,.135,.322,.149);
      rounded(home,0xfff0bd,0,.654,.263,.218,.222,.152);
      drum(home,0x4289ae,0,.675,.322,.072,.07).rotation.x=Math.PI/2;
      rounded(home,0xffaf43,0,.774,.234,.265,.066,.25);
      rounded(home,0x87414a,0,.168,.329,.208,.34,.045);
      rounded(home,0xffbd60,0,.026,.399,.32,.047,.14);
      rounded(home,0xf36849,.237,.905,-.18,.182,.061,.168);
      ball(home,0xffc337,.049,.14,.36,.024);
      for(const s of [-1,1]){
        const dx=.233*s;
        box(home,0xfff8c1,dx,.258,.338,.16,.18,.033);
        box(home,0x3098c9,dx,.258,.359,.119,.139,.022);
        box(home,0xfff8da,dx,.258,.375,.016,.148,.014);
        box(home,0xce6440,dx,.163,.339,.179,.037,.116);
        for(let k=-1;k<2;k++)ball(home,k?0x49b84b:0xff8e24,dx+k*.047,.194,.382,.029);
      }
    }else if(i===key){
      collectible=group(p,x,.22,z);
      ring(collectible,0xffad08,0,.13,-.09,.146,.34).rotation.x=-.72;
      box(collectible,0xffa000,0,0,.12,.105,.104,.367);
      box(collectible,0xffa000,.081,0,.264,.156,.11,.078);
      collectible.rotation.y=-.55;
    }else if((i*11)%7===1){
      for(const k of [-1,0,1])ball(p,k?0xfff7dd:0xff8b68,x+.06*k-.3,.029,z+.29+Math.abs(k)*.03,.04);
    }
  }
  for(const a of route.slice(1)){
    ring(p,0x018fa7,a.x-2,.024,a.y-2,.127,.36).rotation.x=-Math.PI/2;
  }
  const base=group(p),bunny=rabbit(base);
  const shade=shadow(base,0,.018,0,.944);
  const arrow=group(base,0,.05,0);
  box(arrow,0x187ba4,0,0,.367,.124,.048,.24);
  drum(arrow,0x127baa,0,0,.562,.208,.259,0,4).rotation.x=Math.PI/2;
  function place(a,yaw,lift,flight=0,tilt=0,land=0){
    base.position.set(a.x-2,0,a.y-2);
    base.rotation.y=yaw;
    const roof=Math.max(0,1-Math.hypot(a.x-goal%5,a.y-Math.floor(goal/5)));
    base.position.y=.823*ease(roof);
    arrow.visible=roof<.5;
    shade.scale.set(.944-.23*flight,.944-.23*flight,1);
    bunny(yaw,lift,flight,tilt,land);
    if(collectible)collectible.visible=!a.key;
  }
  const angle=d=>(2-d)*Math.PI/2;
  place(pos,angle(pos.dir),0);fit();
  el.addEventListener('click',e=>{
    if(!el.classList.contains('modeled'))return;
    const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
    const hit=ray.ray.intersectPlane(floor,new T.Vector3());
    if(hit&&Math.abs(hit.x)<2.5&&Math.abs(hit.z)<2.5)tap(Math.round(hit.x)+2,Math.round(hit.z)+2);
  });
  return (a,b)=>{
    const d=((b.dir-a.dir+5)%4)-1;
    const turn=!!d,still=!turn&&a.x===b.x&&a.y===b.y;
    tween(240,t=>{
      const u=ease(t),cycle=Math.max(0,Math.min(1,(t-.07)/.79));
      const flight=4*cycle*(1-cycle);
      const land=t<.14?Math.sin(t/.14*Math.PI):t>.78?Math.sin((t-.78)/.22*Math.PI):0;
      place({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,key:t>.85?b.key:a.key},
        angle(a.dir+d*u),flight*(turn||still ? .076:.235),flight,Math.sin(cycle*2*Math.PI),land);
      if(collectible&&!a.key&&b.key){
        const k=ease(Math.max(0,Math.min(1,(t-.4)/.45)));
        collectible.position.y=.22+.34*k;
        collectible.scale.setScalar(1-k);
      }else if(collectible&&!a.key){
        collectible.position.y=.22;collectible.scale.setScalar(1);
      }
    });
  };
}

function truck(p){
  const axle=group(p,0,26.5,0),g=group(axle),wheels=[];
  shadow(axle,0,.35,0,77,49);
  rounded(g,0xe04424,0,17,0,53,17,31);
  rounded(g,0xff9335,1,22,0,49,10,30);
  rounded(g,0xff9f22,-6,32,0,30,21,29);
  rounded(g,0x26739b,-6,32,0,26,12,30);
  rounded(g,0x246286,9,32,0,3,12,24);
  rounded(g,0xffc842,-6,41,0,34,5,32);
  rounded(g,0xfffaf2,24,11,0,7,5,32);
  rounded(g,0x612f35,26,16,0,2,4.3,11);
  for(const side of [-1,1]){
    rounded(g,0xfff4c0,25,19,side*9,6,7,6);
    rounded(g,0xc93825,-25,18,side*10,4,5,5);
    rounded(g,0xffad21,-7,32,14.9*side,2.6,13,1.6);
    rounded(g,0xb4f9fe,1,33,15.1*side,2,9,.9).rotation.z=-.47;
    rounded(g,0xfaf4ea,-3,22,15.2*side,5,1.4,1.1);
    rounded(g,0x173c55,8,28,16*side,2.5,1.7,6);
    rounded(g,0x25475c,9,30,18*side,3,5,4);
    for(const i of [-15,15]){
      const wheel=group(axle,i,9,15*side);
      wheels.push(wheel);
      ring(wheel,0x273354,0,0,0,6.5,.39);
      drum(wheel,0xb8d5dc,0,0,side*1.5,5,3.2).rotation.x=Math.PI/2;
      for(let j=0;j<3;j++)rounded(wheel,0xfff9ec,0,0,side*3.2,9,1.6,.8).rotation.z=j*Math.PI/3;
      drum(wheel,0xe78336,0,0,side*3.6,1.9,1.2).rotation.x=Math.PI/2;
      part(g,shared('fender',()=>new T.TorusGeometry(10,1.2,6,16,Math.PI)),0xf95931,i,9,side*15,1,1,1);
    }
  }
  return (x,w)=>{
    axle.position.x=x;
    // Front and back axles meet each plank seam at different times.
    const dip=offset=>Math.abs(x+offset)<220?Math.cos((x+offset+220)*Math.PI*2/w)**16:0;
    const front=dip(15),back=dip(-15);
    g.position.y=-(front+back)*.65;
    g.rotation.z=(back-front)*.043;
    for(const wheel of wheels)wheel.rotation.z=-(x+220)/9;
  };
}
export function bridge(el,m,car){
  const p=mount(el,()=>({w:600,h:380,angle:.5}));
  box(p,0x3bbdcc,0,-137,0,640,12,680);
  for(let i=0;i<5;i++)box(p,[0x65d8d0,0x4bcdd1,0x43c3d2,0x35b6cc,0x28a9c6][i],0,-131,85*i-258,636,.5,86);
  for(let i=0;i<61;i++){
    const x=(i*137)%514-257,z=(i*277)%550-313;
    box(p,i%2?0x90e7e7:0x71d8e0,x,-130,z,7+i%32,1,3+i%4);
  }
  for(const sign of [-1,1]){
    const land=group(p,sign*274,0,0);
    box(land,0xd49b62,0,-58,0,108,158,527);
    box(land,0x7ac265,0,17,0,110,16,526);
    box(land,0xffdaa0,0,25,0,110,2,78);
    for(let i=0;i<7;i++){
      box(land,0xffebac,-sign*54.5,-4-i*19,Math.sin(i)*69,2,6,38);
      if(i<4)tree(land,(i%2?22:-18),26,-72-i*44,43+i*11,i===1);
    }
    for(const z of [84,123,160]){
      shadow(land,0,25.4,z,93,80);
      ball(land,0x85c94b,7,25,z,38,22,32);
      ball(land,0xacdf53,-14,34,z+8,22,16,18);
      for(let k=0;k<4;k++)ball(land,k%2?0xffcf3a:0xfff3db,18-k*9,45,z+8*Math.cos(k*3),3.45);
    }
    for(const x of [-37,0,37])rounded(land,0xfff3cd,x,26.5,0,23,1.8,5);
    for(let j=0;j<6;j++)ball(land,0x91aa99,-sign*50,-129,j*82-202,8+j*2);
  }
  const w=440/m.map.n;
  m.deck.forEach((on,i)=>{
    if(!on)return;
    const x=-220+w*(i+.5);
    box(p,0x934a2d,x,12,0,w-2,12,78);
    rounded(p,i%2?0xeda961:0xeaa051,x,22,0,w-1.5,8,79);
    for(const side of [-1,1]){
      rounded(p,0xffc97b,x,25.7,side*22,w*.51,1.1,1.6);
      rounded(p,0xbd662a,x,18,side*39,w*.91,4,2);
    }
    for(const z of [-28,28])for(const dx of [-1,1])drum(p,0x864844,x+dx*w*.37,26.5,z,2.25,2);
  });
  for(const i of m.map.foundations){
    const x=-220+w*i;
    drum(p,0x5c7c87,x,-125,0,22,19,.74,8);
    drum(p,0xcee3d7,x,-115,0,17,4,.96,8);
    if(!m.supports[i])continue;
    drum(p,0xffecb7,x,-53,0,13,118,.86,9);
    box(p,0xd37936,x,-2,0,32,16,72);
    for(let j=0;j<4;j++)drum(p,0xeb935d,x,-21-j*23,0,14,6,1,9);
  }
  const position=truck(p);
  let x=-220+car*w;
  position(x,w);
  fit();
  return next=>{
    const from=x;
    tween(65,t=>{
      x=from+(-220+next*w-from)*t;
      position(x,w);
    });
  };
}


function scoop(p,flavor,y){
  const colors=[0xff90ab,0xffe9ae,0x9b6046,0x76dec4,0xffc13d,0x9b80ef];
  const g=group(p,0,y,0),c=colors[flavor];
  const ice=shared('scoop',()=>{
    const sphere=new T.SphereGeometry(1,66,40);
    const {position}=sphere.attributes;
    const v=new T.Vector3();
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i);
      // Narrow, curved ridges left by an ice cream scoop.
      const h=v.y+.21*v.x*v.x-.15*v.z;
      const ridge=Math.sin(h*48)*.007+Math.sin(h*18)*.009;
      v.multiplyScalar(1+ridge+.011*Math.sin(14*v.x+4*v.z)*Math.cos(12*v.z+7*v.y));
      position.setXYZ(i,v.x,v.y,v.z);
    }
    sphere.computeVertexNormals();
    return sphere;
  });
  part(g,ice,c,0,.03,0,.93,.77,.93);
  for(let i=0;i<13;i++){
    const a=i*Math.PI*2/13;
    ball(g,c,Math.sin(a)*.764,-.283+.029*Math.sin(i*37),Math.cos(a)*.764,.221,.179,.208);
  }
  for(let i=0;i<26;i++){
    const a=i*2.4,b=i%9*.125+.14;
    const ink=flavor===2||flavor===3?(i%2?0x5f2c26:0xd09e62):[0xff6985,0xffda49,0xfffaf4,0x35c6cd][i%4];
    const bit=group(g,Math.sin(a)*Math.cos(b)*.925,Math.sin(b)*.77+.03,Math.cos(a)*Math.cos(b)*.925);
    bit.rotation.order='YXZ';bit.rotation.y=a;bit.rotation.x=-b;
    const chip=flavor===2||flavor===3;
    const dot=chip?rounded(bit,ink,0,0,0,.119,.102,.08):ball(bit,ink,0,0,0,.087,.033,.031);
    dot.rotation.z=Math.sin(i*14)*1.3;
  }
  return g;
}
function topping(p,type,y){
  const g=group(p,0,y,0);
  if(type===0){
    ball(g,0xf53946,0,0,0,.32,.35,.32);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      ball(g,0x479b39,.169*Math.sin(a),.285,.169*Math.cos(a),.194,.055,.093).rotation.y=a-Math.PI/2;
      for(const k of [-1,1])ball(g,0xffde8a,.30*Math.sin(a+k*.19),k*.116,.30*Math.cos(a+k*.19),.024,.037,.028);
    }
  }else if(type===1){
    drum(g,0xd68639,0,0,0,.421,.132).rotation.x=Math.PI/2;
    ring(g,0xf0a34b,0,0,.034,.389,.119);
    drum(g,0xf4ab54,0,0,.069,.379,.027).rotation.x=Math.PI/2;
    for(let i=0;i<18;i++)ball(g,0xffcd76,.364*Math.cos(i*.349),.364*Math.sin(i*.349),.076,.02);
    for(let i=0;i<8;i++){
      const r=i%2 ? .16 : .298;
      ball(g,0x68321c,Math.cos(i*2.4)*r,Math.sin(i*2.4)*r,.078,.046);
    }
  }else if(type===2){
    [0xfa566d,0xffad21,0xffdf41,0x58c642,0x4ca9e3].forEach((c,i)=>{
      const geom=shared('rainbow'+i,()=>new T.TorusGeometry(.574-i*.106,.07,8,20,Math.PI));
      part(g,geom,c,0,-.073,0,1,1,1);
    });
    for(const side of [-1,1]){
      ball(g,0xffffff,.365*side,-.052,0,.293,.119,.149);
      ball(g,0xffffff,.484*side,.038,.017,.112);
      ball(g,0xffffff,.335*side,.031,.02,.087);
    }
  }else if(type===3){
    for(const side of [-1,1]){
      ball(g,0xd91330,side*.225,-.051,0,.242);
      ball(g,0xffccd5,side*.225-.086,.053,.194,.044,.066,.021).rotation.z=-.56;
      strand(g,0x674531,'cherry',[[.225,.128,0],[.16,.34,0],[0,.495,0]],.021).scale.x=side;
    }
    ball(g,0x47ad45,-.161,.49,0,.21,.085,.067).rotation.z=-.28;
  }
  return g;
}
function makeCup(p,style){
  const cup=group(p);
  const waffle=style===0;
  const tint=[0xd9863a,0x519fde,0xf3779d][style];
  drum(cup,tint,0,.686,0,.538,1.371,1.59,56);
  drum(cup,waffle?0xb4642e:0xe6cdb7,0,1.374,0,.835,.013);
  ring(cup,waffle?0xffb85d:0xfff7dc,0,1.353,0,.839,.077).rotation.x=Math.PI/2;
  ring(cup,waffle?0xffb85d:0xfff7dc,0,.037,0,.544,.059).rotation.x=Math.PI/2;
  if(waffle){
    for(const side of [-1,1]){
      const wire=shared('wafer'+side,()=>{
        const path=Array.from({length:19},(_,k)=>{
          const t=k/18,r=.541+.305*t,a=side*t*1.287;
          return new T.Vector3(Math.cos(a)*r,.057+t*1.243,Math.sin(a)*r);
        });
        return new T.TubeGeometry(new T.CatmullRomCurve3(path),18,.027,6,false);
      });
      for(let i=0;i<12;i++)part(cup,wire,0xffbd61,0,0,0,1,1,1).rotation.y=i*Math.PI/6;
    }
  }else{
    for(let i=0;i<22;i++){
      const a=i*2.4,y=.202+i%5*.223,r=.54+.23*y;
      ball(cup,0xfff1d8,Math.sin(a)*r,y,Math.cos(a)*r,.046);
    }
  }
  for(const s of [-1,1]){
    ball(cup,0xfff5df,s*.331,.928,.621,.158,.147,.082);
    ball(cup,0xffb2a0,s*.331,.928,.681,.104,.091,.044);
    strand(cup,0x9e5141,'bearsmile',[[0,.625,.796],[.056,.559,.797],[.117,.589,.79]],.013).scale.x=s;
  }
  ball(cup,0xfff9eb,0,.696,.645,.485,.383,.149).rotation.x=.188;
  eyes(cup,.157,.763,.795,.051);
  ball(cup,0x94442e,0,.644,.798,.061,.048,.032);
  return cup;
}
function settle(top,y,t){
  const drop=Math.max(0,1-(t/.57)**2);
  const bounce=t<.57?0:Math.sin((t-.57)*Math.PI/.43);
  const squash=t<.57?0:Math.sin((t-.57)*Math.PI*2/.43)*(1-t)*.23;
  top.position.y=y+.31*drop+.036*bounce;
  top.scale.set(1+squash,1-1.35*squash,1+squash);
  top.rotation.z=-.12*drop+.041*bounce;
}
let spin=0,lastStack='';
export function icecream(el,state){
  const n=state.flavors.length,hasTop=state.topping>=0;
  const height=1.44+(n ? .40+n*.836 : 0)+(hasTop ? .64 : 0);
  const p=mount(el,()=>({w:2.85,h:Math.max(3.12,height*1.23),angle:.205,focus:height*.55}));
  shadow(p,0,-.075,0,2.66,2.36);
  const cup=makeCup(p,state.cup);
  cup.rotation.y=spin;
  let top;
  state.flavors.forEach((flavor,i)=>{top=scoop(cup,flavor,1.626+.836*i);});
  if(hasTop)top=topping(cup,state.topping,n?1.626+.836*(n-1)+.871:1.55);
  fit();
  const key=state.flavors.join(',')+'/'+state.topping;
  if(top&&lastStack!==key){
    const y=top.position.y;
    tween(295,t=>settle(top,y,t));
  }
  lastStack=key;
  let origin;
  el.onpointerdown=e=>{
    if(!e.isPrimary)return;
    origin={x:e.clientX,angle:spin};el.setPointerCapture(e.pointerId);
  };
  el.onpointermove=e=>{
    if(origin&&e.isPrimary){
      spin=origin.angle+(e.clientX-origin.x)*.021;
      cup.rotation.y=spin;paint();
    }
  };
  el.onlostpointercapture=()=>{origin=null;};
}

function fish(parent,type){
  const g=group(parent),tail=group(g,-.319,0,0),fins=[],pupils=[];
  const c=[0xff7b18,0x3ca1fa,0xffc446,0x4884ae,0xfa73b7,0xffdb36,0xfff6e3,0x65c270][type];
  const ink=[0xf54d1f,0x2e54bb,0xd4790c,0x305f89,0xcd3879,0xff9021,0xffc88a,0x337657][type];
  const bird=type===5||type===6,turtle=type===7,octopus=type===4;
  const head=group(g);
  let xEye=.252,yEye=.059,zEye=.129,jaw;
  if(bird){
    const swan=type===6;
    ball(g,c,-.061,-.057,0,.375,.211,.233);
    head.position.set(.118,-.018,0);
    const y=swan ? .277:.153;
    if(swan){
      strand(head,c,'neck',[[.03,-.081,0],[.113,.075,0],[.06,.207,0],[.136,.278,0]],.093);
    }else ball(head,c,.091,.088,0,.132,.141,.13).rotation.z=-.32;
    ball(head,c,.147,y,0,.155);
    ball(head,c,.071,y+.129,0,.089,.04,.05).rotation.z=-.79;
    if(swan)ball(head,0x442d43,.26,y-.023,0,.06,.051,.095);
    ball(head,0xff811a,.306,y-.044,0,.122,.04,.081);
    jaw=group(head,.235,y-.074,0);
    ball(jaw,0xd5501d,.071,0,0,.102,.023,.073);
    ball(tail,c,-.027,.034,0,.147,.047,.087).rotation.z=-.69;
    xEye=.182;yEye=y+.018;zEye=.14;
  }else if(turtle){
    head.position.set(.191,.015,0);
    ball(head,c,.123,.013,0,.151);
    ball(g,0xffd674,-.064,-.082,0,.342,.132,.245);
    ball(g,ink,-.064,.017,0,.355,.225,.259);
    ball(g,0xafd04b,-.065,.222,0,.186,.045,.107);
    for(const sign of [-1,1]){
      for(let i=-1;i<2;i++){
        ball(g,i?0x4fa654:0x91c23d,-.064+i*.194,.081,sign*(i ? .157:.211),.102,.125,.063).rotation.z=-i*.39;
      }
      const leg=group(g,-.24,-.083,.136*sign);
      ball(leg,c,-.062,-.048,.04*sign,.117,.055,.059);
      fins.push(leg);
    }
    ball(tail,c,-.082,-.068,0,.094,.043,.044);
    xEye=.166;yEye=.051;
  }else if(octopus){
    ball(g,c,0,.055,0,.319,.303,.303);
    for(let j=0;j<8;j++){
      const arm=group(g,0,-.146,0);
      arm.rotation.y=j*Math.PI/4;
      const tip=group(arm,.141,0,0);
      strand(tip,ink,'arm',[[0,0,0],[.081,-.119,0],[.173,-.138,0],[.217,-.064,0]],.052);
      ball(tip,0xfa76ad,.215,-.061,0,.057);
      ball(tip,0xffc1dc,.16,-.157,.028,.035);
      fins.push(tip);
    }
    for(let i=-1;i<2;i++)ball(g,0xffafd7,i*.068,.275,.183-i*i*.009,.027);
    xEye=.192;yEye=.086;zEye=.233;
  }else{
    const high=type===2 ? .303 : .211;
    ball(g,c,0,0,0,.382,high,.17);
    ball(g,0xffefd4,.031,-high*.41,0,.32,high*.625,.147);
    ball(g,ink,-.039,high-.027,0,.159,.113,.055).rotation.z=-.668;
    for(const sign of [-1,1]){
      const lobe=group(tail,-.016,0,0);
      lobe.rotation.z=-.725*sign;
      ball(lobe,type===1?0xffbc2f:ink,-.083,0,0,.149,.076,.045);
      ball(lobe,type===1?0xffe93a:c,-.116,0,0,.071,.077,.046);
    }
    if(type===0)for(const x of [-.176,.094]){
      ball(g,0xac4026,x,0,0,.067,.217,.177);
      ball(g,0xfff8e5,x,0,0,.049,.219,.184);
    }
    if(type===1)for(const sign of [-1,1]){
      const stripe=strand(g,ink,'blue',[[.17,.109,.118],[.027,.138,.131],[-.167,.086,.134],[-.255,-.047,.119]],.038);
      stripe.scale.z=sign;
      ball(g,0xaffafa,-.101,.062,.16*sign,.031);
    }
    if(type===2){
      for(let i=0;i<7;i++){
        const a=i*.34+.612;
        const spike=drum(g,0xff9735,.349*Math.cos(a),.322*Math.sin(a),0,.041,.102,0,7);
        spike.rotation.z=a-Math.PI/2;
      }
      for(const sign of [-1,1])for(let i=0;i<5;i++){
        ball(g,ink,.181*Math.sin(i*234),.158*Math.cos(i*53),sign*.134,.028);
      }
    }
    if(type===3){
      drum(g,ink,-.092,.237,0,.114,.269,0,6).rotation.z=.46;
      for(const sign of [-1,1])for(let i=0;i<3;i++){
        ball(g,ink,.048+i*.044,.019,sign*.164,.011,.059,.011).rotation.z=-.25;
      }
    }
  }
  if(!bird){
    const x=octopus ? .29:turtle ? .253:.348,y=octopus ? -.029:-.035;
    jaw=group(head,x,y,0);
    const width=octopus ? .127:.078;
    const lip=ball(jaw,0x913554,0,0,0,.034,.026,width);
    lip.rotation.z=.32;
    if(octopus)ring(jaw,0xf95688,.018,0,0,.056,.49).rotation.y=Math.PI/2;
  }
  for(const sign of [-1,1]){
    const eye=group(head,xEye,yEye,zEye*sign);
    ball(eye,0x273350,0,0,0,.043,.053,.033);
    ball(eye,0xffffff,.013,.017,.026*sign,.013);
    pupils.push(eye);
    ball(head,0xff8890,xEye-.046,yEye-.067,zEye*sign,.041,.022,.026);
    if(!octopus){
      const fin=group(g,bird ? .047:turtle ? .104:.015,-.038,sign*(bird||turtle ? .21 : .155));
      if(bird){
        ball(fin,type===5?0xffbc21:0xf5e6d0,-.135,0,0,.182,.097,.057);
        for(let i=-1;i<2;i++)ball(fin,c,-.173+i*.04,.043*i,sign*.039,.119,.04,.029);
      }else{
        ball(fin,type===1?0xffc52c:turtle?c:ink,-.082,-.024,sign*.035,.142,.056,.05);
      }
      fins.push(fin);
    }
  }
  return {g,pose(face,turn,phase,bite,speed,pitch){
    const still=reduced.matches;
    const wave=still?0:Math.sin(phase);
    const yaw=still?(face===1?0:1):ease(turn);
    const effort=Math.min(1,speed/19);
    g.rotation.y=-yaw*Math.PI+(1-2*yaw)*(-.209+.1*wave);
    g.rotation.z=still?0:pitch-.036*wave-bite*(bird ? .145:.086);
    tail.rotation.y=(.49+effort*.46)*wave;
    if(bird){
      head.rotation.z=still?0:-bite*.64+.054*wave;
      jaw.rotation.z=still?0:-bite*.414;
    }else{
      head.rotation.z=still?0:turtle ? -.24*bite:0;
      jaw.scale.y=1+bite*1.27;
    }
    for(const eye of pupils)eye.scale.y=still?1:1-.77* Math.max(0,bite-.11);
    fins.forEach((fin,i)=>{
      const stroke=still?0:Math.sin(phase+i*(octopus ? .98:turtle?1.69:.59));
      if(octopus)fin.rotation.z=stroke*.436-.104;
      else if(bird){
        fin.rotation.x=stroke*.32-bite*.09;
        fin.rotation.z=.04-.14*stroke;
      }else if(turtle){
        fin.rotation.y=(i%2 ? -1:1)*(.62+.53*stroke);
        fin.rotation.z=.29+.23*stroke;
      }else{
        fin.rotation.y=(i%2 ? -1:1)*(.43+.38*stroke);
        fin.rotation.z=.38+.36*stroke;
      }
    });
  }};
}
export function aquarium(el,animals){
  const p=mount(el,(w,h)=>({w,h,angle:0}));
  const pets=new Map();
  for(const a of animals.values())pets.set(a.id,fish(p,a.type));
  function swim(){
    for(const a of animals.values()){
      const toy=pets.get(a.id);
      if(!toy)continue;
      const {g}=toy;
      const bite=reduced.matches?0:Math.sin(a.bite/.48*Math.PI);
      g.position.set((a.x/100-.5)*width,(.5-a.y/100)*height,(a.id%5)*26);
      const size=Math.min(91,width*.21,height*.38);
      g.scale.set(size*(1+bite*.045),size*(1-bite*.074),size);
      toy.pose(a.face,a.turn??(a.face===1?0:1),a.phase,bite,Math.hypot(a.vx||0,a.vy),-a.face*Math.atan2(a.vy,14)*.43);
    }
    paint();
  }
  onResize=swim;fit();
  return swim;
}

// The chapter engine owns its 2D canvas and clock. Reuse the toys as a transparent
// layer, with no extra RAF, DOM elements, or changes to the saved simulation.
export function chapterToys(id){
  const school=id==='aquarium';
  const p=group(scene),w=school?720:150,h=school?520:380;
  renderer.setPixelRatio(school?1:1.5);
  renderer.setSize(w,h,false);
  camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;
  camera.position.set(0,0,1400);camera.lookAt(0,0,0);camera.updateProjectionMatrix();
  if(school){
    const toys=[0,1,2,3,4,7].map(i=>fish(p,i));
    return (c,s)=>{
      if(gpu.isContextLost())return false;
      toys.forEach((toy,i)=>{
        const {g}=toy,a=s.school[i];
        g.visible=!!a;
        if(!a)return;
        const face=Math.sign(a.v),target=face===1?0:1;
        const dt=toy.animal===a?Math.max(0,s.t-toy.time):Infinity;
        if(toy.animal===a&&toy.count>a.needs.length)toy.fed=s.t;
        if(toy.animal!==a)toy.fed=-1;
        toy.count=a.needs.length;
        toy.time=s.t;toy.animal=a;
        const turn=toy.turn??target;
        toy.turn=turn+Math.min(dt/.29,Math.max(-dt/.29,target-turn));
        const bite=reduced.matches?0:Math.sin(Math.min(1,(s.t-toy.fed)/.46)*Math.PI);
        g.position.set(a.x-360,330-a.y,i*23);
        g.scale.setScalar((a.needs.length?112:103)*(1+bite*.065));
        toy.pose(face,toy.turn,s.t*5+i*1.7,bite,8,0);
      });
      renderer.render(scene,camera);
      c.drawImage(canvas,0,70,w,h);
      return true;
    };
  }
  const cup=makeCup(p,0),layers=group(cup);
  cup.position.y=-175;cup.scale.setScalar(51);cup.rotation.x=.106;
  const copy=document.createElement('canvas');
  copy.width=canvas.width;copy.height=canvas.height;
  const pen=copy.getContext('2d');
  let last,previousStep;
  return (c,s,step=1)=>{
    if(gpu.isContextLost())return false;
    const order=s.show?s.order:s.have,key=order.join(',');
    if(key!==last){
      layers.clear();
      order.forEach((v,i)=>scoop(layers,[0,3,1,5,2][v],1.64+i*.836));
    }
    if(key!==last||step!==previousStep){
      const top=layers.children.at(-1);
      if(top)settle(top,1.64+(order.length-1)*.836,step);
      renderer.render(scene,camera);
      pen.clearRect(0,0,copy.width,copy.height);
      pen.drawImage(canvas,0,0);
      last=key;previousStep=step;
    }
    c.drawImage(copy,285,120,w,h);
    return true;
  };
}
