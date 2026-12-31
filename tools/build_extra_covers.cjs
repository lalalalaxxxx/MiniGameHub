/* Render 2:1 title-free banners using the same game meshes as on the board.
 * Usage: node tools/build_extra_covers.cjs [game ...]
 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const source=path.join(root,'assets','js','extras');
const ids=process.argv.length>2?process.argv.slice(2):fs.readdirSync(source).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3));
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';

async function generate(){
  const browser=await chromium.launch({headless:true,executablePath:fs.existsSync(chrome)?chrome:undefined});
  try{
    const page=await browser.newPage();
    const script=file=>page.addScriptTag({path:path.join(source,file)});
    await script('../extra-3d.js');
    for(const id of ids){
      await script(id+'.js');
      if(id==='buildracer')await script('../extra-racer.js');
      const bytes=await page.evaluate(async id=>{
        const G=window.ExtraGames[id],A=window.Extra3D;
        const banner=document.createElement('canvas');banner.width=720;banner.height=360;
        const c=banner.getContext('2d'),{sin,cos,PI}=Math;
        c.imageSmoothingQuality='high';
        const print=c.fillText.bind(c);
        c.fillText=(s,...args)=>{if(/^[★▲✦♥◆]$/.test(s))print(s,...args);};
        // Foreground subjects are cropped from a staged pose, never from a page screenshot.
        function pose(s,left,top,w){
          c.save();c.scale(720/w,720/w);c.translate(-left,-top);
          G.draw(c,s,{time:.6,dt:0,reduced:true,cover:true});c.restore();
        }
        function shine(x,y,r){
          c.beginPath();for(let i=0;i<8;i++){const angle=i*PI/4,d=i%2?r*.25:r;c.lineTo(x+d*cos(angle),y+d*sin(angle));}
          c.closePath();c.fillStyle='#fff8d4';c.fill();
        }
        function dot(x,y,color,r){
          A.shadow(c,x+3,y+r*.83,r*1.05,r*.41);
          A.model(c,'dot'+color,x,y,110,110,[],m=>m.ball(0,0,0,50,50,50,color),r/50);
        }
        if(id==='buildracer'){
          const s=G.create(0);s.parts=G.blueprint(false);G.act(s,'start');
          for(let n=0;n<372;n++)G.step(s,1/120);
          s.car.boosting=true;
          pose(s,26,329,666);
        }
        if(id==='tankguard'){
          const s=G.create(4);s.grid=s.grid.map(()=>0);
          for(const k of [3,4,5,17,19,34,48,49,67,69,79,80])s.grid[k]=k%2?2:3;
          s.player.x=222;s.player.y=274;s.player.dir=1;
          s.enemies=[{x:353,y:243,dir:3,hp:1,enemy:true}];
          s.bullets=[{x:314,y:274,dir:1},{x:279,y:243,dir:3,enemy:true}];
          pose(s,153,189,280);
        }
        if(id==='boxtrail'){
          const s=G.create(0);s.p=16;s.boxes=[17];
          pose(s,159,340,405);
        }
        if(id==='bombergarden'){
          const s=G.create(0);s.bombs=[{x:2,y:1,time:1,range:2}];
          s.grid[14]=2;s.enemies=[{x:4,y:1,fx:4,fy:1,move:0,face:3,color:0}];
          pose(s,88,113,264);
        }
        if(id==='tripletown'){
          const s=G.create(0);s.board=Array(36).fill(0);
          [3,2,1,2,3,4,5,6,1,4,3,2].forEach((v,i)=>s.board[(Math.floor(i/4)+1)*6+1+i%4]=v);
          pose(s,150,313,420);
        }
        if(id==='trafficpark'){
          const s=G.create(0);s.cars=[
            {id:0,axis:'h',len:2,x:2,y:2},{id:1,axis:'v',len:3,x:1,y:1},
            {id:2,axis:'v',len:3,x:4,y:1},{id:3,axis:'h',len:2,x:2,y:1},{id:4,axis:'h',len:2,x:2,y:3}];
          pose(s,144,284,432);
        }
        if(id==='mushroomwar'){
          const s=G.create(0);s.nodes=s.nodes.slice(0,2);
          Object.assign(s.nodes[0],{x:227,y:300});Object.assign(s.nodes[1],{x:409,y:275});
          pose(s,140,191,356);
          for(const [x,y] of [[176,298],[544,247]]){
            c.fillStyle='#ffed87';c.font='bold 41px sans-serif';c.textAlign='center';print('★',x,y+11);
          }
        }
        if(id==='fireice'){
          const s=G.create(0);
          Object.assign(s.chars[0],{x:314,y:620,ground:false});
          Object.assign(s.chars[1],{x:394,y:648,face:-1});
          pose(s,211,537,295);
        }
        if(id==='slingblocks'){
          const s=G.create(0);
          s.bodies.forEach(b=>b.x-=161);
          s.ball={x:219,y:546,r:19};
          s.trail=Array.from({length:10},(_,i)=>({x:151+i*6,y:574-i*3}));
          pose(s,36,495,414);
        }
        if(id==='mirrorlight'){
          const s=G.create(0);G.act(s,'rotate',{index:0});
          pose(s,40,408,580);
        }
        if(id==='firefly'){
          const s=G.create(0);s.mask|=1<<4;pose(s,62,296,596);
        }
        if(id==='starpath'){
          const s=G.create(5);for(const node of G.solve(s).slice(0,7))G.act(s,'visit',{node});
          pose(s,48,251,624);
        }
        if(id==='colorsort'){
          const s=G.create(5);pose(s,76,165,568);
        }
        if(id==='waterworks'){
          const s=G.create(0);
          s.ducks=[{x:12,y:17},{x:20,y:14}];
          G.act(s,'dig',{path:[{x:181,y:201},{x:252,y:371},{x:360,y:420},{x:462,y:483}]});
          pose(s,147,292,358);
          c.beginPath();c.moveTo(63,-10);c.lineTo(210,157);c.lineTo(420,251);c.lineTo(650,392);
          c.strokeStyle='#50c4f3';c.lineWidth=47;c.lineJoin='round';c.stroke();
          for(let i=0;i<7;i++)dot(118+i*67,85+i*50,'#99eeff',10+i%3*4);
        }
        if(id==='zumapath'){
          const s=G.create(0);s.chain=[];pose(s,194,517,305);
          ['#e85383','#fa6744','#ffda69','#5598ff','#bb71e0','#fa6744','#ffda69'].forEach((color,i)=>{
            dot(48+104*i,67+65*(1-sin(PI*i/6)),color,45);
          });
        }
        for(const [x,y,r]of [[58,37,17],[78,60,9],[613,291,18],[643,256,10],[641,62,12]])shine(x,y,r);
        const blob=await new Promise(resolve=>banner.toBlob(resolve,'image/webp',.9));
        if(blob.type!=='image/webp')throw Error('WebP encoding not available');
        return [...new Uint8Array(await blob.arrayBuffer())];
      },id);
      fs.writeFileSync(path.join(root,'games',id,'cover.webp'),Buffer.from(bytes));
      console.log(id,bytes.length);
    }
  }finally{await browser.close();}
}
generate().catch(error=>{console.error(error);process.exitCode=1;});
