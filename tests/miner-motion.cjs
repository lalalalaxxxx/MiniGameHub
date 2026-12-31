'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../assets/js/casual-core.js');
const V=global.Voyage=require('../assets/chapters/engine.js');
require('../assets/chapters/art.js');
require('../assets/chapters/field.js');

test('the pendulum resumes from the release angle, including quick retrieval and saved games',()=>{
  for (let level=0;level<20;level++) {
    let s=C.fresh('goldminer',level,37);
    for(let j=0;j<45+level;j++)C.tick(s,1/120);
    const a=s.hook.angle;
    C.act(s,'fire');
    for(let i=0;i<900 && s.hook.mode!=='swing';i++){
      if(s.hook.mode==='back' && level%2 && !s.hook.fast)C.act(s,'power');
      if(i===30)s=C.restore('goldminer',JSON.parse(JSON.stringify(s)));
      C.tick(s,1/120);
    }
    assert.equal(s.hook.mode,'swing');
    assert.equal(s.hook.angle,a);
    C.tick(s,1/120);
    assert.ok(Math.abs(s.hook.angle-a)<.014,'level '+level+' return continuity');
  }
});

test('chapter grab and return preserve the launch direction on all eight maps',()=>{
  for(let l=1;l<=8;l++){
    const s=V.fresh('goldminer',l);
    V.tick(s,.44);
    V.input(s,'key','A');
    const a=s.angle;
    for(let i=0;i<720 && s.mode!==0;i++)V.tick(s,1/90);
    assert.equal(s.mode,0);
    V.tick(s,1/90);
    assert.ok(Math.abs(s.angle-a)<.026);
  }
});

test('miner parts are reused while the glove, gear and face move, with a stable reduced-motion pose',async()=>{
  const h=await require('./helpers/extra-browser.cjs').setup();
  try{
    await h.page.goto(h.base+'games/goldminer/index.html');
    const result=await h.page.evaluate(()=>{
      const board=document.createElement('canvas');
      board.width=240;board.height=202;
      const g=board.getContext('2d'), s=CasualCore.fresh('goldminer',1,24);
      const frames=new Set(),counts=[];
      for(let i=0;i<70;i++){
        s.hook.length=60+i*5;
        s.t=i/60;
        g.setTransform(1,0,0,1,-179,-50);
        g.clearRect(179,50,240,202);
        MinerRig.draw(g,s,false,false);
        if(!(i%7))frames.add(board.toDataURL());
        counts.push(Arcade3D.cacheSize());
      }
      const still=new Set();
      for(const t of [0,.9,3.6]){
        s.t=t;
        g.clearRect(179,50,240,202);
        MinerRig.draw(g,s,false,true);
        still.add(board.toDataURL());
      }
      return [frames.size,Math.max(...counts)-Math.min(...counts),still.size];
    });
    assert.deepEqual(result,[10,0,1]);
  }finally{await h.close();}
});
