// Shared low-poly toys. Only the four games with a 3D stage import Three.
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
  m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.scale.set(w,d,1);parent.add(m);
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
  const g=group(base);
  ball(g,0x199b9c,0,.22,0,.23,.22,.22);
  ball(g,0xf67532,0,.23,-.19,.19,.17,.12);
  ball(g,0xfff7ec,0,.49,.03,.32,.285,.31);
  for(const s of [-1,1]){
    ball(g,0xfff5e7,.115*s,.76,0,.088,.213,.079).rotation.z=-s*.18;
    ball(g,0xff9392,.115*s,.793,.045,.052,.145,.05).rotation.z=-s*.18;
    ball(g,0xfff4e4,.115*s,.074,.11,.114,.075,.13);
    ball(g,0xfff6ec,.206*s,.21,.095,.073,.094,.091);
  }
  eyes(g,.115,.564,.303,.044);
  ball(g,0xcc6363,0,.486,.339,.038,.022,.027);
  ball(g,0xfff9f6,0,.13,-.272,.095);
  return g;
}
const floor=new T.Plane(new T.Vector3(0,1,0),0);
export function robot(el,model,pos,route,tap){
  const p=mount(el,()=>({w:5.97,h:5.21,angle:.842,focus:.10}));
  const {walls,goal,key}=model.map;
  const autumn=model.map.warm;
  box(p,0xc88651,0,-.217,0,5.01,.35,5.01);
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
      box(home,0xffdd98,0,.222,0,.71,.445,.645);
      drum(home,0xf04e42,0,.546,0,.655,.448,.16,4).rotation.y=Math.PI/4;
      box(home,0xb45d4e,.205,.65,-.18,.13,.28,.14);
      box(home,0x6c4451,0,.16,.329,.209,.32,.031);
      ball(home,0xffc337,.049,.14,.36,.024);
      for(const dx of [-.229,.229])box(home,0x38abd4,dx,.265,.338,.122,.135,.024);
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
  bunny.rotation.x=-.19;
  shadow(base,0,.018,0,.944);
  const arrow=group(base,0,.05,0);
  box(arrow,0x187ba4,0,0,.367,.124,.048,.24);
  drum(arrow,0x127baa,0,0,.562,.208,.259,0,4).rotation.x=Math.PI/2;
  function place(a,yaw,lift){
    base.position.set(a.x-2,0,a.y-2);
    base.rotation.y=yaw;bunny.position.y=lift;
    bunny.rotation.y=-.32*Math.sin(yaw);
    if(a.y*5+a.x===goal)base.position.y=.68;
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
    tween(225,t=>{
      place({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,key:t>.64?b.key:a.key},angle(a.dir+d*t),Math.sin(t*Math.PI)*(d ? .072 : .23));
    });
  };
}

