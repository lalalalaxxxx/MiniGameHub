'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../assets/js/merge-core.js');
function run(s,n,events=[]) {
  for(let j=0;j<n&&!C.sleeping(s);j++)C.tick(s,events);
  return events;
}
const clone=s=>JSON.parse(JSON.stringify(s));
for(const id in C.games){
  test(id+' reaches the ninth friend with legal launches, chains and resumable simulation',()=>{
    const s=C.fresh(id,id==='orbitmerge'?7:1),events=[];
    for(let n=0;n<300&&!s.over;n++){
      const target=s.balls.find(b=>b.k===s.next);
      const a=target?C.aim(s,target.x,target.y):C.space(s)?n*2.4:30+n*137%360;
      if(!C.fire(s,a))continue;
      assert(!C.fire(s,a),'cooldown prevents accidental duplicates');
      run(s,30,events);
      const restored=clone(s);
      assert(C.valid(restored,id));
      run(s,120,events);run(restored,120);
      // JSON saves normalize signed zero.
      assert.deepEqual(clone(restored),clone(s));
      if(events.some(e=>e.k===8))break;
    }
    assert(events.some(e=>e.k===8));
    assert(events.some(e=>e.combo>=2&&e.points>5*2**e.k));
    assert.equal(events.length,s.merges);
    assert.equal(s.score,events.reduce((n,e)=>n+e.points,0));
    assert(!s.over);
  });
  test(id+' never double merges, retires the largest pair, rejects broken records and waits on overflow',()=>{
    const s=C.fresh(id,1),b=s.balls[0];
    assert(!C.valid({...s,balls:[{...b,k:9}]},id));
    assert(!C.valid({...s,score:NaN},id));
    assert(!C.valid({...s,flow:2},id));
    assert(!C.valid({...s,balls:[{...b,x:Infinity}]},id));
    s.balls=[0,1,2].map(i=>({...b,k:0,x:110+i,y:200}));
    assert.equal(run(s,1).length,1);
    assert.equal(s.balls.length,2);
    s.balls=[{...b,x:120,y:205,k:8},{...b,x:121,y:205,k:8}];
    assert.equal(run(s,1)[0].k,9);
    assert.equal(s.balls.length,0);
    const pile=C.fresh(id,3);
    // A column just over the line, with alternating sizes and no lateral push.
    let distance=C.space(pile)?C.core:15;
    pile.balls=(C.space(pile)?[7,6]:[7,6,7,6]).map(k=>{
      const r=C.radius(pile,k),center=distance+r;
      distance+=2*r;
      return {...b,k,x:C.space(pile)?250+center:210,
        y:C.space(pile)?270:C.sea(pile)?center:540-center};
    });
    run(pile,150);
    assert(pile.danger>1&&!pile.over);
    run(pile,100);
    assert(pile.over);
    const end=clone(pile);
    assert(!C.fire(pile,210));assert(!C.skill(pile));
    C.tick(pile,[]);assert.deepEqual(clone(pile),end);
  });
}
test('pocket holds once per throw, currents bank off walls and spin needs three launches',()=>{
  const island=C.fresh('critterdrop',11);
  assert(C.skill(island));assert(!C.skill(island));
  assert.equal(island.pocket,0);assert.equal(island.next,1);
  assert(C.fire(island,62));assert(C.skill(island));assert.equal(island.next,0);
  const bay=C.fresh('bubblebay',12);
  C.skill(bay);
  const route=C.guide(bay,370);
  assert(route.some(([x])=>x>389)&&route.at(-1)[0]<280);
  assert(C.fire(bay,370));run(bay,35);
  assert(bay.balls.at(-1).vx<0&&bay.balls.at(-1).vy<0);
  C.skill(bay);assert.equal(bay.flow,-1);C.skill(bay);assert.equal(bay.flow,0);
  const orbit=C.fresh('orbitmerge',13);
  assert(C.skill(orbit));assert(orbit.balls[0].vy>0);
  for(let i=0;i<3;i++){assert(!C.skill(orbit));assert(C.fire(orbit,i*2));run(orbit,42);}
  assert(C.skill(orbit));
});
