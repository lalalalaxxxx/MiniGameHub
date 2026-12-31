/* Pure level rules shared by the learning games and their regression tests. */
(function(root){
  'use strict';
  function random(seed){let a=seed>>>0;return ()=>{a=(a*1664525+1013904223)>>>0;return a/4294967296;};}
  function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  const rotate=m=>((m<<1)&15)|(m>>3);
  const foods=[{id:'apple',name:'苹果',kind:'fruit',color:'red',price:2},{id:'banana',name:'香蕉',kind:'fruit',color:'yellow',price:1},{id:'carrot',name:'胡萝卜',kind:'veg',color:'orange',price:1},{id:'broccoli',name:'西兰花',kind:'veg',color:'green',price:2},{id:'bread',name:'面包',kind:'grain',color:'yellow',price:3},{id:'rice',name:'米饭',kind:'grain',color:'white',price:2},{id:'egg',name:'鸡蛋',kind:'protein',color:'yellow',price:1},{id:'fish',name:'小鱼饼',kind:'protein',color:'orange',price:3}];
  // Longer routes turn back through the board. Tees connect side gardens.
  const gardens=[
    [5,[0,1,6,11,12,7,8,13,18,17,16,21,22,23,24],[]],
    [6,[0,6,12,13,14,8,9,10,16,22,21,20,26,32,33,34,35],[[10,11]]],
    [6,[0,1,2,8,14,13,19,25,26,20,21,15,16,22,28,27,33,34,35],[[8,9,10,11],[22,23]]],
  ];
  function pipes(level,seed){
    if(level>2){
      const [n,main,branches]=gardens[level-3],r=random(seed);
      const solution=Array(n*n).fill(0),targets=[];
      for(const path of [main,...branches]){
        path.slice(1).forEach((i,k)=>{
          const prev=path[k],d=i-prev;
          solution[prev]|=d===1?2:d===-1?8:d===n?4:1;
          solution[i]|=d===1?8:d===-1?2:d===n?1:4;
        });
        solution[path.at(-1)]|=2;targets.push(path.at(-1));
      }
      solution[0]|=8;
      const cells=solution.map(m=>{
        if(!m)return r()<.44?0:[3,5,6,9,10][Math.floor(r()*5)];
        for(let i=Math.floor(r()*4);i>0;i--)m=rotate(m);return m;
      });
      if(cells[0]===solution[0])cells[0]=rotate(cells[0]);
      return {n,solution,cells,targets};
    }
    const r=random(seed),n=level+3,route=[0];let x=0,y=0;if(level===2){while(x<n-1)route.push(++x);while(y<n-1)route.push((++y)*n+x);}else while(x<n-1||y<n-1){if(x<n-1&&(y===n-1||r()<.5))x++;else y++;route.push(y*n+x);}
    const solution=Array(n*n).fill(0);route.forEach((p,i)=>{let m=i===0?8:0;for(const q of [route[i-1],route[i+1]]){if(q===undefined)continue;m|=q===p+1?2:q===p-1?8:q===p+n?4:1;}if(i===route.length-1||level===2&&p===n-1)m|=2;solution[p]=m;});
    const cells=solution.map(m=>{if(!m)return r()<.3?0:[3,5,9][Math.floor(r()*3)];let v=m;for(let k=Math.floor(r()*4);k>0;k--)v=rotate(v);return v;});
    return {n,cells,solution,targets:level===2?[n-1,n*n-1]:[n*n-1]};
  }
  function water(s){const seen=new Set(),queue=[];if(s.cells[0]&8){queue.push(0);seen.add(0);}while(queue.length){const p=queue.shift(),x=p%s.n,y=Math.floor(p/s.n);for(const [dx,dy,bit,back] of [[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]]){const nx=x+dx,ny=y+dy,q=ny*s.n+nx;if(nx<0||ny<0||nx>=s.n||ny>=s.n||!(s.cells[p]&bit)||!(s.cells[q]&back)||seen.has(q))continue;seen.add(q);queue.push(q);}}return [...seen];}
  function watered(s){const wet=water(s);return s.targets.every(i=>wet.includes(i)&&(s.cells[i]&2));}
  const pieces=[{name:'大三角一',points:'-60,-60 60,-60 -60,60',color:'#f47954'},{name:'大三角二',points:'-60,-60 60,-60 -60,60',color:'#ffbd3b'},{name:'中三角',points:'-42,-42 42,-42 -42,42',color:'#40ad77'},{name:'小三角一',points:'-30,-30 30,-30 -30,30',color:'#398fdf'},{name:'小三角二',points:'-30,-30 30,-30 -30,30',color:'#a87dea'},{name:'正方形',points:'-30,-30 30,-30 30,30 -30,30',color:'#f89c60'},{name:'平行四边形',points:'-60,-30 0,-30 60,30 0,30',color:'#23b6bf'}];
  const tangrams=[{name:'小房子',slots:[[250,230,0],[250,230,180],[250,170,45],[130,189,45],[130,232,45],[130,262,0],[250,320,0]]},{name:'小帆船',slots:[[190,140,180],[310,140,270],[352,242,0],[220,230,270],[280,230,90],[160,230,0],[250,230,0]]},{name:'小狐狸',slots:[[250,220,0],[250,220,180],[352,238,0],[220,70,180],[280,70,270],[250,130,0],[250,310,0]]}];
  tangrams.push(
    {name:'风车',slots:[[160,100,180],[340,280,0],[322,118,270],[190,250,90],[130,250,180],[250,190,0],[250,280,90]]},
    {name:'小树',slots:[[190,200,180],[310,200,270],[250,140,45],[190,290,180],[310,290,270],[250,290,0],[250,350,0]]},
    {name:'小火车',slots:[[190,230,0],[190,230,180],[327,248,270],[310,140,90],[370,140,0],[160,140,0],[251,321,0]]}
  );
  function robot(level){
    const trails=[
      [20,4,[5,6,7,11,13,18,21]],
      [4,20,[1,3,6,13,16,18,21]],
      [12,24,[5,6,7,8,13,16,18,20]],
    ];
    if(level>=3){
      const [goal,key,walls]=trails[level-3];
      return {n:5,start:{x:0,y:0,dir:1,key:false},goal,key,walls,warm:true};
    }
    return {n:5,start:{x:0,y:0,dir:1,key:false},goal:level===0?12:24,key:level===2?22:-1,walls:level===0?[3,8,13]:level===1?[6,7,8,11,16,18]:[5,6,7,8,11,16,18]};}
  function runRobot(map,code){let p={...map.start};const path=[{...p}],steps=code.flatMap(c=>c==='double'?['forward','forward']:[c]);for(const c of steps){if(c==='left')p.dir=(p.dir+3)%4;else if(c==='right')p.dir=(p.dir+1)%4;else if(c==='forward'){const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][p.dir],x=p.x+dx,y=p.y+dy;if(x<0||y<0||x>=map.n||y>=map.n||map.walls.includes(y*map.n+x))return {ok:false,reason:'前面有障碍，调整一下指令再试。',path};p={...p,x,y};if(y*map.n+x===map.key)p.key=true;}path.push({...p});}return {ok:p.y*map.n+p.x===map.goal&&(map.key<0||p.key),reason:p.y*map.n+p.x===map.goal?'先找到钥匙，再回到小屋。':'还没到小屋，再添加几步指令吧。',path};}
  function shopping(level,seed){const r=random(seed),chosen=shuffle(foods,r).slice(0,[2,3,4,5,6,7][level]);return chosen.map(f=>({id:f.id,quantity:level===0?1:1+Math.floor(r()*2)}));}
  function bento(level){return [{fruit:1,veg:1,grain:1,protein:1},{fruit:2,veg:1,grain:1,protein:1},{fruit:1,veg:2,grain:1,protein:2}][level];}
  const detectives=[{id:'apple',clue:'红红的，圆圆的，树上结出的水果。'},{id:'carrot',clue:'橙色、长长的，小兔爱吃的蔬菜。'},{id:'banana',clue:'弯弯的，黄色的，需要剥皮的水果。'},{id:'broccoli',clue:'绿绿的，看起来像一棵小树。'},{id:'teddy',clue:'软软的，有圆耳朵，可以抱着睡觉。'},{id:'train',clue:'一节接一节，沿着铁轨向前走。'},{id:'snowman',clue:'用雪堆起来的朋友，天气热了会融化。'},{id:'sunflower',clue:'黄色花瓣，名字里藏着太阳。'}];
  function detective(level,seed,round){const r=random(seed^Math.imul(round+1,0x9e3779b9)),target=shuffle(detectives,random(seed))[round%detectives.length],options=shuffle([target,...shuffle(detectives.filter(x=>x!==target),r).slice(0,3)],r);return {target,options,kind:['shadow','crop','clue'][level]};}
  function pattern(level,seed,round){const r=random(seed^Math.imul(round+1,0x9e3779b9)),symbols=shuffle(['●','▲','■','★'],r);let values,answer,rule;if(level===2){const start=1+Math.floor(r()*4),step=1+Math.floor(r()*3);values=Array.from({length:5},(_,i)=>start+i*step);answer=start+5*step;rule=`每一节都比前一节多 ${step}。`;}else{const unit=level===0?[symbols[0],symbols[1]]:r()<.5?[symbols[0],symbols[0],symbols[1]]:[symbols[0],symbols[1],symbols[2]];values=Array.from({length:level===0?5:8},(_,i)=>unit[i%unit.length]);answer=unit[values.length%unit.length];rule=`重复的小组是 ${unit.join('、')}。`;}
    const options=shuffle(level===2?[answer,answer+1,answer+2,answer-1]:symbols,r);return {values,answer,rule,options};}
  function memory(level,seed){
    const r=random(seed);
    if(level>=3){
      const count=[6,7,8][level-3],pool=shuffle(detectives,r);
      return shuffle(Array.from({length:count},(_,pair)=>[0,1].map(side=>{
        const n=pair+2;
        const id=level===3?pool[pair].id:level===4?(side?String(n):String(1+pair)+'＋1'):(side?String(10-n):String(n));
        return {pair,side,id,name:level===3?'':level===4?(pair+1)+' 加一等于 '+n:n+' 和 '+(10-n)+' 凑成十'};
      })).flat(),r);
    }
    const count=[3,4,6][level],ids=shuffle(detectives.map(x=>x.id),r);const animals=[['🐰','carrot','小兔和胡萝卜'],['🐱','fish','小猫和鱼'],['🐒','banana','小猴和香蕉'],['🐼','bamboo','熊猫和竹子']];return shuffle(Array.from({length:count},(_,i)=>[0,1].map(side=>({pair:i,side,id:level===0?ids[i]:level===1?animals[i][side]:i+1,name:level===1?animals[i][2]:''}))).flat(),r);}
  function bridge(level){
    const sites=[
      {n:7,pillarBudget:2,span:3,foundations:[1,2,4,5,6]},
      {n:8,pillarBudget:3,span:2,foundations:[1,2,3,4,5,6,7]},
      {n:9,pillarBudget:2,span:3,foundations:[1,2,3,4,5,6,7,8]},
    ];
    if(level>=3){
      const site=sites[level-3];
      return {...site,plankBudget:site.n};
    }
    const n=[4,6,8][level];return {n,plankBudget:n,pillarBudget:n/2-1,foundations:Array.from({length:n/2-1},(_,i)=>(i+1)*2)};}
  function bridgeCheck(map,deck,supports){const gap=deck.findIndex(v=>!v);if(gap>=0)return {ok:false,at:gap,reason:'桥面还有缺口，小车还不能过去。'};const stops=[0,...supports.map((v,i)=>v?i:0).filter(Boolean),map.n].sort((a,b)=>a-b);for(let i=1;i<stops.length;i++)if(stops[i]-stops[i-1]>(map.span||2))return {ok:false,at:stops[i-1]+1,reason:'这里悬空超过 '+(map.span||2)+' 块木板，需要加桥墩。'};return {ok:true,at:map.n,reason:'桥面连起来了，桥墩也撑稳了！'};}
  function rhythm(level,seed){const r=random(seed);return Array.from({length:[4,6,8,9,10,12][level]},()=>Math.floor(r()*4));}
  const api={random,shuffle,rotate,foods,pipes,water,watered,pieces,tangrams,robot,runRobot,shopping,bento,detectives,detective,pattern,memory,bridge,bridgeCheck,rhythm};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.LearningCore=api;
})(typeof window==='undefined'?globalThis:window);