function truck(p){
  const g=group(p);
  box(g,0xff5533,0,17,0,50,16,29);
  box(g,0xfa8030,-6,31,0,27,15,27);
  box(g,0x1f6083,-6,31,0,24,11,28);
  box(g,0x174f76,8,31,0,2,11,24);
  box(g,0xffc546,-6,40,0,31,4,30);
  box(g,0xfffaf2,24,11,0,6,5,32);
  for(const side of [-1,1]){
    ball(g,0xffe379,24,19,side*9,4);
    for(const i of [-15,15]){
      drum(g,0x273354,i,9,side*15,9,6).rotation.x=Math.PI/2;
      drum(g,0xf7ebe3,i,9,side*18,4.6,2).rotation.x=Math.PI/2;
    }
  }
  return g;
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
    for(const z of [84,123,160])ball(land,0x9ddb55,7,25,z,39,22,32);
    for(let j=0;j<6;j++)ball(land,0x91aa99,-sign*50,-129,j*82-202,8+j*2);
  }
  const w=440/m.map.n;
  m.deck.forEach((on,i)=>{
    if(!on)return;
    const x=-220+w*(i+.5);
    box(p,0x934a2d,x,12,0,w-2,12,78);
    box(p,0xeaa051,x,22,0,w-1.5,8,79);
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
  const carModel=truck(p);
  carModel.position.set(-220+car*w,26.5,0);
  fit();
  return next=>{
    const from=carModel.position.x;
    tween(65,t=>{carModel.position.x=from+(-220+next*w-from)*t;});
  };
}


function scoop(p,flavor,y){
  const colors=[0xff90ab,0xffe9ae,0x9b6046,0x76dec4,0xffc13d,0x9b80ef];
  const g=group(p,0,y,0),c=colors[flavor];
  ball(g,c,0,.03,0,.93,.77,.93);
  for(let i=0;i<13;i++){
    const a=i*Math.PI*2/13;
    ball(g,c,Math.sin(a)*.764,-.283+.029*Math.sin(i*37),Math.cos(a)*.764,.221,.179,.208);
  }
  for(let i=0;i<26;i++){
    const a=i*2.4,b=i%9*.125+.14;
    const ink=flavor===2||flavor===3?(i%2?0x5f2c26:0xd09e62):[0xff6985,0xffda49,0xfffaf4,0x35c6cd][i%4];
    const dot=ball(g,ink,Math.sin(a)*Math.cos(b)*.914,Math.sin(b)*.77+.03,Math.cos(a)*Math.cos(b)*.914,.09,.039,.043);
    dot.rotation.order='YXZ';dot.rotation.y=a;dot.rotation.z=Math.sin(i*14);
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
    drum(g,0xd68639,0,0,0,.433,.156).rotation.x=Math.PI/2;
    for(let i=0;i<8;i++){
      const r=i%2 ? .16 : .298;
      ball(g,0x68321c,Math.cos(i*2.4)*r,Math.sin(i*2.4)*r,.078,.046);
    }
  }else if(type===2){
    [0xfa566d,0xffad21,0xffdf41,0x58c642,0x4ca9e3].forEach((c,i)=>{
      const geom=shared('rainbow'+i,()=>new T.TorusGeometry(.574-i*.106,.07,8,20,Math.PI));
      part(g,geom,c,0,-.073,0,1,1,1);
    });
    for(const side of [-1,1])ball(g,0xffffff,.365*side,-.052,0,.293,.119,.149);
  }else if(type===3){
    for(const side of [-1,1]){
      ball(g,0xd91330,side*.225,-.051,0,.242);
      drum(g,0x674531,side*.113,.241,0,.027,.52).rotation.z=side*.43;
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
  ball(cup,0xfff9eb,0,.696,.645,.485,.383,.149).rotation.x=.188;
  eyes(cup,.143,.757,.799,.05);
  ball(cup,0xaf5441,0,.639,.791,.061,.048,.032);
  return cup;
}
let spin=0;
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
  if(top)tween(270,t=>{top.scale.setScalar(.85+.15*t+.124*Math.sin(t*Math.PI));});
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
  const g=group(parent),tail=group(g,-.345,0,0),fins=[];
  const c=[0xff7b18,0x3ca1fa,0xffc446,0x4884ae,0xfa73b7,0xffdb36,0xfff6e3,0x6bc669][type];
  const ink=[0xf54d1f,0x2e54bb,0xd4790c,0x305f89,0xcd3879,0xff9021,0xffc88a,0x357750][type];
  const bird=type===5||type===6,turtle=type===7,squid=type===4;
  let xEye=.252,yEye=.059,zEye=.129;
  if(bird){
    ball(g,c,-.061,-.057,0,.375,.211,.233);
    ball(g,c,.205,.068,0,.118,type===6 ? .261 : .142,.13).rotation.z=-.32;
    ball(g,c,.264,type===6 ? .259 : .135,0,.153);
    ball(g,0xff741d,.419,type===6 ? .208 : .082,0,.124,.049,.079);
    ball(tail,c,-.003,.022,0,.147,.047,.087).rotation.z=-.69;
    xEye=.303;yEye=type===6 ? .284 : .156;zEye=.131;
  }else if(turtle){
    ball(g,c,.314,.028,0,.149);
    ball(g,ink,-.064,0,0,.352,.225,.252);
    for(let k=0;k<7;k++)ball(g,c,-.064+.259*Math.cos(k*2.4),.07+.051*(k%3),.19*Math.sin(k*2.4),.095,.067,.083);
    xEye=.357;
  }else if(squid){
    ball(g,c,0,.048,0,.327,.304,.302);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      fins.push(ball(g,ink,.237*Math.cos(a),-.176,.237*Math.sin(a),.117,.145,.083));
    }
    xEye=.192;yEye=.086;zEye=.233;
  }else{
    const high=type===2 ? .303 : .211;
    ball(g,c,0,0,0,.382,high,.17);
    ball(g,0xffefd4,.031,-high*.41,0,.318,high*.626,.145);
    ball(g,ink,-.039,high-.027,0,.149,.116,.055).rotation.z=-.668;
    for(const sign of [-1,1])ball(tail,type===1?0xffbc2f:ink,-.063,.079*sign,0,.139,.079,.049).rotation.z=-.728*sign;
    if(type===0)for(const x of [-.176,.094])ball(g,0xfff8e5,x,0,0,.049,.219,.178);
    if(type===2)for(let i=0;i<7;i++)ball(g,ink,.21*Math.sin(i*234),.26*Math.cos(i*53),.141,.026);
  }
  for(const sign of [-1,1]){
    ball(g,0x273350,xEye,yEye,zEye*sign,.043,.053,.033);
    ball(g,0xffffff,xEye+.013,yEye+.017,(zEye+.026)*sign,.013);
    ball(g,0xff8890,xEye-.046,yEye-.069,zEye*sign,.041,.022,.026);
    if(!squid)fins.push(ball(g,bird?ink:turtle?c:ink,-.093,-.067,sign*(bird||turtle ? .21 : .174),.139,.065,.048));
  }
  return {g,tail,fins};
}
export function aquarium(el,animals){
  const p=mount(el,(w,h)=>({w,h,angle:0}));
  const pets=new Map();
  for(const a of animals.values())pets.set(a.id,fish(p,a.type));
  function swim(){
    for(const a of animals.values()){
      const toy=pets.get(a.id);
      if(!toy)continue;
      const {g,tail,fins}=toy;
      const wave=reduced.matches?0:Math.sin(a.phase),bite=Math.sin(a.bite/.48*Math.PI);
      g.position.set((a.x/100-.5)*width,(.5-a.y/100)*height,(a.id%5)*26);
      g.rotation.y=(a.face===1?0:Math.PI)+wave*.186-.177*a.face;
      g.rotation.z=-a.face*Math.atan2(a.vy,14)*.43-bite*(a.bird ? .57 : .118);
      g.scale.setScalar((1+bite*.07)*Math.min(91,width*.21,height*.38));
      tail.rotation.y=wave*.83;
      fins.forEach((fin,i)=>{fin.rotation.z=.58+.32*wave*(i%2?-1:1);});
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
      toys.forEach(({g,tail,fins},i)=>{
        const a=s.school[i];
        g.visible=!!a;
        if(!a)return;
        const face=Math.sign(a.v),wave=reduced.matches?0:Math.sin(s.t*5+i*1.7);
        g.position.set(a.x-360,330-a.y,i*23);
        g.rotation.y=(face===1?0:Math.PI)+wave*.14-face*.16;
        g.rotation.z=-.056*wave;
        g.scale.setScalar(a.needs.length?112:103);
        tail.rotation.y=wave*.81;
        fins.forEach((fin,k)=>{fin.rotation.z=.59+.33*wave*(k%2?-1:1);});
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
  let last;
  return (c,s)=>{
    if(gpu.isContextLost())return false;
    const order=s.show?s.order:s.have,key=order.join(',');
    if(key!==last){
      layers.clear();
      order.forEach((v,i)=>scoop(layers,[0,3,1,5,2][v],1.64+i*.836));
      renderer.render(scene,camera);
      pen.clearRect(0,0,copy.width,copy.height);
      pen.drawImage(canvas,0,0);
      last=key;
    }
    c.drawImage(copy,285,120,w,h);
    return true;
  };
}
