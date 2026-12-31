import {table} from '../../assets/js/fair/table.js';

export function pasture(root,refresh){
  const t=table(600,600,.51);
  if(!t)return;
  const {box,ball,rock,flower,buddy,shade,pine}=t;
  const toggle=on=>root.classList.toggle('has-models',on);
  t.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();toggle(false)});
  t.canvas.addEventListener('webglcontextrestored',()=>{toggle(true);refresh()});
  toggle(true);
  function draw(l,r,moving={}) {
    if(!root.classList.contains('has-models'))return;
    if(!t.canvas.isConnected) root.prepend(t.canvas);
    t.begin();
    const u=600/l.n;
    const at=i=>[(i%l.n+.5)*u,(Math.floor(i/l.n)+.5)*u];
    const palettes=[['#c4e97d','#aedc60'],['#ffe396','#f3c979'],['#9ce9cc','#7ddbb8']];
    const meadow=palettes[Math.floor(r.level/5)%3];
    for(let i=0;i<l.n*l.n;i++) {
      const [x,y]=at(i);
      box(x,y,-8,u*.495,u*.57,8,meadow[(i+Math.floor(i/l.n))%2]);
      if(l.rocks.includes(i)){
        shade(x,y,.48*u,.5*u);
        rock(x-u*.08,y+u*.07,u*.17,u*.34,u*.36,u*.29,'#64788a',.3,i*.6);
        rock(x+u*.19,y+u*.17,u*.1,u*.17,u*.2,u*.16,'#8da6a0');
        if(i%3)pine(x+u*.15,y-u*.04,2,u*.183);
        else flower(x-u*.27,y+u*.28,4,u*.084);
      }else if(i===l.pen) {
        box(x,y+14,14,u*.33,u*.3,17,'#fff1c7');
        box(x,y+17,30,u*.4,u*.26,15,'#ee6155',0,-.6);
        box(x,y+u*.37,12,u*.11,u*.08,13,'#a66945');
        for(const d of [-1,1]){
          box(x+d*u*.21,y+u*.31,20,u*.057,u*.053,6,'#56b0ca');
          box(x+d*u*.21,y+u*.33,20,1,u*.053,6,'#fff6cd');
        }
        box(x+u*.2,y+8,44,6,6,11,'#a54e31');
      }else if(i%4===0)flower(x+u*.3,y-u*.29,5,u*.075,'#fff9e6');
      else for(const d of [-1,1])ball(x-.3*u+d*4,y+.23*u,4,3,3,8,'#64b857',-d*.45);
    }
    for(const edge of r.fences){
      const [a,b]=edge.split('-').map(Number),vertical=b-a===1;
      const [x,y]=at(a), cx=x+(vertical?u*.5:0), cy=y+(vertical?0:u*.5);
      for(let d=-1;d<=1;d++)box(cx+(vertical?0:d*u*.3),cy+(vertical?d*u*.3:0),13,6,7,13,'#874f30');
      box(cx,cy,21,vertical?5:u*.4,vertical?u*.44:6,5,'#ffae5a');
    }
    for(const [team,list] of [['wolf',l.wolves],['sheep',l.sheep]])list.forEach((p,i)=>{
      if (team==='sheep'&&r.won&&l.pen!=null)p=l.pen;
      const pose=moving[team+'-'+i];
      const [x,y]=pose?[pose.x*u,pose.y*u]:at(p);
      buddy(team,x,y+u*.17,u*.356,2,null,pose);
    });
    t.end();
  }
  return draw;
}
