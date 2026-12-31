// Ground coordinates map one-to-one to hit tests. Height is projected towards
// the back of the board. Mesh instances share geometry, lights and GPU buffers.
import * as T from '../../../games/pawarcher/three.js';

function rounded() {
  const g = new T.BoxGeometry(2,2,2,6,6,6);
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
  const clay=new T.MeshPhongMaterial({shininess:26,specular:0x20202b});
  const shadow=new T.MeshBasicMaterial({map:shadeMap(),transparent:true,depthWrite:false});
  const shapes={
    ball:()=>new T.SphereGeometry(1,20,14),
    rock:()=>new T.DodecahedronGeometry(1,0),
    box:rounded,
    disk:()=>new T.CylinderGeometry(1,1,2,32),
    cone:()=>new T.ConeGeometry(1,2,12),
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
  function buddy(kind,x,y,r,h=0,coat){
    const frog=kind==='frog',wolf=kind==='wolf',rabbit=kind==='rabbit',sheep=kind==='sheep';
    const color=coat||({frog:'#83d44c',wolf:'#63728b',rabbit:'#fff5ea',sheep:'#ffd09b',cat:'#ffae59',bear:'#c87944'})[kind];
    const depth=h+r*1.08;
    // Place face details along the view normal so eyes stay readable on phones.
    const bead=(dx,dy,z,a,b,c,tint,roll=0)=>ball(x+r*dx,y+r*cos*(cos*dy+sin*z),depth+r*(-sin*dy+cos*z),a*r,c*r,b*r,tint,roll,tilt-Math.PI/2);
    shade(x,y+r*.15,1.25*r,1.08*r,h+.6);
    for(const d of [-1,1]){
      bead(d*.48,.62,-.44,.32,.28,.27,sheep?ink:color);
      if(rabbit){
        bead(d*.43,-.84,-.05,.26,.62,.22,color,d*.22);
        bead(d*.43,-.88,.11,.12,.39,.12,'#ff919c',d*.22);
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
      bead(ex,ey,z+.09,.103,.147,.104,ink);
      bead(ex-.027,ey-.044,z+.18,.038,.047,.035,'white');
      bead(d*.56,.21,.58,.145,.08,.065,'#ff8b86');
    }
    if(!frog)bead(0,.23,.8,.125,.086,.08,ink);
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
