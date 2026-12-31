// Render the lobby illustrations with the same models and materials as the game.
// Usage: node tools/build_arcade_covers.cjs [id ...]
'use strict';
const path=require('node:path'),fs=require('node:fs');
const {setup}=require('../tests/helpers/extra-browser.cjs');
const root=path.resolve(__dirname,'..');
const games=['critterdrop','bubblepop','brickball','goldminer','ropefeast','snailquest','birdblast','petlink','candyland','fruitcut','snake','2048','tetris','shooter'];

async function run(){
  const {page,close}=await setup();
  try{
    await page.addScriptTag({path:path.join(root,'assets/js/arcade-3d.js')});
    await page.evaluate(()=>{
      const original=Arcade3D.image;
      Arcade3D.image=(key,size,...args)=>original(key,key.startsWith("tile:")?size:Math.max(310,size),...args);
    });
    for(const script of ['casual-sculptures','miner-rig','petlink-art','match-art'])
      await page.addScriptTag({path:path.join(root,'assets/js',script+'.js')});
    for(const id of process.argv.length>2?process.argv.slice(2):games){
      if(!games.includes(id))throw new Error('Unknown game '+id);
      const webp=await page.evaluate(poster,id);
      const bytes=Buffer.from(webp.split(',')[1],'base64');
      if(bytes.toString('ascii',8,12)!=='WEBP')throw new Error('Expected WebP encoding');
      fs.writeFileSync(path.join(root,'games',id,'cover.webp'),bytes);
      console.log(id,bytes.length);
    }
  }finally{await close();}
}

