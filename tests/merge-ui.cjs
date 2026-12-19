'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {setup}=require('./helpers/extra-browser.cjs');
const C=require('../assets/js/merge-core.js');

async function open(h,id) {
  await h.page.goto(h.base+'games/'+id+'/index.html');
  await h.page.waitForFunction(()=>document.getElementById('board').style.width);
}
const snapshot=p=>p.evaluate(()=>MergeGame.snapshot());
for(const id in C.games) {
  test(id+' supports real throws, menus, saves, undo, skills, keyboard, restart and touch cancellation',async()=>{
    const h=await setup(),p=h.page;
    try {
      await open(h,id);
      await p.waitForFunction(()=>!MergeGame.active());
      const original=await snapshot(p);
      const r=await p.locator('#board').boundingBox();
      const a=original.balls.find(b=>b.k===0);
      const x=r.x+a.x*r.width/C.width(original),y=r.y+a.y*r.height/C.height;
      await p.touchscreen.tap(x,y);
      await p.waitForFunction(()=>MergeGame.snapshot().turn===1);
      await p.locator('#game-more').tap();
      const held=await snapshot(p);
      await p.waitForTimeout(200);assert.deepEqual(await snapshot(p),held);
      await p.locator('#game-tools-close').tap();
      await p.waitForFunction(()=>!MergeGame.active(),null,{timeout:8000});
      const first=await snapshot(p);
      assert.equal(first.merges,1);assert.equal(first.score,10);
      await p.reload();
      await p.waitForFunction(()=>document.getElementById('board').style.width);
      assert.deepEqual(await snapshot(p),first);
      await p.locator('#undo').tap();
      assert.deepEqual(await snapshot(p),original);
      assert.equal(await p.locator('#record').textContent(),'10');
      assert(await p.locator('#undo').isDisabled());
      await p.locator('#skill').tap();
      const skill=await snapshot(p);
      assert.equal(C.space(skill)?skill.spin:C.sea(skill)?skill.flow:skill.pocket,
        C.space(skill)?3:C.sea(skill)?1:0);
      await p.evaluate(()=>document.getElementById('board').addEventListener('pointerdown',e=>window.pointer=e.pointerId,{once:true}));
      await p.mouse.move(x,y);await p.mouse.down();
      await p.mouse.move(x+20,y-30);
      await p.evaluate(()=>{
        const el=document.getElementById('board');
        el.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:window.pointer}));
      });
      await p.mouse.up();
      assert.equal((await snapshot(p)).turn,0);
      await p.locator('#board').focus();
      await p.keyboard.press('ArrowRight');await p.keyboard.press('Space');
      assert.equal((await snapshot(p)).turn,1);
      await p.locator('#pause').tap();
      assert(await p.locator('#notice').isVisible());
      await p.locator('#confirm').tap();
      await p.locator('#game-more').tap();await p.locator('#restart').tap();
      await p.locator('#confirm').tap();
      assert.equal((await snapshot(p)).turn,0);
    }finally{await h.close();}
  });
}
test('merge games fit mobile and tablet orientations, including tall phones and small landscape screens',async()=>{
  const h=await setup(),p=h.page;
  try {
    for(const id in C.games){
      await open(h,id);
      for(const [width,height] of [[320,568],[390,844],[667,375],[768,1024],[820,560],[1024,650],[1180,820]]){
        await p.setViewportSize({width,height});await p.waitForTimeout(120);
        assert.deepEqual(await p.evaluate(()=>{
          const items=document.querySelectorAll('header button,header a,main button,#board,#tip,#album');
          return [...items].filter(el=>{
            const b=el.getBoundingClientRect();
            return b.top< -1||b.bottom>innerHeight+1||b.left< -1||b.right>innerWidth+1
              ||(el.matches('button,a')&&b.height<43);
          }).map(el=>el.id||el.textContent);
        }),[],id+' '+width);
      }
    }
  }finally{await h.close();}
});

test('a full orbit restores its result and can rescue the last shot after reopening',async()=>{
  const h=await setup(),p=h.page,id='orbitmerge';
  try {
    await p.goto(h.base);
    const state=C.fresh(id,738);
    let undo;
    for(let n=0;n<16&&!state.over;n++){
      const before=structuredClone(state);
      if(C.fire(state,0))undo=before;
      for(let j=0;j<140;j++)C.tick(state,[]);
    }
    assert(state.over&&undo&&!undo.over);
    await p.evaluate(data=>localStorage.setItem('childgame.merge.orbitmerge.v1',JSON.stringify(data)),
      {state,undo,best:state.score,discovered:2});
    await open(h,id);
    assert(await p.locator('#notice').isVisible());
    await p.locator('#cancel').tap();
    assert.equal((await snapshot(p)).turn,undo.turn);
    assert.equal((await snapshot(p)).over,false);
    assert(await p.locator('#undo').isDisabled());
    // Leave first so the pagehide autosave cannot replace the corrupt fixture.
    await p.goto(h.base);
    await p.evaluate(()=>localStorage.setItem('childgame.merge.orbitmerge.v1','bad json'));
    await open(h,id);
    assert.equal((await snapshot(p)).turn,0);
  }finally{await h.close();}
});

test('all three merge games and the existing fruit game are easy to find, even without storage',async()=>{
  const h=await setup(),p=h.page;
  try {
    await p.addInitScript(()=>{
      Storage.prototype.setItem=Storage.prototype.getItem=()=>{throw Error('unavailable');};
    });
    await p.goto(h.base);
    await p.locator('[data-category="合成"]').tap();
    assert.deepEqual(await p.locator('.card').evaluateAll(els=>els.map(e=>e.dataset.game)),
      [...Object.keys(C.games),'watermelon']);
    await p.locator('.card[data-game="critterdrop"]').tap();
    await p.waitForURL('**/games/critterdrop/index.html');
    await p.waitForFunction(()=>document.getElementById('board')?.style.width);
    await p.locator('#board').tap();
    assert.equal((await snapshot(p)).turn,1);
    await p.locator('#undo').tap();
    assert.equal((await snapshot(p)).turn,0);
  }finally{await h.close();}
});
