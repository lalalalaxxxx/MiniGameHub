'use strict';
(()=>{
  const C=LearningCore;
  function tile(mask,wet){
    if(!mask)return '<path d="M9 62 18 32 45 17 75 27 92 61 77 84H28z" fill="#778d97"/><path d="M9 62 18 32 45 17 75 27 59 49 33 50z" fill="#c0c8bd"/><path d="M33 50 59 49 77 84H28Z" fill="#9ca6aa"/>';
    const path=[1,2,4,8].map((b,k)=>mask&b?`M50 50L${[50,100,50,0][k]} ${[0,50,100,50][k]}`:'').join('');
    return `<g stroke-linecap="round" fill="none">
      <path d="${path}" stroke="#7c6546" stroke-width="33" transform="translate(0 3)"/>
      <path d="${path}" stroke="${wet?'#146399':'#82614a'}" stroke-width="32"/>
      <path d="${path}" stroke="${wet?'#42defe':'#f5ca80'}" stroke-width="24"/>
      <path d="${path}" stroke="${wet?'#21acdf':'#dfaa68'}" stroke-width="15" transform="translate(1 2)"/>
      ${wet?`<path d="${path}" class="water-flow" stroke="#d9ffff" stroke-width="5" stroke-dasharray="5 12"/>`:''}
      ${[1,2,4,8].map((b,k)=>mask&b?`<g transform="rotate(${k*90} 50 50)">
        <rect x="31" y="3" width="38" height="11" rx="3.5" stroke="${wet?'#126287':'#885830'}" stroke-width="2" fill="${wet?'#62dffc':'#ffdf91'}"/>
        <path d="M39 6h12" stroke="#fff9" stroke-width="3"/></g>`:'').join('')}
      <circle cx="50" cy="50" r="18" stroke="${wet?'#127cac':'#a37739'}" stroke-width="3" fill="${wet?'#26c2f5':'#efbd73'}"/>
      <path d="M40 47q3-8 11-7" stroke="#fff8" stroke-width="4"/>
    </g>`;
  }
  Learning.boot({
    id:'pipes',intro:'点水管转动 90°，从左上角把水引到右边的花朵。',
    help:'蓝色边是水源，绿色边是花园。\n点一下旋转 90°，接通的水管会变蓝。石头不能转动。\n有多个花园时，把所有支路都接通。',
    create:(l,s)=>({...C.pipes(l,s),turns:0}),
    reduce(m,a){
      const i=Number(a.value);
      if(a.type==='rotate'&&Number.isInteger(i)&&i>=0&&i<m.cells.length&&m.cells[i]){
        m.cells[i]=C.rotate(m.cells[i]);m.turns++;
      }
    },
    won:C.watered,
    action(app,type,value){
      const wet=new Set(C.water(app.model));
      app.dispatch(type,value);
      const current=C.water(app.model);
      for(const i of current){
        if(wet.has(i))continue;
        const button=document.querySelector(`.pipe-grid button[data-value="${i}"]`);
        const bloom=button?.querySelector('.bloom');
        if(bloom)GameFeedback.pulse(bloom);
        GameFeedback.animate(button?.querySelector('.water-flow'),[{strokeDashoffset:0},{strokeDashoffset:-34}],{duration:565,easing:'linear',decoration:true});
      }
    },
    render(m){
      const wet=C.water(m),watered=i=>wet.includes(i)&&(m.cells[i]&2);
      return `<section class="stage">
        <h2>花园浇水 · ${m.targets.filter(watered).length} / ${m.targets.length}</h2>
        <div class="pipe-grid" style="--n:${m.n}">
        ${m.cells.map((mask,i)=>`<button data-action="rotate" data-value="${i}"
          aria-label="第${Math.floor(i/m.n)+1}行第${i%m.n+1}列${!mask?'石头':(wet.includes(i)?'通水':'干燥')+'水管，旋转'}${m.targets.includes(i)?'，出口':''}"
          class="${!mask?'rock':''} ${m.targets.includes(i)?'plant':''} ${i===0?'source':''}" ${!mask?'disabled':''}>
          <svg data-pipe-mask="${mask}" viewBox="0 0 100 100" aria-hidden="true">${tile(mask,wet.includes(i))}</svg>
          ${i===0?'<span class="tap-in">💧</span>':m.targets.includes(i)?`<span class="bloom">${watered(i)?'🌻':'🌱'}</span>`:''}
        </button>`).join('')}
        </div>
      </section>
      <aside class="side">
        <h2>水流观察站</h2><p>水从左上角流进来，接通的水管会变蓝。</p>
        ${m.targets.map(i=>`<div class="garden-row">${watered(i)?'🌻 已浇好':'🌱 等待浇水'} · 第 ${Math.floor(i/m.n)+1} 行</div>`).join('')}
        <p class="note">已转动 ${m.turns} 次 · 不限次数</p>
      </aside>`;
    }
  });
})();
