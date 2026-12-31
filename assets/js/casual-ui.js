'use strict';
(() => {
  const C=CasualCore,id=document.body.dataset.game,M=C.META[id],$=x=>document.getElementById(x),KEY=`childgame.casual.${id}.v1`;
  const canvas=$('board'),ctx=canvas.getContext('2d',{alpha:false}),wrap=document.querySelector('.canvas-wrap'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const colors=['#ed806b','#f1c959','#76bde0','#a3c873','#b798d1'];
  let s=C.fresh(id),paused=true,started=false,sound=true,bests={},history=[],pointer=null,hint=null,pending=null,wasPaused=true,raf=0,last=0,vt=0,hudAt=0,savedAt=0,messageUntil=0,message='',levelLayout=null;
  let savedJSON='',poseMoving=false,idleSaveTimer=0;
  const particles=[],ghosts=[],rings=[],labels=[],ropeBits=[],poses=new Map(),impacts=new Map();let backdrop=document.createElement('canvas'),resultAt=0,winAt=-10,kickUntil=0,shotAt=-10,lastHit=-10,hitStreak=0;
  try{const data=JSON.parse(localStorage.getItem(KEY));if(data){s=C.restore(id,data.state);for(let i=0;i<C.LEVELS;i++)if(Number.isInteger(data.bests?.[i])&&data.bests[i]>=0&&data.bests[i]<=3)bests[i]=data.bests[i];history=Array.isArray(data.history)?data.history.slice(-3).filter(x=>x?.id===id&&x.level===s.level).map(x=>C.restore(id,x)).filter(x=>x.level===s.level):[];started=true;}sound=localStorage.getItem('childgame.sound')!=='off';}catch{}
  const audio=createGameAudio({game:id,music:false,isEnabled:()=>sound,isPlaying:()=>s.phase==='playing',isPaused:()=>paused||$('dialog').open});
  const text=(k,v)=>{v=String(v);if($(k).textContent!==v)$(k).textContent=v;};
  function save(){if(idleSaveTimer){clearTimeout(idleSaveTimer);idleSaveTimer=0;}try{if(s.phase==='won')bests[s.level]=Math.max(Number(bests[s.level])||0,s.stars);const json=JSON.stringify({state:s,bests,history});if(json!==savedJSON){localStorage.setItem(KEY,json);savedJSON=json;}text('save-status','进度已保存 · 支持离线');}catch{text('save-status','当前无法保存进度');}}
  function say(t){text('feedback',t);}
  function announce(t){message=t;messageUntil=vt+1.25;say(t);}
  function round(g,x,y,w,h,r,fill,stroke){g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=2;g.stroke();}}
  function oval(g,x,y,rx,ry,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();}
  function line(g,x,y,xx,yy,color,width=3){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();}
  function star(g,x,y,size,color){g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?size*.48:size;i?g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}g.closePath();g.fillStyle=color;g.fill();}
  const {bubble:bubbleSprite,mineral:oreSprite,sweet,star:goldStar}=CasualToys;
  const tips={
    goldminer:'瞄准亮圈后点一下 · 收钩时再点可加速',
    brickball:'拖动看落点 · 松手发射 · 回到底线前可以收回',
    bubblepop:'点右下角换球 · 对准同色泡泡发射',
    ropefeast:'点绳子或一划剪开 · 点泡泡戳破',
    snailquest:'直接点桥、闸门或升降台 · 点蜗牛停下'
  };
  function background(){levelLayout=C.layout(s);backdrop.width=C.W;backdrop.height=C.H;const g=backdrop.getContext('2d'),theme=id==='goldminer'?'mine':id==='brickball'?'night':'garden';
    const grad=g.createLinearGradient(0,0,0,800);grad.addColorStop(0,theme==='mine'?'#b0dfef':theme==='night'?'#151c3d':id==='ropefeast'?'#baa9ee':id==='bubblepop'?'#65b3e1':'#88d7e9');grad.addColorStop(1,theme==='mine'?'#e7b35f':theme==='night'?'#444984':id==='ropefeast'?'#ffe5b5':'#fff3ce');g.fillStyle=grad;g.fillRect(0,0,720,800);
    if(theme==='mine'){
      for(let j=0;j<6;j++)oval(g,90+j*138,221,102,56+Math.sin(j*2)*53,'#92b09d88');
      for(let j=0;j<6;j++)oval(g,27+j*144,241,109,49+Math.cos(j*2)*37,'#a0a278');
      round(g,20,270,680,510,50,'#a56443');round(g,35,287,650,490,35,'#67413f');
      for(let i=0;i<70;i++){
        const x=62+(i*347)%580,y=315+(i*131)%440;
        oval(g,x,y,9+i%6,4+i%8,'#a0614d46');
      }for(let y=330;y<800;y+=110){g.strokeStyle='#cd956133';g.lineWidth=4;g.beginPath();g.moveTo(35,y);g.bezierCurveTo(180,y+35,440,y-24,685,y+12);g.stroke();}for(let i=0;i<25;i++)oval(g,50+(i*137)%620,315+(i*93)%440,4+i%5,2+i%3,'#85684935');round(g,35,244,650,32,9,'#805b3e');for(let x=35;x<700;x+=120)round(g,x,244,14,38,4,'#ba915a');}
    else if(theme==='night'){for(let i=0;i<40;i++){const x=30+(i*137)%660,y=30+(i*97)%660;star(g,x,y,i%3+2,'#ffffff3a');}round(g,17,40,686,685,21,'#20365355','#acc9d23a');for(let y=85;y<680;y+=72)line(g,25,y,695,y,'#d0eaff0b',1);line(g,25,675,695,675,'#ffc7aa88',2);g.fillStyle='#edc3ac';g.font='15px sans-serif';g.textAlign='center';g.fillText('砖块不要碰到这里',360,695);}
    else{for(const [x,y,z]of [[95,120,1],[555,150,.8],[300,65,.6]]){oval(g,x,y,65*z,20*z,'#ffffff5c');oval(g,x-25*z,y-13*z,34*z,25*z,'#ffffff5c');oval(g,x+25*z,y-15*z,29*z,26*z,'#ffffff5c');}oval(g,150,810,290,160,'#b4d69a');oval(g,570,830,320,170,'#94c7a1');for(let i=0;i<16;i++){const x=30+i*47,y=735+(i%3)*13;line(g,x,y,x+4,y+18,'#6eab79',3);oval(g,x,y,5,3,i%2?'#fff3ac':'#f4c0ae');}}
    if(theme==='garden') {
      if(id==='snailquest'){
        oval(g,554,144,59,59,'#ffefaf');
        for(let j=0;j<6;j++){
          const x=10+j*166,y=606-130*Math.cos(j*1.3);
          oval(g,x,y+200,166,250,j%2?'#69bb963d':'#8fce9d48');
        }
      }

      for(let side=0;side<2;side++) {
        const x=side?708:12,d=side?-1:1;
        const trunk=id==='ropefeast'?'#9f486f':'#368963',tint=id==='ropefeast'?'#de78a7':'#57af7a';
        for(let j=0;j<6;j++){
          const y=601+j*35;
          line(g,x,y,x+d*8,y+67,trunk,4);
          g.save();g.translate(x+d*18,y+10);g.rotate(d*.84);
          oval(g,0,0,12+j%3*3,36,j%2?trunk:tint);
          line(g,0,19,0,-21,'#fffee977',2);
          g.restore();
          if(j%3===2)oval(g,x+d*3,y,9,12,'#fda45e');
        }
      }
    }
    round(g,18,15,684,42,18,theme==='night'?'#ffffff0c':'#ffffff78');g.font='bold 21px sans-serif';g.textAlign='left';g.fillStyle=theme==='night'?'#dce7ef':'#5d7b62';g.fillText(`第 ${s.level+1} 关 · ${s.title||M.title}`,35,43);
  }
  function fit(){const r=document.querySelector('.stage').getBoundingClientRect(),w=Math.max(1,Math.min(r.width,r.height*C.W/C.H));wrap.style.width=w+'px';wrap.style.height=w*C.H/C.W+'px';const dpr=Math.min(2,devicePixelRatio||1);const width=Math.round(w*dpr),height=Math.round(w*C.H/C.W*dpr);if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}draw();}
  const emit=(list,item,max)=>{if(list.length<max)list.push({...item,start:vt});};
  function burst(items,fall=false){const stride=Math.max(1,Math.ceil(items.length/16));for(const item of items){emit(ghosts,{...item,fall,life:reduced.matches?.16:fall?1:.38},80);}for(let i=0;i<items.length;i+=stride){const p=items[i],color=colors[p.color]||'#f9d789';emit(rings,{x:p.x,y:p.y,color,life:.4},18);if(!reduced.matches)for(let k=0;k<7;k++){const a=k*Math.PI*2/7;emit(particles,{x:p.x,y:p.y,vx:Math.cos(a)*(60+Math.random()*120),vy:Math.sin(a)*150-120,color,star:k===0,life:.5+Math.random()*.2},150);}}}
  function consume(r){if(!r)return;for(const e of r.events){
    if(e.type==='burst'){burst(e.items);kickUntil=vt+.17;audio.effect('clear',{volume:.42,rate:1+Math.min(.3,e.items.length*.015)});}
    if(e.type==='cascade'){burst(e.items,true);audio.effect('merge',{volume:.45});announce(`整片掉落！${e.items.length} 个伙伴`);}
    if(e.type==='shoot'){shotAt=vt;audio.effect('shoot',{volume:.35});}
    if(e.type==='launch'){shotAt=vt;emit(rings,{x:e.x,y:e.y,color:'#fff1bd',life:.15},18);audio.effect('shoot',{volume:.12,rate:.9+e.index%4*.07});}
    if(e.type==='hit'||e.type==='bounce'){hitStreak=vt-lastHit<.25?Math.min(10,hitStreak+1):0;lastHit=vt;if(e.uid)impacts.set(e.uid,vt);emit(rings,{x:e.x,y:e.y,color:'#fff1bd',life:.18},18);audio.effect('hit',{volume:.17,rate:1+hitStreak*.035});}
    if(e.type==='collect'||e.type==='star'){emit(labels,{x:e.x,y:e.y,text:e.label||'★',color:'#ffe18b',life:.8},12);emit(rings,{x:e.x,y:e.y,color:'#fff4b4',life:.5},18);if(!reduced.matches)for(let i=0;i<7;i++)emit(particles,{x:e.x,y:e.y,vx:Math.cos(i)*100,vy:Math.sin(i)*100-90,color:'#ffe093',star:true,life:.6},150);audio.effect('collect',{volume:.4,rate:e.type==='star'?1+s.stars*.08:1});}
    if(e.type==='grab'){emit(rings,{x:e.x,y:e.y,color:'#ffdf8b',life:.35},18);audio.effect('hit',{volume:.35});}
    if(e.type==='cut'){emit(rings,{x:e.x,y:e.y,color:'#fff4c7',life:.3},18);if(!reduced.matches)emit(ropeBits,{...e,life:.55},8);audio.effect('rotate',{volume:.38});}
    if(['lever','swap','pop','land'].includes(e.type))audio.effect(e.type==='lever'&&id==='ropefeast'?'move':'drop',{volume:.35});
    if(e.type==='power'){audio.effect('merge',{volume:.45});announce(id==='goldminer'?'加速收钩！':'彩虹泡泡准备好啦！');}
    if(e.type==='win'||e.type==='lose'){winAt=vt;resultAt=vt+(reduced.matches ? .05 : e.type==='win' ? .12 : .35);if(e.type==='win'){Stamps.earn(s.level);if(!reduced.matches)for(let i=0;i<40;i++){const a=i*Math.PI*2/40;emit(particles,{x:360,y:id==='ropefeast'?690:330,vx:Math.cos(a)*180,vy:Math.sin(a)*200-130,color:colors[i%colors.length],star:i%3===0,life:1},150);}emit(labels,{x:360,y:250,text:'★  好棒呀！  ★',color:'#ffe7a2',life:1},12);}audio.effect(e.type==='win'?'finish':'over',{volume:.42});save();if(e.type==='win')$('levels').options[s.level].textContent='第 '+(s.level+1)+' 关　'+'★'.repeat(bests[s.level]);if(e.type==='win'&&s.level<C.LEVELS-1){const won=s;GameUX.queueNext({valid:()=>s===won&&!paused&&s.phase==='won',next:start,onCancel:()=>{if(s===won){resultAt=vt;status();}}});}}
  }if(r.events.length)status();}
  function act(type,p={},undoable=true){if(paused||s.phase!=='playing')return false;const before=undoable?C.clone(s):null,r=C.act(s,type,p);if(r.ok){if(before){history.push(before);if(history.length>3)history.shift();}hint=null;consume(r);status();save();wake();}return r.ok;}
  function movingLift(){const l=levelLayout?.lift;return !!(l&&s.riding&&Math.abs(s.liftY-(s.switches[l.key]?l.top:l.bottom))>1);}
  function parameters(){switch(id){
    case'bubblepop':return{a:['得分',s.score],b:['剩余发射',s.shots],c:['救出伙伴',`${s.rescued} / ${s.totalPets}`],ratio:s.totalPets?s.rescued/s.totalPets:0,primary:'发射泡泡',secondary:'换下一颗',ability:`彩虹球 ${s.rainbows}`};
    case'brickball':return{a:['得分',s.score],b:['小球数量',`${s.ballCount}${s.bonus?' +'+s.bonus:''}`],c:['剩余砖块',`${s.bricks.length} 块 · 待落 ${s.rowsLeft} 排`],ratio:s.destroyed/(s.destroyed+s.bricks.length+s.rowsLeft*5),primary:s.volley?'收回小球':'发射小球',secondary:`速度 ×${s.speed}`};
    case'goldminer':return{a:['金币',s.earned],b:['剩余时间',Math.ceil(s.time)+' 秒'],c:['本关目标',s.target+' 金币'],ratio:s.earned/s.target,primary:s.hook.mode==='swing'?'放下钩子':`快速收钩 ${s.boosts}`,secondary:`放下重物 ${s.discards}`};
    case'ropefeast':return{a:['星星',`${s.stars} / 3`],b:['已剪绳索',s.cuts],c:['目标','把糖果送进嘴里'],ratio:s.stars/3,primary:'剪下一根绳',secondary:s.candy.bubble?'戳破泡泡':s.fan?(s.fanOn?'关闭风扇':'打开风扇'):'重新试试'};
    default:return{a:['星星',`${s.stars} / 3`],b:['操作次数',s.moves],c:['蜗牛状态',movingLift()?'乘升降台':!s.snail.walk?'休息中':s.snail.waiting?'等你帮忙':'向小屋出发'],ratio:s.stars/3,primary:s.snail.walk?'让蜗牛等等':'继续走吧',secondary:'看看提示'};
  }}
  function mechanisms(){const box=$('mechanisms'),config=[];
    if(id==='bubblepop'){config.push({key:'power',label:`✦ 彩虹泡泡 ${s.rainbows}`,off:!s.rainbows||!!s.shot||s.color===-1});}
    if(id==='ropefeast'){if(s.fan)config.push({key:'fan',label:s.fanOn?'风扇开':'风扇关',on:s.fanOn});}
    // Snail switches live on the scene; the walk toggle remains the primary action.
    const signature=config.map(c=>c.key).join('|');if(box.dataset.signature!==signature){box.replaceChildren();for(const c of config){const b=document.createElement('button');b.type='button';b.dataset.mechanism=c.key;box.append(b);}box.dataset.signature=signature;}
    [...box.children].forEach((b,i)=>{const c=config[i];if(b.textContent!==c.label)b.textContent=c.label;b.disabled=paused||s.phase!=='playing'||!!c.off;b.classList.toggle('on',!!c.on);b.setAttribute('aria-pressed',String(!!c.on));});
    document.querySelector('.side').classList.toggle('has-mechanisms',config.length>0);box.hidden=!config.length||paused;
  }
  function status(){const p=parameters();text('mode-title',s.title||'第 '+(s.level+1)+' 关');text('mode-note',s.tip||M.note);$('levels').value=s.level;
    for(const [key,v]of [['score',p.a],['count',p.b],['target',p.c]]){text(key+'-label',v[0]);text(key,v[1]);}$('progress').style.width=C.clamp(p.ratio*100,0,100)+'%';
    $('primary').hidden=paused||id==='bubblepop'||id==='ropefeast'||id==='brickball'&&!s.volley||id==='goldminer'&&s.hook.mode!=='back';$('secondary').hidden=paused||id==='snailquest'||id==='ropefeast'||id==='goldminer'&&!s.hook.item||id==='bubblepop';
    text('primary',p.primary);text('secondary',p.secondary);text('pause',paused?(started?'继续':'开始'):'暂停');$('primary').disabled=paused||s.phase!=='playing';$('secondary').disabled=paused||s.phase!=='playing';$('undo').disabled=paused||!history.length;$('undo').hidden=paused;$('hint').disabled=paused||s.phase!=='playing';
    if(id==='goldminer'){$('primary').disabled||=s.hook.mode==='out'||s.hook.mode==='back'&&(!s.boosts||s.hook.fast);$('secondary').disabled||=!s.hook.item||!s.discards;}
    if(id==='bubblepop'){$('primary').disabled||=!!s.shot;$('secondary').disabled||=!!s.shot;}
    const ended=s.phase!=='playing';$('overlay').hidden=!paused&&(!ended||vt<resultAt||GameUX.transitioning());$('pause').hidden=paused||ended;text('overlay-title',ended?(s.phase==='won'?'这一关完成啦！':'再试一次吧！'):started?'休息一下':M.title);
    text('overlay-text',ended?(s.phase==='won'?`${'★'.repeat(s.stars)}${'☆'.repeat(3-s.stars)}\n${s.level===C.LEVELS-1?'全部关卡都可以反复挑战，试试收齐星星！':'继续出发，下一关有新的挑战。'}`:'换个角度或顺序，再试一次。也可以用撤销回到上一操作。'):(s.tip||M.note));
    text('resume',ended?(s.phase==='won'&&s.level<C.LEVELS-1?'下一关':'再玩一次'):started?'继续游戏':'开始游戏');$('retry').hidden=!ended||s.phase!=='won';text('best',`本关记录 ${'★'.repeat(Number(bests[s.level])||0)}${'☆'.repeat(3-(Number(bests[s.level])||0))} · ${C.LEVELS} 个关卡`);mechanisms();
  }
  function drawBubbles(){
    for(const b of s.bubbles)ctx.drawImage(bubbleSprite(b.color,b.pet),b.x-29,b.y-29,58,58);
    ctx.setLineDash([7,9]);line(ctx,35,606,685,606,'#d8a87188',2);ctx.setLineDash([]);
    if(!s.shot){aimLine(360,710,pointer?.target||hint||s.aim,28);ctx.drawImage(bubbleSprite(s.color),326,676,68,68);}else{const b=s.shot;if(!reduced.matches)for(let i=3;i>0;i--){ctx.globalAlpha=.09*(4-i);ctx.drawImage(bubbleSprite(b.color),b.x-b.vx*.008*i-22,b.y-b.vy*.008*i-22,44,44);}ctx.globalAlpha=1;ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx)+Math.PI/2);ctx.drawImage(bubbleSprite(b.color),-26,-29,52,58);ctx.restore();}
    const recoil=reduced.matches?0:Math.max(0,1-(vt-shotAt)*7)*5;round(ctx,299,742+recoil,122,31,13,'#f6e8c7','#c9b793');ctx.fillStyle='#887557';ctx.font='15px sans-serif';ctx.textAlign='center';ctx.fillText('发射台',360,764+recoil);
    round(ctx,460,692,102,99,26,'#ffffffbc','#ffffff');
    ctx.drawImage(bubbleSprite(s.nextColor),484,697,54,54);
    ctx.fillStyle='#335d73';ctx.font='bold 21px sans-serif';ctx.fillText('点我换球',511,777);
    if(hint&&!s.shot){star(ctx,hint.x,Math.max(75,hint.y),12,'#fff0ab');}
  }
  let aimCache={key:'',points:[]};
  function aimLine(x,y,p,radius=9){
    if(!p||paused||s.phase!=='playing')return;
    const key=[id,s.level,s.moves,s.bubbles?.length,s.speed,x,y,p.x,p.y].join(':');
    if(key!==aimCache.key){
      const guide=C.clone(s),points=[];
      C.act(guide,'fire',p);
      if(id==='brickball')guide.ballCount=1;
      // Use real collision steps, including wall bounces, to mark the first
      // contact. A preview must never spend a shot or advance the game RNG.
      let end;
      for(let i=0;i<330;i++){
        const events=C.tick(guide,1/120).events;
        end=events.find(e=>e.type==='land'||e.type==='hit');
        const ball=guide.shot||guide.balls?.[0];
        if(!ball||end)break;
        if(i%(id==='brickball'&&s.speed===2?2:3)===0)points.push([ball.x,ball.y]);
      }
      aimCache={key,points,end};
    }
    const col=id==='brickball'?'#caffee':'#fcfff6';
    for(const [xx,yy] of aimCache.points)oval(ctx,xx,yy,3.4,3.4,col);
    const e=aimCache.end;
    if(e) {
      ctx.beginPath();ctx.arc(e.x,e.y,radius,0,Math.PI*2);
      ctx.fillStyle='#ffffff48';ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=3;ctx.stroke();
    }
  }
  function drawBricks(dt){
    const alive=new Set();for(const b of s.bricks){alive.add(b.uid);const y=poses.has(b.uid)?poses.get(b.uid):b.y-72,py=reduced.matches||Math.abs(b.y-y)<.08?b.y:y+(b.y-y)*Math.min(1,dt*15);if(py!==b.y)poseMoving=true;poses.set(b.uid,py);const color=CasualToys.colors[Math.min(4,Math.floor((b.max-1)/3))];
      const hit=Math.max(0,1-(vt-(impacts.get(b.uid)??-10))/.18);
      const tilt=reduced.matches?0:Math.round(hit*4);
      const brick=Arcade3D.block(color,1.27,.36-.125*tilt,.075);
      ctx.save();ctx.translate(b.x+b.w/2,py+b.h/2);
      ctx.drawImage(brick,-41,-41,82,82);
      if(hit) {
        ctx.globalAlpha=hit*.45;
        round(ctx,-b.w/2,-b.h/2,b.w,b.h,12,'#fff7de');
        ctx.globalAlpha=1;
      }
      ctx.fillStyle='#182547';ctx.font='900 31px sans-serif';ctx.textAlign='center';
      ctx.fillText(b.hp,0,8);ctx.restore();
    }for(const uid of poses.keys())if(!alive.has(uid))poses.delete(uid);
    for(const p of s.pickups){oval(ctx,p.x,p.y,17,17,'#e4f3ba');line(ctx,p.x-7,p.y,p.x+7,p.y,'#557c66',3);line(ctx,p.x,p.y-7,p.x,p.y+7,'#557c66',3);}
    for(const b of s.balls){if(!reduced.matches){for(let i=3;i>0;i--)oval(ctx,b.x-b.vx*.008*i,b.y-b.vy*.008*i,8-i,8-i,'#d9f7ed'+['','70','45','20'][i]);}oval(ctx,b.x,b.y,8,8,'#fffce5');oval(ctx,b.x-2,b.y-3,3,2,'white');}
    if(!s.volley){aimLine(s.origin,710,pointer?.target||hint||s.aim);oval(ctx,s.origin,710,12,12,'#fff7d5');}ctx.fillStyle='#d5e7df';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.fillText(s.volley?`正在发射 ${s.volley.sent} / ${s.ballCount}`:`× ${s.ballCount} 颗小球`,360,765);
  }
  function drawMiner(){const h=s.hook,hx=360+Math.sin(h.angle)*h.length,hy=145+Math.cos(h.angle)*h.length;
    // The little miner and the winch stay above the earth.
    CasualToys.miner(ctx,reduced.matches?0:h.angle);
    line(ctx,313,199,352,174,'#f9b676',15);
    if(h.mode==='swing'){
      let length=740,target=null;
      for(const item of s.items){
        const x=item.x-360,y=item.y-145,dx=Math.sin(h.angle),dy=Math.cos(h.angle);
        const side=x*dy-y*dx,along=x*dx+y*dy,r=item.r+12;
        if(Math.abs(side)>=r||along<0)continue;
        const hit=along-Math.sqrt(r*r-side*side);
        if(hit<length){length=hit;target=item;}
      }
      ctx.setLineDash([5,10]);
      line(ctx,hx,hy,360+Math.sin(h.angle)*length,145+Math.cos(h.angle)*length,'#fff6ceba',3);
      ctx.setLineDash([]);
      if(target){
        ctx.strokeStyle=target.kind==='stone'?'#ff8072':'#fffabd';ctx.lineWidth=3;
        ctx.beginPath();ctx.arc(target.x,target.y,target.r+7,0,Math.PI*2);ctx.stroke();
      }
    }
    oval(ctx,360,145,23,23,'#72948b');oval(ctx,360,145,12,12,'#c2d2b4');const winding=h.mode==='back'&&!reduced.matches?vt*(h.fast?18:7):0;line(ctx,360,145,360+Math.cos(winding)*16,145+Math.sin(winding)*16,'#55756b',5);oval(ctx,360+Math.cos(winding)*16,145+Math.sin(winding)*16,5,5,'#f5d7a0');line(ctx,360,145,hx,hy,'#6d6850',4);ctx.setLineDash([5,8]);ctx.lineDashOffset=h.mode==='back'?-winding*5:0;line(ctx,360,145,hx,hy,'#d4c497',1.5);ctx.setLineDash([]);ctx.lineDashOffset=0;ctx.strokeStyle='#596b64';ctx.lineWidth=6;ctx.beginPath();ctx.arc(hx,hy+7,14,-.6,Math.PI+0.6);ctx.stroke();
    for(const b of s.items){if(b.uid===h.item)continue;ctx.drawImage(oreSprite(b.kind),b.x-b.r,b.y-b.r,b.r*2,b.r*2);if(hint?.uid===b.uid){ctx.strokeStyle='#fff3ad';ctx.lineWidth=4;ctx.beginPath();ctx.arc(b.x,b.y,b.r+10,0,Math.PI*2);ctx.stroke();}}
    const item=s.items.find(b=>b.uid===h.item);if(item){ctx.save();ctx.translate(hx,hy+item.r+5);ctx.rotate(reduced.matches?0:Math.sin(vt*(h.fast?13:7))*.08/item.weight);ctx.drawImage(oreSprite(item.kind),-item.r,-item.r,item.r*2,item.r*2);ctx.restore();if(item.weight>2&&!reduced.matches){oval(ctx,333,142+Math.sin(vt*4)*2,3,6,'#8fcbd5');}}
    ctx.font='bold 18px sans-serif';ctx.textAlign='center';ctx.fillStyle='#425767';ctx.fillText(h.mode==='swing'?'看准方向，点一下放钩':h.mode==='out'?'钩子出发啦':item?.kind==='stone'?'这块石头好重呀…':'宝藏回来啦',509,217);
  }
  function drawRope(){const c=s.candy;
    for(const r of s.ropes){oval(ctx,r.x,r.y,13,13,'#8b8f70');oval(ctx,r.x,r.y,6,6,'#e9dfad');if(!r.cut){line(ctx,r.x,r.y,c.x,c.y,'#b4905c',6);ctx.setLineDash([4,6]);line(ctx,r.x,r.y,c.x,c.y,'#f9deb0',2);ctx.setLineDash([]);}ctx.font='bold 16px sans-serif';ctx.textAlign='center';ctx.fillStyle='#6e785e';ctx.fillText(r.uid+1,r.x,r.y-20);}
    for(const r of ropeBits){const u=(vt-r.start)/r.life;ctx.globalAlpha=1-u;ctx.strokeStyle='#b4905c';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(r.ax,r.ay);ctx.quadraticCurveTo(r.x+Math.sin(u*8)*18,r.y-30,r.x+u*45,r.y-u*65);ctx.stroke();line(ctx,r.x-u*35,r.y+u*100,r.bx,r.by+u*120,'#c5a371',5);}ctx.globalAlpha=1;
    for(const p of s.tokens)if(!p.got){goldStar(ctx,p.x,p.y,21+(reduced.matches?0:Math.sin(vt*3+p.uid)*2));}
    if(s.fan){const x=s.fanDir>0?65:655,y=470;round(ctx,x-21,y+27,42,75,10,'#87aea0');oval(ctx,x,y,42,42,'#eaf4d5');ctx.save();ctx.translate(x,y);ctx.rotate(s.fanOn?vt*12:0);for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);oval(ctx,0,-20,10,23,'#76a99d');}ctx.restore();oval(ctx,x,y,9,9,'#b0ceba');if(s.fanOn){ctx.setLineDash([12,12]);for(let i=0;i<3;i++)line(ctx,x+s.fanDir*55,y-25+i*25,x+s.fanDir*165,y-25+i*25,'#ffffff80',3);ctx.setLineDash([]);}}
    if(c.bubble){oval(ctx,c.x,c.y,43,43,'#d3f8fa55');ctx.strokeStyle='#efffff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(c.x,c.y,43,0,Math.PI*2);ctx.stroke();oval(ctx,c.x-19,c.y-25,9,4,'white');}
    const m=s.mouth,happy=s.phase==='won',chew=happy&&!reduced.matches?Math.sin((vt-winAt)*23)*Math.max(0,1-(vt-winAt))*5:0,near=C.dist(c,m)<200;oval(ctx,m.x,m.y+30,57,12,'#53744c25');CasualToys.monster(ctx,m,chew,happy||(!reduced.matches&&Math.sin(vt*.7)>.995),near,happy,C.clamp((c.x-m.x)/180,-1,1));
    const eaten=happy?C.clamp((vt-winAt)*4,0,1):0;if(eaten<1){ctx.save();ctx.translate(c.x+(m.x-c.x)*eaten,c.y+(m.y+13-c.y)*eaten);ctx.rotate(reduced.matches?0:(c.x-c.ox)*.2+vt*.3);ctx.scale(1-eaten,1-eaten);sweet(ctx,0,0,25);ctx.restore();}
    if(pointer?.trail?.length){ctx.strokeStyle='#fffbdf';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();pointer.trail.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();}
  }
  function platform(x,y,w,on=true){if(!on){ctx.setLineDash([8,9]);line(ctx,x,y,x+w,y,'#65897666',3);ctx.setLineDash([]);return;}round(ctx,x,y,w,30,7,'#b6996b');round(ctx,x,y,w,8,4,'#a7c57c');for(let q=x+12;q<x+w;q+=27)line(ctx,q,y+9,q,y+28,'#987c5b',2);}
  function pose(key,target,dt){const old=poses.get(key)??target,value=reduced.matches?target:old+(target-old)*Math.min(1,dt*15);poses.set(key,value);return value;}
  function drawSnail(dt){const l=levelLayout,b=s.snail;
    for(const [x,end,y]of l.floor){round(ctx,x,y+18,end-x,800-y,10,'#b3c389');platform(x,y,end-x);}
    (l.bridges||[]).forEach((p,i)=>{const f=pose('bridge'+i,s.switches[p.key]===p.on?1:0,dt);platform(p.x,p.y,p.w,false);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-(1-f)*Math.PI/2);platform(0,0,p.w);ctx.restore();oval(ctx,p.x,p.y+7,8,8,'#85976d');});
    if(l.lift){const p=l.lift;line(ctx,p.x+10,220,p.x+10,s.liftY,'#8c9875',3);line(ctx,p.x+p.w-10,220,p.x+p.w-10,s.liftY,'#8c9875',3);oval(ctx,p.x+10,220,11,11,'#c6b889');oval(ctx,p.x+p.w-10,220,11,11,'#c6b889');platform(p.x,s.liftY,p.w);}
    (l.gates||[]).forEach((g,i)=>{const open=s.switches[g.key]===g.open,f=pose('gate'+i,open?1:0,dt);for(const x of [g.x-41,g.x+33])round(ctx,x,g.y-100,9,100,4,'#9caa83');round(ctx,g.x-43,g.y-102,86,17,7,open?'#83b994':'#d58e75');if(f<.99)for(let x=g.x-27;x<g.x+30;x+=18)round(ctx,x,g.y-87,9,87*(1-f),4,'#d6ac80');oval(ctx,g.x,g.y-95,6,6,open?'#e4f9bc':'#fff1d8');});
    const [ex,ey]=l.exit;round(ctx,ex-43,ey-90,85,90,12,'#f6d9a3');ctx.fillStyle='#be8a6a';ctx.beginPath();ctx.moveTo(ex-55,ey-85);ctx.lineTo(ex,ey-130);ctx.lineTo(ex+55,ey-85);ctx.fill();round(ctx,ex-17,ey-48,34,48,16,'#6e947b');oval(ctx,ex+7,ey-23,3,3,'#f2d58f');
    l.switches.forEach((name,i)=>{const x=155+i*205,y=145,on=s.switches[i],tilt=pose('switch'+i,on?18:-18,dt);round(ctx,x-65,y-36,130,77,18,'#fff5d7','#ccb98d');oval(ctx,x,y+21,22,9,'#b9bd8c');line(ctx,x,y+16,x+tilt,y-12,'#7d8b6a',7);oval(ctx,x+tilt,y-12,15,15,colors[(i+3)%5]);oval(ctx,x+tilt-4,y-17,5,3,'#ffffff75');ctx.fillStyle='#668064';ctx.font='bold 16px sans-serif';ctx.textAlign='center';ctx.fillText(name,x,y+68);});
    for(const p of s.tokens)if(!p.got){const y=p.x<(l.lift?.x??-1)?660:l.lift?430:660;goldStar(ctx,p.x,y-72,18);}
    CasualToys.snail(ctx,b.x,b.y,b.walk&&!b.waiting&&!reduced.matches?Math.sin(vt*10):0);if(b.waiting){ctx.fillStyle='#547a66';ctx.font='bold 17px sans-serif';ctx.textAlign='center';ctx.fillText(movingLift()?'慢慢升降中…':'等一等…',b.x,b.y-90);}
  }
  function draw(dt=0){if(!canvas.width)return;poseMoving=false;ctx.setTransform(canvas.width/C.W,0,0,canvas.height/C.H,0,0);ctx.drawImage(backdrop,0,0);
    ctx.save();if(!reduced.matches&&vt<kickUntil){const strength=(kickUntil-vt)*12;ctx.translate(Math.sin(vt*83)*strength,Math.cos(vt*71)*strength*.6);}if(id==='bubblepop')drawBubbles();else if(id==='brickball')drawBricks(dt);else if(id==='goldminer')drawMiner();else if(id==='ropefeast')drawRope();else drawSnail(dt);ctx.restore();
    for(const g of ghosts){const u=(vt-g.start)/g.life;ctx.globalAlpha=1-u;const size=reduced.matches||g.fall?56:56*(1+Math.sin(u*Math.PI)*.3)*(1-u*.8),y=g.y+(reduced.matches?0:g.fall?650*u*u:-20*u),x=g.x+(!reduced.matches&&g.fall?(g.x-360)*u*.18:0);ctx.save();ctx.translate(x,y);if(!reduced.matches)ctx.rotate(g.fall?(g.x>360?1:-1)*u*.8:u*.25);if(id==='bubblepop')ctx.drawImage(bubbleSprite(g.color,g.pet),-size/2,-size/2,size,size);else if(id==='goldminer')ctx.drawImage(oreSprite(g.kind),-size/2,-size/2,size,size);else round(ctx,-size/2,-size/2,size,size,10,colors[g.color]||'#ffde8b');ctx.restore();}ctx.globalAlpha=1;
    for(const r of rings){const u=(vt-r.start)/r.life;ctx.globalAlpha=Math.max(0,1-u);ctx.strokeStyle=r.color;ctx.lineWidth=4;ctx.beginPath();ctx.arc(r.x,r.y,reduced.matches?18:8+u*45,0,Math.PI*2);ctx.stroke();}ctx.globalAlpha=1;
    for(const p of particles){const t=vt-p.start;ctx.globalAlpha=1-t/p.life;ctx.save();ctx.translate(p.x+p.vx*t,p.y+p.vy*t+220*t*t);ctx.rotate(t*5);if(p.star)star(ctx,0,0,7,p.color);else round(ctx,-4,-3,8,6,2,p.color);ctx.restore();}ctx.globalAlpha=1;
    for(const p of labels){const u=(vt-p.start)/p.life,y=p.y-(reduced.matches?0:u*60);ctx.globalAlpha=1-u;ctx.font='bold 27px sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#64795c';ctx.strokeText(p.text,p.x,y);ctx.fillStyle=p.color;ctx.fillText(p.text,p.x,y);}ctx.globalAlpha=1;
    if(vt<messageUntil&&!paused){ctx.font='bold 26px sans-serif';ctx.textAlign='center';ctx.strokeStyle='#5c8068';ctx.lineWidth=5;ctx.strokeText(message,360,110);ctx.fillStyle='#fff2b8';ctx.fillText(message,360,110);}
  }
  function loop(now){raf=0;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;if(!paused&&!$('dialog').open){vt+=dt;if(s.phase==='playing')consume(C.tick(s,dt));}
    for(const list of [particles,ghosts,rings,labels,ropeBits])for(let i=list.length-1;i>=0;i--)if(vt-list[i].start>=list[i].life)list.splice(i,1);for(const [uid,at]of impacts)if(vt-at>.2)impacts.delete(uid);
    draw(paused?0:dt);if(now-hudAt>120){hudAt=now;status();}if(now-savedAt>2000&&!paused){savedAt=now;save();}
    if(s.phase!=='playing'&&vt>=resultAt)status();if(!document.hidden&&!paused&&(s.phase==='playing'&&(id==='bubblepop'?!!s.shot:id==='brickball'?!!s.volley||poseMoving:true)||particles.length||ghosts.length||rings.length||labels.length||ropeBits.length||impacts.size||vt<resultAt||vt<messageUntil||vt-shotAt<.16))raf=requestAnimationFrame(loop);else if(!paused){status();idleSaveTimer=setTimeout(()=>{idleSaveTimer=0;save();},200);}
  }
  function wake(){if(idleSaveTimer){clearTimeout(idleSaveTimer);idleSaveTimer=0;}if(!raf&&!document.hidden&&!GameUX.isMenuOpen()){last=0;raf=requestAnimationFrame(loop);}}
  function start(){if(s.phase!=='playing')reset(s.phase==='won'&&s.level<C.LEVELS-1?s.level+1:s.level);paused=false;started=true;say(tips[id]);audio.unlock();audio.sync();status();wake();}
  function pause(){GameUX.cancelNext();cancelAnimationFrame(raf);raf=0;paused=true;pointer=null;audio.sync();status();save();draw();}
  function clearEffects(){aimCache={key:'',points:[]};for(const list of [particles,ghosts,rings,labels,ropeBits])list.length=0;poses.clear();impacts.clear();resultAt=0;winAt=-10;shotAt=-10;lastHit=-10;hitStreak=0;kickUntil=0;}
  function reset(level){GameUX.cancelNext();s=C.fresh(id,level);history=[];hint=null;pointer=null;paused=true;started=false;vt=0;messageUntil=0;clearEffects();background();status();fit();save();say(s.tip||M.note);}
  function undo(){GameUX.cancelNext();if(!history.length)return;s=history.pop();hint=null;pointer=null;clearEffects();background();status();save();draw();wake();}
  function dialog(title,body,action){GameUX.cancelNext();if(idleSaveTimer){clearTimeout(idleSaveTimer);idleSaveTimer=0;}wasPaused=paused;paused=true;pointer=null;pending=action;text('dialog-title',title);text('dialog-text',body);$('cancel').hidden=!action;$('dialog').showModal();audio.sync();status();}
  function closeDialog(accept){$('dialog').close();const f=pending;pending=null;if(accept&&f)f();else paused=wasPaused;audio.sync();status();wake();}
  function showHint(){if(paused)return;hint=C.hint(s);if(hint?.message)say(hint.message);else say(hint?'亮点是一个可尝试的方向，自己拖动瞄准再发射。':'等这一轮结束，再看看下一步。');draw();}
  function primary(){if(id==='bubblepop')act('fire',hint||s.aim);else if(id==='brickball')act(s.volley?'recall':'fire',hint||s.aim);else if(id==='goldminer')act(s.hook.mode==='swing'?'fire':'power');else if(id==='ropefeast'){const r=s.ropes.find(r=>!r.cut);if(r)act('cut',{index:r.uid});}else act('walk');}
  function secondary(){if(id==='bubblepop')act('swap');else if(id==='brickball')act('speed',{},false);else if(id==='goldminer')act('discard');else if(id==='ropefeast'){if(s.candy.bubble)act('pop');else if(s.fan)act('fan');else dialog('再试一次？','本关会重新开始，星星记录会保留。',()=>reset(s.level));}else showHint();}
  const coords=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.x)/r.width*C.W,y:(e.clientY-r.y)/r.height*C.H};};
  canvas.addEventListener('pointerdown',e=>{if(e.isPrimary===false||e.button!==0||pointer||paused||s.phase!=='playing')return;audio.unlock();const p=coords(e);pointer={id:e.pointerId,start:p,target:p,trail:[p]};try{canvas.setPointerCapture(e.pointerId);}catch{}if(id==='bubblepop'||id==='brickball')C.act(s,'aim',p);e.preventDefault();wake();});
  canvas.addEventListener('pointermove',e=>{if(!pointer||pointer.id!==e.pointerId)return;const p=coords(e);pointer.target=p;if(pointer.trail.length<100)pointer.trail.push(p);else pointer.trail[pointer.trail.length-1]=p;if(id==='bubblepop'||id==='brickball')C.act(s,'aim',p);e.preventDefault();wake();});
  canvas.addEventListener('pointerup',e=>{if(!pointer||pointer.id!==e.pointerId)return;const d=pointer,p=coords(e);pointer=null;try{canvas.releasePointerCapture(e.pointerId);}catch{}
    if(id==='bubblepop'||id==='brickball'){if(p.y<690)act('fire',p);else if(id==='bubblepop'&&p.x>=450&&p.x<=580)act('swap');}
    else if(id==='goldminer')act(s.hook.mode==='back'?'power':'fire');
    else if(id==='ropefeast'){
      const tap=d.trail.every(q=>C.dist(q,p)<20);
      if(tap&&s.candy.bubble&&C.dist(p,s.candy)<55)act('pop');
      else if(tap&&s.fan&&C.dist(p,{x:s.fanDir>0?65:655,y:470})<58)act('fan');
      else if(tap){
        let closest=25,index=-1;
        for(const rope of s.ropes) {
          if(rope.cut)continue;
          const x=s.candy.x-rope.x,y=s.candy.y-rope.y;
          const t=C.clamp(((p.x-rope.x)*x+(p.y-rope.y)*y)/(x*x+y*y||1),0,1);
          const dist=Math.hypot(p.x-rope.x-x*t,p.y-rope.y-y*t);
          if(dist<closest){closest=dist;index=rope.uid;}
        }
        if(index!==-1)act('cut',{index});
      } else act('cut',{path:[...d.trail,p]});
    } else {
      const layout=levelLayout, i=Math.round((p.x-155)/205);
      const bridge=layout.bridges?.find(b=>p.x>=b.x-8&&p.x<=b.x+b.w+8&&Math.abs(p.y-b.y)<49||
        s.switches[b.key]!==b.on&&Math.abs(p.x-b.x)<32&&p.y>=b.y-b.w&&p.y<=b.y);
      const gate=layout.gates?.find(g=>Math.abs(p.x-g.x)<50&&p.y>=g.y-113&&p.y<=g.y);
      const lift=layout.lift;
      if(p.y>90&&p.y<215&&i>=0&&i<layout.switches.length)act('switch',{index:i});
      else if(gate||bridge)act('switch',{index:(gate||bridge).key});
      else if(lift&&p.x>=lift.x&&p.x<=lift.x+lift.w&&p.y>=220&&p.y<=lift.bottom+35)act('switch',{index:lift.key});
      else if(Math.abs(p.x-s.snail.x)<60&&Math.abs(p.y-s.snail.y)<90)act('walk');
    }
    e.preventDefault();});
  for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(pointer?.id===e.pointerId){pointer=null;wake();}});
  canvas.addEventListener('keydown',e=>{if(paused)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)&&s.aim){e.preventDefault();const dx=e.key==='ArrowLeft'?-30:e.key==='ArrowRight'?30:0,dy=e.key==='ArrowUp'?-30:e.key==='ArrowDown'?30:0;C.act(s,'aim',{x:s.aim.x+dx,y:s.aim.y+dy});hint=null;wake();}if(e.key.toLowerCase()==='x')secondary();
    if(e.code==='Space'||e.key==='Enter'){e.preventDefault();primary();}});
  $('mechanisms').onclick=e=>{const key=e.target.closest('button')?.dataset.mechanism;if(!key)return;if(key.startsWith('rope'))act('cut',{index:Number(key.slice(4))});else if(key.startsWith('switch'))act('switch',{index:Number(key.slice(6))});else act(key);};
  $('resume').onclick=start;$('retry').onclick=()=>{reset(s.level);start();};$('primary').onclick=primary;$('secondary').onclick=secondary;$('pause').onclick=()=>paused?start():pause();$('undo').onclick=undo;$('hint').onclick=showHint;
  $('levels').onchange=()=>{const level=Number($('levels').value);
    if(!started||s.phase!=='playing'){reset(level);start();return;}
    dialog('去另一关？','当前关卡会重新开始，已经得到的星星会保留。',()=>{reset(level);start();});$('levels').value=s.level;};
  $('restart').onclick=()=>dialog('重新开始这一关？','本关进度将重置，已经得到的星星记录会保留。',()=>reset(s.level));
  $('help').onclick=()=>dialog('怎么玩',M.note+'\n\n'+(s.tip||'')+'\n\n'+({bubblepop:'可以交换当前球和下一颗球。彩虹泡泡会选择接触到的同色群。手机上点发射台右边的下一颗也能换球。',brickball:'一轮结束后砖块会下移，并自动补充下一排。碰到 +1 收集更多小球；加速不改变规则，收回会提前结束本轮。',goldminer:'大金块很值钱但比较重。快速收钩和放下重物各有两次机会；放下的物品不计金币。',ropefeast:'手指划过绳子即可剪断；直接点泡泡可以戳破。泡泡会向上浮；风扇会持续把糖果吹向一边，注意开关时机。',snailquest:'蜗牛遇到缺口或关着的门会等你。站到升降台中央后，再升起平台。同一个开关可能让一座桥打开、另一座关闭。'}[id])+'\n\n暂停、切到后台都不会扣时间。刷新后点击继续。每关可随时重试，也可以撤销最近三次操作。',null);
  $('cancel').onclick=()=>closeDialog(false);$('confirm').onclick=()=>closeDialog(true);$('dialog').addEventListener('cancel',e=>{e.preventDefault();closeDialog(false);});
  $('sound').onclick=()=>{sound=audio.toggle();try{localStorage.setItem('childgame.sound',sound?'on':'off');}catch{}audio.unlock(true);audio.sync();};
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();cancelAnimationFrame(raf);raf=0;}else wake();});window.addEventListener('pagehide',save);window.addEventListener('pageshow',wake);new ResizeObserver(fit).observe(document.querySelector('.stage'));
  $('levels').replaceChildren(...Array.from({length:C.LEVELS},(_,i)=>{const o=document.createElement('option');o.value=i;o.textContent='第 '+(i+1)+' 关'+(bests[i]?'　'+'★'.repeat(bests[i]):'');return o;}));document.documentElement.style.setProperty('--accent',M.color);
  GameUX.configure({suspend(){pointer=null;cancelAnimationFrame(raf);raf=0;last=0;save();},resume(){audio.sync();wake();}});
  window.CasualGame={snapshot:()=>C.clone(s),paused:()=>paused,effects:()=>({particles:particles.length,ghosts:ghosts.length,rings:rings.length,labels:labels.length,ropeBits:ropeBits.length,impacts:impacts.size,sprites:Arcade3D.cacheSize(),raf:!!raf}),history:()=>history.length};
  background();status();fit();wake();
})();
