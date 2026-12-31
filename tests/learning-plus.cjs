'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../assets/js/learning-core.js');
const {setup}=require('./helpers/extra-browser.cjs');
const {uxControl}=require('./helpers/game-ux.cjs');

function route(map){
  const queue=[[]],seen=new Set();
  for(const code of queue){
    const result=C.runRobot(map,code);
    const key=JSON.stringify(result.path.at(-1));
    if(seen.has(key))continue;
    if(result.ok)return code;
    seen.add(key);
    for(const cmd of ['forward','left','right'])queue.push([...code,cmd]);
  }
  throw Error('unreachable key or goal');
}
function supports(map){
  for(let mask=1;mask<2**map.foundations.length;mask++){
    const supports=Array(map.n+1).fill(false);
    map.foundations.forEach((p,i)=>{supports[p]=Boolean(mask&(1<<i));});
    if(supports.filter(Boolean).length>map.pillarBudget)continue;
    if(C.bridgeCheck(map,Array(map.n).fill(true),supports).ok)return supports;
  }
  throw Error('impossible bridge span');
}

test('new gardens, key routes, bridge budgets, shopping lists and card sets are solvable',()=>{
  for(let level=3;level<6;level++){
    const map=C.robot(level),code=route(map);
    assert(code.length<=24);assert(C.runRobot(map,code).ok);
    assert(supports(C.bridge(level)).some(Boolean));
    for(let seed=0;seed<512;seed++){
      const board=C.pipes(level,seed);
      assert(C.watered({...board,cells:board.solution}));
      board.solution.forEach((target,i)=>{
        if(!target)return;
        let cell=board.cells[i];for(let j=0;j<4&&cell!==target;j++)cell=C.rotate(cell);
        assert.equal(cell,target);
      });
      const price=C.shopping(level,seed).reduce((t,x)=>t+C.foods.find(f=>f.id===x.id).price*x.quantity,0);
      assert(price>0&&price<=30);
      const cards=C.memory(level,seed);
      for(const a of cards)assert.equal(cards.filter(b=>a.pair===b.pair).length,2);
      if(level===5)for(const a of cards)assert.equal(cards.filter(b=>+a.id+ +b.id===10).length,cards.filter(b=>a.id===b.id).length);
    }
  }
});

test('the six-level chooser, all 21 new stages, progress and replay work in a browser',{timeout:100000},async()=>{
  const h=await setup(),p=h.page;
  try{
    await p.emulateMedia({reducedMotion:'reduce'});
    for(const id of ['pipes','bridge','market','robot','tangram','memory','rhythm']){
      await p.goto(h.base+'games/'+id+'/index.html');
      await (await uxControl(p,'[data-level="3"]')).tap();
      for(let l=3;l<=5;l++){
        assert.equal(await p.evaluate(()=>LearningApp.level),l);
        if(id==='bridge'||id==='robot'){
          const map=await p.evaluate(()=>LearningApp.model.map);
          if(id==='robot'){
            await p.evaluate(code=>{for(const cmd of code)LearningApp.dispatch('command',cmd);LearningApp.dispatch('run');},route(map));
          }else{
            await p.evaluate(list=>{
              LearningApp.dispatch('span',{from:0,to:LearningApp.model.map.n-1});
              list.forEach((on,i)=>{if(on)LearningApp.dispatch('support',i);});
              LearningApp.dispatch('test');
            },supports(map));
          }
        }else{
          await p.evaluate(id=>{
            const {model:m,dispatch,level}=LearningApp,C=LearningCore;
            if(id==='pipes')m.solution.forEach((target,i)=>{
              if(target)for(let turns=0;turns<3&&m.cells[i]!==target;turns++)dispatch('rotate',i);
            });
            if(id==='memory')for(const pair of new Set(m.cards.map(c=>c.pair)))m.cards.forEach((c,i)=>{if(c.pair===pair)dispatch('flip',i);});
            if(id==='rhythm')m.sequence.forEach(n=>dispatch('hit',n));
            if(id==='tangram')C.tangrams[level].slots.forEach(([, ,angle],i)=>{
              dispatch('select',i);
              for(let n=0;n<angle/45;n++)dispatch('rotate');
              dispatch('place',i);
            });
            if(id==='market'){
              let sum=0;
              for(const {id,quantity} of m.list){
                for(let i=0;i<quantity;i++)dispatch('add',id);
                sum+=C.foods.find(f=>f.id===id).price*quantity;
              }
              dispatch('checkout');
              if(level===4){for(const n of [5,2,1])while(sum>=n){dispatch('coin',n);sum-=n;}dispatch('pay');}
              if(level===5)dispatch('change',30-sum);
            }
          },id);
        }
        if(l!==5){
          await p.waitForFunction(n=>LearningApp.level===n,l+1,{timeout:1500});
          assert(await p.locator('#success').isHidden(),id+' '+l);
          assert.equal(await p.locator('.ux-next').count(),0);
        }else{
          assert(await p.locator('#success').isVisible(),id+' final');
          if(id==='robot'||id==='bridge'){
            await p.locator('[data-action="'+(id==='robot'?'run':'test')+'"]').tap();
            await p.waitForFunction(()=>!LearningApp.busy);
            assert(await p.locator('#success').isVisible(),'replay stays on final stage');
          }
          await p.reload();assert.equal(await p.evaluate(()=>LearningApp.level),5);
          assert(await p.locator('#success').isVisible());
          assert(!await p.evaluate(()=>GameUX.transitioning()));
          await p.locator('#undo').tap();assert(await p.locator('#success').isHidden());
        }
      }
    }
  }finally{await h.close();}
});



