'use strict';
(()=>{
  const C=LearningCore;
  function sprout(bloom){
    const petals=Array.from({length:6},(_,i)=>`<ellipse cx="20" cy="8" rx="4.2" ry="6" transform="rotate(${i*60} 20 14)"/>`).join('');
    return `<svg viewBox="0 0 40 44"><path d="M20 37V15M20 32Q6 35 5 23Q17 23 20 32M20 29Q21 19 35 20Q33 32 20 29" fill="#61ba67" stroke="#41884d" stroke-width="2" stroke-linejoin="round"/>
      ${bloom?`<g fill="#fa7187">${petals}</g><circle cx="20" cy="14" r="6" fill="#ffd359"/>`:'<path d="M20 19Q8 8 23 5Q29 13 20 19" fill="#9acf49"/>'}
      <ellipse cx="20" cy="38" rx="11" ry="3.5" fill="#b47a4a"/></svg>`;
  }
  Learning.boot({id:'memory',intro:'每次翻两张卡，找出一对好朋友。慢慢记住它们的位置。',help:'入门：找相同图片。练习：把动物和它的食物配成一对。挑战：把数字和对应数量的圆点配对。\n每次只能翻两张，没配上会自动盖回去。没有倒计时，可以反复尝试。',create:(l,s)=>({cards:C.memory(l,s),open:[],matched:[],tries:0,message:''}),reduce(m,a){const i=Number(a.value);if(a.type==='flip'&&Number.isInteger(i)&&i>=0&&i<m.cards.length&&!m.open.includes(i)&&!m.matched.includes(i)&&m.open.length<2){m.open.push(i);if(m.open.length===2){m.tries++;const [a,b]=m.open;if(m.cards[a].pair===m.cards[b].pair||m.cards.length===16&&Number(m.cards[a].id)+Number(m.cards[b].id)===10){m.matched.push(a,b);m.open=[];m.message=m.cards[a].name?m.cards[a].name+'，它们是一对！':'配成一对啦！';}else m.message='先记住这两张的位置，马上会盖回去。';}}if(a.type==='conceal'&&m.open.length===2){m.open=[];m.message='再翻两张试试看。';}},won:m=>m.matched.length===m.cards.length,render(m,l,app){return `<section class="stage"><h2>${['找到一样的图片','动物和食物做朋友','数字和数量对对碰','森林图卡大集合','算式和答案做朋友','两张数字凑成十'][l]}</h2><div class="memory-grid ${l>=3?'large-grid':''}">${m.cards.map((card,i)=>{const shown=app.transient.peek||m.open.includes(i)||m.matched.includes(i);const face=l>=4?`<strong class="number-pair">${card.id}</strong>`:l===2?(card.side===0?`<strong>${card.id}</strong>`:`<span class="dots" aria-label="${card.id}个圆点">${Array(card.id).fill('<span>●</span>').join('')}</span>`):Learning.icon(card.id);return `<button class="memory-card ${shown?'revealed':'covered'} ${m.matched.includes(i)?'matched':''}" data-action="flip" data-value="${i}" aria-label="第${i+1}张卡${shown?l===2?'，'+card.id:card.name?'，'+card.name:'，'+BookArt.catalog[card.id]?.name:'，未翻开'}" ${app.transient.peek||m.matched.includes(i)?'disabled':''}><span class="memory-face">${shown?face:'<span class="petal">✿</span>'}</span></button>`;}).join('')}</div></section><aside class="side"><h2>记忆小花园</h2><p>已配好 <strong class="counter">${m.matched.length/2} / ${m.cards.length/2}</strong> 对</p><div class="pair-bed" aria-hidden="true">${Array.from({length:m.cards.length/2},(_,i)=>sprout(i<m.matched.length/2)).join('')}</div><p>已尝试 ${m.tries} 次 · 不限次数</p>${l>=4?`<p class="note">${l===4?'想一想，每个数再加一是多少？':'记住位置，翻开两个数，加在一起正好是十。'}</p>`:l===1?'<p class="note">小兔—胡萝卜<br>小猫—鱼<br>小猴—香蕉<br>熊猫—竹子</p>':'<p class="note">可以从一角开始，按顺序记住卡片的位置。</p>'}${!m.matched.length&&!m.tries&&!m.open.length?'<button data-action="peek" '+(app.transient.peek?'disabled':'')+'>看一眼全部卡片</button>':''}</aside>`;},
  action(app,type,value){
    if(type!=='peek'){
      if(type==='flip'&&app.model.open.length===2&&!app.model.open.includes(Number(value)))app.dispatch('conceal');
      const count=app.model.matched.length;
      app.dispatch(type,value);
      if(app.model.matched.length>count){
        const flower=document.querySelectorAll('.pair-bed svg')[count/2];
        GameFeedback.animate(flower,[{scale:'.8 .46'},{scale:'1.08 1.18'},{scale:'1'}],{duration:335});
      }
      return;
    }
    app.transient.peek=true;
    app.busy=true;
    app.effect('rotate');
    app.render();
    app.say('先记一记，三秒后卡片会翻回去。');
    app.later(()=>{app.cancel();app.render();},3000);
  },
  afterRender(app){if(app.model.open.length===2)app.later(()=>app.dispatch('conceal'),850);}});})();
