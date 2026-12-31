'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {setup}=require('./helpers/extra-browser.cjs');

test('3D learning toys show intermediate poses, settle, and honor reduced motion', {timeout:45000}, async t=>{
  const h=await setup(),p=h.page;
  try{
    await p.goto(h.base+'games/market/index.html');
    if(!await p.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')))return t.skip('WebGL2 unavailable');
    for(const reducedMotion of ['no-preference','reduce']){
      await p.emulateMedia({reducedMotion});
      const frames=await p.evaluate(async base=>{
        const art=await import(base+'assets/js/miniatures.js');
        const stage=document.createElement('div');
        stage.style.cssText='position:fixed;inset:0;width:440px;height:380px';
        document.body.appendChild(stage);
        const copy=document.createElement('canvas');
        copy.width=180;copy.height=150;
        const pen=copy.getContext('2d');
        function pixels(){
          pen.clearRect(0,0,180,150);
          pen.drawImage(stage.querySelector('canvas'),0,0,180,150);
          return copy.toDataURL();
        }
        const request=window.requestAnimationFrame,cancel=window.cancelAnimationFrame,now=performance.now;
        let callbacks=new Map(),time=0,count=0;
        // Sample before the browser discards the WebGL drawing buffer.
        window.requestAnimationFrame=cb=>{callbacks.set(++count,cb);return count;};
        window.cancelAnimationFrame=id=>callbacks.delete(id);
        performance.now=()=>time;
        const poses=[];
        function sample(duration){
          const seen=new Set([pixels()]);
          for(let k=0;k<5;k++){
            time+=duration/4;
            const list=callbacks;callbacks=new Map();
            list.forEach(cb=>cb(time));
            seen.add(pixels());
          }
          poses.push([seen.size,callbacks.size]);
        }
        try{
          const start={x:0,y:2,dir:1,key:false};
          const hop=art.robot(stage,{map:{walls:[],goal:14,key:11}},start,[],()=>{});
          hop(start,{...start,x:1,key:true});sample(240);
          const drive=art.bridge(stage,{map:{n:4,foundations:[2]},deck:[1,1,1,1],supports:[0,0,1]},1);
          drive(1.45);sample(65);
          art.icecream(stage,{flavors:[1,3],cup:0,topping:3});sample(295);
          const pets=Array.from({length:8},(_,id)=>({id,type:id,x:13+(id%4)*24,y:id<4?26:70,turn:0,face:1,vx:6,vy:0,phase:0,bite:0}));
          const swim=art.aquarium(stage,pets);
          const before=pixels();
          for(const pet of pets)Object.assign(pet,{turn:.62,phase:1.4,bite:.25});
          swim();poses.push([before===pixels()?1:2,callbacks.size]);
          return poses;
        }finally{
          window.requestAnimationFrame=request;window.cancelAnimationFrame=cancel;performance.now=now;
          stage.remove();
        }
      },h.base);
      frames.forEach(([count,callbacks],i)=>{
        const id=['robot','bridge','icecream','aquarium'][i];
        assert.equal(callbacks,0,id+' finished its own drawing');
        if(reducedMotion==='reduce')assert.equal(count,1,id+' settles immediately');
        else assert(count>=(i===3?2:4),id+' has distinct rendered poses');
      });
    }
  }finally{await h.close();}
});

test('chapter hand, cards, toys and paint animate without persisting a gesture', {timeout:30000},async()=>{
  const h=await setup(),p=h.page;
  try{
    await p.goto(h.base+'assets/chapters/play.html?id=hanzi');
    await p.waitForFunction(()=>window.ChapterGame);
    for(const reducedMotion of ['no-preference','reduce']){
      await p.emulateMedia({reducedMotion});
      const rows=await p.evaluate(()=>{
        const V=Voyage,canvas=document.createElement('canvas');
        canvas.width=canvas.height=720;
        V.use(canvas.getContext('2d'));
        try{
          const taps={hanzi:null,mathtrain:null,wordbuilder:[150,520],sentencepost:[160,458],
            bearclock:[515,380],fairshare:[360,528],market:[135,516],englishshop:[174,334],
            colormix:[135,542],quietbook:[595,305],icecream:null};
          return Object.keys(taps).map(id=>{
            const s=V.fresh(id,8),rule=V.rules[id];
            if(id==='icecream')taps[id]=[120+120*s.order[0],560];
            if(id==='hanzi')taps[id]=[135+150*s.opts.findIndex(x=>x!==s.q[0]),501];
            if(id==='mathtrain')taps[id]=[120+120*s.opts.findIndex(x=>x!==s.eq[s.gap]),526];
            if(!V.input(s,'tap',...taps[id]))throw Error(id+' rejected tap');
            V.tick(s,.112);
            const active=rule.moving(s),restored=rule.moving(JSON.parse(JSON.stringify(s)));
            rule.draw(s);
            V.tick(s,.26);rule.draw(s);
            return [id,active,restored,rule.moving(s)];
          });
        }finally{V.use(document.querySelector('#scene').getContext('2d'));}
      });
      for(const [id,active,restored,pending] of rows){
        assert.equal(active,reducedMotion!=='reduce',id+' honors motion preference');
        assert.equal(restored,false,id+' restored state starts settled');
        assert.equal(pending,false,id+' returns to idle');
      }
    }
  }finally{await h.close();}
});
