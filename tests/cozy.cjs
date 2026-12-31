const sourceEntry = require('./helpers/source-entry.cjs');
const {uxControl}=require('./helpers/game-ux.cjs');
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),http=require('http'),os=require('os');
const {chromium,webkit}=require('playwright'),C=require('../assets/js/cozy-core.js');
function bestMove(s){let best=null,value=-1;for(let a=0;a<36;a++)for(const b of C.neighbors(a).filter(b=>b>a)){const next=C.clone(s),result=C.swap(next,a,b);if(!result)continue;const gain=next.progress.reduce((sum,n,i)=>sum+Math.min(s.goal,n)-Math.min(s.goal,s.progress[i]),0);if(gain>value){value=gain;best=[a,b];}}return best;}
test('Cozy engines: playable boards, cascades, special fruit, collection and honest garden rewards',()=>{
  for(const id of ['toyblast','fruitgarden'])for(let run=0;run<20;run++){
    const s=C.fresh(id);s.seed=run+10;C.puzzle(s,id==='fruitgarden');assert(!s.won);
    for(let step=0;step<150&&!s.won;step++){
      if(id==='toyblast'){const groups=s.board.map((_,i)=>C.group(s.board,i)).filter(g=>g.length>1);assert(groups.length);const g=groups.sort((a,b)=>b.length-a.length)[0];assert(C.blast(s,g[0]));}
      else{const pair=C.move(s.board,s.special);assert(pair);assert(C.swap(s,...pair));assert.equal(C.runs(s.board).length,0);}
    }
    assert(s.won);const before=C.clone(s);id==='toyblast'?C.blast(s,0):C.swap(s,0,1);assert.deepEqual(s,before);if(id==='fruitgarden')assert.equal(s.seeds,6);assert.deepEqual(C.restore(id,s),s);
  }
  for(const length of [4,5]){const s=C.fresh('fruitgarden');s.board=Array.from({length:36},(_,i)=>(Math.floor(i/6)*2+i%6)%5);s.special.fill(0);for(let i=0;i<length;i++)s.board[i]=0;s.board[2]=1;s.board[8]=0;s.board[length]=2;assert.equal(C.swap(s,2,8).made,length===4?1:2);}
  const s=C.fresh('fruitgarden');const before=C.clone(s);assert.equal(C.swap(s,0,35),false);assert.deepEqual(s,before);s.special[0]=2;assert(C.swap(s,0,1));
  const garden=C.fresh('fruitgarden'),now=1000000;assert(C.plant(garden,0,0,now));assert.equal(garden.seeds,2);assert(!C.plant(garden,0,1,now));assert.equal(C.growth(garden.plots[0],now-10000),0);assert(!C.harvest(garden,0,now));garden.plots[0].watered=true;assert.equal(C.growth(garden.plots[0],now+30000),1);assert(C.harvest(garden,0,now+30000));assert.equal(garden.seeds,3);assert.equal(garden.coins,2);assert(!C.harvest(garden,0,now+90000000));
  for(const id of ['toyblast','fruitgarden','icecream','aquarium']){assert.equal(C.restore(id,{version:1,id,seed:0}).id,id);const valid=C.fresh(id);assert.deepEqual(C.restore(id,valid),valid);}
  const ice=C.fresh('icecream');assert(!C.serve(ice));for(let i=0;i<6;i++){Object.assign(ice,C.order(i));assert(C.serve(ice));assert.equal(ice.order,i+1);}assert(!C.serve(ice));
});
test('Cozy browser flows: clearing, garden growth, orders, creations, aquarium and offline-ready saves',{timeout:240000},async()=>{
  const root=path.resolve(__dirname,'..'),types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.wav':'audio/wav','.svg':'image/svg+xml'};
  const server=http.createServer((req,res)=>{const file=path.join(root,new URL(req.url,'http://localhost').pathname);fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(data);});});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const engine=process.env.TEST_BROWSER==='webkit'?webkit:chromium;
  const browser=await engine.launch({headless:true,...(engine===chromium?{executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}:{})});
  try{
    const context=await browser.newContext({viewport:{width:1180,height:820},hasTouch:true,serviceWorkers:'block'}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    const base=`http://127.0.0.1:${server.address().port}/`,snap=()=>page.evaluate(()=>CozyGame.snapshot()),act=async(a,v)=>page.locator(`[data-action="${a}"]${v===undefined?'':`[data-value="${v}"]`}`).first().tap();
    for(const id of ['toyblast','fruitgarden']){
      await page.goto(base+sourceEntry(id));assert.equal(await page.locator('.tile').count(),36);await act('hint');assert(await page.locator('.hinted').count()>0);let s=await snap();
      if(id==='toyblast'){const i=s.board.findIndex((_,i)=>C.group(s.board,i).length>1);await act('tile',i);}else{const [a,b]=bestMove(s);const from=await page.locator(`[data-action="tile"][data-value="${a}"]`).boundingBox(),to=await page.locator(`[data-action="tile"][data-value="${b}"]`).boundingBox();await page.mouse.move(from.x+from.width/2,from.y+from.height/2);await page.mouse.down();await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:5});await page.mouse.up();await page.waitForTimeout(360);}
      assert.notDeepEqual(await snap(),s);await page.locator('#undo').tap();assert.deepEqual(await snap(),s);await act('shuffle');await page.locator('#undo').tap();assert.deepEqual(await snap(),s);
      for(let n=0;n<120&&!(await snap()).won;n++){s=await snap();if(id==='toyblast'){const groups=s.board.map((_,i)=>C.group(s.board,i)).filter(g=>g.length>1);groups.sort((a,b)=>{const value=g=>g.reduce((v,i)=>v+(s.targets.includes(s.board[i])&&s.progress[s.targets.indexOf(s.board[i])]<s.goal?1:0),0);return value(b)-value(a);});await act('tile',groups[0][0]);}else{const [a,b]=bestMove(s);await act('tile',a);await act('tile',b);}}
      assert((await snap()).won);assert(await page.locator('.success').isVisible());assert(await page.locator('#undo').isDisabled());const finished=await snap();await page.reload();assert.deepEqual(await snap(),finished);
      if(id==='fruitgarden'){
        assert.equal(finished.seeds,6);await act('tab','garden');await act('plant',0);assert.equal((await snap()).seeds,5);await act('water',0);assert((await snap()).plots[0].watered);await page.reload();await act('tab','garden');
        await page.clock.install();await page.clock.fastForward(31000);await act('harvest',0);assert.equal((await snap()).coins,2);assert.equal((await snap()).seeds,6);
        await act('decor-select',1);await act('decorate',0);assert.equal((await snap()).coins,0);await act('decorate',1);assert.equal((await snap()).coins,0);assert.deepEqual((await snap()).decor.slice(0,2),[1,1]);await act('plant',2);await page.clock.fastForward(125000);await page.reload();await act('tab','garden');assert(await page.locator('[data-action="harvest"][data-value="2"]').isVisible());
        await page.screenshot({path:path.join(os.tmpdir(),'cozy-garden.png'),fullPage:true});await act('tab','puzzle');await act('next');assert.equal((await snap()).seeds,5);assert.equal((await snap()).won,false);
      }else{await act('next');assert(!(await snap()).won);}
      await (await uxControl(page,'#restart')).tap();const old=await snap();await page.locator('#cancel').tap();assert.deepEqual(await snap(),old);
      for(const viewport of [{width:820,height:1180},{width:390,height:844},{width:1180,height:820}]){await page.setViewportSize(viewport);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert((await page.locator('.tile').first().boundingBox()).width>=40);}
      await page.screenshot({path:path.join(os.tmpdir(),`cozy-${id}.png`),fullPage:true});
    }
    await page.goto(base+'games/icecream/index.html');await act('serve');assert.equal((await snap()).order,0);
    for(let day=0;day<C.days;day++)for(let i=0;i<6;i++){const q=C.order(i,day);await act('cup',q.cup);for(const f of q.flavors)await act('flavor',f);await act('topping',q.topping);if(!i){const old=await snap();await act('remove-scoop');await page.locator('#undo').tap();assert.deepEqual(await snap(),old);await page.reload();assert.deepEqual(await snap(),old);}await act('serve');
      const state=await snap(),newDay=i===5&&day+1<C.days;
      assert.equal(state.order,newDay?0:i+1);
      assert.equal(state.day,newDay?day+1:day);
      assert.equal(await page.locator('.success').isVisible(),i===5&&!newDay);
      assert.equal(await page.locator('.ux-next').count(),0);
    }
    assert(await page.locator('.success').isVisible());await act('ice-mode','free');await act('cup',2);await act('flavor',3);await act('flavor',1);await act('topping',2);await act('save-design');assert.equal((await snap()).album.length,1);await act('flavor',4);await act('save-design');assert.equal((await snap()).album.length,1);assert.equal((await snap()).album[0].flavors.length,3);await act('new-design');await act('flavor',0);await act('save-design');assert.equal((await snap()).album.length,2);await page.reload();assert.equal((await snap()).album.length,2);await act('load-design',1);await page.locator('#confirm').tap();const selectedDesign=await snap();await act('load-design',0);await page.locator('#confirm').tap();await page.locator('#undo').tap();assert.deepEqual(await snap(),selectedDesign);await act('topping',3);await act('save-design');assert.deepEqual((await snap()).album[0],selectedDesign.album[0]);assert.equal((await snap()).album[1].topping,3);await act('new-design');await page.locator('#undo').tap();await act('topping',1);await act('save-design');assert.equal((await snap()).album.length,2);assert.equal((await snap()).album[1].topping,1);await page.screenshot({path:path.join(os.tmpdir(),'cozy-icecream.png'),fullPage:true});
    await page.goto(base+'games/aquarium/index.html');for(let i=0;i<6;i++)await act('add-fish',i%5);assert.equal((await snap()).fish.length,8);assert(await page.locator('[data-action="add-fish"]').first().isDisabled());await act('select-fish',1);await act('remove-fish');assert.equal((await snap()).fish.length,7);await page.locator('#undo').tap();assert.equal((await snap()).fish.length,8);await act('ornament',2);await act('tank-cell',12);await act('theme',1);await act('edit-tank');await act('feed');assert(await page.locator('.food-dot').count()>0);const tank=await snap();await page.reload();assert.deepEqual(await snap(),tank);await page.screenshot({path:path.join(os.tmpdir(),'cozy-aquarium.png'),fullPage:true});
    for(const id of ['icecream','aquarium']){await page.goto(base+sourceEntry(id));for(const viewport of [{width:820,height:1180},{width:390,height:844},{width:1180,height:820}]){await page.setViewportSize(viewport);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}await (await uxControl(page,'#help')).tap();assert(await page.locator('#dialog').evaluate(el=>el.open));await page.locator('#confirm').tap();await (await uxControl(page,'#sound')).tap();await (await uxControl(page,'#sound')).tap();}
    await page.addInitScript(()=>{Storage.prototype.getItem=()=>{throw Error('blocked');};Storage.prototype.setItem=()=>{throw Error('blocked');};});await page.goto(base+sourceEntry('toyblast'));assert.equal(await page.locator('.tile').count(),36);assert.match(await page.locator('#save-status').textContent(),/无法保存/);assert.deepEqual(errors,[]);
  }finally{await browser.close();await new Promise(r=>server.close(r));}
});
