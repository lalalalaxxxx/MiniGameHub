// Render desktop-sized artwork from the same meshes as the games. Requires Chromium with WebGL2.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {setup}=require('../tests/helpers/extra-browser.cjs');
async function build(){
  const {page,base,close}=await setup();
  try{
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.setViewportSize({width:1000,height:650});
    // Two samples per CSS pixel keep subpixel details crisp when the school
    // of fish fills a double-sized poster or the treats are composited.
    await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{value:2}));
    await page.goto(base+'index.html');
    await page.evaluate(async base=>{
      window.art=await import(base+'assets/js/miniatures.js');
      document.body.replaceChildren();
      document.body.className='';
    },base);
    await page.addStyleTag({content:`
      *{box-sizing:border-box}
      body{display:block;padding:0;margin:0}
      #poster{position:absolute;top:0;left:0;width:960px;height:480px;overflow:hidden;isolation:isolate}
      .miniature{width:100%;height:100%}
      #canvas-holder{position:absolute}
      .robot{background:repeating-radial-gradient(ellipse at center,#ffffffad 0 2px,transparent 2px 26px),linear-gradient(#63c0f7,#bbf6db)}
      .aquarium{background:radial-gradient(ellipse 650px 90px at 29% 107%,#ffe0a1 0 70%,transparent 72%),radial-gradient(ellipse 640px 110px at 88% 107%,#f1be83 0 72%,transparent 73%),linear-gradient(#b9f4ff 0 19%,#f5ffff 19% 20%,#50e7e9 21%,#16a6c3 57%,#185b95)}
      .aquarium::before{content:"";position:absolute;inset:20% 0 0;background:repeating-linear-gradient(110deg,#ffffff30 0 12px,transparent 12px 55px,#ffffff4a 56px 126px,transparent 126px 216px);mask-image:linear-gradient(black,transparent)}
      .bridge{background:radial-gradient(ellipse 11% 5% at 23% 14%,#fffd 0 85%,transparent 89%),radial-gradient(ellipse 7% 5% at 31% 16%,#fffd 0 85%,transparent 89%),radial-gradient(circle at 76% 15%,#fff6a5 0 6%,transparent 6.3%),linear-gradient(#76ccfa,#f3ffdf 60%)}
      .icecream{background:linear-gradient(transparent 80%,#fff7e6 80% 86%,#f69c84 86% 88%,#fbc58f 88%),radial-gradient(circle,#ffffff96 4px,transparent 4.5px) center/42px 42px,linear-gradient(#98dddb,#fff6d6)}
      .icecream::before{content:"";position:absolute;inset:0 0 auto;height:50px;background:radial-gradient(circle at 40px 8px,#ec8391 39px,transparent 40px) 0 0/160px 50px,radial-gradient(circle at 120px 8px,#fff7df 39px,transparent 40px) 0 0/160px 50px}
    `});
    for(const id of ['robot','bridge','icecream','aquarium']){
      await page.evaluate(id=>{
        document.body.innerHTML='<div id="poster"><div id="canvas-holder"></div></div>';
        const holder=document.querySelector('#canvas-holder'),poster=document.querySelector('#poster');
        poster.className=id;
        if(id==='robot'){
          holder.style.cssText='width:1180px;height:1030px;left:-110px;top:-83px';
          art.robot(holder,{map:{goal:8,key:7,walls:[0,3,4,5,9,12]}},{x:1,y:1,key:false,dir:1},[],()=>{});
        }
        if(id==='bridge'){
          holder.style.cssText='width:1030px;height:652px;left:-35px;top:-46px';
          art.bridge(holder,{map:{n:6,foundations:[2,4]},deck:Array(6).fill(true),supports:[false,false,true,false,true]},2.4);
        }
        if(id==='icecream'){
          holder.style.cssText='width:386px;height:470px;left:0;top:0';
          for(const [cup,flavors,topping,x,y] of [[1,[2,3],1,4,-9],[2,[4,0],3,572,-9],[0,[0,3,1],0,287,22]]){
            art.icecream(holder,{cup,flavors,topping});
            const copy=document.createElement('canvas');
            copy.width=386;copy.height=470;copy.style.cssText='position:absolute;left:'+x+'px;top:'+y+'px';
            copy.getContext('2d').drawImage(holder.querySelector('canvas'),0,0);
            poster.append(copy);
          }
          holder.remove();
        }
        if(id==='aquarium'){
          holder.style.cssText='width:480px;height:240px;transform:scale(2);transform-origin:top left';
          const pets=[[5,27,14,1],[0,41,51,1],[3,74,37,-1],[7,20,69,1],[4,63,78,-1],[2,84,71,-1]];
          art.aquarium(holder,pets.map(([type,x,y,face],id)=>({type,id,x,y,phase:id,bite:0,face,vy:0,bird:type===5})));
          for(let j=0;j<22;j++){
            const bubble=document.createElement('i'),r=6+j%5*4;
            bubble.style.cssText='position:absolute;border-radius:50%;border:2px solid #ffffff6b;background:#fff2;left:'+(j*133%902)+'px;top:'+(108+j*183%294)+'px;width:'+r+'px;height:'+r+'px';
            poster.prepend(bubble);
          }
        }
      },id);
      await page.waitForTimeout(150);
      const png=await page.locator('#poster').screenshot();
      const bytes=await page.evaluate(async array=>{
        const canvas=document.createElement('canvas');canvas.width=960;canvas.height=480;
        const img=await createImageBitmap(new Blob([new Uint8Array(array)],{type:'image/png'}));
        canvas.getContext('2d').drawImage(img,0,0);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.947));
        return [...new Uint8Array(await blob.arrayBuffer())];
      },[...png]);
      fs.writeFileSync(path.join(__dirname,'..','games',id,'cover.webp'),Buffer.from(bytes));
    }
  }finally{await close();}
}
build().catch(e=>{console.error(e);process.exitCode=1;});
