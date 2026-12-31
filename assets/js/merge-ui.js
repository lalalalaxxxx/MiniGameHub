(() => {
  'use strict';
  const C=MergeCore,id=document.body.dataset.game,game=C.games[id];
  const $=key=>document.getElementById(key),canvas=$('board'),ctx=canvas.getContext('2d');
  const key='childgame.merge.'+id+'.v1';
  const clone=s=>JSON.parse(JSON.stringify(s));
  const fresh=()=>C.fresh(id,Math.random()*4294967296);
  let s=fresh(),undo=null,best=0,discovered=2,sound=true;
  try {
    sound=localStorage.getItem('childgame.sound')!=='off';
    const stored=JSON.parse(localStorage.getItem(key));
    if(C.valid(stored?.state,id)){
      s=stored.state;
      if(C.valid(stored.undo,id)&&!stored.undo.over&&stored.undo.turn===s.turn-1) undo=stored.undo;
      if(Number.isSafeInteger(stored.best))best=Math.max(s.score,stored.best);
      if(Number.isInteger(stored.discovered))discovered=C.clamp(stored.discovered,2,C.last);
    }
  } catch {}
  const space=C.space(s),sea=C.sea(s),w=C.width(s),h=C.height;
  const names=game.names.split(' '),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const initial=space?-Math.PI/2:210;
  let aim=initial,pointer=null,ready=false,frame=0,last=0,acc=0,elapsed=0,action=null,alternative=null;
  let effects=[],message='',until=0,lastSave=0;
  const pause=()=>document.hidden||GameUX.isMenuOpen()||$('notice').open;
  const audio=createGameAudio({game:id,music:false,isPlaying:()=>!s.over&&!pause(),isPaused:pause,isEnabled:()=>sound});
  function save() {
    lastSave=elapsed;
    try {localStorage.setItem(key,JSON.stringify({state:s,undo,best,discovered}));} catch {}
  }
  function load(file,width,height) {
    return new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>{
        const buffer=document.createElement('canvas');
        buffer.width=width;buffer.height=height;
        buffer.getContext('2d').drawImage(img,0,0,width,height);
        resolve(buffer);
      };
      img.onerror=reject;
      img.src=file;
    });
  }
  let scene,sheet;
  const animal=(...args)=>ArcadeModels.animal(...args);
  const stamp=(c,k,x,y,r)=>{
    if(id==='critterdrop') {
      Arcade3D.paint(c,animal(k),x,y,r);
      return;
    }
    c.drawImage(sheet,k*216,0,216,216,x-r,y-r,2*r,2*r);
  };
  const contacts=new WeakMap();
  function friend(b,scale=1) {
    const r=C.radius(s,b.k),size=r*(space?1.19:sea?1.1:1.18);
    ctx.save();
    ctx.translate(b.x,b.y);
    if(!reduced.matches){
      if(id==='critterdrop'&&Number.isFinite(b.age)){
        const last=contacts.get(b)||{v:0,t:-1,force:0};
        if(last.v>115&&b.vy<last.v*.4){
          last.t=elapsed;last.force=Math.min(.14,last.v/3800);
        }
        last.v=b.vy;contacts.set(b,last);
        const u=Math.min(1,(elapsed-last.t)/.325);
        const spring=last.force*Math.sin(u*2*Math.PI)*(1-u)**2;
        const stretch=Math.min(.06,Math.max(0,b.vy)/7500)-spring;
        ctx.translate(0,-stretch*r*.72);
        ctx.scale(1/(1+stretch),1+stretch);
      }
      ctx.rotate(b.angle);
    }
    ctx.scale(scale,scale);
    ctx.fillStyle=space?'#140d4650':'#1935512b';
    ctx.beginPath();ctx.ellipse(0,r*.24,r*.94,r*.86,0,0,Math.PI*2);ctx.fill();
    if(id==='critterdrop') {
      const yaw=reduced.matches?0:Math.round(b.angle*5);
      const tilt=reduced.matches?0:Math.max(-1,Math.min(2,Math.round(b.vy/310)));
      const happy=!reduced.matches&&b.age<.235&&b.age>=0&&b.k>0;
      Arcade3D.paint(ctx,animal(b.k,yaw,tilt,happy),0,0,size);
    } else stamp(ctx,b.k,0,0,size);
    ctx.restore();
  }
  function album() {
    const el=$('album'),c=el.getContext('2d');
    const wide=matchMedia('(orientation:portrait),(max-width:595px) and (min-height:531px),(max-height:530px)').matches;
    const cols=wide?9:3,slot=110;
    el.width=slot*cols;el.height=slot*(9/cols);
    for(let k=0;k<9;k++) {
      const x=(k%cols+.5)*slot,y=(Math.floor(k/cols)+.5)*slot;
      c.fillStyle=k<=discovered?'#ffdb883d':'#77839e15';
      c.beginPath();c.arc(x,y,50,0,2*Math.PI);c.fill();
      c.globalAlpha=k<=discovered?1:.38;
      stamp(c,k,x,y,47);
      c.globalAlpha=1;
      if(k===discovered+1){
        c.strokeStyle='#ec9b35';c.lineWidth=5;c.setLineDash([9,7]);c.stroke();c.setLineDash([]);
      }
    }
    el.setAttribute('aria-label','成长图鉴，已发现 '+(discovered+1)+' 种。'+names.join('，'));
    $('total').textContent=(discovered+1)+' / 9';
    $('goal').textContent=discovered===8?'图鉴集齐啦！':'下个目标 · '+names[discovered+1];
  }
  function feedback(text,time=1.6) {
    message=text;until=elapsed+time;
  }
  function hint() {
    const text=s.danger>.1?'快合成！越线还剩 '+(2.5-s.danger).toFixed(1)+' 秒':
      elapsed<until?message:game.hint;
    if($('tip').textContent!==text)$('tip').textContent=text;
  }
  function hud() {
    $('score').textContent=s.score;
    $('record').textContent=best;
    $('undo').disabled=!undo;
    $('skill').disabled=s.over||s.held||!!s.spin;
    $('skill').textContent=sea?'水流 '+['↑ 直上','↗ 向右','↖ 向左'][s.flow===-1?2:s.flow]:
      space?(s.spin?'旋风 · 再投 '+s.spin+' 次':'✧ 星球旋风'):s.pocket<0?'放进口袋':'口袋 · '+names[s.pocket];
    const next=$('next').querySelector('canvas'),c=next.getContext('2d');
    next.setAttribute('aria-label','下一个是'+names[s.after]);
    c.clearRect(0,0,124,124);
    if(ready)stamp(c,s.after,62,62,62);
    hint();
  }
  function resize() {
    if(!ready)return;
    const rect=$('play').getBoundingClientRect();
    const z=Math.max(.01,Math.min((rect.width-12)/w,(rect.height-12)/h));
    const dpr=Math.min(2,devicePixelRatio||1);
    canvas.style.width=w*z+'px';canvas.style.height=h*z+'px';
    canvas.width=Math.round(w*z*dpr);canvas.height=Math.round(h*z*dpr);
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    album();paint();
  }
  function boundary() {
    ctx.save();
    ctx.lineWidth=s.danger?4:2;
    ctx.strokeStyle=s.danger?'#ff5669':space?'#f2ccff99':sea?'#c8faffac':'#b15c45aa';
    ctx.setLineDash([7,7]);
    ctx.beginPath();
    if(space)ctx.arc(C.center,270,C.limit,0,Math.PI*2);
    else {const y=sea?h-C.line:C.line;ctx.moveTo(12,y);ctx.lineTo(408,y);}
    ctx.stroke();ctx.restore();
  }
  function targeting() {
    const b=C.preview(s,aim),r=C.radius(s,b.k),bad=C.blocked(s,b);
    ctx.save();
    ctx.globalAlpha=s.cool?.45:1;
    ctx.strokeStyle=bad?'#ff5c75':space||sea?'#fffac5':'#347977';
    if(!bad){
      const path=C.guide(s,aim);
      ctx.lineWidth=3.4;ctx.lineCap='round';ctx.setLineDash([2,11]);
      ctx.beginPath();ctx.moveTo(b.x,b.y);
      for(const [x,y] of path)ctx.lineTo(x,y);
      ctx.stroke();ctx.setLineDash([]);
      if(path.length>3){
        const [x,y]=path[path.length-1];
        if(id==='critterdrop'){
          const target=s.balls.find(ball=>ball.k===b.k && Math.hypot(ball.x-x,ball.y-y)<2*r+12);
          if(target) {
            ctx.strokeStyle='#ffffe1';
            ctx.lineWidth=3;
            ctx.beginPath();ctx.arc(target.x,target.y,r+3,0,2*Math.PI);ctx.stroke();
            ctx.strokeStyle='#1f8b66';
          }
        }
        ctx.lineWidth=2;ctx.globalAlpha*=.5;
        ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
        ctx.globalAlpha*=2;
      }
    }
    ctx.lineWidth=pointer===null?2:4;
    ctx.beginPath();ctx.arc(b.x,b.y,r+4,0,Math.PI*2);ctx.stroke();
    friend(b);
    ctx.restore();
  }
  function sparkle(f) {
    const t=(elapsed-f.start)/.85;
    const {x,y,k,combo,points}=f;
    ctx.save();
    ctx.globalAlpha=Math.min(1,(1-t)*3);
    if(!reduced.matches) {
      const r=C.radius(s,Math.min(k,C.last));
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6+.3,d=(1+1.35*t)*r;
        ctx.save();ctx.translate(x+Math.cos(a)*d,y+Math.sin(a)*d+44*t*t);
        ctx.rotate(a+t*3);
        ctx.fillStyle=['#ffda62','#fff','#ff8d98','#8affda'][i%4];
        const size=6*(1-t);
        ctx.beginPath();
        if(sea){ctx.arc(0,0,size,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.stroke();}
        else for(let j=0;j<8;j++){
          const theta=j*Math.PI/4,s=j%2?size*.4:size*1.55;
          ctx.lineTo(s*Math.cos(theta),s*Math.sin(theta));
        }
        ctx.fill();ctx.restore();
      }
    }
    const label=combo>1?combo+' 连！ +'+points:'+'+points;
    ctx.font='900 22px system-ui';ctx.textAlign='center';ctx.lineWidth=6;ctx.lineJoin='round';
    ctx.strokeStyle='#4b325a';ctx.fillStyle='#fff3a1';
    const xx=C.clamp(x,82,w-82),yy=C.clamp(y-36-(reduced.matches?0:t*53),28,h-20);
    ctx.strokeText(label,xx,yy);ctx.fillText(label,xx,yy);
    ctx.restore();
  }
  function paint() {
    if(!ready)return;
    ctx.drawImage(scene,0,0,w,h);
    boundary();
    for(const b of s.balls) {
      const t=b.age/.31;
      const pop=t<1&&!reduced.matches?1+.17*Math.sin(t*Math.PI*2)*(1-t):1;
      friend(b,pop);
    }
    if(!s.over)targeting();
    for(const f of effects)sparkle(f);
    hint();
  }
  function merged(e) {
    best=Math.max(best,s.score);
    if(e.k<=C.last&&e.k>discovered){
      discovered=e.k;album();feedback('新朋友 · '+names[e.k]+'！',2.2);
    }else if(e.k>C.last)feedback('一对'+names[C.last]+'出发啦！',2.4);
    else if(e.combo>1)feedback(e.combo+' 次连锁合成，太棒啦！');
    effects.push({...e,start:elapsed});
    if(effects.length>12)effects.shift();
    audio.effect(e.k>=C.last?'finish':'merge',{rate:(sea?1.08:space?.83:.95)*2**(Math.min(10,e.combo*2+e.k*.4)/12),volume:.45});
    Stamps.earn(s.merges);
  }
  function wake() {
    if(!ready||frame||pause()||s.over)return;
    last=performance.now();
    frame=requestAnimationFrame(update);
  }
  function update(now) {
    frame=0;
    if(pause()||s.over)return;
    const delta=C.clamp((now-last)/1000,0,.08);
    elapsed+=delta;acc+=delta;last=now;
    const events=[];
    while(acc>=C.dt){C.tick(s,events);acc-=C.dt;}
    if(events.length){
      events.forEach(merged);hud();save();
    }
    effects=effects.filter(e=>elapsed-e.start<.85);
    paint();
    if(s.over){audio.effect('over',{volume:.38});save();result();return;}
    if(!C.sleeping(s)||effects.length||elapsed<until){
      if(elapsed-lastSave>1)save();
      frame=requestAnimationFrame(update);
    }else save();
  }
  function stop() {
    pointer=null;
    cancelAnimationFrame(frame);frame=0;
    save();audio.sync();
  }
  function notice(title,text,yes,fn,no='',other=null) {
    action=fn;alternative=other;
    $('heading').textContent=title;$('message').textContent=text;
    $('confirm').textContent=yes;$('cancel').textContent=no;$('cancel').hidden=!no;
    $('notice').showModal();stop();
  }
  function dismiss(ok) {
    const fn=ok?action:alternative;
    $('notice').close();
    if(fn)fn();
    action=alternative=null;
    audio.sync();paint();wake();
  }
  function result() {
    notice(space?'轨道装满啦':sea?'海湾装满啦':'小岛装满啦',
      '得到了 '+s.score+' 分，合成 '+s.merges+' 次。\n最好成绩 '+best+' 分。','再玩一次',reset,undo?'撤回一手':'',undo?restore:null);
  }
  function replace(state) {
    s=state;undo=null;aim=initial;effects=[];acc=until=0;pointer=null;
    hud();save();paint();wake();
  }
  function reset(){replace(fresh());}
  function restore(){if(undo)replace(undo);}
  function throwBall() {
    if(!ready||pause()||s.over||s.cool)return;
    const previous=clone(s);
    if(C.fire(s,aim)){
      undo=previous;
      audio.effect('drop',{rate:sea?1.45:space?.75:1.05,volume:.3});
      hud();save();
    }else feedback('这里挤不下了，换个位置吧！');
    paint();wake();
  }
  function target(e) {
    const box=canvas.getBoundingClientRect();
    aim=C.aim(s,(e.clientX-box.left)*w/box.width,(e.clientY-box.top)*h/box.height);
    if(id==='critterdrop'&&e.pointerType==='touch'){
      // Snap only to an exposed match directly below the fingertip.
      const candidate=s.balls.find(p=>p.k===s.next&&Math.abs(aim-p.x)<=7);
      if(candidate&&!s.balls.some(p=>p.y<candidate.y&&Math.abs(p.x-candidate.x)<C.radius(s,p.k)+C.radius(s,s.next)))aim=candidate.x;
    }
    paint();
  }
  canvas.onpointerdown=e=>{
    if(!ready||pause()||pointer!==null||e.button!==0||s.over)return;
    pointer=e.pointerId;
    audio.unlock();
    canvas.setPointerCapture(pointer);
    target(e);
  };
  canvas.onpointermove=e=>{if(pointer===e.pointerId)target(e);};
  canvas.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    pointer=null;
    target(e);throwBall();
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(pointer===e.pointerId){pointer=null;paint();}
  };
  document.addEventListener('keydown',e=>{
    if(pause()||!ready||s.over||pointer!==null||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key.startsWith('Arrow')) {
      const step=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;
      aim=space?aim+step*Math.PI/30:C.clamp(aim+step*10,30,390);
      canvas.focus();paint();
    }else if((e.code==='Space'||e.key==='Enter')&&!e.target.closest?.('button,a')){
      if(!e.repeat)throwBall();
    }else return;
    e.preventDefault();
  });
  $('undo').onclick=()=>{if(!pause()&&pointer===null)restore();};
  $('skill').onclick=()=>{
    if(!ready||pause()||pointer!==null||!C.skill(s))return;
    audio.effect(space?'rotate':'move',{volume:.38});
    feedback(space?'转一圈，再找一找新搭档':sea?'看虚线，借水流绕到另一边':'口袋里的伙伴会等你哦');
    hud();save();paint();wake();
  };
  $('sound').onclick=()=>{
    sound=audio.toggle();
    try{localStorage.setItem('childgame.sound',sound?'on':'off');}catch{}
    audio.unlock(true);audio.sync();
  };
  $('help').onclick=()=>notice('怎么玩',game.help+'\n相同的伙伴碰到一起就会长大，连续合成有加分。越过虚线 2.5 秒会结束，最后一手可以撤回。\n两个'+names[C.last]+'相遇就会一起离开，腾出更多空间。','知道啦');
  $('restart').onclick=()=>notice('重新开始吗？','本局会重新开始，最高分和图鉴会保留。','重新开始',reset,'继续玩');
  $('pause').onclick=()=>notice('休息一下','本局得分 '+s.score+'，合成 '+s.merges+' 次。','继续游戏');
  $('notice').oncancel=e=>{e.preventDefault();if(!s.over||undo)dismiss(false);};
  $('confirm').onclick=()=>dismiss(true);
  $('cancel').onclick=()=>dismiss(false);
  GameUX.configure({suspend:stop,resume:wake});
  document.addEventListener('visibilitychange',()=>document.hidden?stop():wake());
  window.addEventListener('pagehide',stop);
  window.addEventListener('pageshow',wake);
  window.addEventListener('blur',()=>{pointer=null;});
  new ResizeObserver(resize).observe($('play'));
  window.addEventListener('resize',resize);
  window.MergeGame={snapshot:()=>clone(s),active:()=>!!frame};
  Promise.all([load('scene.svg',w*2,h*2),id==='critterdrop'?null:load('friends.svg',9*216,216)]).then(images=>{
    [scene,sheet]=images;
    ready=true;hud();resize();
    if(s.over)result();else wake();
  }).catch(()=>{$('tip').textContent='插画没有加载好，请重新打开游戏。';});
})();
