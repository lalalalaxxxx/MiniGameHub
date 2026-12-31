'use strict';
window.Learning={
  icon(id,cls=''){const item=window.BookArt?.catalog[id];return item?`<span class="art ${cls}">${BookArt.icon(item)}</span>`:`<span class="emoji ${cls}" aria-hidden="true">${id==='bamboo'?'🎋':id}</span>`;},
  boot(config){
    const $=id=>document.getElementById(id),key='childgame.learning.'+config.id+'.v1';
    const extras={
      robot:['秋风山径','林中折返','树屋寻钥'],bridge:['三板跨河','河心石阵','九板飞桥'],market:['五样食材','野餐付款','全家采购'],
      memory:['六对图卡','加一配对','凑十挑战'],rhythm:['九拍接龙','十拍巡演','十二拍挑战'],pipes:['回弯溪流','双园分流','三园汇流'],tangram:['风车','小树','小火车']
    }[config.id]||[];
    const names=[...(config.levels||['轻松入门','动脑练习','进阶挑战']),...extras];
    const last=names.length-1;
    if(extras.length){
      const nav=document.querySelector('.levels');
      nav.classList.add('learning-levels');
      nav.innerHTML=names.map((name,i)=>`<button data-level="${i}">${i+1} · ${name}</button>`).join('');
      document.querySelector('.top-controls').prepend($('level-label'));
      $('level-label').hidden=false;
    }
    let level=0,seed=Math.floor(Math.random()*1000000000),actions=[],model,timers=[],sound=true,dialogAction=null;
    try{sound=localStorage.getItem('childgame.sound')!=='off';const saved=JSON.parse(localStorage.getItem(key));if(saved&&Number.isInteger(saved.level)&&saved.level>=0&&saved.level<=last&&Number.isInteger(saved.seed)&&saved.seed>=0&&saved.seed<1000000000&&Array.isArray(saved.actions)&&saved.actions.length<=4096){level=saved.level;seed=saved.seed;actions=saved.actions.filter(a=>a&&typeof a.type==='string'&&a.type.length<30);}}catch(_){}
    function replay(){model=config.create(level,seed);for(const action of actions)config.reduce(model,action,level,seed);}
    try{replay();}catch(_){actions=[];replay();}
    const audio=createGameAudio({game:config.id,music:false,isEnabled:()=>sound,isPlaying:()=>true,isPaused:()=>$('dialog').open});
    const app={get model(){return model;},get level(){return level;},get seed(){return seed;},get sound(){return sound;},busy:false,suppressClick:0,transient:{},
      say(text){$('feedback').textContent=text;},effect(name='move'){audio.effect(name,{volume:.25});},
      later(fn,ms){const t=setTimeout(()=>{timers=timers.filter(x=>x!==t);fn();},ms);timers.push(t);return t;},
      cancel(){GameUX.cancelNext();GameFeedback.clear();for(const t of timers)clearTimeout(t);timers=[];app.busy=false;app.transient={};app.onCancel?.();config.stop?.(app);},
      dispatch(type,value){if(actions.length>=4096){app.say('这一关已经尝试了很多次，可以换一关继续玩。');return;}const action={type,value};const before=JSON.stringify(model);config.reduce(model,action,level,seed);if(before===JSON.stringify(model)){app.cancel();render();return;}app.cancel();actions.push(action);save();render();const won=config.won(model,level),success=won||model.answered||type==='checkout'&&model.stage!==JSON.parse(before).stage||type==='flip'&&model.matched?.length>JSON.parse(before).matched?.length;if(won&&!config.won(JSON.parse(before),level))Stamps.earn();app.effect(won?'finish':success?'collect':type==='rotate'?'rotate':['add','deck','support','coin','command'].includes(type)?'drop':'move');if(success)GameFeedback.celebrate($('activity').querySelector('.stage'));if(['check','checkout','pay','test','answer','run'].includes(type)&&!success)GameFeedback.pulse($('activity').querySelector('.stage'),false);offerAdvance();},
      render,confirm(title,text,fn){app.cancel();render();dialogAction=fn;$('dialog-title').textContent=title;$('dialog-text').textContent=text;$('cancel').hidden=!fn;$('confirm').textContent=fn?'确定':'知道啦';$('dialog').showModal();(fn?$('cancel'):$('confirm')).focus();}
    };
    function offerAdvance(){
      if(document.hidden||GameUX.isMenuOpen()||$('dialog').open||GameUX.transitioning())return;
      const current=model;
      if(config.won(model,level)){
        if(level<last)GameUX.queueNext({valid:()=>model===current&&config.won(model,level),next:()=>reset(level+1)});
      }else if(['shadow','patterns'].includes(config.id)&&model.answered){
        GameUX.queueNext({valid:()=>model===current&&model.answered,next:()=>app.dispatch('next')});
      }
    }
    function save(){try{localStorage.setItem(key,JSON.stringify({level,seed,actions}));$('save-status').textContent='进度已保存 · 随时可以休息';}catch(_){$('save-status').textContent='暂时无法保存，请先不要关闭页面';}}
    function render(){
      const visualBefore=GameFeedback.capture($('activity'));
      $('activity').innerHTML=config.render(model,level,app);$('activity').className='activity '+config.id;
      $('level-label').textContent=`第 ${level+1} / ${names.length} 关 · ${names[level]}`;
      document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.level)===level)));
      $('undo').disabled=!actions.length;$('success').hidden=level!==last||!config.won(model,level);$('next').textContent='再玩本关';
      $('feedback').textContent=model.message||config.intro;config.afterRender?.(app);GameFeedback.update(visualBefore,$('activity'));
    }
    function reset(nextLevel){app.cancel();level=nextLevel;seed=Math.floor(Math.random()*1000000000);actions=[];replay();save();render();}
    function requestReset(nextLevel){if(actions.length&&!config.won(model,level))app.confirm(nextLevel===level?'重新开始吗？':'去第 '+(nextLevel+1)+' 关吗？','本关还没有完成，继续后会清空这次尝试。',()=>reset(nextLevel));else reset(nextLevel);}
    $('restart').onclick=()=>requestReset(level);$('next').onclick=()=>reset(Math.min(last,level+1));
    $('undo').onclick=()=>{if(!actions.length)return;app.cancel();actions.pop();replay();save();render();};
    $('help').onclick=()=>app.confirm('怎么玩',config.help+(extras.length?'\n在「更多」里可以直接选择六关中的任意一关。':''),null);
    $('sound').onclick=()=>{sound=audio.toggle();if(sound)audio.unlock(true);else{app.cancel();render();}try{localStorage.setItem('childgame.sound',sound?'on':'off');}catch(_){}audio.sync();};
    document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{const n=Number(b.dataset.level);if(n!==level)requestReset(n);});
    $('cancel').onclick=()=>$('dialog').close();$('confirm').onclick=()=>{const fn=dialogAction;dialogAction=null;$('dialog').close();fn?.();};
    $('activity').addEventListener('click',e=>{if(Date.now()<app.suppressClick&&e.target===$('activity'))return;const b=e.target.closest('[data-action]');if(!b||b.disabled||GameUX.transitioning()||app.busy&&b.dataset.action!=='stop')return;GameUX.cancelNext();const type=b.dataset.action,value=b.dataset.value;if(config.action)config.action(app,type,value,e);else app.dispatch(type,value);});
    document.addEventListener('visibilitychange',()=>{if(document.hidden){app.cancel();}else{render();offerAdvance();}});window.addEventListener('pagehide',()=>app.cancel());
    window.addEventListener('focus',offerAdvance);
    window.addEventListener('pageshow',offerAdvance);
    $('dialog').addEventListener('close',offerAdvance);
    GameUX.configure({suspend(){app.cancel();render();},resume(){audio.sync();offerAdvance();}});
    config.install?.(app);window.LearningApp=app;render();save();offerAdvance();
  }
};
