// Ground coordinates map one-to-one to hit tests. Height is projected towards
// the back of the board. Mesh instances share geometry, lights and GPU buffers.
import * as T from '../../../games/pawarcher/three.js';

function rounded() {
  const g = new T.BoxGeometry(2,2,2,8,8,8);
  const {position, normal} = g.attributes;
  const p = new T.Vector3(), n = new T.Vector3();
  for(let i=0;i<position.count;i++) {
    p.fromBufferAttribute(position,i);
    n.copy(p).clampScalar(-.67,.67);
    p.sub(n).normalize();
    normal.setXYZ(i,p.x,p.y,p.z);
    n.addScaledVector(p,.33);
    position.setXYZ(i,n.x,n.y,n.z);
  }
  return g;
}

function shadeMap() {
  const c=document.createElement('canvas');
  c.width=c.height=64;
  const g=c.getContext('2d'), grad=g.createRadialGradient(32,32,2,32,32,32);
  grad.addColorStop(0,'#fffa');
  grad.addColorStop(.55,'#fff6');
  grad.addColorStop(1,'#fff0');
  g.fillStyle=grad;
  g.fillRect(0,0,64,64);
  return new T.CanvasTexture(c);
}

export function table(width,height,tilt=.48,resolution=1.5) {
  const canvas=document.createElement('canvas');
  canvas.className='miniatures';
  canvas.setAttribute('aria-hidden','true');
  Object.assign(canvas.style,{position:'absolute',inset:'0',pointerEvents:'none',width:'100%',height:'100%'});
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context)return null;
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setSize(width*resolution,height*resolution,false);
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,1,4000);
  const cos=Math.cos(tilt), sin=Math.sin(tilt);
  camera.position.set(width/2,1800*cos,height/2/cos+1800*sin);
  camera.lookAt(width/2,0,height/2/cos);
  const sunlight=new T.DirectionalLight(0xfff0d2,2.02), rim=new T.DirectionalLight(0xc5edff,1.25);
  sunlight.position.set(-.62,1,-.44);
  rim.position.set(.75,.45,.4);
  scene.add(new T.HemisphereLight(0xfff8ff,0xffd0d4,1.56),sunlight,rim);
  const clay=new T.MeshPhongMaterial({shininess:36,specular:0x343143});
  const shadow=new T.MeshBasicMaterial({map:shadeMap(),transparent:true,depthWrite:false});
  const shapes={
    ball:()=>new T.SphereGeometry(1,28,18),
    rock:()=>new T.DodecahedronGeometry(1,0),
    box:rounded,
    disk:()=>new T.CylinderGeometry(1,1,2,32),
    cone:()=>new T.ConeGeometry(1,2,24),
    hoop:()=>new T.TorusGeometry(1,.083,8,48).rotateX(-Math.PI/2),
    shade:()=>new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)
  };
  const batches=new Map(),colors=new Map(),dummy=new T.Object3D();
  function part(kind,x,y,h,rx,ry,rh,paint,roll=0,pitch=0,yaw=0) {
    let b=batches.get(kind);
    if(!b){
      b={geometry:shapes[kind](),count:0,items:[],capacity:0};
      batches.set(kind,b);
    }
    if(!colors.has(paint))colors.set(paint,new T.Color(paint));
    dummy.position.set(x,h,y/cos);
    dummy.rotation.set(pitch,yaw,roll,'YXZ');
    dummy.scale.set(rx,rh,ry);
    dummy.updateMatrix();
    const i=b.count++;
    const entry=b.items[i] ||= {transform:new T.Matrix4()};
    entry.transform.copy(dummy.matrix);
    entry.paint=colors.get(paint);
  }
  function begin(){
    for(const b of batches.values())b.count=0;
  }
  function end(){
    for(const [name,b] of batches){
      if(b.count>b.capacity){
        if(b.mesh){scene.remove(b.mesh);b.mesh.dispose()}
        b.capacity=2**Math.ceil(Math.log2(Math.max(16,b.count)));
        b.mesh=new T.InstancedMesh(b.geometry,name==='shade'?shadow:clay,b.capacity);
        b.mesh.frustumCulled=false;
        scene.add(b.mesh);
      }
      b.mesh.count=b.count;
      for(let i=0;i<b.count;i++){
        b.mesh.setMatrixAt(i,b.items[i].transform);
        b.mesh.setColorAt(i,b.items[i].paint);
      }
      b.mesh.instanceMatrix.needsUpdate=true;
      b.mesh.instanceColor.needsUpdate=true;
    }
    renderer.render(scene,camera);
  }
  const shape=kind=>part.bind(null,kind);
  const ball=shape('ball'),disk=shape('disk'),box=shape('box'),cone=shape('cone');
  function shade(x,y,rx,ry,h=.5){part('shade',x+rx*.11,y+ry*.12,h,rx,ry,1,'#1e293e')}
  const ink='#36243a',cream='#fff2d8';
  function buddy(kind,x,y,r,h=0,coat,pose={}){
    const {step=0, rise=0, look=0, blink=0, smile=0}=pose;
    const frog=kind==='frog',wolf=kind==='wolf',rabbit=kind==='rabbit',sheep=kind==='sheep';
    const color=coat||({frog:'#83d44c',wolf:'#63728b',rabbit:'#fff5ea',sheep:'#ffd09b',cat:'#ffae59',bear:'#c87944'})[kind];
    const depth=h+r*(1.08+rise);
    // Place face details along the view normal so eyes stay readable on phones.
    const bead=(dx,dy,z,a,b,c,tint,roll=0)=>ball(x+r*dx,y+r*cos*(cos*dy+sin*z),depth+r*(-sin*dy+cos*z),a*r,c*r,b*r,tint,roll,tilt-Math.PI/2);
    shade(x,y+r*.15,1.25*r,1.08*r,h+.6);
    for(const d of [-1,1]){
      const foot=.7+d*step*.19;
      bead(d*.47,foot,-.29,.28,.27,.29,sheep?ink:color,d*step*.46);
      if(!sheep)bead(d*.47,foot+.076,-.06,.17,.109,.064,cream);
      bead(d*.71,.42-d*step*.18,.18,.183,.232,.225,sheep?cream:color,d*.43+step*.45);
      if(rabbit){
        bead(d*.43,-.84,-.05,.26,.62,.22,color,d*.22+step*.16);
        bead(d*.43,-.88,.11,.12,.39,.12,'#ff919c',d*.22+step*.16);
      }else if(wolf||kind==='cat'){
        cone(x+d*r*.59,y-r*.28,depth+r*.45,.4*r,.4*r,.55*r,color,-d*.38,-.63);
        bead(d*.62,-.61,.32,.14,.26,.1,'#ffab9d',-d*.38);
      }else if(!frog){
        bead(d*.67,-.44,-.06,.36,.37,.29,color);
        bead(d*.69,-.44,.13,.21,.22,.15,'#ff9882');
      }
    }
    if(sheep)for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      bead(Math.cos(a)*.7,Math.sin(a)*.61,-.05,.39,.4,.42,'#fff9ed');
    }
    bead(0,.04,.02,sheep?.72:.96,sheep?.67:.8,.72,color);
    bead(0,.37,.54,frog?.74:.54,.36,.21,cream);
    for(const d of [-1,1]){
      const ex=d*(frog?.46:.35),ey=frog?-.49:.01,z=frog?.43:.7;
      if(frog)bead(ex,ey,.1,.36,.4,.34,color);
      if(frog)bead(ex,ey,.33,.27,.3,.24,'#ffffff');
      const gaze=ex+look*.062;
      bead(gaze,ey,z+.09,.113,.152-blink*.124,.11,ink);
      if(blink<.65){
        bead(gaze-.026,ey-.046,z+.186,.043,.048,.04,'white');
        bead(gaze+.035,ey+.054,z+.187,.023,.021,.018,'#a3ffff');
      }
      if(wolf||kind==='bear')bead(ex,-.205,.705,.125,.036,.032,wolf?ink:'#7e402a',d*.24);
      if(kind==='cat'){
        for(let j=0;j<2;j++)bead(d*.77,.26+j*.12,.622,.19,.021,.022,'#92452c',d*(.17-j*.33));
        bead(d*.204,-.535,.479,.055,.161,.042,'#b4602b',d*.37);
      }
      if(frog)bead(d*.116,.199,.777,.037,.048,.025,'#425444');
      bead(d*.56,.21,.58,.145,.08,.065,'#ff8b86');
    }
    if(!frog){
      bead(look*.04,.23,.8,.126,.089,.082,rabbit||kind==='cat'?'#d96462':ink);
      bead(look*.04-.03,.208,.876,.037,.022,.017,'#ffe4ce');
    }
    if(smile>0)bead(0,.45,.75,.136,.105*smile,.038,'#e8586a');
    for(const d of [-1,1])bead(d*.075,.38,.77,.094,.033,.04,ink,d*.32);
    if(sheep)for(const d of [-1,0,1])bead(d*.28,-.49,.45,.24,.22,.22,'#fff9ed');
  }
  function flower(x,y,h,r,col='#fffceb'){
    for(let j=0;j<5;j++)ball(x+r*.62*Math.cos(1.257*j),y+r*.62*Math.sin(1.257*j),h,r*.48,r*.48,r*.3,col);
    ball(x,y,h+r*.2,r*.5,r*.5,r*.4,'#ffad2d');
  }
  function pine(x,y,h,r){
    shade(x,y,r*1.25,r,h+.4);
    disk(x,y,h+r*.46,r*.23,r*.23,r*.46,'#aa613f');
    cone(x,y,h+r*1.1,r,r,r,'#208878');
    cone(x,y,h+r*1.76,r*.79,r*.79,r*.94,'#4cbc78');
    cone(x,y,h+r*2.32,r*.52,r*.52,r*.76,'#9ad260');
  }
  return {canvas,begin,end,ball,box,cone,disk,shade,buddy,flower,pine,rock:shape('rock'),hoop:shape('hoop'),cos,sin};
}
