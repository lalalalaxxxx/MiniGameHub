'use strict';
(()=>{
  const C=LearningCore,names={forward:'↑ 前进',left:'↶ 左转',right:'↷ 右转',double:'↑ 前进×2'};
  const arrows=['↑','→','↓','←'];
  let hop;
  function until(m,x,y,level){
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>4||y<0||y>4)return [];
    const current=C.runRobot(m.map,m.code),p=current.path.at(-1);
    if((x===p.x)===(y===p.y)||current.path.length!==1+m.code.length+m.code.filter(c=>c==='double').length)return [];
    const dir=x>p.x?1:x<p.x?3:y>p.y?2:0;
    const steps=[[],['right'],['right','right'],['left']][(4+dir-p.dir)%4];
    let d=Math.abs(x-p.x)+Math.abs(y-p.y);
    while(level&&d>=2){steps.push('double');d-=2;}
    while(d--)steps.push('forward');
    const code=m.code.concat(steps),end=C.runRobot(m.map,code).path.at(-1);
    return code.length<=24&&end.x===x&&end.y===y?steps:[];
  }
  function plan(app,x,y){
    if(app.busy)return;
    if(until(app.model,x,y,app.level).length)app.dispatch('route',{x,y});
    else app.say('从路线终点沿横排或竖排点一格，绕开树木。');
  }
  Learning.boot({
    id:'robot',intro:'点同一行或同一列的格子排路线，也可以自己写指令。点出发试一试。',
    help:'小兔面朝右边。左右转只改变方向，前进才走一格。\n点格子可以一次排好一段直线，撤销会移除整段。点单张指令删除它。\n绕过树木。有钥匙的关卡先去拿钥匙，再回家。',
    create:l=>({map:C.robot(l),code:[],result:null,message:''}),
    reduce(m,a,l){
      if(a.type==='command'&&Object.hasOwn(names,a.value)&&m.code.length<24)m.code.push(a.value);
      else if(a.type==='route'&&a.value)m.code.push(...until(m,a.value.x,a.value.y,l));
      else if(a.type==='remove'&&Number.isInteger(Number(a.value))&&Number(a.value)>=0&&Number(a.value)<m.code.length)m.code.splice(Number(a.value),1);
      else if(a.type==='clear')m.code=[];
      else if(a.type==='run'){
        m.result=C.runRobot(m.map,m.code);
        m.message=m.result.ok?'小兔到家啦！你的指令路线成功了。':m.result.reason;
        return;
      }else return;
      m.result=null;m.message='';
    },
    won:m=>!!m.result?.ok,
    render(m,l,app){
      const p=app.transient.position||m.result?.path.at(-1)||m.map.start,pos=p.y*5+p.x;
      const preview=C.runRobot(m.map,m.code),end=preview.path.at(-1);
      const blocked=preview.path.length!==m.code.length+1+m.code.filter(c=>c==='double').length;
      return `<section class="stage">
        <h2>${m.map.key<0?'带小兔回家':end.key?'拿到钥匙，再回家':'先拿钥匙，再回家'}</h2>
        <div class="bunny-land">
          <div class="robot-grid">
            ${Array.from({length:25},(_,i)=>`<div class="robot-cell ${m.map.walls.includes(i)?'wall':''}" data-position="${i}">${i===pos?`<span data-fx-key="rabbit">🐰<span class="small">${arrows[p.dir]}</span></span>`:i===m.map.goal?'🏠':i===m.map.key&&!p.key?'🔑':m.map.walls.includes(i)?'🌲':preview.path.some(q=>q.x+q.y*5===i)?'●':''}</div>`).join('')}
          </div>
        </div>
      </section>
      <aside class="side">
        <h2>路线 · ${m.code.length} / 24</h2>
        <div class="choices">${['left','right','forward','double'].filter(id=>l>0||id!=='double').map(id=>`<button data-action="command" data-value="${id}" ${m.code.length>=24?'disabled':''}>${names[id]}</button>`).join('')}</div>
        <p class="note" role="status">${blocked?'前方走不通，点指令删除':m.code.length?`终点朝向 ${arrows[end.dir]} · 点指令删除`:'点直线上的格子，自动排好指令'}</p>
        <div class="program">${m.code.map((c,i)=>`<button data-action="remove" data-value="${i}" aria-label="删除第${i+1}条${names[c]}">${c==='double'?'↑2':names[c][0]}</button>`).join('')||'<span class="note">试试前进两格吧</span>'}</div>
        <div class="row"><button class="primary" data-action="run" ${!m.code.length?'disabled':''}>▶ 小兔出发</button>${m.code.length?'<button data-action="clear">清空</button>':''}</div>
      </aside>`;
    },
    afterRender(app){
      hop=null;
      const el=document.querySelector('.bunny-land'),m=app.model;
      el.querySelector('.robot-grid').onclick=e=>{
        const cell=e.target.closest('[data-position]');
        if(!cell||el.classList.contains('modeled'))return;
        const index=Number(cell.dataset.position);plan(app,index%5,Math.floor(index/5));
      };
      import('../../assets/js/miniatures.js').then(art=>{
        if(!el.isConnected)return;
        const pos=app.transient.position||m.result?.path.at(-1)||m.map.start;
        hop=art.robot(el,m,pos,C.runRobot(m.map,m.code).path,(x,y)=>plan(app,x,y));
      }).catch(()=>el.classList.remove('modeled'));
    },
    action(app,type,value){
      if(type!=='run'){app.dispatch(type,value);return;}
      const m=app.model,result=C.runRobot(m.map,m.code);
      const steps=m.code.flatMap((cmd,i)=>cmd==='double'?[i,i]:[i]);
      app.busy=true;let i=0;
      function step(){
        if(i>=result.path.length){app.dispatch('run');return;}
        const p=result.path[i],prev=result.path[Math.max(0,i-1)];
        app.transient.position=p;
        document.querySelectorAll('.program button').forEach((el,index)=>el.classList.toggle('running',index===steps[i-1]));
        const actor=document.querySelector('[data-fx-key="rabbit"]'),oldCell=actor.parentElement,cell=document.querySelector(`[data-position="${p.y*5+p.x}"]`);
        const from=oldCell.getBoundingClientRect(),to=cell.getBoundingClientRect(),scale=to.width/cell.offsetWidth;
        const map=m.map,oldIndex=Number(oldCell.dataset.position);
        oldCell.textContent=oldIndex===map.goal?'🏠':oldIndex===map.key&&!p.key?'🔑':'';
        cell.replaceChildren(actor);actor.querySelector('.small').textContent=arrows[p.dir];
        if(p.key){const keyCell=document.querySelector(`[data-position="${map.key}"]`);if(keyCell&&keyCell!==cell)keyCell.textContent='';}
        if(hop)hop(prev,p);
        else if(i>0)GameFeedback.animate(actor,[{translate:`${(from.x-to.x)/scale}px ${(from.y-to.y)/scale}px`},{translate:'0px 0px'}],{duration:230,easing:'linear'});
        i++;app.effect('move');app.later(step,260);
      }
      step();
    }
  });
})();