function poster(id){
  const board=document.createElement('canvas');board.width=1920;board.height=960;
  const g=board.getContext('2d'),T=CasualToys,D=Arcade3D;
  const {animal,berry,songbird,segment,drone,pilot}=ArcadeModels;
  g.scale(2,2);g.lineJoin='round';g.lineCap='round';
  const circle=(x,y,w,h,color,angle=0)=>{
    g.beginPath();g.ellipse(x,y,w,h,angle,0,2*Math.PI);g.fillStyle=color;g.fill();
  };
  const poly=(points,color,stroke=0)=>{
    g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
    if(stroke){g.strokeStyle=color;g.lineWidth=stroke;g.stroke();}
    else{g.fillStyle=color;g.closePath();g.fill();}
  };
  const xy=(x,y,scale,rot,fn)=>{
    g.save();g.translate(x,y);g.rotate(rot);g.scale(scale,scale);fn();g.restore();
  };
  const shadow=(x,y,w,h=w*.15)=>circle(x,y,w,h,'#20213a43');
  const gem=(x,y,n,color='#fffada')=>poly([[x,y-n],[x+n*.2,y-n*.25],[x+n*.72,y],[x+n*.2,y+n*.25],[x,y+n],[x-n*.2,y+n*.25],[x-n*.72,y],[x-n*.2,y-n*.25]],color);
  const paint=(model,x,y,r,angle=0)=>xy(x,y,r,angle,()=>D.paint(g,model,0,0,1));
  function ground(a,b,c){
    const sky=g.createLinearGradient(0,0,0,480);
    sky.addColorStop(0,a);sky.addColorStop(.65,b);sky.addColorStop(1,c);
    g.fillStyle=sky;g.fillRect(0,0,960,480);
    for(let i=1;i<37;i++)circle(i*269%985,i*547%478,3+i%7,3+i%7,'#fffae93b');
  }
  function flare(x,y,r,tint='#fffde2'){
    const glow=g.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,tint+'cb');glow.addColorStop(1,tint+'00');
    circle(x,y,r,r,glow);
  }
  function woods(dusk=false){
    if(dusk)ground('#776ac2','#f59ba5','#ffd89a');
    else ground('#57cae5','#fff5b4','#91ca80');
    circle(707,131,89,89,dusk?'#fff2d6':'#fff4a1');
    for(const [x,y] of [[78,174],[336,90],[882,150]]){
      for(const p of [-1,0,1])circle(x+p*42,y-4,41,p?22:35,'#fffbea');
      circle(x,y+8,93,17,'#fffbea');
    }
    for(let i=0;i<6;i++)circle(i*200,480,165,123+i*173%143,dusk?'#8e608b':'#58af9f');
    circle(480,548,708,175,dusk?'#714e7e':'#a7d858');
    for(let i=0;i<19;i++){
      const x=i*57,y=405+(i*37)%99;
      poly([[x,y+36],[x-9,y+21],[x-13,y],[x+2,y+22],[x+25,y+10],[x+9,y+36]],dusk?'#584577':'#569654');
      if(i%3===0){circle(x,y,11,11,'#fff8eb');circle(x,y,5,5,'#ffba36');}
    }
  }
  function toyNumber(x,y,side,value,rgb,angle=0,dark=false){
    xy(x,y,1,angle,()=>{
      shadow(0,side*.42,side*.44);
      paint(D.block(rgb,1,.36,-.1),0,0,side*.54);
      g.font='900 '+side*(String(value).length===4 ? .315:.46)+'px Arial';
      g.fillStyle=dark?'#282349':'#fffef0';g.textAlign='center';g.textBaseline='middle';
      g.fillText(String(value),0,-side*.034);
    });
  }
  if(id==='critterdrop'){
    woods();
    for(const [k,x,y,r,a] of [[1,88,277,105,-.28],[3,266,175,144,-.25],[2,720,135,119,.3],[4,856,291,125,.24],[7,488,255,221,.08],[0,226,359,105,-.2],[5,684,360,111,.24]]){
      shadow(x,y+r*.77,r*.75);paint(animal(k,k%2?1:-1),x,y,r,a);
    }
  }else if(id==='bubblepop'){
    ground('#1247aa','#24b4d4','#78ebd4');flare(447,197,300);
    for(let i=0;i<7;i++){
      g.strokeStyle='#ceffffaa';g.lineWidth=3;g.beginPath();g.arc(100+(i*257)%800,73+(i*163)%430,48+(i%3)*33,0,Math.PI*2);g.stroke();
    }
    for(const [x,y,r,c,p] of [[65,41,87,2],[208,61,83,3],[776,40,89,1],[895,129,78,4],[85,202,91,1],[249,190,102,0],[710,154,97,0],[481,40,98,4],[479,211,172,1,1],[788,286,82,3],[209,349,78,2]]){
      shadow(x,y+r*.54,r*.76,r*.46);paint(T.bubble(c,!!p),x,y,r);
    }
    for(let i=0;i<6;i++)circle(650-i*22,487-i*28,6,6,'#fffede');
    paint(T.bubble(0,false),575,390,80);
  }else if(id==='brickball'){
    ground('#191a50','#274792','#6645ac');flare(520,209,263,'#477bf5');
    xy(480,185,1,-.10,()=>{
      for(let i=0;i<13;i++){
        if(i===8||i===9)continue;
        const x=(i%5-2)*169,y=Math.floor(i/5)*94-115;
        paint(D.block(T.colors[i%5],1.84,.34,-.15),x,y,86);
        g.fillStyle='#251c3b';g.font='900 46px Arial';g.textAlign='center';g.fillText(String((i*7)%9+1),x,y+9);
      }
    });
    for(let i=0;i<8;i++){
      const x=197+67*i,y=464-i*40;
      circle(x,y,9+2*i,9+2*i,'#fff5c9');
    }
    flare(764,117,99);gem(764,117,74);gem(692,98,19);gem(847,183,19);
  }else if(id==='goldminer'){
    ground('#459ecc','#f6c266','#9c5049');
    for(let i=0;i<6;i++)circle(i*200,330,129,154+(i*59)%81,'#bc7647');
    g.fillStyle='#79423d';g.fillRect(0,293,960,192);
    for(let i=0;i<8;i++){
      const x=i*141;
      poly([[x,289],[x+137,289]],'#4b3535',48);
      poly([[x,283],[x+137,283]],'#b9713b',32);
      circle(x+14,282,7,7,'#6a4343');
    }
    xy(321,142,1.32,0,()=>{g.translate(-250,-151);MinerRig.crew(g,{angle:.49,length:162,t:.62,load:.38,joy:.65});});
    poly([[466,134],[575,54],[677,311]],'#293344',17);poly([[466,129],[575,49],[677,306]],'#96b5c6',9);
    circle(575,54,33,33,'#31425e');circle(575,54,16,16,'#a1c2c7');
    for(const d of [-1,1])poly([[677,285],[677+d*127,344],[677+d*99,416]],'#cce1dc',18);
    paint(MinerRig.mineral('gold'),675,349,140,-.18);paint(MinerRig.mineral('gem'),167,393,74,.07);
    paint(MinerRig.mineral('gold'),373,436,63,.26);paint(MinerRig.mineral('gem'),852,151,76,.22);
    gem(610,279,29);gem(869,86,23);
  }else if(id==='ropefeast'){
    woods(true);
    poly([[55,-70],[286,191],[446,-30]],'#75403e',23);
    g.setLineDash([13,8]);poly([[55,-70],[286,191],[446,-30]],'#ffdc93',12);g.setLineDash([]);
    shadow(654,432,165);xy(653,275,2.48,0,()=>T.monster(g,{x:0,y:0},0,false,true,false,-1));
    T.sweet(g,285,184,111);T.star(g,430,334,56);T.star(g,125,371,45);T.star(g,837,80,41);
  }else if(id==='snailquest'){
    woods();
    g.fillStyle='#a66a43';g.fillRect(0,392,994,120);
    for(let i=0;i<19;i++)poly([[i*57,401],[i*57,504]],'#edb567',52);
    for(const x of [67,490,928]){circle(x,452,10,10,'#aa623a');circle(x,449,7,7,'#ffd690');}
    g.fillStyle='#ffda83';g.fillRect(684,248,170,139);
    poly([[654,251],[771,148],[880,251]],'#bf4d35');
    circle(766,329,43,47,'#703846');g.fillStyle='#703846';g.fillRect(723,329,86,60);
    shadow(349,381,147);xy(329,230,3.64,.011,()=>T.snail(g,0,39,.56));T.star(g,598,249,64);T.star(g,130,95,42);
  }else if(id==='birdblast'){
    woods();
    for(const [x,y,r,c,a] of [[84,264,126,3,-.25],[845,237,133,4,.37],[242,276,169,2,-.23],[700,279,165,0,.28],[473,215,208,1,.045]]){
      shadow(x,y+r*.85,r*.72);paint(songbird(c),x,y,r,a);
    }
    gem(410,52,32);gem(675,69,26);
  }else if(id==='petlink'){
    ground('#322766','#43738e','#327964');
    for(const [x,y,c,a] of [[108,116,2,-.1],[843,348,1,.13],[489,277,0,-.08],[232,344,3,-.13],[693,129,3,.18]]){
      shadow(x,y+107,101);paint(PetLinkArt.sprite(c),x,y,121,a);
    }
    const route=[[258,234],[258,75],[599,75]];
    poly(route,'#9ffab277',32);poly(route,'#fffdc8',13);gem(258,75,32);
    for(const [x,y] of [[258,227],[600,75]])circle(x,y,9,9,'white');
  }else if(id==='candyland'){
    ground('#78347a','#c75d94','#7b3568');flare(487,219,316,'#ffa699');
    MatchArt.setTheme(id);
    for(const [x,y,c,r,a] of [[106,138,2,111,-.37],[825,114,3,117,.27],[174,318,1,176,-.31],[775,308,4,183,.27],[476,235,0,231,-.055]]){
      xy(x,y,1,a,()=>MatchArt.draw(g,{color:c},-r,-r,r*2));
    }
  }else if(id==='fruitcut'){
    ground('#102b3a','#23635d','#122935');
    for(let i=0;i<7;i++)poly([[i*147,0],[i*147,488]],'#08183039',34);
    flare(487,190,258,'#efff65');
    const fruit=(f,half=false)=>paint(ArcadeModels.fruit(f,half,false,460),f.x,f.y,f.r/.76,f.angle);
    fruit({x:142,y:157,angle:-.24,r:98,kind:'orange',life:.49,side:-1},true);
    fruit({x:789,y:145,angle:.35,r:89,kind:'kiwi',life:.45,side:1},true);
    fruit({x:743,y:372,angle:.6,r:76,kind:'peach'});
    fruit({x:204,y:372,angle:-.3,r:89,kind:'plum'});
    fruit({x:414,y:174,angle:-.39,r:174,kind:'melon',life:.8,side:-1},true);
    fruit({x:510,y:281,angle:-.37,r:179,kind:'melon',life:.46,side:1},true);
    poly([[60,439],[486,229],[888,43],[495,246]],'#ffe4a3');gem(298,332,37);
  }else if(id==='snake'){
    ground('#93cd51','#e9e86c','#86d370');
    for(let y=0;y<5;y++)for(let x=0;x<10;x++)if((x+y)%2){g.fillStyle='#fff7a055';g.fillRect(x*96,y*96,96,96);}
    const trail=[[-17,206],[101,163],[196,210],[204,321],[290,391],[403,378],[467,279],[489,170],[595,152]];
    trail.forEach(([x,y],i)=>{
      const last=i===trail.length-1;shadow(x,y+54,63);
      paint(segment(!last,i%2?0x1ba993:0x21955e,last ? .14:0),x,y,last?142:86);
    });
    shadow(826,225,84);paint(berry(0),823,142,120,.13);paint(berry(3),716,380,87,-.24);
  }else if(id==='2048'){
    ground('#283d75','#336a90','#2c4673');flare(484,224,325,'#edc7ff');
    for(const [x,y,n,v,c,t,d] of [[99,190,176,4,0xffdb9a,-.25,true],[857,191,184,16,0xff845a,.19],[213,330,214,128,0xd63d88,-.24],[737,336,218,64,0xf96755,.26],[482,194,336,2048,0xf79518,.03]]){
      toyNumber(x,y,n,v,c,t,d);
    }
  }else if(id==='tetris'){
    ground('#14133f','#363b7d','#313971');
    xy(469,269,.96,-.095,()=>{
      const rows=['..33......','.33.......','.......4..','2......444','222...1111','5555..2244'];
      rows.forEach((row,j)=>[...row].forEach((n,i)=>{
        if(n==='.')return;
        paint(D.block([0,0x37dfed,0xff932a,0x7bea68,0xe85a87,0xb191ff][n]),(i-4.5)*91,(j-2.9)*90,49);
      }));
      for(const x of [-46,46]){
        g.setLineDash([19,15]);poly([[x,-159],[x,-3]],'#ffdd9544',66);g.setLineDash([]);
        for(const y of [0,88])paint(D.block(0xffc429),x,y,49);
      }
    });
  }else if(id==='shooter'){
    ground('#11123d','#343785','#4c88c5');flare(683,112,180,'#6fe7ff');
    circle(813,363,140,140,'#5379b8');
    g.beginPath();g.ellipse(817,372,208,42,-.48,0,2*Math.PI);g.strokeStyle='#a7c5ebaa';g.lineWidth=17;g.stroke();
    for(let i=0;i<3;i++)paint(drone(0,Math.round(3*Math.sin(i))),119+i*344,112-i*4,i===2?113:90,.17);
    xy(385,279,2.36,.52,()=>{
      for(const d of [-1,1]){
        circle(42*d,55,10,44,'#65d8ff77');circle(42*d,51,5,27,'#cbfff6');
      }
      paint(pilot(3),0,0,80);
    });
    for(let i=0;i<4;i++)gem(528+i*48,128-i*28,24-i*3,'#fdd874');
  }
  for(const [x,y,n] of [[62,382,23],[826,61,17],[343,33,16],[900,262,25],[575,444,23]])gem(x,y,n);
  const out=document.createElement('canvas');out.width=960;out.height=480;
  const sink=out.getContext('2d');sink.imageSmoothingQuality='high';sink.drawImage(board,0,0,960,480);
  return out.toDataURL('image/webp',.952);
}
run().catch(error=>{console.error(error);process.exitCode=1;});
