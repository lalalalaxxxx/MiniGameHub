'use strict';
(()=>{
  const C=LearningCore;
  let roll;
  Learning.boot({
    id:'bridge',intro:'点加号铺木板，点水上的石基放桥墩。横着划能连铺多块木板。',
    help:'桥面要连续，桥墩只能建在石基上。两岸本身也能支撑木板。\n看清每关的桥墩数量和最大跨度，选好位置。点已放的材料可以收回。\n这里用简化的规则练习结构思考。',
    create:l=>{
      const map=C.bridge(l);
      return {map,deck:Array(map.n).fill(false),supports:Array(map.n+1).fill(false),result:null,message:''};
    },
    reduce(m,a){
      const i=Number(a.value),valid=v=>Number.isInteger(v)&&v>=0&&v<m.map.n;
      if(a.type==='deck'&&valid(i))m.deck[i]=!m.deck[i];
      else if(a.type==='span'&&a.value&&valid(a.value.from)&&valid(a.value.to)){
        const {from,to}=a.value;
        m.deck.fill(!m.deck[from],Math.min(from,to),Math.max(from,to)+1);
      }else if(a.type==='support'&&valid(i)&&i>0){
        if(!m.map.foundations.includes(i)){m.message='这里没有石基，换一个有石基的位置。';return;}
        if(!m.supports[i]&&m.supports.filter(Boolean).length>=m.map.pillarBudget){m.message='桥墩已用完，点原来的桥墩收回。';return;}
        m.supports[i]=!m.supports[i];
      }else if(a.type==='test'){
        m.result=C.bridgeCheck(m.map,m.deck,m.supports);m.message=m.result.reason;return;
      }else return;
      m.result=null;m.message='';
    },
    won:m=>!!m.result?.ok,
    render(m,l,app){
      const {n,foundations,pillarBudget,span=2}=m.map,w=440/n,car=app.transient.car??(m.result?.ok?n+.4:-.4);
      const planks=n-m.deck.filter(Boolean).length,posts=pillarBudget-m.supports.filter(Boolean).length;
      return `<section class="stage">
        <h2>让小车过河</h2>
        <div class="bridge-land">
          <svg class="scene" viewBox="0 0 600 380" aria-label="搭桥场景">
            <g class="flat-art"><path d="M80 180h440v200H80z" fill="#5ac5d6"/><path d="M80 280q55-20 110 0t110 0t110 0t110 0M80 325q55-20 110 0t110 0t110 0t110 0" fill="none" stroke="#e5f2ed" stroke-width="7"/><path d="M0 165h80v215H0zM520 165h80v215h-80z" fill="#8db65d"/></g>
            ${m.deck.map((on,i)=>`<g role="button" tabindex="0" data-action="deck" data-value="${i}" aria-label="${on?'收回':'放置'}第${i+1}块木板">
              <rect class="${on?'flat-art':'empty-spot'}" x="${80+i*w+1.7}" y="147" width="${w-3.4}" height="46" rx="7" fill="${on?'#d69450':'#fffdea'}" stroke="#95603b" stroke-width="2" stroke-dasharray="${on?'0':'5 4'}"/>
              <text class="${on?'flat-art':''}" x="${80+(i+.5)*w}" y="179" text-anchor="middle" font-size="26" font-weight="bold" fill="#82471f">${on?'木':'+'}</text>
            </g>`).join('')}
            ${foundations.map(i=>`<g role="button" tabindex="0" data-action="support" data-value="${i}" aria-label="${m.supports[i]?'收回':'放置'}第${i}处桥墩">
              <rect class="flat-art" x="${80+i*w-18}" y="195" width="36" height="105" rx="8" fill="${m.supports[i]?'#cf8960':'transparent'}"/>
              <circle cx="${80+i*w}" cy="258" r="21" fill="${m.supports[i]?'#ffe7b9':'#eafcff'}" stroke="#3c7981" stroke-width="2"/>
              <text x="${80+i*w}" y="266" text-anchor="middle" font-size="24" font-weight="bold" fill="#216075">${m.supports[i]?'✓':'+'}</text>
              <path class="flat-art" d="M${80+i*w-21} 303l7-17h28l7 17z" fill="#668a96"/>
            </g>`).join('')}
            <g class="flat-art" data-fx-key="bridge-car" transform="translate(${80+car*w} 129)"><rect x="-18" y="-20" width="42" height="22" rx="7" fill="#ed673d"/><rect x="-8" y="-32" width="23" height="17" rx="6" fill="#ecac41"/><circle cx="-7" cy="4" r="8" fill="#36445c"/><circle cx="17" cy="4" r="8" fill="#36445c"/></g>
          </svg>
        </div>
      </section><aside class="side">
        <h2>材料箱</h2>
        <div class="materials"><span>木板 <b>${planks} / ${n}</b></span><span>桥墩 <b>${posts} / ${pillarBudget}</b></span></div>
        <p>两岸和桥墩之间，最多悬空 <strong>${span} 块</strong>木板。</p>
        <p class="note">${m.message||(planks?'横着划过加号，可以连铺木板。':posts?'点下面的 + 号放桥墩。':'点放好的桥墩可以收回。')}</p>
        <button class="primary wide" data-action="test">🚗 试车</button>
      </aside>`;
    },
    afterRender(app){
      const el=document.querySelector('.bridge-land'),m=app.model;
      roll=null;
      import('../../assets/js/miniatures.js').then(art=>{
        if(el.isConnected)roll=art.bridge(el,m,app.transient.car??(m.result?.ok?m.map.n+.4:-.4));
      }).catch(()=>el.classList.remove('modeled'));
    },
    action(app,type,value){
      if(type!=='test'){app.dispatch(type,value);return;}
      const m=app.model,result=C.bridgeCheck(m.map,m.deck,m.supports),stop=result.at+(result.ok ? .4 : 0);
      let x=-.4;app.busy=true;
      function move(){
        if(x>=stop){app.dispatch('test');return;}
        const from=80+x*440/m.map.n;x=Math.min(stop,x+.2);app.transient.car=x;
        const car=document.querySelector('[data-fx-key="bridge-car"]'),to=80+x*440/m.map.n;
        car.setAttribute('transform',`translate(${to} 129)`);
        if(roll)roll(x);
        else GameFeedback.animate(car,[{transform:`translate(${from}px,129px)`},{transform:`translate(${to}px,129px)`}],{duration:70,easing:'linear'});
        if(Math.round(x*5)%5===0)app.effect('move');
        app.later(move,70);
      }
      move();
    },
    install(app){
      const root=document.getElementById('activity');
      let drag=null;
      root.addEventListener('keydown',e=>{
        const b=e.target.closest('g[data-action]');
        if(b&&!app.busy&&['Enter',' '].includes(e.key)){e.preventDefault();app.dispatch(b.dataset.action,b.dataset.value);}
      });
      root.addEventListener('pointerdown',e=>{
        const b=e.target.closest('[data-action="deck"]');
        if(!b||app.busy||!e.isPrimary||e.button!==0)return;
        drag={id:e.pointerId,from:Number(b.dataset.value)};
        b.setPointerCapture(e.pointerId);
      });
      function track(e){
        if(!drag||drag.id!==e.pointerId)return;
        const svg=root.querySelector('.scene');
        const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
        drag.to=Math.max(0,Math.min(app.model.map.n-1,Math.floor((pos.x-80)*app.model.map.n/440)));
        root.querySelectorAll('[data-action="deck"]').forEach((el,i)=>{
          el.classList.toggle('sweep',(i-drag.from)*(i-drag.to)<=0);
        });
      }
      function cancel(){drag=null;root.querySelectorAll('.sweep').forEach(el=>el.classList.remove('sweep'));}
      app.onCancel=cancel;
      root.addEventListener('pointermove',track);
      root.addEventListener('pointerup',e=>{
        if(!drag||drag.id!==e.pointerId)return;
        track(e);
        const {from,to}=drag;cancel();
        if(from!==to){app.suppressClick=Date.now()+300;app.dispatch('span',{from,to});}
      });
      for(const name of ['pointercancel','lostpointercapture'])root.addEventListener(name,e=>{if(e.pointerId===drag?.id)cancel();});
    }
  });
})();
