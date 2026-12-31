// Shared cut-paper illustrations, including the real quiet-book outfits.
'use strict';
const fs=require('node:fs'),path=require('node:path');
global.window={};
require('../games/quietbook/art.js');
const A=window.BookArt;
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const ellipse=(x,y,w,h,c)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
const rect=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const line=(d,c,w)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
const fill=(d,c)=>`<path d="${d}" fill="${c}"/>`;
const g=(x,y,a,s,body)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${body}</g>`;
const item=(id,x,y,s=1,a=0)=>g(x,y,a,s,g(-50,-50,0,1,A.shape(A.catalog[id])));
const star=(x,y,s=1,c='#fff3ae')=>g(x,y,3,s,fill('M0-26Q2-3 19 0Q2 2 0 26Q-2 2-19 0Q-2-2 0-26',c));
const ink='#3d3b60',cream='#fff5d8',red='#f4515c',gold='#ffc13c',blue='#40b2e8',green='#36a486';
function poster(id,from,to,art){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 320">
    <defs>
      <linearGradient id="bg" x2="0.2" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>
      <pattern id="dots" width="31" height="31" patternUnits="userSpaceOnUse"><circle cx="4" cy="5" r="2.9" fill="white" opacity=".23"/></pattern>
      <filter id="shadow" x="-25%" width="150%" y="-25%" height="160%"><feDropShadow dx="1" dy="8" stdDeviation="2.8" flood-color="#481e54" flood-opacity=".19"/></filter>
    </defs>
    ${rect(0,0,640,320,0,'url(#bg)')}${rect(0,0,640,320,0,'url(#dots)')}
    <path d="M0 264Q125 191 309 258T640 216V320H0Z" fill="#fff" opacity=".19"/>
    ${star(64,81,1.15)}${star(578,201,1.2)}${star(119,231,.62,'white')}${star(532,55,.76,'white')}
    <g filter="url(#shadow)">${art}</g>
  </svg>\n`;
  fs.writeFileSync(path.join(__dirname,'..','games',id,'cover.svg'),svg);
}
const eyes=(x,y,s=1)=>g(x,y,0,s,circle(-28,0,7,ink)+circle(28,0,7,ink)+circle(-30,-2,2,'white')+circle(26,-2,2,'white')+line('M-10 12Q0 24 10 12',ink,4)+ellipse(-45,13,10,6,'#ff98a0')+ellipse(45,13,10,6,'#ff98a0'));
const bear=(x,y,s=1)=>g(x,y,0,s,circle(-57,-43,30,'#af5f49')+circle(57,-43,30,'#af5f49')+circle(-57,-43,18,'#fed795')+circle(57,-43,18,'#fed795')+ellipse(0,0,80,69,'#e59150')+ellipse(0,18,34,29,'#ffe7b2')+eyes(0,0,1.2)+ellipse(0,5,11,7,ink));
const pastry=(x,y,s)=>g(x,y,0,s,ellipse(0,45,104,26,'#8595bb')+ellipse(0,38,105,25,'white')+rect(-86,-33,172,80,17,'#ec9856')+rect(-86,-2,172,18,4,'#fff8e5')+ellipse(0,-34,86,23,'#ff8eab')+rect(-86,-35,172,21,10,'#ff8eab')+repeat(7,i=>circle(-72+i*24,-14,12,'#ff8eab'))+item('berry',-28,-52,.56,-10)+item('berry',22,-53,.58,13));
poster('fairshare','#ff9c98','#ffe9b7',bear(183,134,.87)+bear(457,134,.87)+pastry(319,181,1.43));
poster('quietbook','#ffbd83','#ffebd1',[
  ['fairy',1,'moon-dress','moon-hat','wand',.67,36],
  ['snow',0,'ice-dress','ice-hat','scarf',.67,410],
  ['autumn',0,'maple-dress','maple-hat','bag-green',.85,227],
].map(([theme,who,top,hat,accessory,s,x])=>g(x,theme==='autumn'?18:58,0,s,A.character(theme,who,{hair:0,face:who,slots:{top,hat,accessory}},'stand',false))).join(''));
const letter=(x,y,a,s)=>g(x,y,a,s,rect(-139,-75,278,166,15,'#f07e7c')+fill('M-139 77L0-28 139 77V88H-139Z','#f7ba83')+fill('M-136-74L0 40 136-74Z','#ffefc7')+fill('M0 48C-48 23-14-9 0 13C14-9 48 23 0 48',red));
poster('sentencepost','#72b7eb','#efdcff',line('M-15 172Q96 39 192 165M509 75Q558 109 671 5',cream,7)+letter(468,130,23,.68)+letter(305,151,-10,1.2)+star(101,198,1.5));
poster('bearclock','#ffc35f','#ffecb8',bear(185,161,1.14)+g(395,161,8,1,circle(0,0,123,'#c46939')+circle(0,-3,116,gold)+circle(0,-4,100,'#fff9dd')+repeat(12,i=>g(0,-4,i*30,1,line('M0-87V-76',ink,7)))+line('M0-59V0',red,12)+line('M0 0L49 21','#21548d',18)+circle(0,0,12,ink)));
const card=(x,y,a,color,s,art)=>g(x,y,a,s,rect(-81,-95,162,190,20,'#e5ceac')+rect(-81,-102,162,190,20,'#fff9e1')+rect(-70,-91,140,168,14,color)+art);
poster('memory','#9172da','#fbbee6',card(182,164,-12,'#ffe9b5',1,item('bunny',0,-4,1.36))+card(453,165,13,'#ffe9b5',1,item('bunny',0,-4,1.36))+card(316,151,2,'#7952ba',1.11,item('star-toy',0,-6,1.25)));
poster('hanzi','#57b99d','#d6f8b8',card(236,167,-9,'#d7f7b5',1.24,item('sunflower',0,0,1.45))+
  g(377,133,-8,1,line('M52 52L132 132',ink,30)+line('M67 67L131 131','#d98437',23)+circle(0,0,94,ink)+circle(0,0,83,'#a5ecfa')+line('M-54-14Q-39-59 12-61','white',12)+eyes(0,16,.95)));
