'use strict';
(() => {
  const id=document.body.dataset.game,config=AcademyData[id],C=AcademyCore,$=id=>document.getElementById(id);
  const key=`childgame.academy.${id}.v1`,stickers=['🌳','🦋','🐰','🌈'];
  const escape=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let state=C.fresh(),sound=true,hint=false,wrong=null,message='',pending=null;
  try{state=C.restore(JSON.parse(localStorage.getItem(key)),config);sound=localStorage.getItem('childgame.sound')!=='off';}catch{}
  let list=C.questions(config,state.level,state.seed);
  // Mastery is independent of the current round. Never invalidate a v1 save.
  const notebookKey=key+'.seen';
  const mastered=new Set();
  try{
    const old=JSON.parse(localStorage.getItem(notebookKey));
    if(Array.isArray(old))for(const q of config.banks.flat())if(old.includes(q.id))mastered.add(q.id);
  }catch{}
  function mark(id){
    mastered.add(id);
    try{localStorage.setItem(notebookKey,JSON.stringify([...mastered]));}catch{}
  }
  function progress(){
    const bank=config.banks[state.level],count=bank.filter(q=>mastered.has(q.id)).length;
    return `<div class="mastery"><strong>${config.levels[state.level]}</strong><progress max="${bank.length}" value="${count}" aria-label="已完成的不同题目"></progress>已完成 ${count} / ${bank.length} 题</div>`;
  }
  function vignette(){
    return `<div class="lesson-art" aria-hidden="true">
      <svg viewBox="0 0 320 105">
        <path fill="#e3f6ff" d="M10 100Q25 12 112 22Q193 -8 232 34Q313 19 313 100z"/>
        <circle cx="244" cy="36" r="21" fill="#ffd467"/>
        <path d="M37 52a12 12 0 0 1 16-14a14 14 0 0 1 26 1a10 10 0 0 1 15 13Z" fill="#fff"/>
        <path d="M2 100Q75 39 182 79Q262 37 318 100" fill="#aad984"/>
        <path d="M9 101Q106 62 158 90Q215 63 311 101Z" fill="#6cbc88"/>
        <g transform="translate(49 22)">
          <circle cx="12" cy="36" r="10" fill="#b97952"/><circle cx="48" cy="36" r="10" fill="#b97952"/>
          <circle cx="12" cy="36" r="6" fill="#ffc4a2"/><circle cx="48" cy="36" r="6" fill="#ffc4a2"/>
          <ellipse cx="30" cy="53" rx="27" ry="24" fill="#e6a574"/>
          <path d="M20 36q10-6 18 0" stroke="#f6c58b" stroke-width="4" stroke-linecap="round" fill="none"/>
          <ellipse cx="12" cy="56" rx="4" ry="2.8" fill="#fb8674"/><ellipse cx="48" cy="56" rx="4" ry="2.8" fill="#fb8674"/>
          ${state.solved?
            '<path d="M16 51q4-6 8 0m12 0q4-6 8 0" stroke="#503139" stroke-width="2.7" fill="none" stroke-linecap="round"/>':
            '<circle cx="20" cy="50" r="3.1" fill="#503139"/><circle cx="40" cy="50" r="3.1" fill="#503139"/><circle cx="19" cy="49" r="1" fill="#fff"/><circle cx="39" cy="49" r="1" fill="#fff"/>'}
          <ellipse cx="30" cy="59" rx="11" ry="8" fill="#ffecbb"/><ellipse cx="30" cy="56" rx="4.8" ry="3.5" fill="#503139"/>
          <path d="M30 58v2q-2 4-5 1m5-1q2 4 5 1" fill="none" stroke="#663c32" stroke-width="1.4"/>
          <path d="M0 61L30 68 60 61V79H0Z" fill="var(--accent)"/><path d="M30 68v11M4 65l21 5m10 0 21-5" stroke="#fff" stroke-width="2"/>
          <ellipse cx="0" cy="73" rx="5" ry="6" fill="#d78248"/><ellipse cx="60" cy="73" rx="5" ry="6" fill="#d78248"/>
        </g>
        <g fill="#ff808d"><circle cx="241" cy="87" r="4"/><circle cx="278" cy="92" r="3"/></g>
      </svg>
      <span>${config.emoji}</span>
    </div>`;
  }
  const activities=window.AcademyActivities;
  function prepareWork(){if(config.kind&&state.index<6){const raw=state.work;state.work=activities.restore(config.kind,list[state.index],raw);if(state.solved&&(!activities.won(config.kind,list[state.index],state.work)||JSON.stringify(raw)!==JSON.stringify(state.work)))state.solved=false;}}
  prepareWork();
  const voice=new Audio();voice.preload='auto';let voiceEpoch=0,voiceKind='';
  const audio=createGameAudio({game:id,music:false,isEnabled:()=>sound,isPlaying:()=>false,isPaused:()=>$('dialog').open});
  function stopVoice(){GameUX.cancelNext();voiceEpoch++;voice.pause();voice.removeAttribute('src');voice.load();const status=$('voice-status');if(status)status.textContent='可以反复听';}
  function say(type='prompt') {
    stopVoice();voiceKind=type;if(!sound){if(type==='explain')queueQuestion();else if(!message)$('feedback').textContent='声音已关闭，可以在“更多”里开启，也可以看题目继续玩。';return;}
    const question=list[state.index];if(!question||!state.started||document.hidden)return;
    const epoch=voiceEpoch;voice.src=`../../assets/audio/academy/${question.id}-${type}.mp3`;
    const status=$('voice-status');if(status)status.textContent='正在播放…';
    voice.play().then(()=>{if(epoch!==voiceEpoch)return;if(status)status.textContent='正在播放…';}).catch(()=>{if(epoch!==voiceEpoch)return;if(status)status.textContent='点听题目重试';$('feedback').textContent='这段语音暂时没能播放，可以点“听题目”重试；也可以看提示继续玩。';if(type==='explain')queueQuestion();});
  }
  voice.onended=()=>{const el=$('voice-status');if(el)el.textContent='听完啦，可以再听一次';if(voiceKind==='explain')queueQuestion();};
  // Spoken explanations end on the media event. A mute setting, an unavailable
  // clip, or a completed v1 save needs only the common touch-release safeguard.
  function queueQuestion(){
    if(!state.solved || state.index>=6 || document.hidden || GameUX.isMenuOpen() || $('dialog').open)return;
    if(voiceKind==='explain' && !voice.paused && !voice.ended)return;
    const current=state,index=state.index;
    GameUX.queueNext({valid:()=>state===current && state.index===index && state.solved,next:advanceQuestion});
  }
  function advanceQuestion(){if(!state.solved||state.index>=6)return;const last=list[state.index];stopVoice();state.index++;state.solved=false;state.cargo=0;delete state.work;prepareWork();hint=false;wrong=null;message=!sound?'上一题 · '+last.explain:'';save();render();if(state.index<6){$('listen').focus();say();}else{$('finish-title').focus();audio.effect('finish',{volume:.2});}}
  function save(){try{localStorage.setItem(key,JSON.stringify(state));$('save-status').textContent='进度已保存 · 随时可以休息';}catch{$('save-status').textContent='暂时无法保存，关闭页面会丢失进度';}}
  function engine(){
    return `<svg class="locomotive" viewBox="0 0 119 63" aria-hidden="true">
      <path d="M7 48H111V28H63V9H10Z" fill="#de553e"/>
      <rect x="27" y="14" width="26" height="17" rx="4" fill="#624d52"/>
      <path d="M32 18h16v9H32z" fill="#acdeed"/>
      <path d="M9 9h54M84 11V27" fill="none" stroke="#25667c" stroke-width="8" stroke-linecap="round"/>
      <path d="M76 9h16" stroke="#eb5542" stroke-width="7" stroke-linecap="round"/>
      <rect x="55" y="25" width="55" height="18" rx="7" fill="#2588a3"/>
      <path d="M65 25v18m29-18v18" stroke="#f7d064" stroke-width="4"/>
      <path d="M5 45h105l5 6H5Z" fill="#923f32"/>
      <circle cx="107" cy="33" r="5" fill="#fff390"/>
      ${[24,54,92].map(x=>`<g class="axle"><circle cx="${x}" cy="49" r="12" fill="#394967"/><circle cx="${x}" cy="49" r="8" fill="#ffd285"/><path d="M${x} 42v14m-7-7h14" stroke="#bd602b" stroke-width="3"/></g>`).join('')}
    </svg>`;
  }
  function cargo(n){return n?crates(n):'<span class="cargo-empty">车厢空空的 · 0 箱</span>';}
  function crates(n){return `${Array.from({length:Math.floor(n/10)},()=>'<span class="bundle" aria-label="十箱">10</span>').join('')}${Array.from({length:n%10},()=>'<span class="crate" aria-label="一箱"></span>').join('')}`;}
  function diagram(q) {
    if(q.op==='×')return `<div class="count-row">${Array.from({length:q.a},()=>`<span class="group">${'<i class="dot"></i>'.repeat(q.b)}</span>`).join('')}</div>`;
    if(state.level===0)return `<div class="count-row">${Array.from({length:q.a},(_,i)=>`<i class="dot${q.op==='−'&&i>=q.a-q.b?' removed':''}"></i>`).join('')}${q.op==='+'?`<b>＋</b>${'<i class="dot"></i>'.repeat(q.b)}`:''}</div>`;
    return `<div class="cargo">${crates(q.a)}</div><p>${q.op==='+'?'再加上':'减去'} ${q.b} 箱。深色的一捆代表十箱。</p>`;
  }
  function optionArt(option) {
    if(!option.color)return `<span class="object" aria-hidden="true">${option.picture}</span>`;
    const book=option.picture==='📕';
    return `<svg viewBox="0 0 200 60" aria-hidden="true">${Array.from({length:option.count},(_,i)=>book?`<g transform="translate(${8+i*48},8)"><rect width="35" height="44" rx="4" fill="${option.color}" stroke="#36575b"/><path d="M8 0v44M12 36h18" stroke="white" stroke-width="3"/></g>`:`<g transform="translate(${26+i*48},30)"><circle r="20" fill="${option.color}" stroke="#36575b"/><path d="M-14 -12Q0 -20 14 -12M-14 12Q0 20 14 12" fill="none" stroke="white" stroke-width="2"/></g>`).join('')}</svg>`;
  }
  function render() {
    const visualBefore=GameFeedback.capture($('activity'));
    $('feedback').textContent=message||'慢慢想，试试看。没有倒计时，也不会扣分。';
    document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.level)===state.level)));
    $('restart').textContent=state.started?'重新出发':'开始旅程';
    $('journey').hidden=!state.started;
    $('journey').innerHTML=`<strong>${state.index===6?'六站都到达啦':`第 ${state.index+1} / 6 站`}</strong>${Array.from({length:6},(_,i)=>`<span class="step ${i<state.index||i===state.index&&state.solved?'done':i===state.index?'current':''}" aria-label="第${i+1}站${i<state.index||i===state.index&&state.solved?'已完成':''}">${i<state.index||i===state.index&&state.solved?'✓':i+1}</span>`).join('')}`;
    if(!state.started){$('activity').className='stage intro';$('activity').innerHTML=`<img class="lesson-cover" src="cover.svg" width="640" height="320" alt=""><h2>${config.subtitle}</h2><p>每轮 6 站，可随时停下。</p>${progress()}<div class="lesson-start"><button class="primary" data-action="start">▶ 开始 · ${config.levels[state.level]}</button><button data-action="other-grade">${config.levels[1-state.level]} →</button></div>`;return;}
    if(state.index===6){$('activity').className='stage celebration';$('activity').innerHTML=`<h2 tabindex="-1" id="finish-title">这次旅程完成啦！</h2><p>完成了 6 站，给学习花园选一张贴纸吧。</p>${progress()}<div class="garden">🌷 🌼 ${stickers[state.sticker]} 🌻 🌷</div><div class="stickers" role="group" aria-label="花园贴纸">${stickers.map((s,i)=>`<button data-action="sticker" data-value="${i}" aria-label="${['小树','蝴蝶','兔子','彩虹'][i]}贴纸" aria-pressed="${state.sticker===i}">${s}</button>`).join('')}</div><p>${state.practice?.length?'下一轮会遇到熟悉的题目，试试自己做出来吧。':'休息一下也很好，下次再来发现新知识。'}</p><div class="lesson-start"><button class="primary" data-action="again">再玩一轮</button><button data-action="other-grade">${config.levels[1-state.level]} →</button></div>`;return;}
    const q=list[state.index];
    let content='';
    if(config.kind)content=activities.render(config.kind,q,state.work,state.level,state.solved,C.shuffle,state.seed+state.index*73);
    else if(id==='mathtrain')content=`<div class="equation">${q.a} ${q.op} ${q.b} = ${state.solved?q.answer:'?'}</div><div class="train"><div class="train-top">${engine()}<strong id="cargo-count" aria-live="polite">已装 ${state.cargo} 箱</strong></div><div class="cargo">${cargo(state.cargo)}</div></div><label class="wagon-slider" ${state.solved?'hidden':''}><span>0</span><input type="range" min="0" max="${state.level?100:10}" value="${state.cargo}" aria-label="滑动调整车厢箱数"><span>${state.level?100:10}</span></label><div class="load-controls" ${state.solved?'hidden':''}>${[1,-1,...(state.level?[10,-10]:[])].map(n=>`<button data-action="cargo" data-value="${n}" ${state.solved||state.cargo+n<0||state.cargo+n>(state.level?100:10)?'disabled':''}>${n>0?'＋ 加':'− 减'}${Math.abs(n)===10?'一捆（10 箱）':'一箱'}</button>`).join('')}</div><button class="primary check" data-action="check" ${state.solved?'disabled hidden':''}>🚂 发车检查</button>`;
    else content=`${id==='hanzi'&&state.level===0?`<div class="picture" aria-hidden="true">${q.picture}</div>`:''}<div class="choices">${C.shuffle(q.options,state.seed+state.index*73).map((o,i)=>{const value=typeof o==='string'?o:o.id;return `<button class="choice ${id==='hanzi'?'hanzi':''} ${state.solved&&value===q.answer?'correct':''} ${wrong===value?'wrong':''}" data-action="choose" data-value="${escape(value)}" ${state.solved?'disabled':''}>${typeof o==='string'?escape(o):optionArt(o)+`<small>${escape(o.label)}</small>`}${state.solved&&value===q.answer?'<small>✓ 找到了</small>':''}</button>`;}).join('')}</div>`;
    $('activity').className=`activity ${id}`;
    $('activity').innerHTML=`<section class="stage"><div class="listen-row"><button id="listen" data-action="listen" ${state.solved?'disabled':''}>🔊 听题目</button><span id="voice-status" role="status">可以反复听</span></div><h2 class="prompt">${escape(q.prompt)}</h2>${(!sound||hint||state.solved)&&id==='englishshop'?`<p class="spoken" lang="en">${escape(q.speech)}</p>`:!sound&&id==='sentencepost'?`<p class="spoken">${escape(q.answer)}</p>`:''}${content}${state.solved?`<div class="answer-note" role="status"><strong>✓ 你做到了！</strong><p>${escape(q.explain)}</p></div>`:''}</section><aside class="guide">${vignette()}<h2>${config.kind?config.emoji+' '+config.title:id==='hanzi'?'🔎 侦探笔记':id==='mathtrain'?'📦 装货小帮手':'🧭 寻宝小指南'}</h2><p>${config.kind==='clock'?'蓝色短针看小时，橙色长针看分钟。点钟面或用按钮拨针。':config.kind?config.guide:id==='hanzi'?'先听读音，再看看字的样子。':id==='mathtrain'?'装好的货物就是你的答案。可以加，也可以减。':state.level?'色卡上的实物颜色和数量，就是你要听清的线索。':'先听单词，再看看它对应哪件宝物。'}</p><button data-action="hint" ${state.solved?'disabled':''}>💡 ${hint?'再听提示':'小提示'}</button>${hint?`<div class="counting"><p>${escape(q.hint)}</p>${id==='mathtrain'?diagram(q):''}</div>`:''}${progress()}</aside>`;
    GameFeedback.update(visualBefore,$('activity'));
  }
  function reset(level) {
    stopVoice();
    const last=state;
    state=C.fresh(level);
    if(last.index===6&&last.level===level)state.seed=C.nextSeed(config,last,state.seed,[...mastered]);
    state.started=true;list=C.questions(config,level,state.seed);prepareWork();hint=false;wrong=null;message='';save();render();say();}
  function requestReset(level) {
    if(!state.started||state.index===6){reset(level);return;}
    stopVoice();pending=()=>reset(level);$('dialog-title').textContent='重新出发吗？';$('dialog-text').textContent='当前这轮任务会重新开始。也可以继续完成它。';$('cancel').hidden=false;$('confirm').textContent='重新开始';$('dialog').showModal();$('cancel').focus();
  }
  let drag=null,suppressClick=0;
  function clearDrag(current){
    cancelAnimationFrame(current.frame);
    current.button.classList.remove('dragging');
    current.ghost?.remove();
    current.focus?.classList.remove('card-hover');
  }
  function cancelDrag(){
    const current=drag;drag=null;if(!current)return;
    clearDrag(current);
    if(current.button.hasPointerCapture(current.id))current.button.releasePointerCapture(current.id);
  }
  function moveCard(){
    if(!drag)return;
    drag.frame=0;
    const under=document.elementFromPoint(drag.tx,drag.ty);
    const focus=under?.closest(drag.button.dataset.action==='w-add'?'.assembly-target':'.assembly-slot:has(button)');
    if(drag.focus!==focus){
      drag.focus?.classList.remove('card-hover');drag.focus=focus;focus?.classList.add('card-hover');
    }
    if(!drag.ghost){
      drag.ghost=document.createElement('span');
      drag.ghost.className='lifted-card';drag.ghost.setAttribute('aria-hidden','true');
      drag.ghost.textContent=drag.button.textContent;document.body.append(drag.ghost);
    }
    drag.ghost.style.transform=`translate(${drag.tx}px,${drag.ty}px) translate(-50%,-92%) rotate(-4deg)`;
  }
  function workAction(action,value){
    if(!config.kind||state.solved||state.index===6)return;
    const beforeWork=JSON.stringify(state.work);
    state.work=activities.reduce(config.kind,list[state.index],state.work,action,value);
    message='可以继续调整，完成后点检查。';save();render();if(JSON.stringify(state.work)!==beforeWork)audio.effect(action==='w-time'?'rotate':'drop',{volume:voice.paused?.18:.05});
    if(action==='w-give'||action==='w-take'||action==='w-round'){
      const items=$('activity').querySelectorAll('.friend,.stock-picture');
      items.forEach((item,i)=>{
        if(action==='w-round'||i===Number(value))GameFeedback.animate(item,
          [{rotate:'0deg'},{translate:'0 -4px',rotate:'-6deg'},{translate:'0',rotate:'0deg'}],
          {duration:220,delay:action==='w-round'?i*42:0});
      });
    }
    if(action==='w-dial'||action==='w-time'){
      const readout=$('activity').querySelector('.clock-readout');
      GameFeedback.animate(readout,[{color:'#b24717'},{color:getComputedStyle(readout).color}],{duration:350});
    }
    const target=[...$('activity').querySelectorAll('button[data-action]')].find(el=>el.dataset.action===action&&el.dataset.value===value&&!el.disabled);
    (target||$('activity').querySelector('[data-action="w-add"]:not(:disabled), [data-action="w-check"]:not(:disabled)'))?.focus({preventScroll:true});
  }
  $('activity').addEventListener('pointerdown',event=>{
    const button=event.target.closest('[data-action="w-add"],[data-action="w-remove"]');
    if(!button||button.disabled||drag||!event.isPrimary)return;
    suppressClick=0;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,value:button.dataset.value,button,moved:false};try{button.setPointerCapture(event.pointerId);}catch{}
  });
  $('activity').addEventListener('pointermove',event=>{
    if(!drag||drag.id!==event.pointerId)return;
    if(drag.moved||Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>8){
      drag.moved=true;drag.button.classList.add('dragging');event.preventDefault();
      drag.tx=event.clientX;drag.ty=event.clientY;
      if(!drag.frame)drag.frame=requestAnimationFrame(moveCard);
    }
  });
  $('activity').addEventListener('pointerup',event=>{
    if(!drag||drag.id!==event.pointerId)return;
    const current=drag;drag=null;clearDrag(current);
    if(current.moved){
      suppressClick=Date.now()+350;
      const drop=document.elementFromPoint(event.clientX,event.clientY);
      if(current.button.dataset.action==='w-add'){
        if(drop?.closest('.assembly-target'))workAction('w-add',current.value);
      }else{
        const other=drop?.closest('.assembly-slot')?.querySelector('[data-action="w-remove"]');
        if(other)workAction('w-swap',[Number(current.value),Number(other.dataset.value)]);
      }
    }
  });
  for(const name of ['pointercancel','lostpointercapture'])$('activity').addEventListener(name,event=>{if(drag&&event.pointerId===drag.id)cancelDrag();});
  $('activity').addEventListener('input',event=>{
    if(event.target.matches('.wagon-slider input')){
      $('cargo-count').textContent='已装 '+event.target.value+' 箱';
      $('activity').querySelector('.train .cargo').innerHTML=cargo(event.target.valueAsNumber);
    }
  });
  $('activity').addEventListener('change',event=>{
    if(event.target.matches('.wagon-slider input')&&!state.solved){
      state.cargo=event.target.valueAsNumber;
      audio.effect('drop',{volume:.16});save();render();
      $('activity').querySelector('.wagon-slider input').focus({preventScroll:true});
    }
  });
  $('activity').addEventListener('click',event=>{
    const clock=event.target.closest('.teaching-clock');
    if(clock&&!state.solved){
      const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(clock.getScreenCTM().inverse());
      const dx=p.x-130,dy=p.y-130,r=Math.hypot(dx,dy);
      if(r<17||r>128)return;
      const mark=(Math.round(Math.atan2(dx,-dy)*6/Math.PI)+12)%12;
      const time=state.work.time;
      workAction('w-dial',state.level&&r>=94?time-time%60+mark*5:mark*60+time%60);
      return;
    }
    if(drag||Date.now()<suppressClick)return;
    const b=event.target.closest('button[data-action]');if(!b||b.disabled)return;
    const action=b.dataset.action,value=b.dataset.value,q=list[state.index];
    if(action==='other-grade'){reset(1-state.level);return;}
    if(action==='start'||action==='again'){reset(state.level);return;}
    if(action==='sticker'){state.sticker=Number(value);save();render();$('activity').querySelector(`[data-value="${value}"]`).focus();audio.effect('collect',{volume:.15});return;}
    if(action==='listen'){say();return;}
    if(action==='hint'){hint=true;render();say('hint');$('activity').querySelector('[data-action="hint"]').focus();return;}
    if(state.solved||state.index===6)return;
    if(action.startsWith('w-')&&action!=='w-check'){workAction(action,value);return;}
    if(action==='cargo'){const n=state.cargo+Number(value);if(n<0||n>(state.level?100:10))return;state.cargo=n;audio.effect('drop',{volume:voice.paused?.18:.05});message='货物调整好了，装好后点“发车检查”。';save();render();const target=$('activity').querySelector(`[data-action="cargo"][data-value="${value}"]`);if(!target.disabled)target.focus();return;}
    if(action==='choose'||action==='check'||action==='w-check'){
      stopVoice();const correct=action==='w-check'?activities.won(config.kind,q,state.work):action==='check'?state.cargo===q.answer:value===q.answer;
      if(correct){mark(q.id);Stamps.earn();state.solved=true;wrong=null;message=q.explain;save();render();GameFeedback.celebrate($('activity').querySelector('.stage'));if(id==='mathtrain'){
          const loco=$('activity').querySelector('.locomotive');
          GameFeedback.animate(loco,[{translate:'0'},{translate:'42px 0',offset:.73},{translate:'40px 0'}],{duration:470,fill:'forwards',easing:'ease-in-out'});
          for(const wheel of loco.querySelectorAll('.axle'))GameFeedback.animate(wheel,[{rotate:'0deg'},{rotate:'225deg'}],{duration:430,easing:'ease-in-out'});
        }
        audio.effect('collect',{volume:.07});say('explain');}
      else{
        state.practice ||= [];
        if(!state.practice.includes(q.id)){state.practice.push(q.id);save();}
        wrong=value;hint=true;message=id==='mathtrain'?'还需要调整一下货物。看看提示，再数一数。':'再观察一下，看看提示，还可以继续选。';render();say('hint');const target=action==='w-check'?$('activity').querySelector('[data-action="w-check"]'):action==='check'?$('activity').querySelector('[data-action="check"]'):[...$('activity').querySelectorAll('[data-action="choose"]')].find(el=>el.dataset.value===value);target?.focus();GameFeedback.pulse(target,false);}
    }
  });
  $('restart').onclick=()=>requestReset(state.level);
  document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{const level=Number(b.dataset.level);if(level===state.level)return;if(!state.started){state=C.fresh(level);list=C.questions(config,level,state.seed);save();render();}else requestReset(level);});
  $('help').onclick=()=>{stopVoice();pending=null;$('dialog-title').textContent='怎么玩';$('dialog-text').textContent=config.help;$('cancel').hidden=true;$('confirm').textContent='知道啦';$('dialog').showModal();$('confirm').focus();};
  $('cancel').onclick=()=>{pending=null;$('dialog').close();};$('dialog').addEventListener('cancel',()=>{pending=null;});
  $('confirm').onclick=()=>{const fn=pending;pending=null;$('dialog').close();fn?.();};
  $('sound').onclick=()=>{sound=audio.toggle();stopVoice();if(sound){audio.unlock(true);if(!state.solved)say();}if(state.solved)queueQuestion();try{localStorage.setItem('childgame.sound',sound?'on':'off');}catch{}audio.sync();};
  window.addEventListener('blur',cancelDrag);
  window.addEventListener('resize',cancelDrag);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopVoice();cancelDrag();}else queueQuestion();});window.addEventListener('pagehide',()=>{stopVoice();cancelDrag();});
  $('dialog').addEventListener('close',queueQuestion);
  window.addEventListener('focus',queueQuestion);
  window.addEventListener('pageshow',queueQuestion);
  GameUX.configure({suspend(){stopVoice();cancelDrag();},resume(){audio.sync();queueQuestion();}});
  render();save();queueQuestion();
})();
