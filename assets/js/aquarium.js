'use strict';
// Runtime positions deliberately stay separate from the saved aquarium arrangement.
window.createAquarium = function ({state, paused, eat}) {
  const animals=new Map(), pellets=[], parts=new WeakMap();
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  let swim,tank,last=0,serial=0,eaten=0,width=0,height=0,raf=0;
  const artwork=new Map();
  const resize=new ResizeObserver(entries=>{
    for(const entry of entries)if(entry.target===tank){
      width=entry.contentRect.width;height=entry.contentRect.height;
      for(const a of animals.values())paint(a);
      for(const p of pellets)paintFood(p);
      wake();
    }
  });
  function paintFood(p){p.el.style.transform=`translateY(${p.y*height/100}px) translate(-50%,-50%)`;}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function art(type){
    if(artwork.has(type))return artwork.get(type);
    const bird=type===5||type===6, color=['#ffb653','#70bce4','#ecc968','#8baabc','#d99ddc','#ffe179','#fff9ed','#86b77c'][type];
    const body=bird?`<ellipse cx="46" cy="43" rx="28" ry="17"/><path d="M59 43 Q${type===6?'38 6 66 8':'58 12 72 20'} Q88 24 76 38L70 49Z"/><path d="M77 27l17 6-18 5" fill="#ed9850"/>`:`<ellipse cx="50" cy="38" rx="32" ry="${type===2?26:20}"/><path d="M73 41q8 5 14-2" fill="none" stroke="#885d54" stroke-width="2"/>`;
    const svg=`<svg viewBox="0 0 100 76" aria-hidden="true"><g class="animal-body" fill="${color}" stroke="#466b76" stroke-width="1.5"><g class="animal-tail">${bird?'<path d="M28 42L9 31l8 21Z"/>':type===4?'<path d="M30 45q-22 25-25 7m37-7q-13 30-20 17m34-17q0 30-12 21" fill="none" stroke-width="7"/>':'<path d="M25 38L3 19v38Z"/>'}</g>${body}<g class="animal-fin"><path d="M48 37q-19 6-10 17 15-2 20-13" fill="${bird?'#efd8a4':'#ffffff88'}"/></g>${type===7?'<ellipse cx="43" cy="36" rx="23" ry="18" fill="#548c62"/><path d="M23 33h40M44 19v34" stroke="#bfd493"/>':''}<circle cx="${bird?75:70}" cy="${bird?26:31}" r="3" fill="#263d49" stroke="none"/><circle cx="${bird?76:71}" cy="${bird?25:30}" r="1" fill="white" stroke="none"/></g></svg>`;
    artwork.set(type,svg);return svg;
  }
  function paint(a){
    if(!a.el)return;
    a.el.style.transform=`translate(${a.x*width/100}px,${a.y*height/100}px) translate(-50%,-50%) scaleX(${a.face})`;
    const view=parts.get(a);
    const wave=reduced.matches?0:Math.sin(a.phase),bite=a.bite>0?Math.sin(a.bite/.48*Math.PI):0;
    view.tail.style.transform=`rotate(${wave*19}deg) scaleX(${1-Math.abs(wave)*.18})`;
    view.fin.style.transform=`rotate(${wave*25}deg)`;
    view.body.style.transform=`translateY(${a.bird?bite*7:0}px) rotate(${a.bird?bite*17:wave*2}deg) scale(${1+bite*.1},${1-bite*.08})`;
    if(view.eating!==(a.bite>0)){view.eating=a.bite>0;a.el.classList.toggle('eating',view.eating);}
  }
  // Keep new pets out of one another's silhouettes. Runtime spacing uses
  // pixels so that landscape and tall tanks give equally usable tap targets.
  function arrive(f,bird){
    const size=Math.min(91,width*.21,height*.38);
    let x=f.x,y=bird?16:Math.max(f.y,32),best=-1;
    for(let i=0;i<24;i++){
      const cx=i?12+(i*37+f.id*29)%76:x;
      const cy=bird?16:i?32+(i*17+f.id*11)%46:y;
      let space=Infinity;
      for(const a of animals.values()){
        const dx=(cx-a.x)*width/100,dy=(cy-a.y)*height/70;
        space=Math.min(space,dx*dx+dy*dy);
      }
      if(space>best){x=cx;y=cy;best=space;}
      if(best>size*size*1.08)break;
    }
    return {id:f.id,type:f.type,bird,x,y,vx:0,vy:0,face:1,turn:0,phase:f.id*1.739,bite:0,wander:0};
  }
  function sync(){
    const next=document.getElementById('tank');if(next!==tank){resize.disconnect();tank=next;if(tank)resize.observe(tank);}if(!tank){suspend();return;}
    width=tank.clientWidth;height=tank.clientHeight;
    const s=state();
    for(const [key] of animals)if(!s.fish.some(f=>f.id===key))animals.delete(key);
    for(const f of s.fish){
      const bird=f.type===5||f.type===6;
      let a=animals.get(f.id);
      if(!a){a=arrive(f,bird);animals.set(f.id,a);}
      const el=tank.querySelector(`[data-action="fish"][data-value="${f.id}"]`);
      if(a.el!==el){a.el=el;a.el.innerHTML=art(f.type);a.el.classList.toggle('surface-bird',bird);
        a.el.style.left='0';a.el.style.top='0';
        parts.set(a,{tail:a.el.querySelector('.animal-tail'),fin:a.el.querySelector('.animal-fin'),body:a.el.querySelector('.animal-body')});}paint(a);
    }
    for(const p of pellets){tank.append(p.el);}
    swim=null;
    import('./miniatures.js').then(art=>{
      if(next.isConnected&&next===tank)swim=art.aquarium(tank,animals);
    }).catch(()=>next.classList.remove('modeled'));
    if(paused())suspend();else wake();
  }
  function feed(x=50,y=40){
    if(!tank||paused())return false;
    for(let i=0;i<10;i++){
      const angle=Math.random()*Math.PI*2,r=Math.sqrt(Math.random());
      // A small floating share lets surface birds eat wherever the child taps.
      const p={id:serial++,x:clamp(x+Math.cos(angle)*r*13,10,90),y:clamp(i<3?17+Math.random()*5:y+Math.sin(angle)*r*9,17,80),age:0,floating:i<3,el:document.createElement('i')};
      p.el.className='food-dot';p.el.style.left=`${p.x}%`;p.el.style.top='0';paintFood(p);tank.append(p.el);pellets.push(p);
    }
    while(pellets.length>60)pellets.shift().el.remove();wake();return true;
  }
  function active(){return tank&&tank.isConnected&&!paused()&&!document.hidden&&(animals.size||pellets.length);}
  function suspend(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
  function wake(){if(!raf&&active()){last=0;raf=requestAnimationFrame(tick);}}
  function tick(now){
    raf=0;const dt=last?Math.min(.04,(now-last)/1000):0;last=now;
    if(active()){
      for(let i=pellets.length-1;i>=0;i--){const p=pellets[i];p.age+=dt;if(p.age>24){p.el.remove();pellets.splice(i,1);continue;}if(!p.floating&&p.y<83){p.y=Math.min(83,p.y+dt*.65);paintFood(p);}}
      for(const a of animals.values()){
        a.bite=Math.max(0,a.bite-dt);
        let target=null,best=Infinity;
        for(const p of pellets){if(a.bird&&!p.floating)continue;const dx=p.x-a.x,dy=p.y-a.y,d=dx*dx+dy*dy;if(d<best){best=d;target=p;}}
        a.wander-=dt;
        if(a.wander<=0){a.tx=12+Math.random()*76;a.ty=a.bird?16:30+Math.random()*45;a.wander=3+Math.random()*4;}
        const tx=target?target.x-a.face*5:a.tx,ty=target?(a.bird?17:target.y):a.ty;
        const dx=tx-a.x,dy=ty-a.y,d=Math.hypot(dx,dy);
        const speed=a.bite>0?0:Math.min(target?24:6,d*2.2),blend=1-Math.exp(-dt*(target?3:1.8));
        let vx=d?dx/d*speed:0,vy=d?dy/d*speed:0;
        if(!target&&!a.bite){
          const range=Math.min(92,width*.21,height*.38);
          for(const other of animals.values()){
            if(other===a||a.bird&&!other.bird)continue;
            const dx=(a.x-other.x)*width/100,dy=(a.y-other.y)*height/70;
            const gap=Math.sqrt(dx*dx+dy*dy);
            if(gap>=range)continue;
            const nudge=15*(1-gap/range)/Math.max(gap,.1);
            vx+=dx*nudge;
            if(!a.bird)vy+=dy*nudge;
          }
        }
        a.vx+=(clamp(vx,-24,24)-a.vx)*blend;
        a.vy+=(clamp(vy,-24,24)-a.vy)*blend;
        a.x=clamp(a.x+a.vx*dt,9,91);a.y=clamp(a.y+a.vy*dt,a.bird?15:20,a.bird?19:82);
        if(Math.abs(a.vx)>1.2)a.face=a.vx>0?1:-1;
        const heading=a.face===1?0:1;
        a.turn=reduced.matches?heading:a.turn+clamp(heading-a.turn,-dt/.29,dt/.29);
        a.phase+=dt*(2+Math.hypot(a.vx,a.vy)*.65);
        if(target&&a.bite===0&&Math.hypot(target.x-(a.x+a.face*5),target.y-(a.bird?21:a.y))<4){
          target.el.remove();pellets.splice(pellets.indexOf(target),1);a.bite=.48;eaten++;eat(a.type);
        }
        paint(a);
      }
      swim?.();
    }
    if(active())raf=requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',()=>document.hidden?suspend():wake());
  window.addEventListener('pagehide',suspend);window.addEventListener('pageshow',wake);
  return {sync,feed,wake,suspend,scheduling:()=>({raf:!!raf}),reset:()=>{suspend();animals.clear();pellets.splice(0).forEach(p=>p.el.remove());},snapshot:()=>({eaten,food:pellets.map(({x,y,floating})=>({x,y,floating})),animals:[...animals.values()].map(({el,...a})=>({...a}))})};
};
