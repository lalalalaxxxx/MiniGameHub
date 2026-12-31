(function(root){
  const fresh=(kind,q)=>kind==='build'||kind==='sentence'?{selected:[]}:kind==='clock'?{time:q.start||0}:kind==='share'?{counts:Array(q.children).fill(0)}:{counts:Array(q.stock.length).fill(0)};
  function restore(kind,q,raw){
    const fallback=fresh(kind,q);if(!raw||typeof raw!=='object')return fallback;
    if(kind==='build'||kind==='sentence')return Array.isArray(raw.selected)&&raw.selected.length<=q.parts.length&&new Set(raw.selected).size===raw.selected.length&&raw.selected.every(i=>Number.isInteger(i)&&i>=0&&i<q.pool.length)?{selected:[...raw.selected]}:fallback;
    if(kind==='clock')return Number.isInteger(raw.time)&&raw.time>=0&&raw.time<720&&raw.time%5===0?{time:raw.time}:fallback;
    const max=kind==='share'?q.total:9;
    return Array.isArray(raw.counts)&&raw.counts.length===fallback.counts.length&&raw.counts.every(n=>Number.isInteger(n)&&n>=0&&n<=max)&&(kind!=='share'||raw.counts.reduce((a,b)=>a+b,0)<=q.total)?{counts:[...raw.counts]}:fallback;
  }
  function won(kind,q,w){
    if(kind==='build'||kind==='sentence')return w.selected.length===q.parts.length&&w.selected.every((i,n)=>q.pool[i]===q.parts[n]);
    if(kind==='clock')return w.time===q.time;
    if(kind==='share')return w.counts.every(n=>n===q.each);
    return w.counts.every((n,i)=>n===q.order[i]);
  }
  function reduce(kind,q,w,action,value){
    const next=restore(kind,q,w),n=Number(value);
    if(action==='w-clear')return fresh(kind,q);
    if(action==='w-add'&&(kind==='build'||kind==='sentence')&&Number.isInteger(n)&&n>=0&&n<q.pool.length&&next.selected.length<q.parts.length&&!next.selected.includes(n))next.selected.push(n);
    if(action==='w-remove'&&(kind==='build'||kind==='sentence')&&Number.isInteger(n)&&n>=0&&n<next.selected.length)next.selected.splice(n,1);
    if(action==='w-time'&&kind==='clock'&&[60,-60,5,-5].includes(n))next.time=(next.time+n+720)%720;
    if(action==='w-dial'&&kind==='clock'&&Number.isInteger(n)&&n>=0&&n<720&&n%5===0)next.time=n;
    if(action==='w-swap'&&(kind==='build'||kind==='sentence')&&Array.isArray(value)){
      const [a,b]=value;
      if([a,b].every(i=>Number.isInteger(i)&&i>=0&&i<next.selected.length))
        [next.selected[a],next.selected[b]]=[next.selected[b],next.selected[a]];
    }
    if(action==='w-round'&&kind==='share'&&next.counts.reduce((a,b)=>a+b,0)+q.children<=q.total)next.counts=next.counts.map(v=>v+1);
    if((action==='w-give'||action==='w-take')&&['share','shop'].includes(kind)&&Number.isInteger(n)&&n>=0&&n<next.counts.length){
      if(action==='w-take'&&next.counts[n]>0)next.counts[n]--;
      if(action==='w-give'&&next.counts[n]<(kind==='share'?q.total:9)&&(kind==='shop'||next.counts.reduce((a,b)=>a+b,0)<q.total))next.counts[n]++;
    }
    return next;
  }
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function clockSVG(time,level){
    const h=time/60,m=time%60;
    return `<svg class="teaching-clock" viewBox="0 0 260 260" role="img" aria-label="${Math.floor(h)||12}时${m}分"><circle cx="130" cy="130" r="121" fill="#fffdf4" stroke="#99542b" stroke-width="7"/><circle cx="130" cy="130" r="113" fill="#fffdf4" stroke="#ffc479" stroke-width="10"/><circle cx="130" cy="130" r="98" fill="#f9fffd" stroke="${level?'#ffedce':'#dff3f9'}" stroke-width="18"/><circle cx="130" cy="130" r="94" fill="#eaf8fb" stroke="#b5dce7" stroke-width="1"/><circle cx="130" cy="130" r="70" fill="#fffef7"/><circle cx="130" cy="130" r="62" stroke="#7eb9c6" stroke-width="1.8" stroke-dasharray="2 6" fill="none"/>${Array.from({length:60},(_,i)=>`<path d="M130 17v${i%5?4:9}" stroke="#65756b" stroke-width="${i%5?1:3}" transform="rotate(${i*6} 130 130)"/>`).join('')}${Array.from({length:12},(_,i)=>{const a=(i+1)*Math.PI/6;return `<text x="${130+91*Math.sin(a)}" y="${136-84*Math.cos(a)}" text-anchor="middle" font-size="18" font-weight="bold" fill="#226486">${i+1}</text>${level?`<text x="${130+104*Math.sin(a)}" y="${134-104*Math.cos(a)}" text-anchor="middle" font-size="10" font-weight="bold" fill="#ac4918">${String((i+1)*5%60).padStart(2,'0')}</text>`:''}`;}).join('')}<path data-clock-angle="${h*30}" style="transform-origin:130px 130px;transform:rotate(${h*30}deg)" d="M130 145V74" stroke="#206f97" stroke-width="9" stroke-linecap="round"/><path data-clock-angle="${m*6}" style="transform-origin:130px 130px;transform:rotate(${m*6}deg)" d="M130 149V49" stroke="#d96121" stroke-width="5" stroke-linecap="round"/><circle cx="130" cy="130" r="9" fill="#344c54"/><circle cx="130" cy="130" r="5" fill="#ffe4a5"/><circle cx="129" cy="128" r="1.8" fill="#fff"/></svg>`;
  }
  function render(kind,q,w,level,solved,shuffle,seed){
    const disabled=solved?'disabled':'';let html='';
    if(kind==='build'||kind==='sentence'){
      const slots=kind==='build'?(q.layout==='左右'?['左边','右边']:q.layout==='上下'?['上面','下面']:['外面','里面']):q.parts.map((_,i)=>`${i+1}`);
      html=`<div class="assembly-scene"><span aria-hidden="true">${q.picture}</span>${kind==='build'?`<strong>${solved?q.answer:q.showTarget?q.answer:'？'}</strong><small>${q.layout}结构</small>`:'<strong>把小信件装好</strong>'}</div><div class="assembly-target ${kind==='build'?'build-slots':''}" data-layout="${q.layout==='上下'||q.layout==='内外'?'vertical':'horizontal'}" aria-label="已放入的卡片">${q.parts.map((_,i)=>`<div class="assembly-slot"><small>${slots[i]}</small>${w.selected[i]!==undefined?`<button data-action="w-remove" data-value="${i}" ${disabled} aria-label="取回${esc(q.pool[w.selected[i]])}">${esc(q.pool[w.selected[i]])}</button>`:'<span class="slot-empty" aria-hidden="true">＋</span>'}</div>`).join('')}</div><p class="work-note">点卡片放入或取回，拖动已放好的卡片交换位置。</p><div class="word-pool" aria-label="可用的卡片">${shuffle(q.pool.map((_,i)=>i),seed).map(i=>`<button data-action="w-add" data-value="${i}" ${solved||w.selected.includes(i)||w.selected.length===q.parts.length?'disabled':''}>${esc(q.pool[i])}</button>`).join('')}</div>`;
    }else if(kind==='clock'){
      html=`<div class="clock-scene"><span class="clock-bear" aria-hidden="true">🐻 ${q.picture}</span>${clockSVG(w.time,level)}<output class="clock-readout" aria-live="polite">${Math.floor(w.time/60)||12}:${String(w.time%60).padStart(2,'0')}</output><p>${level?'点内圈调小时，点橙色外圈调分钟':'点钟面上的数字，直接拨到那个小时'}</p></div><div class="load-controls">${[60,-60,...(level?[5,-5]:[])].map(n=>`<button data-action="w-time" data-value="${n}" ${disabled}>${n>0?'＋':'−'} ${Math.abs(n)===60?'1 小时':'5 分钟'}</button>`).join('')}</div>`;
    }else if(kind==='share'){
      const left=q.total-w.counts.reduce((a,b)=>a+b,0),friends=['🐰','🐻','🐼','🦊'];
      html=`<div class="food-store"><strong>还剩 ${left} 份</strong><div aria-hidden="true">${q.food.repeat(left)||'全部分好了'}</div></div><div class="plates" style="--friends:${q.children}">${w.counts.map((n,i)=>`<section class="plate ${n?'has-food':''}"><button class="plate-give" data-action="w-give" data-value="${i}" ${solved||!left?'disabled':''} aria-label="给第${i+1}位朋友一份"><span class="friend" aria-hidden="true">${friends[i]}</span><span class="plate-food" aria-hidden="true">${q.food.repeat(n)||'空盘子'}</span><strong>第 ${i+1} 位 · ${n} 份</strong></button><button data-action="w-take" data-value="${i}" ${solved||!n?'disabled hidden':''} aria-label="从第${i+1}位朋友拿回一份">拿回一份</button></section>`).join('')}</div><button class="wide-action" data-action="w-round" ${solved||left<q.children?'disabled':''}>每人分一份</button>`;
    }else{
      html=`<div class="shop-customer"><span aria-hidden="true">🐻 🛍️</span><p>点商品装袋，点「取回」减少一份。</p></div><div class="shop-stock">${q.stock.map((item,i)=>`<section class="shop-item ${w.counts[i]?'in-bag':''}"><button class="buy-item" data-action="w-give" data-value="${i}" aria-label="添加${esc(item.label)}" ${solved||w.counts[i]>=9?'disabled':''}><span class="stock-picture" aria-hidden="true">${item.picture}</span><strong>${esc(item.label)}</strong><small lang="en">${item.word}</small></button><button class="return-item" data-action="w-take" data-value="${i}" aria-label="减少${esc(item.label)}" ${solved||!w.counts[i]?'disabled hidden':''}>− 取回</button></section>`).join('')}</div><div class="shopping-bag" aria-label="购物袋"><strong>🛍️ 我的购物袋</strong><p>${q.stock.filter((_,i)=>w.counts[i]).map(item=>`${item.picture} × ${w.counts[q.stock.indexOf(item)]}`).join('　')||'还没有商品'}</p></div>`;
    }
    return html+`<div class="work-actions" ${solved?'hidden':''}><button data-action="w-clear" ${disabled}>${kind==='share'?'全部收回':'清空重来'}</button><button class="primary" data-action="w-check" ${disabled}>${kind==='shop'?'交给顾客':kind==='sentence'?'寄出小信件':'检查一下'} ✓</button></div>`;
  }
  const api={fresh,restore,reduce,won,render,clockSVG};if(typeof module!=='undefined')module.exports=api;else root.AcademyActivities=api;
})(typeof window!=='undefined'?window:globalThis);
