'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./helpers/extra-browser.cjs');
const catalog = require('../games/manifest.json');

async function visit(t, path = '') {
  const h = await setup();
  t.after(() => h.close());
  await h.page.goto(h.base + path);
  return h;
}

test('3D discovery covers the catalog and works in a narrow viewport', async t => {
  const {page:p} = await visit(t);
  await p.setViewportSize({width:320,height:568});
  await p.waitForSelector('.game-tile');
  const expected = catalog.filter(g => g.tags.includes('3D')).map(g => g.id);
  assert.equal(expected.length, 42);
  assert.equal(await p.locator('.model-badge').count(), expected.length);
  await p.locator('#models').tap();
  assert.deepEqual(await p.locator('.card').evaluateAll(list => list.map(a => a.dataset.game)), expected);
  assert.equal(await p.locator('#models').getAttribute('aria-pressed'), 'true');
  await p.fill('#search', '台球');
  assert.equal(await p.locator('.card').first().getAttribute('data-game'), 'cushion');
  await p.locator('#reset').tap();
  assert.equal(await p.locator('.game-tile').count(), catalog.length);
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});

test('fair level shortcuts, cancelled aim, instant advance and WebGL fallback', async t => {
  const {page:p,base,engine} = await visit(t,'games/cushion/index.html');
  await p.setViewportSize({width:1180,height:820});
  if (engine.name() === 'chromium' && await p.evaluate(() => !!document.createElement('canvas').getContext('webgl2')))
    await p.waitForSelector('.scene[data-models="3d"] canvas.miniatures');
  assert.equal(await p.locator('#pins button').count(),12);
  await p.locator('#pins button').last().tap();
  const snap = () => p.evaluate(() => FairGame.snapshot());
  const s = await snap();
  assert.equal(s.l,12);
  const r = await p.locator('#board').boundingBox();
  await p.mouse.move(r.x + r.width * .64,r.y + r.height * .45);
  await p.mouse.down();
  assert.equal((await snap()).shots,s.shots);
  await p.mouse.move(0,0);
  await p.mouse.up();
  assert.equal((await snap()).shots,s.shots);
  await p.mouse.click(r.x + r.width * .64,r.y + r.height * .45);
  assert.equal((await snap()).shots,s.shots-1);
  await p.evaluate(() => {
    window.advanced = 0;
    GameUX.queueNext({next:()=>window.advanced++});
  });
  assert.equal(await p.locator('.ux-next').count(),0);
  await p.waitForFunction(()=>window.advanced===1,null,{timeout:750});
  assert.equal(await p.evaluate(()=>window.advanced),1);
  assert.equal(await p.locator('.ux-next').count(),0);
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return type === 'webgl2' ? null : get.call(this,type,...args);
    };
  });
  await p.goto(base + 'games/twinhike/index.html');
  await p.waitForFunction(()=>window.FairGame);
  assert.equal(await p.locator('canvas.miniatures').count(),0);
  await p.locator('#pins button').nth(6).tap();
  assert.equal((await snap()).l,7);
  await p.goto(base + 'assets/chapters/play.html?id=twinhike');
  await p.locator('.actions .primary').tap();
  assert.equal(await p.evaluate(()=>!!Voyage.toy),false);
  await p.keyboard.press('ArrowUp');
  assert.equal(await p.evaluate(()=>ChapterGame.snapshot().moves),1);
});

test('chapter swipes move once and moving between two puzzles preserves each board on reload', async t => {
  const {page:p} = await visit(t,'assets/chapters/play.html?id=boxtrail');
  await p.setViewportSize({width:1100,height:760});
  await p.locator('.actions .primary').tap();
  const snap = () => p.evaluate(()=>ChapterGame.snapshot());
  const start = await snap();
  const r = await p.locator('#scene').boundingBox();
  await p.mouse.move(r.x + r.width * .43, r.y + r.height * .43);
  await p.mouse.down();
  await p.mouse.move(r.x + r.width * .79, r.y + r.height * .48,{steps:6});
  await p.mouse.up();
  const first = await snap();
  assert.equal(first.p,start.p+1);
  assert.equal(first.moves,1);
  await p.locator('#route button').nth(1).tap();
  assert.equal((await snap()).l,2);
  await p.keyboard.press('ArrowLeft');
  const second = await snap();
  assert.equal(second.moves,1);
  await p.reload();
  await p.locator('.actions .primary').tap();
  assert.equal((await snap()).p,second.p);
  await p.locator('#map').tap();
  const parked = p.locator('#extra button').first();
  assert.match(await parked.innerText(), /▶/);
  await parked.tap();
  assert.equal((await snap()).p,first.p);
  await p.locator('#route button').nth(1).tap();
  assert.equal((await snap()).p,second.p);
  assert.equal((await snap()).moves,1);
});

test('chapter drag places a guest in a single gesture, and undo restores the room', async t => {
  const {page:p} = await visit(t,'assets/chapters/play.html?id=mooninn');
  await p.locator('.actions .primary').tap();
  const snap = () => p.evaluate(()=>ChapterGame.snapshot());
  const s = await snap(), r = await p.locator('#scene').boundingBox();
  const point = (x,y) => [r.x+x*r.width/720,r.y+y*r.height/720];
  await p.mouse.move(...point(122+159,473));
  await p.mouse.down();
  await p.mouse.move(...point(360,222),{steps:8});
  await p.mouse.up();
  assert.deepEqual((await snap()).rooms[1].guest,s.line[1]);
  await p.locator('#undo').tap();
  assert.equal((await snap()).rooms[1].guest,null);
  assert.deepEqual((await snap()).line,s.line);
});
test('portrait courtyard keeps native-sized controls and board hit coordinates', async t => {
  const {page:p,base} = await visit(t);
  for (const viewport of [{width:390,height:844},{width:320,height:568}]) {
    await p.setViewportSize(viewport);
    await p.goto(base + 'games/pvz/index.html');
    await p.waitForFunction(() => window.PVZGame?.ready());
    const start = p.locator('#adventure');
    assert((await start.boundingBox()).height >= 44);
    await start.tap();
    await p.waitForFunction(() => PVZGame.ready() && PVZGame.snapshot().phase === 'running');
    const seed = p.locator('#cards .seed').first();
    const sr = await seed.boundingBox();
    assert(sr.height >= 44 && sr.width >= 44);
    const r = await p.locator('#board').boundingBox();
    assert(sr.y+sr.height <= r.y && r.y+r.height <= viewport.height);
    const center = await p.evaluate(() => PVZGame.point(2,2));
    await seed.tap();
    await p.touchscreen.tap(r.x+center.x*r.width/1100,r.y+center.y*r.height/700);
    assert(await p.evaluate(() => PVZGame.snapshot().plants.some(a => a.row===2 && a.col===2)));
    await p.goto(base);
    await p.evaluate(() => localStorage.removeItem('childgame.pvz.v1'));
  }
});
