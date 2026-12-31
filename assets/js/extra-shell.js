'use strict';
(() => {
  const $=id=>document.getElementById(id),id=document.body.dataset.game,G=window.ExtraGames[id],W=720,H=800,KEY=`childgame.extra.${id}.v1`;
  const instructions=Array.isArray(G.meta.instructions)?G.meta.instructions.join('\n'):G.meta.instructions;
  const clone=x=>JSON.parse(JSON.stringify(x)),canvas=$('board'),ctx=canvas.getContext('2d',{alpha:false}),wrap=document.querySelector('.canvas-wrap'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const seed=()=>Math.floor(Math.random()*4294967296),fresh=level=>G.create(level,seed());
  function restore(raw){try{if(!raw||raw.v!==1||raw.id!==id||!Number.isInteger(raw.level)||raw.level<0||raw.level>=G.levels||!['playing','won','lost'].includes(raw.phase)||!Number.isFinite(raw.score)||!Number.isInteger(raw.stars)||raw.stars<0||raw.stars>3||!Number.isInteger(raw.moves)||raw.moves<0||JSON.stringify(raw).length>240000||!G.validate(raw))return null;return clone(raw);}catch{return null;}}
  let s=fresh(0),bests={},history=[],paused=true,started=false,sound=true,raf=0,last=0,time=0,acc=0,hudAt=0,saveAt=0,resultAt=0,shakeUntil=0,pointer=null,hint=null,pending=null,wasPaused=true,gestureBefore=null,heldBefore=null,message='',messageUntil=0;
  const particles=[],rings=[],labels=[],sources=new Map();
  let savedJSON='',idleTimer=0,idleSaveTimer=0;
  // These full-scene layers paint every pixel opaquely; sprites below keep alpha.
  // Match each backing dimension exactly to avoid a full-canvas resample per frame.
  // Three layers bound memory even when switching levels repeatedly.
  const layers=new Map(),spriteArt=new Map();
  window.ExtraRender={layer(target,key,paint){const m=target.getTransform(),width=Math.max(1,Math.round(W*Math.hypot(m.a,m.b))),height=Math.max(1,Math.round(H*Math.hypot(m.c,m.d)));let layer=layers.get(key);if(!layer||layer.width!==width||layer.height!==height){const image=document.createElement('canvas');image.width=width;image.height=height;const c=image.getContext('2d',{alpha:false});c.setTransform(width/W,0,0,height/H,0,0);paint(c);layer={image,width,height};layers.delete(key);layers.set(key,layer);while(layers.size>3)layers.delete(layers.keys().next().value);}target.drawImage(layer.image,0,0,W,H);return true;},sprite(target,key,width,height,paint,x,y){let image=spriteArt.get(key);if(!image){image=document.createElement('canvas');image.width=width*2;image.height=height*2;const c=image.getContext('2d');c.scale(2,2);paint(c);spriteArt.set(key,image);while(spriteArt.size>32)spriteArt.delete(spriteArt.keys().next().value);}target.drawImage(image,x,y,width,height);return true;},stats:()=>({layers:layers.size,sprites:spriteArt.size})};
  // Each game keeps its existing primary save. Incomplete boards are also
  // bookmarked on level changes, so choosing a new challenge costs no progress.
  const slot=i=>KEY+'.level.'+i;
  const inProgress=()=>s.phase==='playing'&&(s.moves>0||
    id==='buildracer'&&s.parts.some(part=>part&&part!=='cab'));
  function bookmark(){
    try{
      if(inProgress())localStorage.setItem(slot(s.level),JSON.stringify({state:s,history}));
      else localStorage.removeItem(slot(s.level));
      return true;
    }catch{return !inProgress();}
  }
  function readSlot(level){
    try{
      const entry=JSON.parse(localStorage.getItem(slot(level)));
      const state=restore(entry?.state);
      if(state?.level===level&&state.phase==='playing'){
        const old=Array.isArray(entry.history)?entry.history.slice(-3).map(restore).filter(x=>x?.level===level):[];
        return {state,history:old};
      }
    }catch{}
    return null;
  }
  const heading=document.querySelector('header small'),chooser=document.createElement('dialog');
  chooser.id='extra-chooser';
  chooser.setAttribute('aria-labelledby','choose-title');
  chooser.innerHTML='<div class="choose-head"><h2 id="choose-title">选一关</h2><button type="button">返回</button></div><div class="choose-grid"></div><p>带「续」的关卡可以接着玩。</p>';
  chooser.querySelector('button').onclick=()=>chooser.close();
  document.body.append(chooser);
  function chooseLevel(){
    GameUX.cancelNext();
    const items=Array.from({length:G.levels},(_,level)=>{
      const button=document.createElement('button');
      button.type='button';button.textContent=level+1;
      if(level===s.level)button.setAttribute('aria-current','true');
      const note=document.createElement('span');
      const active=level===s.level?inProgress():!!readSlot(level);
      note.textContent=active?'续':'★'.repeat(bests[level]||0);
      button.setAttribute('aria-label','第 '+(level+1)+' 关 '+(active?'可继续':note.textContent));
      button.append(note);
      button.onclick=()=>{
        chooser.close();
        if(level===s.level&&s.phase==='playing')return start();
        goTo(level,true);
      };
      return button;
    });
    chooser.querySelector('.choose-grid').replaceChildren(...items);
    chooser.showModal();
  }
  function goTo(level,play){
    const previous=level!==s.level?readSlot(level):null;
    const switchNow=()=>{
      reset(level,previous);
      if(play)start();
    };
    if(bookmark())switchNow();
    else dialog('目前无法保存','如果换关，本关未完成的进度会丢失。仍要换关吗？',switchNow);
  }
  const directControls={mirrorlight:['left','right','rotate'],firefly:['left','right','flip'],colorsort:['left','right','confirm','deselect'],trafficpark:['left','right','up','down'],starpath:['clear','back'],boxtrail:['back']};
  const routeUndo=['boxtrail','starpath'].includes(id);
  const touchGame=['fireice','tankguard','bombergarden','buildracer'].includes(id),directions=['left','right','up','down'];
  const touchHelp={fireice:'左手拖摇杆移动，右手点跳跃；两手可以同时按。点小按钮切换冰火伙伴。',tankguard:'左手拖摇杆开坦克，右手按住发射；可以边移动边射击。',bombergarden:'左手拖摇杆走路，右手点放泡泡，再迅速躲开！',buildracer:'左手按住刹车，右手按住火箭加速；松手就停止。'};
  let touch=null,touchActive=false,updatingControls=false;
  try{const data=JSON.parse(localStorage.getItem(KEY));if(data){const saved=restore(data.state);if(saved){s=saved;started=true;}for(let i=0;i<G.levels;i++)if(Number.isInteger(data.bests?.[i])&&data.bests[i]>=0&&data.bests[i]<=3)bests[i]=data.bests[i];history=Array.isArray(data.history)?data.history.slice(-3).map(restore).filter(x=>x&&x.level===s.level):[];}sound=localStorage.getItem('childgame.sound')!=='off';}catch{}
  const audio=createGameAudio({game:id,music:false,isEnabled:()=>sound,isPlaying:()=>s.phase==='playing',isPaused:()=>paused||$('dialog').open});
  const text=(key,value)=>{value=String(value??'');if($(key).textContent!==value)$(key).textContent=value;};
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function save(){if(idleSaveTimer){clearTimeout(idleSaveTimer);idleSaveTimer=0;}try{if(s.phase==='won')bests[s.level]=Math.max(bests[s.level]||0,s.stars);const json=JSON.stringify({state:s,bests,history});if(json!==savedJSON){localStorage.setItem(KEY,json);savedJSON=json;}text('save-status','进度已保存 · 支持离线');return true;}catch{text('save-status','当前无法保存进度');return false;}}
  function markLevel(i) {
    const item=$('levels').options[i];
    if(item)item.textContent='第 '+(i+1)+' 关'+(bests[i]?'　'+'★'.repeat(bests[i]):'');
  }
  function remember(before){if(before&&s.moves!==before.moves){history.push(before);if(history.length>3)history.shift();}}
  function emit(list,item,max){if(list.length<max)list.push({...item,at:time});}
  function speak(value,duration=3){message=value;messageUntil=time+duration;text('feedback',value);}
  function fx(events=[]){for(const e of events){let x=Number.isFinite(e.x)?e.x:360,y=Number.isFinite(e.y)?e.y:390;
    if(G.project&&s.car){
      const worldX=e.type==='collect'?x+Math.max(0,s.car.x-220):e.type==='hit'?x+s.car.x-180:s.car.x;
      ({x,y}=G.project(s,worldX,y));
    }
    const color=typeof e.color==='string'?e.color:G.meta.color||'#84b8bb',count=clamp(e.count||7,3,18);
    if(['hit','clear','burst','merge','collect'].includes(e.type)){emit(rings,{x,y,color,life:.3},18);if(!reduced.matches)for(let i=0;i<count;i++){const a=i/count*Math.PI*2;emit(particles,{x,y,vx:Math.cos(a)*(70+i%3*27),vy:Math.sin(a)*130-65,color,life:.42+i%3*.08,star:e.type==='collect'},160);}if(e.type==='clear'||e.type==='burst')shakeUntil=time+.13;}
    if(e.label)emit(labels,{x,y,text:e.label,color,life:.8},14);if(e.message)speak(e.message);
    const name=e.type==='burst'?'clear':e.type;audio.effect(name,{volume:name==='hit'?.17:name==='shoot'?.2:.38,rate:e.rate||1});
  }}
  function ended(previous){
    if(previous!=='playing'||s.phase==='playing')return;
    const won=s.phase==='won',advance=won&&s.level+1<G.levels;
    resultAt=advance?0:time+(reduced.matches?.15:won?1:.35);
    audio.effect(won?'finish':'over',{volume:.42});
    if(won){
      Stamps.earn(s.level);
      if(!advance){
        emit(labels,{x:360,y:245,text:'★  好棒呀！  ★',color:'#edbb55',life:.95},14);
        if(!reduced.matches)for(let i=0;i<36;i++){
          const a=i*Math.PI/18;
          emit(particles,{x:360,y:340,vx:Math.cos(a)*180,vy:Math.sin(a)*170-100,color:['#e9ae66','#7abca7','#d794af','#80afd0'][i%4],life:.9},160);
        }
      }
    }
    releaseHeld();
    save();
    markLevel(s.level);
    if(advance){
      const winner=s;
      GameUX.queueNext({
        next:start,
        valid:()=>s===winner&&s.phase==='won'&&!paused,
        onCancel:()=>{if(s===winner)status();}
      });
    }
    status();
  }
  function action(type,p={},rememberAction=true){if(paused||s.phase!=='playing')return false;const old=s.phase,before=rememberAction?clone(s):null;const result=G.act(s,type,p)||{};fx(result.events);if(result.ok){remember(before);hint=null;if(rememberAction)save();}ended(old);if(type!=='pointermove')status();wake();return !!result.ok;}
  function controls(){if(updatingControls)return;updatingControls=true;const all=G.controls(s)||[],active=touchGame&&(id!=='buildracer'||s.mode==='run');
    if(active!==touchActive){touchActive=active;releaseHeld();document.body.classList.toggle('touch-game',active);}
    if(touch){$('touch-controls').hidden=!active;touch.setEnabled(active&&!paused&&s.phase==='playing');touch.setActions(active?all.filter(c=>!directions.includes(c.id)).map(c=>({...c,primary:['jump','fire','bomb','boost','brake'].includes(c.id),side:c.id==='brake'?'left':'right',label:({jump:'跳跃',fire:'发射',boost:'火箭',brake:'刹车'})[c.id]||c.label})):[]);}
    const config=active?[]:all.filter(c=>!directControls[id]?.includes(c.id)),box=$('mechanisms'),signature=config.map(c=>c.id+':'+!!c.hold).join('|');
    if(box.dataset.signature!==signature){box.replaceChildren();for(const c of config){const b=document.createElement('button');b.type='button';b.dataset.action=c.id;b.dataset.hold=c.hold?'1':'0';box.append(b);}box.dataset.signature=signature;}
    [...box.children].forEach((b,i)=>{const c=config[i];if(b.textContent!==c.label)b.textContent=c.label;b.disabled=paused||s.phase!=='playing'||!!c.disabled;b.classList.toggle('on',!!c.active);b.setAttribute('aria-pressed',String(!!c.active));});box.dataset.count=config.length;updatingControls=false;
  }
  function status(){const h=G.hud(s)||{};text('mode-title',`第 ${s.level+1} 关`);text('mode-note',G.meta.blurb);$('levels').value=s.level;text('score-label',h.scoreLabel||'得分');text('score',h.score??s.score);text('count-label',h.statLabel||'操作');text('count',h.stat??s.moves);text('target-label','本关目标');text('target',h.goal||'完成这一关');$('progress').style.width=clamp(h.progress||0,0,1)*100+'%';
    if(time>=messageUntil)text('feedback',h.message||instructions.split('\n')[0]);text('pause',paused?'选关':'暂停');
    const mark='第 '+(s.level+1)+' 关 / '+G.levels;
    if(heading&&heading.textContent!==mark)heading.textContent=mark;
    $('overlay').classList.toggle('preview',paused&&s.phase==='playing');$('hint').disabled=paused||s.phase!=='playing';$('undo').disabled=paused||(!history.length&&(routeUndo?(s.phase!=='playing'||(G.controls(s).find(c=>c.id==='back')?.disabled??true)):true));if(routeUndo)text('undo',id==='boxtrail'?'退一步':'退一条线');controls();
    const end=s.phase!=='playing';$('overlay').hidden=!paused&&(!end||time<resultAt||GameUX.transitioning());text('overlay-title',end?(s.phase==='won'?'这一关完成啦！':'再试一次吧！'):started?'休息一下':G.meta.title);text('overlay-text',end?(s.phase==='won'?`${'★'.repeat(s.stars)}${'☆'.repeat(3-s.stars)} · ${s.level+1===G.levels?'所有关卡都能反复挑战。':'准备去下一关！'}`:'换个策略再试试，也可以撤销最近的操作。'):touchActive?touchHelp[id]:G.meta.blurb);text('resume',end?(s.phase==='won'&&s.level+1<G.levels?'下一关':'再玩一次'):started?'继续游戏':'开始游戏');$('retry').hidden=!end||s.phase!=='won';text('best',`本关记录 ${'★'.repeat(bests[s.level]||0)}${'☆'.repeat(3-(bests[s.level]||0))} · ${G.levels} 个关卡`);
  }
  function star(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,d=i%2?r*.45:r;i?ctx.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d):ctx.moveTo(x+Math.cos(a)*d,y+Math.sin(a)*d);}ctx.closePath();ctx.fill();}
  function draw(dt=0){if(!canvas.width||ctx.isContextLost?.())return;ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);ctx.globalAlpha=1;ctx.fillStyle='#edf4e4';ctx.fillRect(0,0,W,H);ctx.save();if(!reduced.matches&&time<shakeUntil){const n=(shakeUntil-time)*10;ctx.translate(Math.sin(time*73)*n,Math.cos(time*83)*n);}G.draw(ctx,s,{time,dt,reduced:reduced.matches,pointer,hint});ctx.restore();
    for(const p of particles){const age=time-p.at;ctx.globalAlpha=Math.max(0,1-age/p.life);ctx.save();ctx.translate(p.x+p.vx*age,p.y+p.vy*age+190*age*age);ctx.rotate(age*4);if(p.star)star(0,0,7,p.color);else{ctx.fillStyle=p.color;ctx.fillRect(-4,-3,8,6);}ctx.restore();}ctx.globalAlpha=1;
    for(const r of rings){const u=(time-r.at)/r.life;ctx.globalAlpha=Math.max(0,1-u);ctx.strokeStyle=r.color;ctx.lineWidth=3;ctx.beginPath();ctx.arc(r.x,r.y,reduced.matches?15:8+u*36,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;
    if(hint?.targets)for(const p of hint.targets.slice(0,6)){ctx.strokeStyle='#eead49';ctx.lineWidth=4;ctx.setLineDash([7,5]);ctx.beginPath();ctx.arc(p.x,p.y,27,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}
    for(const p of labels){const u=(time-p.at)/p.life;ctx.globalAlpha=Math.max(0,1-u);ctx.font='bold 26px sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#fffcdf';const y=p.y-(reduced.matches?0:u*45);ctx.strokeText(p.text,p.x,y);ctx.fillStyle=p.color;ctx.fillText(p.text,p.x,y);}ctx.globalAlpha=1;
  }
  // A restored GPU surface is empty; static puzzles otherwise stay asleep forever.
  canvas.addEventListener('contextrestored',()=>{layers.clear();spriteArt.clear();fit();if(!paused)wake();});
  function fit(){const r=document.querySelector('.stage').getBoundingClientRect(),w=Math.max(1,Math.min(r.width,r.height*W/H));wrap.style.width=w+'px';wrap.style.height=w*H/W+'px';const dpr=Math.min(2,devicePixelRatio||1);const width=Math.round(w*dpr),height=Math.round(w*H/W*dpr);if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}draw();}
  function loop(now){raf=0;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;if(!paused&&!$('dialog').open){time+=dt;if(s.phase==='playing'){acc+=dt;const before=s.phase;let steps=0;while(acc>=1/120&&s.phase==='playing'&&steps++<13){acc-=1/120;fx(G.step(s,1/120)||[]);}ended(before);}}
    for(const list of [particles,rings,labels])for(let i=list.length-1;i>=0;i--)if(time-list[i].at>=list[i].life)list.splice(i,1);draw(paused?0:dt);if(now-hudAt>=120){hudAt=now;status();}if(!paused&&now-saveAt>=2000){saveAt=now;save();}if(s.phase!=='playing'&&time>=resultAt)status();const moving=s.phase==='playing'&&G.needsFrame?.(s)!==false;if(!document.hidden&&!paused&&(moving||particles.length||rings.length||labels.length||time<resultAt))raf=requestAnimationFrame(loop);else if(!paused){status();idleSaveTimer=setTimeout(()=>{idleSaveTimer=0;save();},200);if(time<messageUntil)idleTimer=setTimeout(()=>{idleTimer=0;messageUntil=time;status();},(messageUntil-time)*1000);}
  }
  function clearIdleTimers(){if(idleSaveTimer)clearTimeout(idleSaveTimer);if(idleTimer)clearTimeout(idleTimer);idleSaveTimer=idleTimer=0;}
  function wake(){clearIdleTimers();if(!raf&&!document.hidden&&!GameUX.isMenuOpen()){last=0;raf=requestAnimationFrame(loop);}}
  function inputActions(){return new Set([...sources.values()].flat());}
  function setInput(source,actions){if(JSON.stringify(sources.get(source)||[])===JSON.stringify(actions))return;const before=inputActions();if(actions.length&&(paused||s.phase!=='playing'))return;if(!before.size&&actions.length)heldBefore=clone(s);if(actions.length)sources.set(source,actions);else sources.delete(source);const after=inputActions();
    for(const a of before)if(!after.has(a))G.act(s,a,{pressed:false});
    for(const a of after)if(!before.has(a)){audio.unlock();action(a,{pressed:true},false);}
    if(!after.size){remember(heldBefore);heldBefore=null;save();}wake();
  }
  function controlAction(a,pressed,source){const c=(G.controls(s)||[]).find(c=>c.id===a);if(c?.hold)setInput(source,pressed&&!c.disabled?[a]:[]);else if(pressed&&!c?.disabled){audio.unlock();action(a);} }
  function releaseHeld(){const old=inputActions();sources.clear();for(const a of old)G.act(s,a,{pressed:false});touch?.reset();G.act(s,'pointercancel',pointer?{...pointer.target,start:pointer.start,path:pointer.path}:{});pointer=null;gestureBefore=null;remember(heldBefore);heldBefore=null;}
  function start(){
    if(s.phase!=='playing'){
      const advance=s.phase==='won'&&s.level+1<G.levels;
      const next=advance?s.level+1:s.level;
      const previous=advance?readSlot(next):null;
      const carry=id==='buildracer'&&!previous?s.parts.slice():null;
      reset(next,previous,{playing:true,carry,advance});
    }
    paused=false;started=true;audio.unlock();audio.sync();status();wake();
  }
  function pause(){GameUX.cancelNext();cancelAnimationFrame(raf);raf=0;clearIdleTimers();releaseHeld();paused=true;audio.sync();status();save();draw();}
  function reset(level,previous=null,{playing=false,carry,advance=false}={}){GameUX.cancelNext();clearIdleTimers();releaseHeld();
    s=previous?.state||fresh(level);history=previous?.history||[];
    if(previous)clearInput(s);
    else if(carry){
      s.parts=carry;
      // An existing car can continue straight onto the new track. A parked
      // attempt always wins, including a half-built car or a moving one.
      if(advance&&!G.check(s))G.act(s,'start');
      else s.note='已保留上次的小车，可以直接出发或继续改装。';
    }
    hint=null;paused=!playing;started=playing||!!previous;time=0;acc=0;resultAt=0;shakeUntil=0;messageUntil=0;for(const list of [particles,rings,labels])list.length=0;status();
    if(save())try{localStorage.removeItem(slot(level));}catch{}
    fit();
  }
  function clearInput(state){for(const c of G.controls(state)||[])if(c.hold)G.act(state,c.id,{pressed:false});G.act(state,'pointercancel',{});}
  function undo(){GameUX.cancelNext();if(routeUndo&&!history.length){releaseHeld();const result=G.act(s,'back')||{};fx(result.events);resultAt=0;hint=null;save();status();wake();return;}if(!history.length)return;releaseHeld();s=history.pop();clearInput(s);acc=0;resultAt=0;hint=null;shakeUntil=0;for(const list of [particles,rings,labels])list.length=0;status();save();draw();wake();}
  function dialog(title,body,fn){GameUX.cancelNext();clearIdleTimers();wasPaused=paused;releaseHeld();paused=true;pending=fn;text('dialog-title',title);text('dialog-text',body);$('cancel').hidden=!fn;$('dialog').showModal();audio.sync();status();}
  function closeDialog(accept){$('dialog').close();const fn=pending;pending=null;if(accept&&fn)fn();else paused=wasPaused;audio.sync();status();wake();}
  const coords=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.x)/r.width*W,y:(e.clientY-r.y)/r.height*H};};
  canvas.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||pointer||paused||s.phase!=='playing')return;e.preventDefault();audio.unlock();const p=coords(e);gestureBefore=clone(s);pointer={id:e.pointerId,start:p,target:p,path:[p]};try{canvas.setPointerCapture(e.pointerId);}catch{}action('pointerdown',{...p,start:p,path:[p]},false);});
  canvas.addEventListener('pointermove',e=>{if(pointer?.id!==e.pointerId)return;e.preventDefault();const p=coords(e);pointer.target=p;const tail=pointer.path[pointer.path.length-1];if(Math.hypot(p.x-tail.x,p.y-tail.y)>=3){pointer.path.push(p);if(pointer.path.length>600)pointer.path=pointer.path.filter((_,i)=>i===0||i%2===1);}action('pointermove',{...p,start:pointer.start,path:pointer.path},false);});
  canvas.addEventListener('pointerup',e=>{if(pointer?.id!==e.pointerId)return;e.preventDefault();const p=coords(e),gesture=pointer,before=gestureBefore;pointer=null;gestureBefore=null;action('pointerup',{...p,navigate:id==='boxtrail',start:gesture.start,path:[...gesture.path,p]},false);remember(before);status();save();try{canvas.releasePointerCapture(e.pointerId);}catch{}});
  for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(pointer?.id!==e.pointerId)return;if(!touchGame)G.act(s,'pointercancel',{...pointer.target,start:pointer.start,path:pointer.path});pointer=null;gestureBefore=null;wake();});
  const box=$('mechanisms');box.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b||b.disabled||e.button!==0)return;e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch{}controlAction(b.dataset.action,true,`button:${e.pointerId}`);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])box.addEventListener(type,e=>{setInput(`button:${e.pointerId}`,[]);});
  box.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled&&e.detail===0){controlAction(b.dataset.action,true,'accessible');controlAction(b.dataset.action,false,'accessible');}});
  document.addEventListener('keydown',e=>{
    if(e.code==='Escape'&&!e.repeat&&!$('dialog').open&&!chooser.open&&!GameUX.isMenuOpen()){
      if(!paused)pause();else if(s.phase==='playing')start();
      e.preventDefault();return;
    }
    if(paused||e.repeat||$('dialog').open||e.code==='Space'&&e.target.closest('button,a')||e.target.closest('input,select,textarea,[contenteditable="true"]'))return;const names=(G.controls(s)||[]).map(c=>c.id),map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:['jump','fire','bomb','boost','confirm','flip','rotate'].find(a=>names.includes(a)),Enter:['confirm','flip','rotate'].find(a=>names.includes(a)),Backspace:'back',KeyX:'switch',KeyB:'brake'};const a=map[e.code];if(!a||!names.includes(a))return;e.preventDefault();controlAction(a,true,`key:${e.code}`);});
  document.addEventListener('keyup',e=>{const source=`key:${e.code}`;if(!sources.has(source))return;e.preventDefault();setInput(source,[]);status();});
  $('resume').onclick=start;$('retry').onclick=()=>{
    const carry=id==='buildracer'?s.parts.slice():null;
    reset(s.level,null,{playing:true,carry});
    start();
  };$('pause').onclick=()=>paused?chooseLevel():pause();$('undo').onclick=undo;$('hint').onclick=()=>{hint=G.hint(s);speak(typeof hint==='string'?hint:hint?.text||'仔细观察，再试试另一种顺序。',8);wake();};
  $('levels').onchange=()=>{const level=Number($('levels').value);dialog('去第 '+(level+1)+' 关？','本关进度和星星会保留，随时可以回来。',()=>goTo(level,false));$('levels').value=s.level;};$('restart').onclick=()=>dialog('重新开始这一关？','本关进度将重置，已得到的星星记录会保留。',()=>reset(s.level));$('help').onclick=()=>dialog('怎么玩',instructions+'\n\n暂停、切到后台都不会消耗时间。刷新后点击继续；可以撤销最近三次操作，或重试这一关。',null);$('cancel').onclick=()=>closeDialog(false);$('confirm').onclick=()=>closeDialog(true);$('dialog').addEventListener('cancel',e=>{e.preventDefault();closeDialog(false);});
  $('sound').onclick=()=>{sound=audio.toggle();try{localStorage.setItem('childgame.sound',sound?'on':'off');}catch{}audio.unlock(true);audio.sync();};document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();cancelAnimationFrame(raf);raf=0;}else wake();});window.addEventListener('blur',()=>{if(!paused)pause();});window.addEventListener('pagehide',()=>{clearIdleTimers();save();});window.addEventListener('pageshow',wake);new ResizeObserver(fit).observe(document.querySelector('.stage'));
  $('levels').replaceChildren(...Array.from({length:G.levels},(_,i)=>{const o=document.createElement('option');o.value=i;o.textContent=`第 ${i+1} 关`;return o;}));for(let i=0;i<G.levels;i++)markLevel(i);document.documentElement.style.setProperty('--accent',G.meta.color);
  if(touchGame){touch=createTouchControls({mount:$('touch-controls'),axis:id==='buildracer'?null:id==='fireice'?'horizontal':'four',onMove:({keys})=>setInput('joystick',keys),onAction:controlAction});$('touch-note').textContent=touchHelp[id];}
  GameUX.configure({suspend(){clearIdleTimers();releaseHeld();cancelAnimationFrame(raf);raf=0;last=0;save();},resume(){audio.sync();wake();}});
  clearInput(s);window.ExtraGame={snapshot:()=>clone(s),paused:()=>paused,inputs:()=>[...inputActions()],history:()=>history.length,effects:()=>({particles:particles.length,rings:rings.length,labels:labels.length,raf:!!raf}),restore};status();fit();wake();
})();
