import {table} from './fair/table.js';

// Keep accessible button cells and SVG health bars in front of the 3D scene.
export function castle(cells, refresh) {
  const stage=table(800,500,.58,1.25);
  if(!stage)return;
  const {box,ball,cone,disk,hoop,rock,buddy,flower,shade}=stage;
  const C=DefenseCore;
  const palette=['#56bb70','#f55996','#37b7f2'];
  const navy='#354079',cream='#ffefca',gold='#ffb435';
  cells.before(stage.canvas);
  const field=cells.parentElement;
  const toggle=enabled=>field.classList.toggle('has-models',enabled);
  stage.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();toggle(false)});
  stage.canvas.addEventListener('webglcontextrestored',()=>{toggle(true);refresh()});
  toggle(true);

  function turret(x,y,type,level,shot,heading=Math.PI/2) {
    const color=palette[type],h=46+level*7;
    shade(x,y+8,51,52,3);
    box(x,y+11,11,34,34,9,navy);
    disk(x,y+11,h/2,26,26,h/2,color);
    for(let i=0;i<level;i++)disk(x,y+11,18+9*i,27,27,2,gold);
    disk(x,y+11,h-2,34,34,7,cream);
    const recoil=shot?Math.sin(Math.PI*(shot/.48)**3):0;
    const z=h+23-recoil*8;
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      ball(x+28*Math.cos(a),y+11+24*Math.sin(a),h+3,3,3,3,gold);
    }
    if(type===0){
      ball(x,y+11,z,24,25,23,color);
      const yaw=Math.PI/2-heading;
      function barrel(distance,r,length,tint){
        const q=distance-recoil*8;
        disk(x+q*Math.cos(heading),y+11+q*Math.sin(heading)*stage.cos,z+q*.38,r,r,length,tint,0,1.21,yaw);
      }
      barrel(25,11,18,navy);barrel(31,12,3,cream);
      barrel(42,14,5,gold);barrel(47,9,1,recoil>.45?'#fff67b':'#241928');
    } else if(type===1){
      ball(x,y+11,z,27,27,27,color);
      for(let d of [-1,1])ball(x+19*d,y, z+13,12,12,12,'#ff98d9');
      ball(x-8,y+9,z+25,8,6,3,cream);
      for(const d of [-1,1])ball(x+d*10,y+28,z+16,4,4,6,navy);
      ball(x,y+34,z+12,5,5,4,gold);
    } else {
      rock(x,y+11,z,23,23,35,color,0,0,recoil*.75);
      hoop(x,y+11,z+3,26+recoil*6,26+recoil*6,21,cream);
      for (let d of [-1,1])rock(x+19*d,y+14,z-6,12,13,21,'#8ffaff',-d*.46);
    }
  }
  function gate(x,y) {
    box(x,y+12,22,41,28,22,cream);
    box(x,y+33,19,15,10,21,navy);
    for(let d of [-1,1]){
      disk(x+29*d,y+12,32,15,16,32,'#fff1bb');
      cone(x+29*d,y+12,76,21,21,20,'#fa6164');
    }
    disk(x,y+12,68,2,2,34,navy);
    box(x+10,y+12,97,10,5,10,gold,0,-.75);
  }
  let previous='';
  return (s,fx,selected,reduced)=>{
    if(!field.classList.contains('has-models'))return;
    const key=[selected,s.phase,...s.towers.map(t=>[t.cell,t.type,t.level]),s.enemies.length,Math.floor(fx.time*30)].join('/');
    if(previous===key && s.phase==='running')return;
    previous=key;
    stage.begin();
    box(400,250,-20,410,320,10,'#508962');
    for(let i=0;i<40;i++){
      const {x:col,y:row}=C.point(i), x=100*col,y=100*row;
      if(C.buildable(s.id,i)){
        box(x,y,-7,49,58,10,i===selected?'#ffdd6e':i%2?'#afe460':'#8cd760');
        if(i%3===1)flower(x+32,y+30,6,10);
        else for(let d of [-1,1])ball(x+29+d*4,y+28,8,3,4,10,'#54b460',-d*.55);
        const t=s.towers.find(v=>v.cell===i);
        if(t)turret(x,y,t.type,t.level,reduced?0:fx.shots[i],fx.headings?.[i]);
        else {
          disk(x,y,5,26,31,3,'#7abe55');
          box(x,y,10,14,4,2,cream);
          box(x,y,10,4,16,2,cream);
        }
      }else{
        box(x,y,-6,50,60,6,i%2?'#fac381':'#f8c98a');
        for(let k=0;k<5;k++){
          const dx=(i*17+k*7)%79-40,dy=(i*9+k*3)%20-40;
          disk(x+dx,y+(k%2?dy:-dy),1,5,4,1,'#e5aa68');
        }
        if(i===39)gate(x,y);
        if([0,3,7,17,21,16,33,36].includes(i)){
          const a=C.point(C.path[C.path.indexOf(i)+1]);
          const dir=Math.atan2(a.y-row,a.x-col);
          for(let d of [-1,1])box(x-8*d*Math.sin(dir),y+8*d*Math.cos(dir),3,14,5,2,cream,0,0,-dir+d*.75);
        }
      }
    }
    for(const e of s.enemies) {
      const p=C.position(s,e),x=p.x*100,y=p.y*100+16;
      const r=({boss:35,swarm:18,runner:22})[e.kind]||27;
      const type=({boss:'wolf',runner:'rabbit',armor:'cat',swarm:'frog'})[e.kind]||'bear';
      const phase=reduced?0:e.p*(type==='rabbit'?9:6)+e.id;
      const step=Math.sin(phase);
      const next=C.point(C.path[Math.min(C.path.length-1,Math.floor(e.p)+1)]);
      const hurt=reduced?0:Math.sin(Math.PI*(fx.hurt[e.id]||0)/.18);
      const pose={step,look:reduced?0:Math.sign(next.x-p.x),blink:hurt,rise:step*step*.24-.12*hurt};
      buddy(type,x,y,r,1,fx.hurt[e.id]?'#ff9f91':e.slow?'#9cceff':null,pose);
      if(e.kind==='armor'||e.kind==='boss')hoop(x,y,22,r*1.1,r*1.22,36,e.kind==='boss'?gold:'#9eaddd');
    }
    stage.end();
  };
}
