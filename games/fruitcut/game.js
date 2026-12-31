'use strict';
(() => {
  const E=FruitCutEngine,$=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d');
  let state=E.create(),sound=true,bests={relax:0,challenge:0},particles=[],halves=[],labels=[],pointers=new Map(),last=0,toastTime=0,pending=null;
  let view={scale:1,x:0,y:0,width:900,height:650};
  let frameId=0,background=null,shownTime=-1,toastVisible=false;
  const timeEl=$('time'),toastEl=$('toast'),calm=matchMedia('(prefers-reduced-motion: reduce)');
  function syncAnimation(){
    const active=state.status==='playing'&&!document.hidden;
    if(active&&!frameId)frameId=requestAnimationFrame(frame);
    else if(!active&&frameId){cancelAnimationFrame(frameId);frameId=0;}
  }
  function updateTime(){const next=Math.ceil(state.time);if(next!==shownTime){shownTime=next;timeEl.textContent=next;}}
  function updateToast(){const visible=toastTime>0;if(visible!==toastVisible){toastVisible=visible;toastEl.classList.toggle('visible',visible);}}
  try{sound=localStorage.getItem('childgame.sound')!=='off';const saved=JSON.parse(localStorage.getItem('childgame.fruitcut.best.v1'));for(const mode of ['relax','challenge'])if(Number.isSafeInteger(saved?.[mode])&&saved[mode]>=0)bests[mode]=saved[mode];}catch{}
  const audio=createGameAudio({game:'fruitcut',music:false,isEnabled:()=>sound,isPlaying:()=>state.status==='playing',isPaused:()=>state.status==='paused'});
  function save(){bests[state.mode]=Math.max(bests[state.mode],state.score);try{let saved;try{saved=JSON.parse(localStorage.getItem('childgame.fruitcut.best.v1'));}catch{}for(const mode of ['relax','challenge'])if(Number.isSafeInteger(saved?.[mode])&&saved[mode]>=0)bests[mode]=Math.max(bests[mode],saved[mode]);localStorage.setItem('childgame.fruitcut.best.v1',JSON.stringify(bests));$('save-status').textContent='最高分已保存 · 两种模式分别记录';}catch{$('save-status').textContent='暂时无法保存纪录，这局仍可正常玩';}}
  function clearPointers(){for(const [id]of pointers){if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}pointers.clear();}
  function sync(){
    $('score').textContent=state.score;updateTime();$('best').textContent=bests[state.mode];
    $('stat-label').firstChild.textContent=state.mode==='challenge'?'炸弹碰撞':'切中水果';$('stat').textContent=state.mode==='challenge'?`${state.bombs} / 3`:state.cut;
    $('pause').disabled=!['playing','paused'].includes(state.status);$('pause').style.visibility=state.status==='playing'?'visible':'hidden';$('pause').textContent=state.status==='paused'?'继续':'暂停';$('restart').textContent=state.status==='ready'?'开始游戏':'重新开始';
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode)));
    $('overlay').hidden=state.status==='playing';
    document.querySelector('header span').textContent=state.mode==='relax'?'开心切 · 无炸弹':'经典挑战 · 小心炸弹';
    if(state.status==='ready'){$('overlay-title').textContent='连切水果雨';$('overlay-text').textContent=state.mode==='relax'?'用手指划开水果，连切 3 个就有一场水果雨。60 秒内放心切，没有炸弹。':'连切 3 个会有水果雨。避开黑色炸弹，每碰一次扣 20 分，三次就结束。';$('play').textContent='开始切水果';}
    if(state.status==='paused'){$('overlay-title').textContent='果园休息一下';$('overlay-text').textContent='时间已经暂停。准备好了，再来切水果吧！';$('play').textContent='继续游戏';}
    if(state.status==='over'){$('overlay-title').textContent=state.bombs>=3?'下次小心黑色炸弹':'果汁大丰收！';$('overlay-text').textContent=`本局 ${state.score} 分，切开 ${state.cut} 个水果，最高一划连切 ${state.bestCombo} 个。${state.mode==='challenge'?'也可以试试无炸弹的开心切。':'休息一下，下次再来玩。'}`;$('play').textContent='再切一局';}
    syncAnimation();
    audio.sync();
  }
  function start(mode=state.mode){clearPointers();state=E.create(mode);state.status='playing';particles=[];halves=[];labels=[];toastTime=0;updateToast();last=performance.now();sync();canvas.focus({preventScroll:true});audio.effect('start',{volume:.2});}
  function pause(){if(state.status!=='playing')return;state.status='paused';clearPointers();sync();draw();audio.sync();}
  function resume(){if(state.status!=='paused')return;clearPointers();state.status='playing';last=performance.now();sync();canvas.focus({preventScroll:true});}
  function finish(){clearPointers();save();sync();draw();audio.effect('finish',{volume:.25});$('play').focus({preventScroll:true});}
  function requestStart(mode){if(['playing','paused'].includes(state.status)){pending={mode,resume:state.status==='playing'};pause();$('confirm-dialog').showModal();$('cancel').focus();}else start(mode);}
  $('play').onclick=()=>state.status==='paused'?resume():start();$('pause').onclick=()=>state.status==='paused'?resume():pause();$('restart').onclick=()=>requestStart(state.mode);
  $('confirm').onclick=()=>{save();const mode=pending.mode;pending=null;$('confirm-dialog').close();start(mode);};
  $('cancel').onclick=()=>{const shouldResume=pending?.resume;pending=null;$('confirm-dialog').close();if(shouldResume)resume();};$('confirm-dialog').addEventListener('cancel',()=>{const shouldResume=pending?.resume;pending=null;if(shouldResume)resume();});
  document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(b.dataset.mode===state.mode)return;if(state.status==='ready'){state=E.create(b.dataset.mode);sync();}else requestStart(b.dataset.mode);});
  $('sound').onclick=()=>{sound=audio.toggle();if(sound)audio.unlock(true);try{localStorage.setItem('childgame.sound',sound?'on':'off');}catch{}audio.sync();};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else{last=performance.now();syncAnimation();}});window.addEventListener('pagehide',()=>{pause();save();});window.addEventListener('blur',pause);
  canvas.addEventListener('keydown',event=>{if(event.code==='Space'){event.preventDefault();state.status==='playing'?pause():state.status==='paused'?resume():start();}});
  function point(event,r=canvas.getBoundingClientRect()){return {x:(event.clientX-r.left-view.x)/view.scale,y:(event.clientY-r.top-view.y)/view.scale};}
  const inside=p=>p.x>=0&&p.x<=E.W&&p.y>=0&&p.y<=E.H;
  canvas.addEventListener('pointerdown',event=>{if(state.status!=='playing'||event.button!==0&&event.pointerType==='mouse'||pointers.size>=5)return;const p=point(event);if(!inside(p))return;event.preventDefault();pointers.set(event.pointerId,{point:p,combo:0,lastAt:-Infinity,trail:[{...p,life:.16}]});canvas.setPointerCapture(event.pointerId);});
  canvas.addEventListener('pointermove',event=>{
    const stroke=pointers.get(event.pointerId);if(!stroke||state.status!=='playing')return;event.preventDefault();
    const samples=event.getCoalescedEvents?.(),rect=canvas.getBoundingClientRect();
    for(const sample of samples?.length?samples:[event]){
      const p=point(sample,rect);if(!inside(p)){stroke.point=null;stroke.combo=0;continue;}
      if(stroke.point){const hits=E.slash(state,stroke.point,p,stroke);for(const f of hits)burst(f,p,stroke.point);if(hits.length){save();sync();if(state.status==='over'){finish();return;}}}
      if(!stroke.point||Math.hypot(p.x-stroke.point.x,p.y-stroke.point.y)>=6)stroke.point=p;
      stroke.trail.push({...p,life:.16});if(stroke.trail.length>40)stroke.trail.shift();
    }
  });
  function release(event){pointers.delete(event.pointerId);}
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,release);
  function burst(f,to,from){
    const bomb=f.kind==='bomb',color=bomb?'#f5c669':f.kind==='melon'?'#f45d6c':f.kind==='orange'?'#ffc567':f.kind==='kiwi'?'#b9e96b':f.kind==='plum'?'#ce93ff':'#ffa8a1';
    for(let i=0;i<(calm.matches?3:14);i++){const a=Math.random()*Math.PI*2,v=90+Math.random()*230;particles.push({x:f.x,y:f.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,r:3+Math.random()*6,life:.6+Math.random()*.3,color});}
    if(!bomb){
      const angle=Math.atan2(to.y-from.y,to.x-from.x);
      const nx=-Math.sin(angle),ny=Math.cos(angle);
      for(const side of [-1,1]){
        const impulse=side*(calm.matches?42:127);
        halves.push({...f,x:f.x+nx*side*6,y:f.y+ny*side*6,
          vx:f.vx+nx*impulse,vy:f.vy*.25-78+ny*impulse,angle,
          spin:calm.matches?0:side*1.92,side,life:1.1});
      }
    }
    labels.push({x:f.x,y:f.y,text:bomb?'−20':f.combo>1?`连切 ${f.combo}！ +15`:'+10',color,life:.8});
    if(bomb){$('toast').textContent='小心炸弹！−20 分';toastTime=1.1;audio.effect('crash',{volume:.24});}
    else{Stamps.earn(f.combo);audio.effect('collect',{rate:.9+Math.min(f.combo,5)*.08,volume:.22});if(f.combo>1){$('toast').textContent=state.fan?'三连切 · 下一轮水果雨！':`一划连切 ${f.combo} 个！`;toastTime=.8;}}
    if(particles.length>240)particles.splice(0,particles.length-240);if(halves.length>40)halves.splice(0,halves.length-40);if(labels.length>16)labels.splice(0,labels.length-16);
    updateToast();
  }
  function resize(){
    const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
    if(rect.width<1||rect.height<1||(view.width===rect.width&&view.height===rect.height&&view.dpr===dpr))return;
    canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
    view={width:rect.width,height:rect.height,scale:Math.min(rect.width/E.W,rect.height/E.H),x:0,y:0,dpr};view.x=(rect.width-E.W*view.scale)/2;view.y=(rect.height-E.H*view.scale)/2;
    background=null;clearPointers();draw();
  }
  new ResizeObserver(resize).observe(canvas);
  function fruit(f,half=false){
    const shape=ArcadeModels.fruit(f,half,calm.matches);
    ctx.save();ctx.translate(f.x,f.y);ctx.rotate(calm.matches&&!half?0:f.angle);
    if(half&&!calm.matches&&f.life>.93){
      const size=(f.life-.93)/.17;
      ctx.strokeStyle='#fff5ca';ctx.lineWidth=4*size;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(-f.r*size,0);ctx.lineTo(f.r*size,0);ctx.stroke();
    }
    Arcade3D.paint(ctx,shape,0,0,f.r/.76);
    ctx.restore();
  }
  function draw(){
    if(!background){
      background=document.createElement('canvas');background.width=canvas.width;background.height=canvas.height;
      const buffer=background.getContext('2d');buffer.scale(view.dpr,view.dpr);
      const bg=buffer.createRadialGradient(view.width*.5,view.height*.35,10,view.width*.5,view.height*.4,view.width*.7);bg.addColorStop(0,'#286354');bg.addColorStop(1,'#102f33');buffer.fillStyle=bg;buffer.fillRect(0,0,view.width,view.height);
      const w=view.width,h=view.height;
      for(let i=0;i<10;i++) {
        const x=i*w/10;
        buffer.fillStyle=i%2?'#06242b18':'#add49a0a';
        buffer.fillRect(x,0,w/10,h);
        buffer.fillStyle='#08181933';buffer.fillRect(x,0,1.5,h);
      }
      for(const side of [-1,1])for(let i=0;i<11;i++) {
        const x=side===1?w:0, y=(i<6?h:0)+(i<6?-1:1)*(i%6)*h*.049;
        buffer.fillStyle=['#4fa66b38','#477f5255','#70cb8a29'][i%3];
        buffer.beginPath();buffer.ellipse(x,y,w*.092,h*.038,(i<6?1:-1)*side*(.1+i%4*.19),0,7);buffer.fill();
      }
    }
    ctx.setTransform(view.dpr,0,0,view.dpr,0,0);ctx.drawImage(background,0,0,view.width,view.height);
    ctx.save();ctx.translate(view.x,view.y);ctx.scale(view.scale,view.scale);
    ctx.strokeStyle='#aec99113';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(450,610,320,50,0,0,7);ctx.stroke();
    if(state.status==='ready'){fruit({x:100,y:245,r:90,kind:'melon',angle:-.3});fruit({x:804,y:378,r:78,kind:'orange',angle:.2});fruit({x:760,y:125,r:52,kind:'kiwi',angle:-.5});}
    for(const f of halves){ctx.globalAlpha=Math.min(1,f.life*2);fruit(f,true);}ctx.globalAlpha=1;
    for(const f of state.fruits)fruit(f);
    for(const p of particles){
      ctx.globalAlpha=Math.min(1,p.life*2);ctx.fillStyle=p.color;
      const angle=Math.atan2(p.vy,p.vx),r=p.r*Math.min(1,p.life*3);
      const stretch=calm.matches?1:1+Math.min(.85,Math.hypot(p.vx,p.vy)/490);
      ctx.beginPath();ctx.ellipse(p.x,p.y,r*stretch,r*.8,angle,0,7);ctx.fill();
      ctx.fillStyle='#fffbccab';ctx.beginPath();ctx.arc(p.x-r*.23,p.y-r*.24,r*.26,0,7);ctx.fill();
    }ctx.globalAlpha=1;
    for(const stroke of pointers.values()){const trail=stroke.trail;if(trail.length<2)continue;ctx.lineCap='round';ctx.lineJoin='round';for(let i=1;i<trail.length;i++){ctx.globalAlpha=trail[i].life/.16;ctx.strokeStyle='#c6fff88c';ctx.lineWidth=2+12*ctx.globalAlpha;ctx.beginPath();ctx.moveTo(trail[i-1].x,trail[i-1].y);ctx.lineTo(trail[i].x,trail[i].y);ctx.stroke();ctx.strokeStyle='#fffdf1';ctx.lineWidth=1+4*ctx.globalAlpha;ctx.stroke();}}ctx.globalAlpha=1;
    ctx.textAlign='center';ctx.font='bold 25px sans-serif';for(const l of labels){ctx.globalAlpha=Math.min(1,l.life*2);ctx.fillStyle=l.color;ctx.fillText(l.text,l.x,l.y);}ctx.globalAlpha=1;ctx.restore();
  }
  function trimExpired(items){let alive=0;for(const item of items)if(item.life>0)items[alive++]=item;items.length=alive;}
  function frame(now){
    frameId=0;const dt=Math.min((now-(last||now))/1000,.05);last=now;
    if(state.status==='playing'){
      E.step(state,dt);
      for(const f of halves){f.life-=dt;f.vy+=580*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.angle+=f.spin*dt;f.spin*=Math.exp(-.83*dt);}trimExpired(halves);
      for(const p of particles){p.life-=dt;p.vy+=500*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;}trimExpired(particles);
      for(const l of labels){l.life-=dt;l.y-=dt*45;}trimExpired(labels);
      for(const p of pointers.values()){for(const t of p.trail)t.life-=dt;trimExpired(p.trail);}
      toastTime-=dt;updateToast();updateTime();if(state.status==='over')finish();
    }
    draw();syncAnimation();
  }
  // Read-only diagnostics also help verify touch geometry without changing gameplay.
  window.FruitCut={snapshot:()=>JSON.parse(JSON.stringify({...state,view,pointers:pointers.size}))};
  const badge=document.createElement("canvas");
  badge.width=badge.height=140;
  const face=badge.getContext("2d");
  // Use the same mesh as in play for the start screen.
  const melon=ArcadeModels.fruit({kind:"melon",r:59,angle:-.44},false,calm.matches,140);
  face.drawImage(melon,0,0);document.querySelector(".melon-badge").replaceChildren(badge);
  resize();sync();
})();
