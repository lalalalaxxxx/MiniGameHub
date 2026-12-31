// Render offline cover art from the same solid toys as the live boards.
// Run from the repo root. No network or game saves are involved.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
async function render() {
  const local='C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser=await chromium.launch(fs.existsSync(local)?{executablePath:local}:{});
  try {
    const page=await browser.newPage();
    const base='http://localhost/';
    const dependencies=['assets/js/fair/table.js','games/pawarcher/three.js'];
    await page.route('**/*',r=>{
      const name=r.request().url().slice(base.length);
      if(!name)return r.fulfill({body:'<!DOCTYPE html>',contentType:'text/html'});
      if(!dependencies.includes(name))return r.abort();
      return r.fulfill({path:path.join(__dirname,'..',name),contentType:'text/javascript'});
    });
    await page.goto(base);
    const art=await page.evaluate(async()=>{
      const {table}=await import('./assets/js/fair/table.js');
      const t=table(800,400,.59,1);
      const {box,ball,shade,disk,buddy,pine,cone,rock,flower,hoop}=t;
      const c=document.createElement('canvas'), ctx=c.getContext('2d');
      c.width=800;c.height=400;
      const gold='#ffbc2d',red='#fd4861',blue='#2d7bfa',cream='#fff9dc',ink='#1d3962';
      const items={};
      function begin(a,b) {
        t.begin();
        ctx.clearRect(0,0,800,400);
        if(!a)return;
        const g=ctx.createLinearGradient(0,0,0,400);
        g.addColorStop(0,a); g.addColorStop(1,b);
        ctx.fillStyle=g;ctx.fillRect(0,0,800,400);
        for(let i=0;i<32;i++) {
          ctx.fillStyle='#ffffff4d';
          ctx.beginPath();ctx.arc(i*101%800,i*71%399,4+i%4,0,7);ctx.fill();
        }
      }
      function end(id,overlay) {
        t.end();
        ctx.drawImage(t.canvas,0,0);
        overlay?.();
        items[id]=c.toDataURL('image/webp',.92).split(',')[1];
      }
      function meadow(night=false) {
        begin(...(night?['#213377','#a890ed']:['#58ccff','#fffdcf']));
        if(night)ball(635,119,-70,85,85,85,cream);
        else for (const x of [65,660])for(let i=-1;i<=1;i++)ball(x+i*55,71,-90,63,42,i?52:93,'white');
        ball(350,639,-260,715,660,436,night?'#2c6474':'#78c752');
        for (let i=0;i<4;i++)pine([46,129,683,780][i],247+i%2*35,-45,58+i%2*32);
        for (let i=0;i<9;i++)flower(28+i*98,385+24*Math.cos(2*i),7,26,i%2?cream:'#ff929a');
      }
      function flag(x,y,color) {
        disk(x,y,106,6,6,110,ink);
        ball(x,y,225,13,13,13,gold);
        box(x+51,y,178,55,10,36,color,0,-.89);
      }
      begin();
      for (const [x,y,r] of [[65,322,60],[142,267,54],[698,276,69],[771,318,40]])pine(x,y,0,r);
      for(let j=0;j<10;j++)ball(50+j*82,430,-30,122,107,105,j%2?'#81dd98':'#92e6b6');
      buddy('bear',236,316,131,14,'#ff9fb9');
      buddy('rabbit',478,261,119,13);
      buddy('frog',657,343,91);
      for (let i=0;i<6;i++)flower(107+i*124,385+30*Math.cos(i),43,30,i%2?cream:'#ff8499');
      end('banner');
      meadow();
      buddy('wolf',218,298,142,12);
      buddy('sheep',580,301,129,14);
      for(let d=-1;d<=1;d++)box(401+d*36,270+d*60,77,14,17,93,'#9c582e');
      for (let h of [57,114])box(401,270,h,108,14,12,'#ffd078',0,0,-1.06);
      end('sheepguard');
      meadow();
      for(let d of [-1,1]){
        flag(300+304*d,233,d<0?blue:red);
        buddy('rabbit',400+d*126,305,116,10,d<0?'#bceefe':'#ff9999');
      }
      end('twinhike');
      meadow(true);
      buddy('bear',204,305,123);
      cone(566,303,147,184,171,201,gold);
      cone(566,432,104,69,99,135,ink);
      for(let j=0;j<9;j++)rock(360+80*Math.cos(j*.698),335+54*Math.sin(j*.698),50,23,27,29,'#655f8b');
      for(let d=-1;d<=1;d++)cone(360+34*d,326,98,34,43,105,d?red:gold,-d*.3,-.9);
      end('campfire');
      meadow(true);
      box(390,376,71,295,176,44,'#753948');
      box(390,318,103,283,139,37,'#fffbf0');
      buddy('bear',286,316,110,130);
      buddy('cat',495,332,98,127);
      box(390,459,137,281,105,60,'#65c6c2');
      end('mooninn');
      begin('#0b7c9b','#86f0e7');
      for (let j=0;j<6;j++){
        const x=50+j*165,y=238+84*Math.sin(j*2.6);
        shade(x,y,165,187,-35);
        disk(x,y,6,127,147,12,'#9bdb51');
        if (j===2||j===4)buddy('frog',x,y+24,j===2?129:95,30);
        else if(j%2)flower(x,y,24,70,'#ff8baf');
      }
      end('leapfrog');
      begin('#148f92','#034958');
      for (const x of [48,752]){box(x,200,9,60,266,26,'#9f4a34');disk(x,38,50,87,96,7,gold);disk(x,38,65,76,89,9,'#202037')}
      for (let i=0;i<14;i++)ball(400+i*19,180-i*10,4,5,5,5,cream);
      for(const [x,y,r,c] of [[283,192,109,red],[511,340,125,cream]]){
        shade(x,y,r*1.4,r*1.4);ball(x,y,r,r,r,r,c);
        ball(x-r*.36,y-r*.18,r*1.94,r*.18,r*.19,12,cream);
      }
      end('cushion');
      begin('#399dcc','#a8e8ff');
      for(let i=0;i<5;i++)for(let j=0;j<3;j++){
        const x=70+i*164,y=50+150*j;
        disk(x,y,0,72,87,15,ink);
        const c=[[0,0,0,1,0],[0,2,1,2,1],[2,1,2,1,1]][j][i];
        if(c)ball(x,y+27,46,66,75,51,c===1?red:blue);
        if(c===1&&i+j===3)hoop(x,y+48,80,68,79,74,gold);
      }
      end('fourfall');
      begin('#ffba6e','#feedd5');
      for(let i=0;i<10;i++)box(i%5*192,Math.floor(i/5)*193+112,-42,94,114,30,i%2?cream:'#ffb059');
      for (const d of [-1,1]){
        disk(400+d*185,243,45,152,180,33,d<0?blue:red);
        buddy(d<0?'cat':'wolf',400+d*185,296,119,69);
      }
      flag(365,219,red);
      end('den');
      meadow();
      for(let i=0;i<3;i++){
        const x=193+198*i,y=i%2?320:366,h=i%2?177:105;
        disk(x,y,h*.5,84,98,h*.5,cream);
        box(x,y+62,h*.5,23,28,47,ink);
        cone(x,y,h+50,106,106,101,[red,blue,red][i]);
        ball(x,y,h+152,11,11,11,gold);
      }
      buddy('bear',690,366,86,51);
      end('toydefense');
      begin('#38d8ec','#085998');
      for(let i=0;i<38;i++){
        const x=i*41%800,y=396+29*Math.cos(i);
        ball(x,y,13,19,19,66+41*Math.sin(i),['#22baa2','#ff6b74','#057e9d'][i%3],i*.5,-.87);
      }
      for(const [x,y,r,d] of [[291,250,163,1],[600,126,59,-1],[694,242,77,-1],[525,290,44,-1]]){
        const color=d>0?gold:'#8ff8cc';
        cone(x-d*r*.89,y,r,r*.55,r*.55,r*.4,color,-d*1.57);
        ball(x,y,r,r*.96,r*.76,r*.74,color);
        ball(x-d*r*.27,y+r*.53,r*1.65,r*.4,r*.17,r*.12,cream);
        ball(x+d*r*.41,y+r*.22,r*1.66,r*.26,r*.27,r*.22,cream);
        ball(x+d*r*.49,y+r*.28,r*1.82,r*.14,r*.14,r*.14,ink);
      }
      end('minnows');
      return items;
    });
    for(const [id,bytes] of Object.entries(art)){
      const name=id==='banner'?'assets/img/friends.webp':'games/'+id+'/cover.webp';
      fs.writeFileSync(path.join(__dirname,'..',name),Buffer.from(bytes,'base64'));
    }
  }finally{await browser.close()}
}
if (require.main===module)render().catch(e=>{console.error(e);process.exitCode=1;});
module.exports=render;
