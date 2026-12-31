'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {setup}=require('./helpers/extra-browser.cjs');
const fruit=require('../games/fruitcut/engine.js');
const V=global.Voyage=require('../assets/chapters/engine.js');
require('../assets/chapters/art.js');
require('../assets/chapters/arcade.js');

test('One three-fruit swipe awards exactly one safe five-fruit launch',()=>{
  const s=fruit.create('challenge');
  s.elapsed=26;s.status='playing';
  s.fruits=[1,2,3].map(i=>({id:i,x:100*i,y:221,r:27,entered:true,kind:'peach'}));
  const hits=fruit.slash(s,{x:5,y:221},{x:386,y:221},{});
  assert.equal(hits.length,3);
  assert.equal(s.score,40);
  assert.equal(s.fan,true);
  fruit.launch(s,()=>.02);
  assert.equal(s.fruits.length,5);
  assert(s.fruits.every(f=>f.fan&&f.kind!=='bomb'));
  assert(s.fruits.some(f=>f.kind==='plum'));
  s.fruits=[];
  fruit.launch(s,()=>.02);
  assert.equal(s.fruits.length,2);
  assert(s.fruits.some(f=>f.kind==='bomb'));
});

test('Chapter touch paths: candy and shell drags, skipped bird samples, preview exchange and wall guard',()=>{
  for(const id of ['petlink','candyland']){
    const s=V.fresh(id),g=V.grid(s.w,s.h,Math.floor(592/Math.max(s.w,s.h)));
    const [y,x,b,a]=V.rules[id].hint(s).match(/\d+/g).map(Number);
    const offset=id==='petlink'?0:1;
    const p=g.at((y-offset)*s.w+x-offset),q=g.at((b-offset)*s.w+a-offset);
    V.input(s,'tap',...p);
    V.input(s,'up',...q,...p);
    assert(s.wait>0,id+' resolves the same move as its two-tap hint');
  }
  const bird=V.fresh('birdblast'),g=V.grid(bird.w,bird.h,Math.floor(592/bird.w));
  bird.board.fill(0,0,4);
  V.input(bird,'tap',...g.at(0));V.input(bird,'move',...g.at(3));
  assert.deepEqual(bird.path,[0,1,2,3]);
  V.input(bird,'cancel');assert.deepEqual(bird.path,[]);
  const ice=V.fresh('tetris'),next=ice.next;
  assert(V.input(ice,'up',600,193,600,193));
  assert.equal(ice.kind,next);
  assert.equal(V.input(ice,'up',600,193,600,193),false);
  const snake=V.fresh('snake');
  snake.guard=snake.go=true;snake.body=[14,13,12];snake.face=0;
  V.tick(snake,.4);
  assert.equal(snake.phase,'play');assert.equal(snake.go,false);
  assert.equal(snake.guard,false);
  V.input(snake,'key','D');V.tick(snake,.31);assert.equal(snake.body[0],29);
});

test('2048 preserves the board and undo across reload, and rejects malformed runs',async()=>{
  const h=await setup(),p=h.page;
  try{
    await p.goto(h.base+'games/2048/index.html');
    const before=await p.evaluate(()=>{
      const cells=[[2,2,0,0],[0,4,0,0],[0,0,0,0],[0,0,0,0]];
      localStorage.setItem(RUN_KEY,JSON.stringify({cells,score:12,celebrated:false}));
      return cells;
    });
    await p.reload();
    await p.keyboard.press('ArrowLeft');
    await p.waitForFunction(()=>!animating&&score===16);
    const after=await p.evaluate(()=>grid.map(row=>row.map(t=>t?.value||0)));
    await p.reload();
    assert.deepEqual(await p.evaluate(()=>grid.map(row=>row.map(t=>t?.value||0))),after);
    await p.locator('#undo').click();
    assert.deepEqual(await p.evaluate(()=>grid.map(row=>row.map(t=>t?.value||0))),before);
    assert.equal(await p.evaluate(()=>score),12);
    await p.evaluate(()=>localStorage.setItem(RUN_KEY,'{"cells":[-1],"score":-77}'));
    await p.reload();
    assert.deepEqual(await p.evaluate(()=>[score,grid.flat().filter(Boolean).length]),[0,2]);
  }finally{await h.close();}
});

test('Classic arcade bonuses reset on restart and exchanged pieces cannot be swapped twice',async()=>{
  const h=await setup(),p=h.page;
  try{
    const load=id=>p.goto(h.base+'games/'+id+'/index.html');
    await load('snake');
    assert.deepEqual(await p.evaluate(()=>{
      reset();running=true;score=4;food={...snake[0]};update(1);
      const gained=shield;
      snake[0].x=COLS-HEAD_RADIUS;update(50);
      return [gained,shield,over,dir.x];
    }),[true,false,false,0]);
    await load('tetris');
    assert.deepEqual(await p.evaluate(()=>{
      newGame();
      const current=active.type,preview=nextType;
      nextCanvas.click();const swapped=active.type===preview&&nextType===current&&exchanged;
      exchange();const same=active.type===preview&&nextType===current;
      hardDrop();
      return [swapped,same,exchanged];
    }),[true,true,false]);
    await load('shooter');
    assert.deepEqual(await p.evaluate(()=>{
      resetGame();lives=2;elapsed=15;
      update(0);
      const boss=enemies.find(a=>a.guardian);
      boss.hp=1;boss.y=220;
      bullets.push({x:400,y:220,rotation:0,speed:0});
      update(0);update(0);
      const earned=[lives,score,power,wave];
      resetGame();
      return [...earned,power,wave,guardianSent];
    }),[3,100,6,1,0,0,false]);
  }finally{await h.close();}
});
