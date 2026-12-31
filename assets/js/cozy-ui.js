'use strict';
(() => {
  const C=CozyCore,id=document.body.dataset.game,$=id=>document.getElementById(id),key=`childgame.cozy.${id}.v1`;
  const toy=['🧸','🧩','⭐','🚙'],fruit=['🍓','🍏','🍋','🫐','🍇'],flowers=['🌷','🌻','🌸'],gardenDecor=['','🪴','🍄','🦋'],fish=['🐠','🐟','🐡','🦈','🐙','🦆','🦢','🐢'],ornaments=['','🌿','🪸','🪨','🐚','🏰'];
  const flavors=['草莓','香草','巧克力','薄荷','芒果'],colors=['#efa7b4','#fff0c6','#b88669','#acd8b8','#f2cb6f'],toppings=['🍓','🍪','🌈','🍒'],cups=['华夫杯','蓝色纸杯','粉色纸杯'];
  const fishNames=['热带鱼','小蓝鱼','河豚','小鲨鱼','章鱼','小鸭子','天鹅','小海龟'];
  const facts=['条纹能帮小鱼藏身珊瑚。','鱼用鳃从水中吸收氧气。','遇到危险时会鼓成一个球。','鲨鱼的骨架由软骨组成。','八条腕足上有许多吸盘。','脚趾间的蹼能帮它划水。','长长的脖子能伸到水下找食物。','它用肺呼吸，要浮出水面换气。'];
  let albumIndex=-1,feedAt=0,gardenTimer=0,gardenGrowing=false;const activePointers=new Set();
  let s=C.fresh(id),sound=true,history=[],tab='puzzle',selected=-1,hinted=[],seedType=0,decorType=0,fishType=0,editing=false,selectedFish=null,pending=null,message='',drag=null,suppress=0;
  try{s=C.restore(id,JSON.parse(localStorage.getItem(key)));sound=localStorage.getItem('childgame.sound')!=='off';}catch{}
  const audio=createGameAudio({game:id,music:false,isEnabled:()=>sound,isPlaying:()=>true,isPaused:()=>$('dialog').open});
  const pond=id==='aquarium'?createAquarium({state:()=>s,paused:()=>editing||$('dialog').open||GameUX.isMenuOpen(),eat:type=>audio.effect(type===5||type===6?'drop':'collect',{volume:.45,rate:.9+Math.random()*.2})}):null;
  function save(){try{localStorage.setItem(key,JSON.stringify(s));$('save-status').textContent='进度已保存 · 随时可以休息';}catch{$('save-status').textContent='暂时无法保存，关闭页面会丢失进度';}}
  function change(fn,undo=true){const before={state:C.clone(s),albumIndex},result=fn();if(result===false)return false;if(undo)history.push(before);else history=[];history=history.slice(-24);if(s.won)history=[];selected=-1;hinted=[];save();render();audio.effect(s.won?'finish':id==='icecream'?'drop':id==='toyblast'||id==='fruitgarden'&&tab==='puzzle'?'clear':'collect',{volume:.24});if(s.won){GameFeedback.celebrate($('activity').querySelector('.success'));if(id==='toyblast'||id==='fruitgarden'){const won=s;GameUX.queueNext({valid:()=>s===won&&s.won&&tab==='puzzle',next:resetPuzzle});}}return true;}
  function ask(title,text,fn){pending=fn;$('dialog-title').textContent=title;$('dialog-text').textContent=text;$('cancel').hidden=!fn;$('confirm').textContent=fn?'确定':'知道啦';$('dialog').showModal();pond?.suspend();stopGardenTimer();(fn?$('cancel'):$('confirm')).focus();}
  function resetPuzzle(){GameUX.cancelNext();C.puzzle(s,id==='fruitgarden');history=[];selected=-1;hinted=[];save();render();}
  const b=(action,value,text,extra='')=>`<button data-action="${action}" ${value===null?'':`data-value="${value}"`} ${extra}>${text}</button>`;
  const chosen=on=>`aria-pressed="${on}"`;
  function goals(){const icons=id==='toyblast'?toy:fruit;return `<div class="goals">${s.targets.map((v,i)=>`<div class="goal"><span aria-hidden="true">${icons[v]}</span><strong>${Math.min(s.goal,s.progress[i])} / ${s.goal}</strong></div>`).join('')}</div>`;}
  function puzzle(){
    const match=id==='fruitgarden',icons=match?fruit:toy;
    return `<section class="stage"><h2>${match?'交换水果，收集花园种子':'找到连在一起的玩具'}</h2>${goals()}<div class="board" role="group" aria-label="${match?'水果三消棋盘':'玩具消除棋盘'}">${s.board.map((v,i)=>`<button class="tile ${selected===i?'selected':''} ${hinted.includes(i)?'hinted':''}" data-color="${v}" data-action="tile" data-value="${i}" aria-label="第${Math.floor(i/6)+1}行第${i%6+1}列 ${icons[v]}${s.special[i]===1?'整行水果':s.special[i]===2?'彩虹水果':''}" ${s.won?'disabled':''}><span class="tile-face">${icons[v]}</span>${s.special[i]?`<small>${s.special[i]===1?'↔':'🌈'}</small>`:''}</button>`).join('')}</div>${s.won?`<div class="success" role="status"><h2>收集完成啦！</h2><p>${match?'获得 3 颗种子，去花园种下吧。':'玩具们都找到好朋友啦。休息一下，或者再玩一关。'}</p>${b('next',null,'再玩一关','class="primary"')}${match?b('tab','garden','去我的花园'):''}</div>`:''}</section><aside class="side"><div class="welcome" aria-hidden="true">${match?'🌱':'🧸'}</div><h2>${match?'消除与种植':'慢慢观察就能发现'}</h2><p>${match?'点一个水果，再点相邻水果交换；也可以向上下左右滑动。凑齐 3 个就能消除。四连生成整行水果，五连生成彩虹水果。':'点两个或更多相连的同样玩具，就能一起收走。连到 5 个清一行，8 个清十字。点哪里，就从哪里开花！'}</p><div class="row">${b('hint',null,'💡 提示',s.won?'disabled':'')}${b('shuffle',null,'换个排列',s.won?'disabled':'')}</div><p class="note">不限步数，没有倒计时。撤销可以回到上一手。</p>${match?`<p class="earn">🌱 种子 ${s.seeds} · 🌼 花园币 ${s.coins}</p>${b('tab','garden','看看我的花园','class="wide"')}`:''}</aside>`;
  }
  function garden(){return `<section class="stage"><h2>我的小小花园</h2><div class="garden-wallet"><span>🌱 种子 ${s.seeds}</span><span>🌼 花园币 ${s.coins}</span></div><div class="plots">${s.plots.map((p,i)=>{const g=C.growth(p);return `<section class="plot"><div class="plant">${p?g>=1?flowers[p.type]:g>=.5?'🌿':'🌱':'🟫'}</div><p>${p?g>=1?'可以收获啦':`生长中 · ${Math.floor(g*100)}%`:'空花圃'}</p>${p?g>=1?b('harvest',i,'收获 +2 币'):b('water',i,p.watered?'已经浇过水':'💧 浇水加速',p.watered?'disabled':''):b('plant',i,`种 ${flowers[seedType]}`,s.seeds?'':'disabled')}<small>${gardenDecor[s.decor[i]]||'可以摆放装饰'}</small>${b('decorate',i,'摆放装饰')}</section>`;}).join('')}</div><p class="note">花朵通常 1～2 分钟长成，浇水可加速。离开网页后也会生长，回来再收获即可。</p></section><aside class="side"><h2>种什么花？</h2><div class="pickers">${flowers.map((v,i)=>b('seed',i,`${v} ${C.growSeconds[i]}秒`,chosen(seedType===i))).join('')}</div><h3>花园装饰</h3><div class="pickers">${gardenDecor.map((v,i)=>b('decor-select',i,v||'移除',chosen(decorType===i))).join('')}</div><p>${s.owned.includes(decorType)?'已拥有，可以反复摆放。':'首次摆放需要 2 枚花园币，解锁后可反复摆放。'}</p><p class="note">收获一株花会得到 2 枚花园币，并返还 1 颗种子。花不会枯死，不必每天来照顾。</p>${b('tab','puzzle','🍓 消除赚种子','class="wide primary"')}</aside>`;}
  function iceView(d){return `<div class="ice-stack"><div class="topping">${d.topping>=0?toppings[d.topping]:''}</div><div class="scoops">${d.flavors.map(f=>`<div class="scoop" data-flavor="${f}" style="--flavor:${colors[f]}" aria-label="${flavors[f]}球"></div>`).join('')||'<div class="empty-ice">加一球试试</div>'}</div><div class="ice-cup cup${d.cup}"><span aria-hidden="true"></span></div></div>`;}
  function orderHint(){
    const q=C.order(s.order,s.day);
    if(s.cup!==q.cup)return '先换成'+cups[q.cup]+'，球球会保留。';
    const i=q.flavors.findIndex((f,k)=>s.flavors[k]!==f);
    if(i>=0)return '从下往上数，第 '+(i+1)+' 球要放'+flavors[q.flavors[i]]+'味。';
    if(s.flavors.length>q.flavors.length)return '多放啦，取下最上面的一球。';
    return q.topping<0?'这位顾客不需要装饰，选“不加”吧。':'还差最后的装饰 '+toppings[q.topping];
  }
  function nextDay(){
    if(id!=='icecream'||s.mode!=='orders'||s.order<6||s.day+1>=C.days)return;
    s.day++;s.order=0;s.flavors=[];s.topping=-1;
  }
  function icecream(){const q=C.order(s.order,s.day),done=s.mode==='orders'&&s.order>=6;return `<section class="stage"><h2>${s.mode==='orders'?`第 ${s.day+1} 天 · ${Math.min(6,s.order+1)} / 6 位顾客`:'自由创作小厨房'}</h2>${s.mode==='orders'&&!done?`<div class="order-card"><strong class="${s.cup===q.cup?'ready':''}">${['🐻','🐰','🐱','🐸','🐼','🐯'][s.order]} ${cups[q.cup]}</strong><ol>${q.flavors.map((f,i)=>`<li class="${s.flavors[i]===f?'ready':''}"><span class="flavor-dot" style="background:${colors[f]}"></span>${flavors[f]}球</li>`).join('')}</ol><span class="${s.topping===q.topping?'ready':''}">从下往上，${q.topping<0?'不用加装饰':'最后加 '+toppings[q.topping]}</span></div>`:''}<div class="ice-scene">${iceView(s)}<small class="turn-ice">左右拖动看一圈</small></div>${done?`<div class="success" role="status"><h2>${C.days} 天的订单全部完成啦！</h2><p>谢谢你的耐心招待，也可以去自由创作。</p>${b('new-day',null,'从第一天再玩','class="primary"')}</div>`:`<div class="tools-row">${s.flavors.length?b('remove-scoop',null,'取下一球'):''}${b(s.mode==='orders'?'serve':'save-design',null,s.mode==='orders'?'交给顾客':albumIndex>=0?'更新作品':'存进作品集','class="primary"')}</div>`}${s.mode==='free'?b('new-design',null,'新建一份作品'):''}${s.album.length?`<h3>我的作品集（最多 6 件）</h3><div class="album">${s.album.map((d,i)=>b('load-design',i,`${d.flavors.map(f=>`<span class="flavor-dot" style="background:${colors[f]}"></span>`).join('')}<br>作品 ${i+1}`)).join('')}</div>`:''}</section><aside class="side"><h2>选择杯子</h2><div class="pickers">${cups.map((v,i)=>b('cup',i,v,chosen(s.cup===i)+(done?' disabled':''))).join('')}</div><h3>加一球 · 最多 3 球</h3><div class="pickers">${flavors.map((v,i)=>b('flavor',i,`<span class="flavor-dot" style="background:${colors[i]}"></span>${v}`,s.flavors.length>=3||done?'disabled':'')).join('')}</div><h3>最后加点装饰</h3><div class="pickers">${toppings.map((v,i)=>b('topping',i,v,chosen(s.topping===i)+(done?' disabled':''))).join('')}${b('topping',-1,'不加',chosen(s.topping===-1)+(done?' disabled':''))}</div><p class="note">${s.mode==='orders'&&!done?(s.cup===q.cup&&s.topping===q.topping&&JSON.stringify(s.flavors)===JSON.stringify(q.flavors)?'做好啦，交给顾客吧！':orderHint()):'试试不同口味的搭配。'}</p></aside>`;}
  function aquarium(){return `<section class="stage"><h2>${selectedFish!==null&&s.fish.some(f=>f.id===selectedFish)?fishNames[s.fish.find(f=>f.id===selectedFish).type]+' · '+facts[s.fish.find(f=>f.id===selectedFish).type]:'珊瑚湾 · '+new Set(s.fish.map(f=>f.type)).size+' 种伙伴'}</h2><p class="note">${editing?'先选装饰，再点水中的格子摆放。':'点水中撒点心，水面浮粮留给鸭子和天鹅。'}</p><div class="fish-tank theme${s.theme} ${editing?'editing':''}" id="tank"><div class="bubbles"></div><div class="tank-grid">${s.decor.map((v,i)=>b('tank-cell',i,ornaments[v],`class="tank-cell" aria-label="水族馆位置 ${i+1}${v?'，已有装饰':''}"`)).join('')}</div>${s.fish.map(f=>`<button class="swimmer" data-action="fish" data-value="${f.id}" style="left:${f.x}%;top:${f.y}%;animation-delay:-${f.id%3}s" aria-label="${fishNames[f.type]}">${fish[f.type]}</button>`).join('')}</div><div class="tools-row">${b('edit-tank',null,editing?'完成布置':'🌿 布置水族馆',chosen(editing))}${b('feed',null,'撒一点鱼食')}</div><div class="fish-list" aria-label="点伙伴看小知识">${s.fish.map(f=>b('select-fish',f.id,`${fish[f.type]} ${f.id}号`,chosen(selectedFish===f.id))).join('')}</div>${selectedFish!==null?b('remove-fish',null,'送回选中的伙伴（可撤销）'):''}</section><aside class="side"><h2>邀请小伙伴 · ${s.fish.length} / 8</h2><div class="pickers">${fish.map((v,i)=>b('add-fish',i,v,`aria-label="邀请${fishNames[i]}" title="${fishNames[i]}" ${s.fish.length>=8?'disabled':''}`)).join('')}</div><h3>水底装饰</h3><div class="pickers">${ornaments.map((v,i)=>b('ornament',i,v||'移除',chosen(decorType===i))).join('')}</div><h3>水族馆的颜色</h3><div class="pickers">${['清晨','蓝夜','晚霞'].map((v,i)=>b('theme',i,v,chosen(s.theme===i))).join('')}</div><p class="note">不用每天喂食。想念小伙伴时，随时回来看看。</p></aside>`;}
  function render(){
    const visualBefore=pond?null:GameFeedback.capture($('activity'));
    $('tabs').innerHTML=id==='fruitgarden'?b('tab','puzzle','🍓 水果三消',chosen(tab==='puzzle'))+b('tab','garden','🌱 我的花园',chosen(tab==='garden')):id==='icecream'?b('ice-mode','orders','🐻 招待顾客',chosen(s.mode==='orders'))+b('ice-mode','free','🎨 自由创作',chosen(s.mode==='free')):'';
    $('activity').innerHTML=id==='toyblast'?puzzle():id==='fruitgarden'?(tab==='garden'?garden():puzzle()):id==='icecream'?icecream():aquarium();
    if(pond)pond.sync();
    if(id==='icecream'){
      const stage=$('activity').querySelector('.ice-scene');
      import('./miniatures.js').then(art=>{
        if(stage.isConnected)art.icecream(stage,s);
      }).catch(()=>stage.classList.remove('modeled'));
    }
    if(!pond)GameFeedback.update(visualBefore,$('activity'));
    $('undo').disabled=!history.length;$('feedback').textContent=message||'慢慢玩，随时可以休息。';
    $('restart').textContent=id==='aquarium'?'重新布置':id==='icecream'?'重新搭配':'换一关';
    gardenGrowing=id==='fruitgarden'&&tab==='garden'&&s.plots.some(p=>p&&C.growth(p)<1);syncGardenTimer();
  }
  function selection(){for(const el of $('activity').querySelectorAll('[data-action="tile"]')){const i=Number(el.dataset.value);el.classList.toggle('selected',selected===i);el.classList.toggle('hinted',hinted.includes(i));}$('feedback').textContent=message||'慢慢玩，随时可以休息。';}
  function tile(i){if(s.won)return;if(id==='toyblast'){const cells=C.blastArea(s,i),size=C.group(s.board,i).length;let amount=0;const changed=change(()=>{amount=C.blast(s,i);return !!amount;});message=changed?`${size>=8?'十字烟花！':size>=5?'整排出发！':'一起收好了'} ${amount} 个玩具！`:'找两个或更多相连的相同玩具试试。';$('feedback').textContent=message;if(changed)Stamps.earn(amount);if(changed)GameFeedback.blast(cells.map(j=>$('activity').querySelector(`[data-action="tile"][data-value="${j}"]`)),1+amount/18);else GameFeedback.pulse($('activity').querySelector(`[data-action="tile"][data-value="${i}"]`),false);return;}
    if(selected<0||!C.neighbors(selected).includes(i)){selected=selected===i?-1:i;hinted=[];selection();return;}const a=selected;let result;const changed=change(()=>{result=C.swap(s,a,i);return !!result;});selected=-1;message=changed?`收集了 ${result.total} 个水果${result.made?'，还生成了特殊水果！':'！'}`:'这次交换不能连成三个，水果回到了原来的位置。';$('feedback').textContent=message;if(changed)Stamps.earn(result.total);if(changed)GameFeedback.blast([a,i].map(j=>$('activity').querySelector(`[data-action="tile"][data-value="${j}"]`)),1+result.total/15);if(!changed){selection();GameFeedback.pulse($('activity').querySelector('.board'),false);audio.effect('rotate',{volume:.12});}
  }
  function feed(x=50,y=40){if(performance.now()-feedAt<200)return;feedAt=performance.now();if(pond.feed(x,y))$('feedback').textContent='点心撒好啦，看看谁先吃到！';}
  function action(action,value,event){const n=Number(value);
    if(action==='tile'){tile(n);return;}
    if(action==='tab'){GameUX.cancelNext();tab=value;selected=-1;hinted=[];history=[];message='';render();return;}
    if(action==='hint'){hinted=id==='toyblast'?s.board.map((_,i)=>C.blastArea(s,i)).filter(g=>g.length>=2).sort((a,b)=>b.length-a.length)[0]||[]:C.move(s.board,s.special)||[];message='亮起来的格子可以试一试。';selection();return;}
    if(action==='shuffle'){change(()=>{C.generate(s,id==='fruitgarden');});message='换好了一个可以继续玩的排列。';render();return;}
    if(action==='next'){resetPuzzle();return;}
    if(action==='seed'||action==='decor-select'){if(action==='seed')seedType=n;else decorType=n;render();return;}
    if(action==='plant'){change(()=>C.plant(s,n,seedType),false);return;}
    if(action==='water'){if(change(()=>{if(!s.plots[n]||s.plots[n].watered)return false;s.plots[n].watered=true;},false))GameFeedback.water($('activity').querySelectorAll('.plant')[n]);return;}
    if(action==='harvest'){change(()=>C.harvest(s,n),false);return;}
    if(action==='decorate'){if(!s.owned.includes(decorType)&&s.coins<2){$('feedback').textContent='再收获一株花，就能解锁这个装饰。';return;}change(()=>{if(!s.owned.includes(decorType)){s.coins-=2;s.owned.push(decorType);}s.decor[n]=decorType;},false);return;}
    if(action==='ice-mode'){if(value===s.mode)return;const fn=()=>change(()=>{s.mode=value;albumIndex=-1;s.flavors=[];s.topping=-1;nextDay();},false);if(s.flavors.length)ask('换个玩法吗？','当前正在搭配的冰淇淋会清空，作品集会保留。',fn);else fn();return;}
    if(action==='cup'){change(()=>{s.cup=n;});return;}
    if(action==='flavor'){change(()=>{if(s.flavors.length>=3)return false;s.flavors.push(n);});return;}
    if(action==='topping'){change(()=>{s.topping=n;});return;}
    if(action==='remove-scoop'){change(()=>{if(!s.flavors.length)return false;s.flavors.pop();});return;}
    if(action==='new-design'){change(()=>{albumIndex=-1;s.flavors=[];s.topping=-1;});return;}

    if(action==='serve'){if(!change(()=>{if(!C.serve(s))return false;nextDay();},false))$('feedback').textContent=orderHint();else{Stamps.earn();$('feedback').textContent='谢谢！这份冰淇淋正合心意。';GameFeedback.celebrate($('activity').querySelector('.ice-scene'));audio.effect('collect',{volume:.2});}return;}
    if(action==='new-day'){change(()=>{s.day=0;s.order=0;s.flavors=[];s.topping=-1;},false);return;}
    if(action==='save-design'){if(!s.flavors.length){$('feedback').textContent='先加一球冰淇淋，再保存作品吧。';return;}if(albumIndex<0&&s.album.length>=6){$('feedback').textContent='作品集已经有 6 件作品，点一件可以继续修改。';return;}change(()=>{const design={cup:s.cup,flavors:[...s.flavors],topping:s.topping};if(albumIndex>=0&&albumIndex<s.album.length)s.album[albumIndex]=design;else{s.album.push(design);albumIndex=s.album.length-1;}});$('feedback').textContent='作品保存好了！可以继续修改，也可以新建一份。';return;}
    if(action==='load-design'){const fn=()=>change(()=>{s.mode='free';albumIndex=n;Object.assign(s,C.clone(s.album[n]));});if(s.flavors.length)ask('打开这件作品吗？','会替换当前的搭配，可以撤销。',fn);else fn();return;}
    if(action==='add-fish'){change(()=>{if(s.fish.length>=8)return false;s.fish.push({id:s.nextId++,type:n,x:15+C.random(s,65),y:20+C.random(s,45)});Stamps.earn(new Set(s.fish.map(f=>f.type)).size);});return;}
    if(action==='ornament'){decorType=n;editing=true;render();return;}
    if(action==='theme'){change(()=>{s.theme=n;});return;}
    if(action==='edit-tank'){editing=!editing;render();return;}
    if(action==='fish'||action==='select-fish'){selectedFish=selectedFish===n?null:n;message=selectedFish===null?'再点一位伙伴了解它的生活。':'轻点同一位伙伴取消选择。';render();return;}
    if(action==='remove-fish'){change(()=>{s.fish=s.fish.filter(f=>f.id!==selectedFish);selectedFish=null;});return;}
    if(action==='tank-cell'){if(editing)change(()=>{s.decor[n]=decorType;});else{const r=$('tank').getBoundingClientRect();feed(event.detail?(event.clientX-r.left)/r.width*100:50,event.detail?(event.clientY-r.top)/r.height*100:40);}return;}
    if(action==='feed'){feed();return;}
  }
  document.addEventListener('pointerdown',event=>{activePointers.add(event.pointerId);stopGardenTimer();});
  for(const type of ['pointerup','pointercancel'])document.addEventListener(type,event=>{activePointers.delete(event.pointerId);syncGardenTimer();});
  document.addEventListener('click',event=>{const target=event.target.closest('[data-action]');if(!target||target.disabled||Date.now()<suppress||drag)return;action(target.dataset.action,target.dataset.value,event);});
  $('activity').addEventListener('pointerdown',event=>{if(id!=='fruitgarden'||tab!=='puzzle'||drag||!event.isPrimary)return;const el=event.target.closest('[data-action="tile"]');if(!el||el.disabled)return;drag={pointer:event.pointerId,i:Number(el.dataset.value),x:event.clientX,y:event.clientY,el};el.setPointerCapture(event.pointerId);});
  $('activity').addEventListener('pointerup',event=>{if(!drag||event.pointerId!==drag.pointer)return;const p=drag;drag=null;const dx=event.clientX-p.x,dy=event.clientY-p.y;if(Math.hypot(dx,dy)<18)return;suppress=Date.now()+350;const next=p.i+(Math.abs(dx)>Math.abs(dy)?dx>0?1:-1:dy>0?6:-6);if(!C.neighbors(p.i).includes(next))return;selected=p.i;tile(next);});
  for(const type of ['pointercancel','lostpointercapture'])$('activity').addEventListener(type,event=>{if(drag?.pointer===event.pointerId)drag=null;});
  $('undo').onclick=()=>{GameFeedback.clear();if(!history.length)return;const previous=history.pop();s=previous.state;albumIndex=previous.albumIndex;if(pond&&!s.fish.some(f=>f.id===selectedFish))selectedFish=null;selected=-1;hinted=[];save();render();};
  $('restart').onclick=()=>ask('重新开始吗？',id==='fruitgarden'?'只更换消除关卡，种子、花朵和装饰都会保留。':id==='aquarium'?'会恢复最初的两条小鱼和空白布置。':'会重新开始当前任务。',()=>{if(id==='toyblast'||id==='fruitgarden')resetPuzzle();else if(id==='icecream')change(()=>{s.flavors=[];s.topping=-1;},false);else{pond?.reset();s=C.fresh(id);history=[];selectedFish=null;save();render();}});
  $('help').onclick=()=>ask('怎么玩',id==='fruitgarden'?'交换相邻水果凑齐三个。四连生成整行水果，五连生成彩虹水果。整行水果参与消除会清掉一行；彩虹水果与相邻水果交换会收走同色水果。完成关卡获得种子，去花园种花、浇水、收获，换取装饰。':id==='toyblast'?'点击两个或更多上下左右相连的同样玩具。5 个连在一起清一行，8 个清一行和一列。点的位置决定清除方向的交点。没有时间或步数限制，也可以使用提示、换排列和撤销。':id==='icecream'?'按照顾客的清单选择杯子，依次加入冰淇淋球，最后加装饰。顾客会一直耐心等待。自由创作模式可以保存最多六件作品。':'选择小鱼放入水族馆。选择装饰后点水中的格子摆放，完成布置后点水面可以喂食。点小鱼可以选中并送回，操作可以撤销。',null);
  $('cancel').onclick=()=>{pending=null;$('dialog').close();};$('confirm').onclick=()=>{const fn=pending;pending=null;$('dialog').close();fn?.();};$('dialog').addEventListener('cancel',()=>{pending=null;});
  $('dialog').addEventListener('close',()=>{pond?.wake();syncGardenTimer();});
  $('sound').onclick=()=>{sound=audio.toggle();if(sound)audio.unlock(true);try{localStorage.setItem('childgame.sound',sound?'on':'off');}catch{}audio.sync();};
  // Growth is derived from saved planting times; never refresh the DOM under a finger.
  function gardenActive(){return !GameUX.isMenuOpen()&&id==='fruitgarden'&&tab==='garden'&&gardenGrowing&&!document.hidden&&!$('dialog').open&&!drag&&!activePointers.size;}
  function stopGardenTimer(){clearTimeout(gardenTimer);gardenTimer=0;}
  function syncGardenTimer(){if(!gardenActive())stopGardenTimer();else if(!gardenTimer)gardenTimer=setTimeout(gardenTick,1000);}
  function gardenTick(){gardenTimer=0;if(!gardenActive())return;const plots=$('activity').querySelectorAll('.plot');for(const [i,p]of s.plots.entries()){if(!p)continue;const el=plots[i],g=C.growth(p);if(g>=1&&!el.querySelector('[data-action="harvest"]')){render();break;}if(g<1){const line=el.querySelector('p'),value=`生长中 · ${Math.floor(g*100)}%`;if(line.textContent!==value)line.textContent=value;}}syncGardenTimer();}
  document.addEventListener('visibilitychange',()=>{drag=null;activePointers.clear();if(!document.hidden&&id==='fruitgarden'&&tab==='garden')render();else syncGardenTimer();});window.addEventListener('pagehide',()=>{drag=null;activePointers.clear();stopGardenTimer();});window.addEventListener('pageshow',()=>{if(id==='fruitgarden'&&tab==='garden')render();});
  GameUX.configure({suspend(){drag=null;pond?.suspend();stopGardenTimer();},resume(){pond?.wake();syncGardenTimer();}});
  nextDay();
  window.CozyGame={snapshot:()=>C.clone(s),aquarium:()=>pond?.snapshot(),scheduling:()=>pond?.scheduling()||({garden:!!gardenTimer})};render();save();
})();
