'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {setup}=require('./helpers/extra-browser.cjs');
const game=id=>require('../assets/js/extras/'+id+'.js');
const tap=(G,state,p)=>G.act(state,'pointerup',{...p,start:p,path:[p]});

test('one-touch alternatives preserve collision rules and saved state',()=>{
  const box=game('boxtrail'),floor=box.create(0),target=box.center(floor,12);
  const before=floor.boxes.slice();
  assert.ok(box.act(floor,'pointerup',{...target,start:target,navigate:true}).ok);
  assert.deepEqual(floor.boxes,before);assert.equal(floor.p,12);
  assert.equal(floor.route.length,4);assert.ok(box.validate(floor));
  const parking=game('trafficpark'),cars=parking.create(0);
  assert.ok(tap(parking,cars,{x:680,y:395}).ok);
  assert.equal(cars.phase,'won');assert.ok(parking.validate(cars));
  const blocked=parking.create(9);
  assert.equal(tap(parking,blocked,{x:680,y:395}).ok,false);
  assert.equal(blocked.moves,0);
  const pipe=game('waterworks'),water=pipe.create(2),valve={x:48+13*(water.source+.5),y:184};
  assert.ok(tap(pipe,water,valve).ok);assert.equal(water.open,true);
  assert.ok(tap(pipe,water,valve).ok);assert.equal(water.open,false);
  const army=game('tankguard'),tank=army.create(4);
  assert.ok(tap(army,tank,{x:tank.player.x-120,y:tank.player.y}).ok);
  assert.equal(tank.bullets[0].dir,3);assert.ok(army.validate(tank));
  const twins=game('fireice'),heroes=twins.create(0);
  assert.ok(tap(twins,heroes,{x:451,y:511}).ok);
  assert.ok(heroes.chars[0].vy<0);assert.equal(heroes.keys.jump,false);
  const marble=game('zumapath'),chain=marble.create(0);
  const next=chain.next;
  assert.ok(tap(marble,chain,{x:350,y:678}).ok);
  assert.equal(chain.current,next);assert.equal(chain.shot,null);
});

test('level chooser resumes partial boards and undo history, even after reload',{timeout:40000},async t=>{
  const h=await setup();t.after(()=>h.close());const {page}=h;
  const G=game('boxtrail'),s=G.create(0);
  await h.install(s);await page.locator('#resume').tap();
  await h.tap(G.center(s,12));const walked=await h.snap();
  assert.equal(walked.p,12);
  async function select(level){
    if(!await page.evaluate(()=>ExtraGame.paused()))await page.locator('#pause').tap();
    await page.locator('#pause').tap();
    await page.locator('.choose-grid button').nth(level).tap();
    assert.equal((await h.snap()).level,level);
    assert.equal(await page.evaluate(()=>ExtraGame.paused()),false);
  }
  await select(24);await page.reload();await select(0);
  assert.deepEqual((await h.snap()).route,walked.route);
  await page.locator('#undo').tap();assert.equal((await h.snap()).p,s.p);
  const racer=game('buildracer');await h.install(racer.create(9));
  await page.locator('#resume').tap();await h.tap({x:500,y:580});
  assert.deepEqual((await h.snap()).parts,racer.blueprint(true));
  await page.locator('[data-action=start]').tap();
  await page.waitForFunction(()=>ExtraGame.snapshot().car.x>103);
  assert.ok(racer.validate(await h.snap()));
});

test('3D projection has perspective foreshortening and depth sorting regardless of draw order',{timeout:20000},async t=>{
  const h=await setup();t.after(()=>h.close());
  await h.install(game('buildracer').create(0));
  const report=await h.page.evaluate(()=>{
    const G=ExtraGames.buildracer,s=G.create(0);
    s.parts=G.blueprint(false);G.act(s,'start');
    const near=G.project(s,s.car.x,s.car.y),far=G.project(s,s.car.x+330,s.car.y);
    const model=new Extra3D.Studio(90,90,1);
    const paint=arr=>{
      model.clear();
      for(const z of arr)model.box(0,0,z,48,42,12,z>0?'#ff2419':'#1883ff',3);
      return Array.from(model.finish().getContext('2d').getImageData(45,45,1,1).data);
    };
    return {near,far,front:paint([10,-10]),back:paint([-10,10])};
  });
  assert.ok(report.near.k>report.far.k&&report.near.y>report.far.y);
  assert.deepEqual(report.front,report.back);
  assert.ok(report.front[0]>report.front[2]);
});

test('field chapters use local models and support direct taps without breaking the classic saves',
  { timeout: 80000 }, async t => {
    const h = await setup();
    t.after(() => h.close());
    const { page } = h;
    for (const id of ['waterworks', 'brickball', 'bubblepop', 'buildracer']) {
      await page.goto(h.base + 'assets/chapters/play.html?id=' + id);
      await page.waitForFunction(id => window.ChapterGame && window.Extra3D &&
        (id !== 'buildracer' || window.ExtraGames?.buildracer?.project), id);
      await page.locator('.actions .primary').tap();
      const area = await page.locator('#scene').boundingBox();
      const touch = (x, y) => page.touchscreen.tap(
        area.x + area.width * x / 720, area.y + area.height * y / 720);
      const state = () => page.evaluate(() => ChapterGame.snapshot());
      const before = await state();
      if (id === 'waterworks') {
        await touch(36 + .9 * (48 + 13 * (before.a.source + .5)), .9 * 184);
        assert.ok((await state()).a.open);
      } else if (id === 'brickball') {
        await touch(245, 480);
        assert.ok((await state()).ball);
      } else if (id === 'bubblepop') {
        await touch(544, 660);
        const now = await state();
        assert.equal(now.ball, before.next);
        assert.equal(now.next, before.ball);
        assert.equal(now.left, before.left);
      } else {
        await touch(490, 535);
        await page.locator('[data-key=start]').tap();
        await page.waitForFunction(() => ChapterGame.snapshot().a.car?.x > 110);
      }
      await page.locator('#pause').tap();
      const frozen = await state();
      await page.reload();
      await page.waitForFunction(() => window.ChapterGame);
      assert.deepEqual(await state(), frozen);
      assert.equal(await page.evaluate(id =>
        localStorage.getItem('childgame.extra.' + id + '.v1'), id), null);
    }
  });