const puzzle=(x,y,a,c)=>g(x,y,a,1,rect(-82,-73,164,164,19,'#874076')+rect(-82,-84,164,164,19,c)+circle(78,-1,33,c)+circle(0,-83,30,c)+eyes(0,8,1));
poster('wordbuilder','#79b6ee','#dbc4ed',puzzle(210,176,-11,'#ffba4c')+puzzle(435,170,12,'#e59ce9'));
const crate=(x,y,s)=>g(x,y,-3,s,rect(-45,-37,90,83,7,'#965939')+rect(-40,-31,80,71,5,'#d8a663')+line('M-33-25L33 32M33-25L-33 32','#fff2a6',8));
const wheel=(x,y)=>circle(x,y,23,ink)+circle(x,y,11,cream);
poster('mathtrain','#64c8f3','#ffeeac',line('M-10 255H690','#59405c',18)+line('M-10 249H690','#fff2d0',6)+circle(413,60,31,'white')+circle(358,42,20,'white')+
  line('M86 201H565',ink,15)+rect(348,134,189,84,19,red)+rect(358,60,104,88,7,red)+rect(372,72,74,58,6,'#fff3c4')+rect(343,46,137,20,6,ink)+rect(482,74,33,60,4,ink)+rect(471,71,55,17,6,gold)+circle(525,161,16,gold)+rect(85,134,236,84,13,green)+crate(142,130,.84)+crate(222,130,.84)+crate(182,74,.77)+[124,273,392,506].map(x=>wheel(x,223)).join(''));
const awning=repeat(9,i=>g(i*49+124,32,0,1,rect(-25,-3,50,57,0,i%2?cream:red)+circle(0,53,25,i%2?cream:red)));
poster('englishshop','#5fc9ba','#e9fab8',rect(119,64,405,187,11,'#ffdb8b')+rect(135,92,375,148,6,'#fff3d4')+awning+bear(228,181,.9)+item('apple',355,183,1.18)+item('banana',435,181,1.24)+rect(88,223,464,35,14,'#b86639')+rect(84,215,472,24,10,'#ffb558'));
poster('market','#ffbb54','#fff2aa',item('carrot',404,125,2,-12)+item('apple',264,126,1.96,-12)+item('broccoli',336,105,1.6,18)+fill('M173 155H468L441 265H200Z',red)+rect(159,139,323,32,13,'#b82c47')+repeat(6,i=>rect(215+39*i,185,17,57,7,'#ffb372'))+line('M171 153L239 60H391L459 153',ink,17)+circle(171,153,11,gold)+circle(459,153,11,gold));
const tube='M-20 170H156V84H298V227H454V151H525';
poster('pipes','#64cd9d','#dfff98',line(tube,'#8a6551',64)+line(tube,cream,52)+line(tube,'#2593ce',40)+line(tube,'#48dcff',25)+[156,298,454].map((x,i)=>circle(x,[170,84,227][i],34,'#00739e')+circle(x,[170,84,227][i],26,'#3cdbf2')+circle(x-7,[161,75,218][i],7,'white')).join('')+item('sunflower',524,141,1.68));
const polygon=(pts,c)=>`<polygon points="${pts}" fill="${c}" stroke="#fff7d6" stroke-width="6" stroke-linejoin="round"/>`;
poster('tangram','#599cca','#90ddd7',polygon('171,73 308,73 308,210',red)+polygon('318,175 318,35 458,175',gold)+polygon('176,187 480,187 427,247 228,247','#8052ac')+polygon('214,60 214,17 272,39','#fff2bf')+line('M88 264Q120 245 152 264T216 264T280 264T344 264T408 264T472 264T536 264','white',11));
const drum=(x,y,s,a,c)=>g(x,y,a,s,rect(-101,-50,202,104,25,c)+ellipse(0,49,100,35,c)+line('M-91 40L-67-27-35 66 1-17 36 64 70-28 89 36',cream,7)+ellipse(0,-41,103,41,ink)+ellipse(0,-48,101,41,cream)+ellipse(0,-48,86,28,'#ffe698'));
poster('rhythm','#916bdc','#eaaaed',drum(425,169,.97,16,'#248dbe')+drum(222,187,1.12,-13,red)+line('M264 112L391 33M367 102L200 29','#be7747',15)+circle(264,112,22,gold)+circle(367,102,22,gold));
const jar=(x,y,a,c)=>g(x,y,a,1,rect(-76,-65,152,163,28,c)+rect(-85,-84,170,34,12,cream)+ellipse(-48,-13,10,20,'#ffffff88')+eyes(0,23,1.07));
poster('colormix','#abc4fc','#ffccbf',jar(171,157,-16,'#ff6669')+jar(458,157,15,'#53b9fa')+jar(315,163,-3,'#ffce4d'));
