'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {setup}=require('./helpers/extra-browser.cjs');

test('Arcade toys have antialiased silhouettes, bounded poses and distinct expressions',async()=>{
  const h=await setup();
  try{
    for(const file of ['arcade-3d','casual-sculptures','petlink-art'])
      await h.page.addScriptTag({path:path.resolve(__dirname,'../assets/js/'+file+'.js')});
    const report=await h.page.evaluate(()=>{
      const A=ArcadeModels,D=Arcade3D;
      const sig=c=>{
        const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        let a=0,opaque=0,key=0;
        for(let j=0;j<pixels.length;j+=4){
          if(pixels[j+3]>0&&pixels[j+3]<255)a++;
          if(pixels[j+3]===255)opaque++;
          key=(Math.imul(key,31)+pixels[j]*37+pixels[j+1]*13+pixels[j+2]+pixels[j+3])|0;
        }
        return {a,opaque,key,w:c.width,h:c.height};
      };
      const floor=D.block(0xffbe25),head=A.animal(5);
      const fruit={kind:'melon',r:46,side:1,life:.66,angle:.36};
      const half=A.fruit(fruit,true,false,127);
      const models=[floor,head,half,A.berry(0),A.songbird(3),A.drone(2),A.pilot(3),A.segment(0,0x7ac251),
        A.bonbon(0),CasualToys.bubble(2,true)];
      const props=models.map(sig);
      const allPets=Array.from({length:12},(_,i)=>sig(PetLinkArt.sprite(i)).key);
      const smile=sig(A.animal(5,0,0,true)).key,held=sig(A.songbird(3,true)).key;
      const other=sig(A.fruit({...fruit,side:-1},true,false,127)).key;
      const cached=D.cacheSize();
      for(let i=0;i<100;i++){
        A.animal(5);A.fruit(fruit,true,false,127);A.songbird(3,true);
        A.drone(2);A.pilot(3);D.block(0xffbe25);
      }
      return {
        props,smile,held,other,allPets,
        reused:head===A.animal(5)&&D.cacheSize()===cached,
      };
    });
    for(const p of report.props){
      assert.equal(p.w,p.h);
      assert(p.a>p.w/3,'sampled contour should contain fractional alpha');
      assert(p.opaque>p.w*p.h*.08,'an opaque central region is visible');
    }
    assert.equal(report.props[2].w,127,'supersampling preserves requested pixel size');
    assert.notEqual(report.props[1].key,report.smile);
    assert.notEqual(report.props[2].key,report.other);
    assert.notEqual(report.props[4].key,report.held);
    assert.equal(new Set(report.allPets).size,12);
    assert(report.reused);
  }finally{await h.close();}
});

test('Chapter tile movement stops on time, survives snapshots and respects reduced motion',async()=>{
  const h=await setup();
  try{
    const p=h.page;
    await p.goto(h.base+'assets/chapters/play.html?id=2048');
    await p.waitForFunction(()=>window.ChapterGame&&window.ArcadeModels);
    for(const reduce of [false,true]){
      await p.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'});
      const res=await p.evaluate(()=>{
        const V=Voyage,r=V.rules['2048'],s=V.fresh('2048',2);
        s.board=[2,2,4,4,2,-1,4,4,0,0,0,0,0,0,0,0];
        V.input(s,'key','L');
        const before=r.moving(s),copy=JSON.parse(JSON.stringify(s));
        const isolated=!r.moving(copy);
        V.tick(s,.09);r.draw(s);
        V.tick(s,.14);r.draw(s);
        return {before,after:r.moving(s),isolated,row:s.board.slice(0,2),wall:s.board[5],merged:s.board[6]};
      });
      assert.deepEqual(res,{before:!reduce,after:false,isolated:true,row:[4,8],wall:-1,merged:8});
    }
  }finally{await h.close();}
});
