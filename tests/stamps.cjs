'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const games=require('../games/manifest.json');
const {setup}=require('./helpers/extra-browser.cjs');
const {game,plan,perform}=require('./helpers/riddles.cjs');
const A=require('../assets/js/academy-core.js'),data=require('../assets/js/academy-data.js');
const C=require('../assets/js/cozy-core.js');

test('each game has a sticker, an illustrated challenge and an offline script',async()=>{
  for(const g of games){
    const html=fs.readFileSync(path.join(__dirname,'..',g.entry),'utf8');
    assert.equal(html.split('assets/js/trail.js').length,2,g.id);
    assert(html.indexOf('game-ux.js')<html.indexOf('trail.js'));
  }
  const h=await setup();
  try {
    const p=h.page;
    await p.goto(h.base);
    await p.locator('.card').first().waitFor();
    await p.locator('#album-open').tap();
    assert.equal(await p.locator('#album-grid a svg').count(),games.length);
    const goals=await p.evaluate(ids=>ids.map(id=>Stamps.info(id)),games.map(g=>g.id));
    assert(goals.every(g=>g.count===0&&g.goal>0&&g.tier===0&&g.label));
    await p.setViewportSize({width:375,height:667});
    assert(await p.locator('#album').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await p.locator('#album-grid [data-game=memory]').tap();
    await p.waitForURL('**/games/memory/index.html');
    await p.locator('#game-more').tap();
    assert.match(await p.locator('.stamp-panel').innerText(),/完成整轮挑战/);
  }finally{await h.close();}
});

test('real puzzle wins award distinct levels once, including muted play, reload and the last level',async()=>{
  const h=await setup();
  try {
    const p=h.page,G=game('firefly');
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.goto(h.base);
    await p.evaluate(()=>localStorage.setItem('childgame.sound','off'));
    for(const level of [0,0,G.levels-1]){
      await h.install(G.create(level,37));
      await p.locator('#resume').tap();
      for(const action of plan('firefly',level))await perform(h,action);
      if(level===0)await p.waitForFunction(()=>ExtraGame.snapshot().level===1,null,{timeout:1500});
      else assert.equal((await h.snap()).phase,'won');
      assert.equal(await p.evaluate(()=>Stamps.info('firefly').count),level?2:1);
      assert.equal(await p.evaluate(()=>GameUX.transitioning()),false);
      assert.match(await p.locator('#levels option').nth(level).textContent(),/★★★/);
    }
    await p.reload();
    assert.equal(await p.evaluate(()=>Stamps.info('firefly').count),2);
    await p.goto(h.base);
    await p.locator('.card').first().waitFor();
    assert.match(await p.locator('#album-open').textContent(),/★ 1 /);
    assert.equal(await p.locator('#album-grid a').first().getAttribute('data-game'),'firefly');
  }finally{await h.close();}
});

test('memory previews cancel cleanly and 2048 can undo a completed move',async()=>{
  const h=await setup();
  try {
    const p=h.page;
    await p.goto(h.base+'games/memory/index.html');
    const previous=await p.evaluate(()=>LearningApp.model);
    await p.locator('[data-action=peek]').tap();
    assert.equal(await p.locator('.memory-card.revealed:disabled').count(),6);
    await p.locator('#game-more').tap();
    await p.locator('#game-tools-close').tap();
    assert.deepEqual(await p.evaluate(()=>LearningApp.model),previous);
    assert.equal(await p.locator('.memory-card.covered:enabled').count(),6);
    await p.goto(h.base+'games/2048/index.html');
    const snapshot=()=>p.evaluate(()=>({cells:grid.map(row=>row.map(t=>t?.value||0)),score}));
    const initial=await snapshot();
    for(const key of ['ArrowLeft','ArrowRight']){
      await p.keyboard.press(key);
      if(await p.evaluate(()=>animating))break;
    }
    await p.waitForFunction(()=>!animating);
    assert.notDeepEqual(await snapshot(),initial);
    await p.locator('#undo').tap();
    assert.deepEqual(await snapshot(),initial);
    assert(await p.locator('#undo').isDisabled());
  } finally {await h.close();}
});

test('four days of distinct recipes, old saves and targeted row and cross blasts',()=>{
  const recipes=new Set();
  for(let day=0;day<C.days;day++){
    const s=C.fresh('icecream');s.day=day;
    for(let i=0;i<6;i++){
      const q=C.order(i,day);recipes.add(JSON.stringify(q));
      Object.assign(s,q);assert(C.serve(s));
      assert.deepEqual(C.restore('icecream',s),s);
    }
    assert(!C.serve(s));
  }
  assert.equal(recipes.size,24);
  const old=C.fresh('icecream');delete old.day;old.order=5;
  const restored=C.restore('icecream',old);
  assert.equal(restored.day,0);assert.equal(restored.order,5);
  const s=C.fresh('toyblast');s.board.fill(1);s.board.fill(2,0,5);
  assert.deepEqual(C.blastArea(s,2).sort((a,b)=>a-b),[0,1,2,3,4,5]);
  s.board.fill(2,6,9);
  const area=C.blastArea(s,1);
  assert(area.includes(31)&&!area.includes(32));
  assert.equal(C.blast(s,1),area.length);
});

test('academy repeat rounds revisit recent difficulties using a reproducible six-question seed',()=>{
  for(const config of Object.values(data))for(const level of [0,1]){
    const previous=A.fresh(level);previous.seed=37;
    previous.practice=A.questions(config,level,37).slice(0,2).map(q=>q.id);
    const next=A.nextSeed(config,A.restore(previous,config),99);
    const qs=A.questions(config,level,next).map(q=>q.id);
    assert(previous.practice.every(id=>qs.includes(id)));
    assert.equal(new Set(qs).size,6);
  }
});

test('all four shop days work by touch and restore completed orders after reload',async()=>{
  const h=await setup();
  try {
    const p=h.page;
    await p.goto(h.base+'games/icecream/index.html');
    const tap=(action,value)=>p.locator(`[data-action="${action}"]`+(value===undefined?'':`[data-value="${value}"]`)).tap();
    for(let day=0;day<4;day++){
      for(let i=0;i<6;i++){
        const q=C.order(i,day);
        await tap('cup',q.cup);
        for(const flavor of q.flavors)await tap('flavor',flavor);
        await tap('topping',q.topping);
        await tap('serve');
        assert.equal(await p.evaluate(()=>CozyGame.snapshot().order),i===5&&day<3?0:i+1);
      }
      await p.reload();
      const state=await p.evaluate(()=>CozyGame.snapshot());
      assert.equal(state.day,Math.min(3,day+1));
      assert.equal(state.served,6*(day+1));
      assert.equal(state.order,day===3?6:0);
      if(day===3)await tap('new-day');
    }
    assert.equal(await p.evaluate(()=>CozyGame.snapshot().day),0);
    assert.equal(await p.evaluate(()=>Stamps.info('icecream').tier),3);
  } finally {await h.close();}
});

test('golden fruit slows the snake for four active seconds and reset clears the effect',async()=>{
  const h=await setup();
  try {
    const p=h.page;
    await p.goto(h.base+'games/snake/index.html');
    const result=await p.evaluate(()=>{
      setDir(1,0);
      for(let n=0;n<5;n++){
        food={x:snake[0].x+.2,y:snake[0].y};
        update(16);
      }
      food={x:1,y:1};
      const x=snake[0].x;
      update(100);
      const delta=snake[0].x-x;
      paused=true;
      update(1000);
      const remaining=coolDown;
      paused=false;
      const normal=speed*.1;
      // Keep the head in bounds while the game clock advances.
      speed=1;
      for(let n=0;n<39;n++)update(100);
      const expired=coolDown;
      const points=score;
      coolDown=4000;
      reset();
      return {points,remaining,delta,normal,expired,reset:coolDown};
    });
    assert.equal(result.points,5);
    assert.equal(result.remaining,3900);
    assert(result.delta>0&&result.delta<result.normal);
    assert.equal(result.expired,0);
    assert.equal(result.reset,0);
  } finally {await h.close();}
});
