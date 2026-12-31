/* Toy scenes use small local meshes. The camera looks along -Z with +Y down,
 * matching the board on the plane z=0. Static poses share a bounded cache.
 * This software rasterizer also works in iPad browsers without a WebGL context.
 */
(() => {
  'use strict';
  const cache = new Map(), surfaces = new Map();
  const {sin,cos,max,min,sqrt,PI}=Math;
  function rotation(a=0,b=0,c=0) {
    const x=cos(a),u=sin(a),y=cos(b),v=sin(b),z=cos(c),w=sin(c);
    return [z*y,z*v*u-w*x,z*v*x+w*u,w*y,w*v*u+z*x,w*v*x-z*u,-v,y*u,y*x];
  }
  function multiply(a,b){
    const m=[];
    for(let i=0;i<9;i+=3)for(let j=0;j<3;j++)m.push(a[i]*b[j]+a[i+1]*b[j+3]+a[i+2]*b[j+6]);
    return m;
  }
  const unit=(x,y,z)=>{const d=sqrt(x*x+y*y+z*z)||1;return [x/d,y/d,z/d];};
  function mesh(name,build){
    if(surfaces.has(name))return surfaces.get(name);
    const vertices=[],indices=[];
    function patch(n,m,vertex){
      const base=vertices.length;
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        const k=vertices.length;
        vertices.push(vertex(i/n,j/m));
        if(i&&j)indices.push(k-n-2,k-n-1,k,k,k-1,k-n-2);
      }
      // Orient faces toward their vertex normals.
      for(let i=indices.length-n*m*6;i<indices.length;i+=3){
        const a=vertices[indices[i]],b=vertices[indices[i+1]],c=vertices[indices[i+2]];
        const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
        if((y*w-z*v)*a[3]+(z*u-x*w)*a[4]+(x*v-y*u)*a[5]<0){
          const tmp=indices[i];indices[i]=indices[i+2];indices[i+2]=tmp;
        }
      }
    }
    build(patch);
    if(surfaces.size>=96)surfaces.delete(surfaces.keys().next().value);
    const result={vertices,indices};surfaces.set(name,result);return result;
  }
  function bevel(w,h,d,r) {
    return mesh([w,h,d,r].join(':'),patch=>{
      const half=[w*.5,h*.5,d*.5],fine=r>0?3:1;
      for(let i=0;i<3;i++)for(const sign of [-1,1]){
        const j=(i+1)%3,k=(i+2)%3;
        patch(fine,fine,(a,b)=>{
          const pos=[0,0,0],normal=[0,0,0];
          const edge=(u,extent)=>Math.sign(u-.5)*(u===0||u===1?extent:extent-r);
          pos[i]=sign*half[i];pos[j]=edge(a,half[j]);pos[k]=edge(b,half[k]);
          normal[i]=sign;
          if(r>0){
            normal[j]=a===0?-1:a===1?1:0;normal[k]=b===0?-1:b===1?1:0;
            const scale=1/sqrt(1+normal[j]**2+normal[k]**2);
            for(let l=0;l<3;l++)pos[l]+=r*normal[l]*(scale-1);
          }
          return [...pos,...unit(...normal)];
        });
      }
    });
  }
  const sphere=mesh('sphere',patch=>patch(16,10,(i,j)=>{
    const a=i*PI*2,b=(j-.5)*PI,v=[cos(a)*cos(b),sin(a)*cos(b),sin(b)];
    return [...v,...v];
  }));
  function drum(top,n){
    return mesh('drum:'+top+':'+n,patch=>{
      patch(n,1,(i,j)=>{const a=i*PI*2,x=cos(a),y=sin(a),r=j?top:1;return [x*r,y*r,j-.5,...unit(x,y,1-top)];});
      for(const j of [0,1])patch(n,1,(i,k)=>{const a=i*PI*2,r=(j?top:1)*k;return [cos(a)*r,sin(a)*r,j-.5,0,0,j?1:-1];});
    });
  }

  class Studio {
    constructor(width,height,resolution=2){
      const canvas=document.createElement('canvas');
      this.width=width;this.height=height;
      this.w=canvas.width=Math.ceil(width*resolution);
      this.h=canvas.height=Math.ceil(height*resolution);
      this.resolution=resolution;this.canvas=canvas;this.c=canvas.getContext('2d');
      this.image=this.c.createImageData(this.w,this.h);
      this.buffer=new Float32Array(this.w*this.h);
      this.clear();
    }
    clear(pitch=0,yaw=0,roll=0,distance=Infinity){
      this.buffer.fill(-Infinity);this.image.data.fill(0);
      this.distance=distance;
      this.matrix=multiply(rotation(pitch),multiply(rotation(0,yaw),rotation(0,0,roll)));
      return this;
    }
    box(x,y,z,w,h,d,color,r=0,angles){
      const radius=min(r,w*.48,h*.48,d*.48);
      this.draw(bevel(w,h,d,radius),color,x,y,z,1,1,1,angles);
    }
    ball(x,y,z,w,h,d,color,angles){
      this.draw(sphere,color,x,y,z,w,h,d,angles);
    }
    cylinder(x,y,z,r,h,color,angles,ratio=1,n=16){
      this.draw(drum(ratio,n),color,x,y,z,r,r,h,angles);
    }
    draw(surface,color,x,y,z,sx,sy,sz,angles){
      const a=this.matrix,mat=angles?multiply(a,rotation(...angles)):a;
      const tx=a[0]*x+a[1]*y+a[2]*z,ty=a[3]*x+a[4]*y+a[5]*z,tz=a[6]*x+a[7]*y+a[8]*z;
      const hex=parseInt(color.slice(1),16);
      const projected=[];
      for(const p of surface.vertices){
        const px=p[0]*sx,py=p[1]*sy,pz=p[2]*sz;
        const X=tx+mat[0]*px+mat[1]*py+mat[2]*pz,Y=ty+mat[3]*px+mat[4]*py+mat[5]*pz,Z=tz+mat[6]*px+mat[7]*py+mat[8]*pz;
        const k=this.resolution/(1-Z/this.distance);
        const nx=p[3]/sx,ny=p[4]/sy,nz=p[5]/sz,d=sqrt(nx*nx+ny*ny+nz*nz);
        const u=(mat[0]*nx+mat[1]*ny+mat[2]*nz)/d,v=(mat[3]*nx+mat[4]*ny+mat[5]*nz)/d,w=(mat[6]*nx+mat[7]*ny+mat[8]*nz)/d;
        const light=.57+.48*max(0,.13-.47*u-.72*v+.5*w)-.12*v;
        const gloss=60*max(0,-.3*u-.43*v+.85*w)**22+15*max(0,1-w)**3;
        projected.push([this.w/2+X*k,this.h/2+Y*k,Z,light,gloss]);
      }
      const idx=surface.indices;
      for(let i=0;i<idx.length;i+=3)this.face(projected[idx[i]],projected[idx[i+1]],projected[idx[i+2]],hex);
    }
    face(a,b,c,hex){
      const x=a[0],y=a[1],u=b[0]-x,v=b[1]-y,p=c[0]-x,q=c[1]-y,area=u*q-v*p;
      if(area<=.0001)return;
      const left=max(0,Math.floor(min(x,b[0],c[0]))),right=min(this.w-1,max(x,b[0],c[0]));
      const top=max(0,Math.floor(min(y,b[1],c[1]))),bottom=min(this.h-1,max(y,b[1],c[1]));
      const pixels=this.image.data,depth=this.buffer;
      const red=hex>>16,green=(hex>>8)&255,blue=hex&255;
      for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
        const s=((i+.5-x)*q-(j+.5-y)*p)/area,t=((j+.5-y)*u-(i+.5-x)*v)/area,r=1-s-t;
        if(min(s,t,r)<-1e-5)continue;
        const k=i+j*this.w,z=a[2]*r+b[2]*s+c[2]*t;
        if(z<depth[k])continue;
        depth[k]=z;
        const shade=a[3]*r+b[3]*s+c[3]*t,gloss=a[4]*r+b[4]*s+c[4]*t;
        pixels[k*4]=red*shade+gloss;pixels[k*4+1]=green*shade+gloss+2;pixels[k*4+2]=blue*shade+gloss+6;pixels[k*4+3]=255;
      }
    }
    finish(){
      // Contact darkening where one part sits in front of another.
      const z=this.buffer,p=this.image.data,d=this.w;
      for(let i=d*3;i<z.length-d*3;i++)if(p[i*4+3]){
        const threshold=z[i]+3;
        const ao=1-.105*((z[i-3]>threshold)+(z[i+3]>threshold)+(z[i-3*d]>threshold)+(z[i+3*d]>threshold));
        p[i*4]*=ao;p[i*4+1]*=ao;p[i*4+2]*=ao;
      }
      this.c.putImageData(this.image,0,0);
      return this.canvas;
    }
  }
  function model(c,key,x,y,w,h,pose,build,scale=1){
    let canvas=cache.get(key);
    if(!canvas){
      const studio=new Studio(w,h).clear(...pose);build(studio);
      canvas=studio.finish();
      if(cache.size>=40)cache.delete(cache.keys().next().value);
      cache.set(key,canvas);
    }
    c.drawImage(canvas,x-w*scale*.5,y-h*scale*.5,w*scale,h*scale);
  }
  function shadow(c,x,y,w,h){
    c.save();c.translate(x,y);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'#14273b6b');g.addColorStop(.6,'#132e4640');g.addColorStop(1,'#132e4600');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function paint(c,x,y,w,h,r,fill){
    c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function park(c,level,x,y,size,theme=0){
    const palette=[
      ['#6ec8ba','#30939c','#96d380','#b1df88','#478b68','#275957'],
      ['#95dcf8','#5399cf','#9cbed2','#afd0e1','#6689a7','#435972'],
      ['#ffdaa4','#eaa47d','#e7c78a','#f1d994','#b88656','#705352']
    ][theme];
    const sky=c.createLinearGradient(0,0,0,800);sky.addColorStop(0,palette[0]);sky.addColorStop(1,palette[1]);
    c.fillStyle=sky;c.fillRect(0,0,720,800);
    // Dappled water and shoreline. Seed with the board number, never the simulation RNG.
    for(let i=0;i<100;i++){
      const px=(i*67+level*73)%741-10,py=(i*151+level*53)%800;
      paint(c,px,py,8+i%8*4,2+i%3,4,'#ffffff49');
      if(i%2)paint(c,px+10,py+7,12,2,2,'#ffffff35');
    }
    const w=x.w*size,h=x.h*size;
    paint(c,x.x-17,y-6,w+34,h+40,30,'#13395630');
    paint(c,x.x-12,y-7,w+24,h+32,24,palette[5]);
    paint(c,x.x-12,y-8,w+24,h+26,24,palette[4]);
    paint(c,x.x-12,y-12,w+24,h+23,24,'#fbf1cd');
    paint(c,x.x-5,y-5,w+10,h+10,19,palette[4]);
    for(let j=0;j<x.h;j++)for(let i=0;i<x.w;i++){
      const u=x.x+i*size,v=y+j*size;
      paint(c,u+.5,v+.5,size-1,size-1,Math.min(9,size*.11),palette[2+(i+j)%2]);
      paint(c,u+4,v+2,size-8,2,1,'#ffffff45');
      if((j*7+i+level)%5===0){
        for(let k=0;k<3;k++)paint(c,u+8+5*k,v+size-8-k%2*4,3,3,1,palette[4]+'65');
      }
    }
  }
  function title(c,text,level,top=44){
    paint(c,128,top-31,464,60,27,'#16425944');paint(c,128,top-36,464,60,28,'#fffcf0');
    paint(c,138,top-27,98,42,20,'#215872');c.textAlign='center';c.font='bold 21px system-ui';
    c.fillStyle='#fff8db';c.fillText('第 '+(level+1)+' 关',187,top+2);
    c.fillStyle='#244b5a';c.font='bold 24px system-ui';c.fillText(text,409,top+3);
  }
  function crate(c,x,y,scale=1,done=false){
    shadow(c,x+4,y+15,39*scale,31*scale);
    model(c,'crate:'+done,x,y,76,82,[.49,-.08],m=>{
      m.box(0,0,0,56,53,31,done?'#448a65':'#aa602f',5);
      m.box(0,0,16,50,45,4,done?'#9cda75':'#f4ac54',2);
      for(const a of [-1,1]){
        m.box(0,a*23,18,55,6,6,'#ffc768',2);
        m.box(a*24,0,18,6,42,6,'#ffd37f',2);
        m.box(0,0,18,8,57,5,done?'#def998':'#ca723b',2,[0,0,a*.75]);
        for(const b of [-1,1])m.ball(22*a,22*b,21,1.8,1.8,1.5,'#905446');
      }
    },scale);
  }
  function animal(c,x,y,color,kind,face=2,scale=1){
    const bear=kind==='bear',pilot=kind==='pilot';
    const yaw=[0,.38,0,-.38][face];
    shadow(c,x+1,y+18*scale,28*scale,11*scale);
    model(c,kind+color+face,x,y,70,72,[face===0?-.18:.06,yaw],m=>{
      m.ball(0,0,0,21,20,17,color);
      for(const sign of [-1,1]){
        m.ball(sign*11,17,0,9,5,9,pilot?'#f49a47':color);
        if(!pilot){
          m.ball(sign*14,-15,0,8,bear?8:11,5,color,[0,0,sign*.3]);
          m.ball(sign*14,-15,3,5,6,3,bear?'#fdaf90':'#ffdaa6');
        }else{
          m.box(0,-14,4,42,9,26,'#ffd356',4);
          m.box(0,-14,18,8,8,3,'#ffecca',2);
        }
        m.ball(sign*8,-3,15,4,5,3,'#263049');
        m.ball(sign*9,-5,17.5,1.45,1.5,1,'#fffced');
        m.ball(sign*14,4,12,4,2.5,2,'#ff9a94');
      }
      if(bear){
        m.ball(0,6,15,10,7.5,3,'#ffdcad');
        m.ball(0,4,19,3.8,2.6,2,'#3f2834');
        m.box(0,15,6,35,6,16,'#ff6656',3);
      }else m.ball(0,5,16,3,2.2,2,'#624468');
    },scale);
  }
  window.Extra3D={Studio,model,shadow,park,title,crate,animal,paint};
})();
