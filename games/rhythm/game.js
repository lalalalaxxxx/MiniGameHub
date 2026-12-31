'use strict';
(()=>{const C=LearningCore,names=['小鼓','木鱼','铃铛','沙锤'];let context,voices=[];
  // Separate the struck part from the stand so repeated taps can animate
  // immediately, including during free play and recording.
  function instrument(i){
    const art=[
      `<path d="M18 45v32c0 21 84 21 84 0V45" fill="#f65541"/>
      <path d="M20 49 34 85 48 54 61 90 75 54 89 85 101 47" stroke="#fff0ba" stroke-width="4" fill="none"/>
      <path d="M18 73c3 22 81 22 84 0v7c-3 20-81 20-84 0z" fill="#bd4923"/>
      <ellipse cx="60" cy="46" rx="44" ry="19" fill="#c63636"/>
      <ellipse cx="60" cy="42" rx="44" ry="18" fill="#ffaa23"/>
      <ellipse cx="60" cy="42" rx="38" ry="13" fill="#fff3c7"/>
      <g class="striker" style="transform-origin:90px 11px"><path d="m90 11-36 24" stroke="#8b3a29" stroke-width="7"/><circle cx="50" cy="37" r="9" fill="#dc4034"/><circle cx="47" cy="33" r="3" fill="#ff9988"/></g>`,
      `<rect x="19" y="77" width="82" height="15" rx="7" fill="#b43b2a"/>
      <path d="M23 47Q35 24 73 33Q109 36 102 64Q97 86 58 84Q17 87 18 60Z" fill="#a25134"/>
      <path d="M20 59C10 40 43 26 73 33Q100 36 101 53Q85 74 48 72Q26 71 20 59" fill="#e18a3f"/>
      <path d="M27 53Q35 39 53 40M35 59Q43 48 57 48" fill="none" stroke="#ffbf6b" stroke-width="4"/>
      <path d="M100 57Q87 64 72 61" fill="none" stroke="#6e331e" stroke-width="6"/>
      <circle cx="68" cy="60" r="7" fill="#6e331e"/>
      <g class="striker" style="transform-origin:96px 8px"><path d="m96 9-43 15" stroke="#83452d" stroke-width="8"/><circle cx="48" cy="26" r="11" fill="#ae5d32"/><circle cx="44" cy="22" r="3" fill="#ffba6e"/></g>`,
      `<g class="striker" style="transform-origin:60px 14px"><circle cx="60" cy="17" r="10" stroke="#ba6c10" fill="none" stroke-width="6"/>
      <path d="M20 74C38 59 19 23 60 20C101 23 82 59 100 74Z" fill="#f6a312"/>
      <path d="M39 58Q35 36 55 31" fill="none" stroke="#fff3ad" stroke-width="8"/>
      <ellipse cx="60" cy="73" rx="43" ry="13" fill="#ffdc41"/>
      <ellipse cx="60" cy="75" rx="34" ry="7" fill="#a45514"/>
      <circle cx="60" cy="81" r="11" fill="#ff9327"/>
      <path d="M61 24Q38 0 31 15Q32 29 61 24Q89 31 90 15Q86 2 61 24Z" fill="#fb5650"/></g>`,
      `<g class="striker" style="transform-origin:60px 80px">${[1,-1].map(s=>`<g transform="translate(${s===1?31:89} 34) rotate(${-21*s})">
        <path d="M0 18V56" stroke="#954b32" stroke-width="12"/><path d="M-2 24V49" stroke="#f3a658" stroke-width="4"/>
        <ellipse cy="1" rx="20" ry="27" fill="${s===1?'#ef4a55':'#09979d'}"/>
        <path d="M-19 -4Q0 2 19-4M-18 5Q0 11 18 5" stroke="#ffcf49" fill="none" stroke-width="5"/>
        <path d="M-11-11Q-10-16-5-17" stroke="white" opacity=".72" fill="none" stroke-width="4"/></g>`).join('')}</g>`
    ];
    return `<svg viewBox="0 0 120 102" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><ellipse cx="60" cy="90" rx="39" ry="6" fill="#57323223"/>${art[i]}</svg>`;
  }
  function strike(app,n,beat){
    tone(n,app.sound);
    const pad=document.querySelector(`[data-action="pad"][data-value="${n}"]`);
    const swing=n<2?[0,-13,6,0]:[0,-15,14,-7,0];
    GameFeedback.animate(pad.querySelector('.striker'),swing.map(d=>({rotate:d+'deg'})),{duration:241});
    GameFeedback.animate(pad,[{scale:'.957',filter:'brightness(1.27)'},{scale:'1',filter:'brightness(1)'}],{duration:223});
    pad.classList.add('lit');
    const mark=app.transient.strike=(app.transient.strike||0)+1;
    pad.dataset.strike=String(mark);
    const dot=beat===undefined?null:document.querySelectorAll('.beats span')[beat];
    dot?.classList.add('lit');
    app.later(()=>{
      if(Number(pad.dataset.strike)===mark)pad.classList.remove('lit');
      dot?.classList.remove('lit');
    },beat===undefined?170:285);
  }
  function stop(){for(const v of voices){try{v.stop();}catch(_){}}voices=[];}
  function unlock(enabled){if(!enabled||document.hidden)return false;const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;context ||=new Audio();context.resume().catch(()=>{});return true;}
  function tone(index,enabled){if(!unlock(enabled))return;const o=context.createOscillator(),g=context.createGain();o.type=['sine','triangle','sine','square'][index];const t=context.currentTime;o.frequency.setValueAtTime([150,650,1100,190][index],t);o.frequency.exponentialRampToValueAtTime([55,300,700,70][index],t+.15);g.gain.setValueAtTime([.19,.12,.10,.055][index],t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g);g.connect(context.destination);o.start();o.stop(t+.24);voices.push(o);o.onended=()=>{voices=voices.filter(v=>v!==o);o.disconnect();g.disconnect();};}
  Learning.boot({id:'rhythm',intro:'先听小乐队演奏，再照着顺序敲一遍。也可以自由演奏、录下自己的音乐。',help:'模仿模式：点「听一遍」，看亮起的乐器、听它的声音。演奏结束后按相同顺序敲一遍；先记顺序，不严格要求速度。\n自由模式：随意演奏，也可以开始录音、停止、回放。录音保存的是敲击顺序和间隔，不使用麦克风。最多录 15 秒或 40 下。\n静音或切到后台会停止演奏，回到页面不会自动播放。',create:(l,s)=>({sequence:C.rhythm(l,s),input:[],mode:'learn',recording:[],done:false,message:''}),reduce(m,a){if(a.type==='mode'&&['learn','free'].includes(a.value)){m.mode=a.value;m.input=[];m.done=false;m.message=m.mode==='free'?'现在可以自由演奏，试试组合不同乐器。':'先听一遍，再按顺序敲回来。';}if(a.type==='retry'){m.input=[];m.done=false;}if(a.type==='hit'&&Number.isInteger(Number(a.value))&&Number(a.value)>=0&&Number(a.value)<4&&m.mode==='learn'&&!m.done){const n=Number(a.value);if(n===m.sequence[m.input.length]){m.input.push(n);m.done=m.input.length===m.sequence.length;m.message=m.done?'小乐队配合成功！你记住了整段节奏。':'这一拍对啦，接着敲下一拍。';}else{m.message='这一拍换个乐器试试，前面的节奏保留啦。';}}if(a.type==='record'&&Array.isArray(a.value)&&a.value.length<=40&&a.value.every((x,i)=>x&&Number.isInteger(x.pad)&&x.pad>=0&&x.pad<4&&Number.isFinite(x.time)&&x.time>=0&&x.time<=15000&&(i===0||x.time>=a.value[i-1].time))){m.recording=a.value.map(x=>({pad:x.pad,time:x.time}));m.message='小作品已经保存，点回放就能听到。';}},won:m=>m.done&&m.mode==='learn',render(m,l,app){const lit=app.transient.lit;return `<section class="stage"><h2>${m.mode==='learn'?'听一听，再敲一敲':'我的自由小乐队'}</h2><div class="drums">${names.map((name,i)=>`<button class="drum ${lit===i?'lit':''}" data-action="pad" data-value="${i}" aria-label="${name}">${instrument(i)}${name}</button>`).join('')}</div><div class="beats" ${m.mode==='free'?'hidden':''}>${m.sequence.map((_,i)=>`<span class="${i<m.input.length?'done':app.transient.beat===i?'lit':''}" style="--beat:${m.sequence[i]}" aria-label="第${i+1}拍${i<m.input.length?'已完成':''}"></span>`).join('')}</div></section><aside class="side"><h2>小乐队控制台</h2><div class="row"><button data-action="mode" data-value="learn" aria-pressed="${m.mode==='learn'}">模仿节奏</button><button data-action="mode" data-value="free" aria-pressed="${m.mode==='free'}">自由演奏</button></div>${m.mode==='learn'?`<p>这次有 ${m.sequence.length} 拍。看亮起的乐器，也可以跟着声音记。</p><button class="primary wide" data-action="listen">▶ 听一遍</button>${m.input.length?'<button class="wide" data-action="retry">重新模仿</button>':''}`:`<p>录下敲击的顺序与间隔，最多 15 秒或 40 下。</p><button class="primary wide" data-action="record">${app.transient.recording?'■ 停止并保存':'● 开始录制'}</button><button class="wide" data-action="play" ${!m.recording.length?'disabled':''}>▶ 回放小作品 · ${m.recording.length} 下</button>`}${app.busy?'<button class="wide" data-action="stop">■ 停止播放</button>':''}<p class="note">${app.transient.recording?'正在录制，尽情演奏吧。':'不使用麦克风，不上传录音。'}<br>静音时仍可看灯光玩。</p></aside>`;},stop,action(app,type,value){unlock(app.sound);
    function finishRecord(){const events=app.transient.events||[];app.dispatch('record',events);}
    function playback(events){
      app.cancel();app.busy=true;app.render();
      events.forEach(({pad,time},i)=>{
        app.later(()=>strike(app,pad,i),time);
      });
      app.later(()=>{app.cancel();app.render();app.say('演奏结束啦，轮到你了。');},(events.at(-1)?.time||0)+400);}
    if(type==='stop'){app.cancel();app.render();return;}
    if(type==='pad'){
      const n=Number(value);
      if(app.model.mode==='learn')app.dispatch('hit',n);
      strike(app,n);
      if(app.transient.recording){
        const time=Math.min(15000,Date.now()-app.transient.started);
        app.transient.events.push({pad:n,time});
        if(app.transient.events.length>=40)finishRecord();
      }
      return;
    }
    if(type==='listen'){app.dispatch('retry');playback(app.model.sequence.map((pad,i)=>({pad,time:i*[750,650,550,600,550,500][app.level]})));return;}
    if(type==='play'){playback(app.model.recording);return;}
    if(type==='record'){if(app.transient.recording){finishRecord();return;}app.cancel();app.transient={recording:true,started:Date.now(),events:[]};app.render();app.later(finishRecord,15000);return;}
    app.cancel();app.dispatch(type,value);
  }});
})();