test('miniature controls use the same hit coordinates with and without WebGL',{timeout:60000},async()=>{
  for(const fallback of [false,true]){
    const h=await setup(),p=h.page;
    try{
      await p.setViewportSize({width:390,height:844});
      if(fallback)await p.addInitScript(()=>{
        const original=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(type,...args){
          return type==='webgl2'?null:original.call(this,type,...args);
        };
      });
      const gpu=await p.evaluate(()=>Boolean(document.createElement('canvas').getContext('webgl2')));
      for(const id of ['robot','bridge','aquarium','icecream']){
        await p.goto(h.base+'games/'+id+'/index.html');
        const modeled=gpu&&!fallback;
        if(modeled)await p.locator('.modeled .miniature').waitFor({timeout:5000});
        else assert.equal(await p.locator('.modeled').count(),0);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        if(id==='robot'){
          const land=await p.locator('.bunny-land').boundingBox();
          const tap=async row=>{
            if(modeled)await p.touchscreen.tap(land.x+land.width/2,land.y+land.height*(row===0 ? .227 : .513));
            else await p.locator('[data-position="'+(row*5+2)+'"]').tap();
          };
          await tap(0);await tap(2);
          assert(await p.evaluate(()=>LearningCore.runRobot(LearningApp.model.map,LearningApp.model.code).ok));
        }else if(id==='bridge'){
          const board=await p.locator('.bridge-land').boundingBox();
          const x=board.x+board.width*.23,y=board.y+board.height*.45;
          await p.mouse.move(x,y);await p.mouse.down();
          await p.mouse.move(board.x+board.width*.77,y,{steps:5});await p.mouse.up();
          assert.deepEqual(await p.evaluate(()=>LearningApp.model.deck),[true,true,true,true]);
          await p.touchscreen.tap(board.x+board.width*.5,board.y+board.height*.68);
          assert(await p.evaluate(()=>LearningApp.model.supports[2]));
        }else if(id==='icecream'){
          await p.locator('[data-action=flavor]').first().tap();
          const design=await p.evaluate(()=>CozyGame.snapshot()),area=await p.locator('.ice-scene').boundingBox();
          await p.mouse.move(area.x+60,area.y+90);await p.mouse.down();await p.mouse.move(area.x+160,area.y+90);await p.mouse.up();
          assert.deepEqual(await p.evaluate(()=>CozyGame.snapshot()),design);
        }else{
          await p.locator('[data-action=ornament][data-value="2"]').tap();
          await p.locator('[data-action=tank-cell][data-value="10"]').tap();
          assert.equal(await p.evaluate(()=>CozyGame.snapshot().decor[10]),2);
        }
      }
    }finally{await h.close();}
  }
});

test('lesson shortcuts keep correct words and solve all eight recipe, sharing and scoop rounds',()=>{
  const V=global.Voyage=require('../assets/chapters/engine');
  require('../assets/chapters/art');
  require('../assets/chapters/lessons');
  const tap=(s,x,y)=>V.input(s,'tap',x,y);
  for(let l=1;l<=8;l++){
    const share=V.fresh('fairshare',l),mix=V.fresh('colormix',l),ice=V.fresh('icecream',l);
    for(let j=0;j<3;j++){
      for(let k=0;k<share.share;k++)tap(share,360,528);
      assert.equal(share.left,share.all%share.n);
      V.input(share,'key','A');
      tap(mix,135,542);tap(mix,177,494);assert.equal(mix.have[0],0);
      mix.ask.forEach((n,i)=>{for(let k=0;k<n;k++)tap(mix,135+i*150,542);});
      tap(mix,512,299);
      for(const i of ice.order)tap(ice,120+i*120,560);
    }
    for(const s of [share,mix,ice])assert.equal(s.phase,'won',s.id+' '+l);
    const letter=V.fresh('sentencepost',l);
    const order=letter.answer.map(word=>letter.opts.indexOf(word));
    [order[1],order[2]]=[order[2],order[1]];
    for(const i of order)tap(letter,160+i%3*200,458+Math.floor(i/3)*105);
    assert.deepEqual(letter.used,[order[0]]);
    const shop=V.fresh('englishshop',l);
    tap(shop,174,334);tap(shop,227,305);
    assert.equal(shop.bag[0],0);
  }
});

test('portrait orders keep every ingredient and handoff reachable with a full album',{timeout:30000},async()=>{
  const h=await setup(),p=h.page;
  try{
    await p.goto(h.base+'games/icecream/index.html');
    await p.evaluate(()=>{
      const state=CozyCore.fresh('icecream');
      Object.assign(state,CozyCore.order(5),{order:5,album:Array(6).fill(CozyCore.order(5))});
      localStorage.setItem('childgame.cozy.icecream.v1',JSON.stringify(state));
    });
    await p.reload();
    for(const [width,height] of [[320,568],[360,640],[375,667],[390,844],[428,926],[820,1180],[1180,820]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
      const result=await p.evaluate(()=>{
        const buttons=[...document.querySelectorAll('[data-action=cup],[data-action=flavor],[data-action=topping],[data-action=serve]')];
        return {
          count:buttons.length,
          outside:buttons.filter(b=>{
            const r=b.getBoundingClientRect();
            return r.x<0||r.right>innerWidth+1||r.y<0||r.bottom>innerHeight+1;
          }).map(b=>b.outerHTML),
          overflow:document.documentElement.scrollWidth>innerWidth
        };
      });
      assert.equal(result.count,14);
      assert(!result.overflow);
      assert.deepEqual(result.outside,[],width+'x'+height+': '+result.outside.join(' '));
    }
  }finally{await h.close();}
});
