import {table} from './table.js';

// The foreground canvas only draws guidance, counters and aim lines. The
// original rule renderers are kept for devices without a working WebGL context.
export function islands(board, ctx, id, refresh) {
  const stage = table(600,600, id==='cushion' ? .14 : .52);
  if (!stage) return;
  const {ball,box,disk,hoop,cone,shade,rock,pine,buddy,flower} = stage;
  const {text,dot,line,face,range,bar,arrows} = Arcade;
  const red='#ff5161', blue='#297bee', ink='#173451', gold='#ffb21a', white='#fff7dd';
  const themes = {
    twinhike:['#3ab9c1','#a3eacf'],den:['#719680','#32576c'],
    leapfrog:['#24829a','#64cfbc'],fourfall:['#72b4ff','#e9e5ff'],
    campfire:['#172252','#876aa3'],mooninn:['#312557','#9f6394'],
    minnows:['#51e7ed','#055194'],cushion:['#3e212b','#af6942']
  };
  if(!themes[id]) return;
  board.before(stage.canvas);
  board.style.position='relative';
  const scene = board.parentNode;
  scene.style.background='linear-gradient('+themes[id].join(',')+')';
  function show(on){
    scene.dataset.models = on ? '3d' : '2d';
    stage.canvas.hidden=!on;
  }
  show(true);
  stage.canvas.addEventListener('webglcontextlost', e=>{e.preventDefault();show(false);refresh()});
  stage.canvas.addEventListener('webglcontextrestored', ()=>{show(true);refresh()});
  function flag(x,y,tint) {
    shade(x,y,28,20);
    disk(x-13,y,42,3,3,42,ink);
    ball(x-13,y,89,6,6,6,gold);
    box(x+8,y,65,20,5,16,tint,0,-.9);
  }
  function island(x,y,r,tint) {
    box(x,y+4,-20,r,r*1.135,14,'#934b37');
    box(x,y,-10,r,r*1.135,11,tint);
  }
  function hike(s) {
    const pos=i=>[77.5+i%6*89,66.5+Math.floor(i/6)*89];
    for(let i=0;i<30;i++) {
      const [x,y]=pos(i), wall=s.walls.includes(i);
      island(x,y,43,wall?'#44a36e': i===0?'#78d4ff':i===5?'#ffa9ae':(i+Math.floor(i/6))%2?'#e5ed98':'#cfeb77');
      if(wall) {
        shade(x,y,47,38,2);
        rock(x-10,y+10,21,31,33,30,'#657995');
        rock(x+14,y+21,13,20,22,18,'#90acb8');
        pine(x+14,y-10,1,20);
      } else if (i===0 || i===5) flag(x,y+14,i?red:blue);
      else if(i%3===2) flower(x-24,y-21,3,7,i%2?white:'#ff99ae');
      else if(i%4===1) {
        for(const d of [-1,1]) ball(x+23+4*d,y+22,6,3,3,9,'#7cbd57',-.48*d);
      }
    }
    for(const [i,d] of [[s.pos,-1],[s.b,1]]) {
      const [x,y]=pos(i), share=s.pos===s.b;
      disk(x+(share?d*19:0),y+11,5,share?20:33,share?22:35,4,d===1?red:blue);
      buddy('rabbit',x+(share?d*19:0),y+19,share?19:29,8,d===1?'#ffa99a':'#dafbff');
    }
    bar(arrows);
  }
  function woodland(s){
    const frog=id==='leapfrog', open=Arcade.games[id].targets(s);
    for(let i=0;i<25;i++){
      const x=88+i%5*106, y=88+Math.floor(i/5)*106;
      const target=open.includes(i),selected=i===s.sel,last=i===s.last;
      if(frog){
        shade(x,y,62,59,-8);
        disk(x,y,0,48,54,5,selected?gold:target?'#fff6ac':i%3?'#8cd65c':'#70c956');
        for(const d of [-1,1]) ball(x+31*d,y+11,5,13,3,1,'#d7ff83',0,0,d*.6);
        if(s.frogs.includes(i))buddy('frog',x,y+22,35,6);
        else if(!target&&i%6===0)flower(x+23,y-22,7,13,'#ff9fb5');
      }else{
        island(x,y,51,selected?gold:target?'#90edb3':last?'#ff9a96':i%2?'#f8d79e':white);
        if(i===2||i===22)flag(x,y+14,i===2?red:blue);
        const v=s.board[i];
        if(v){
          shade(x,y,54,56,2);
          disk(x,y,8,45,50,7,v>0?blue:red);
          buddy(['','rabbit','cat','bear','wolf'][Math.abs(v)],x-3,y+22,31,14);
          dot(x+28,y+24,19,white,ink,2);
          text(Math.abs(v),x+28,y+24,25);
        }
      }
      if(target) {
        hoop(x,y+5,11,42,48,39,'#fff799');
        dot(x,y+2,10,'#25634e',white,3);
      }
    }
    if(frog) for(let i=0;i<5;i++)flower(22+i*133,582,1,14,'#ff9bb3');
  }
  function clouds(s,aim) {
    for (const x of [40,270,550]) {
      for(let i=-1;i<=1;i++)ball(x+i*44,578,-50,53,42,i===0?64:41,'#fff7fe');
    }
    for (const x of [60,540]) box(x,300,-28,46,290,21,'#33467c');
    box(300,299,-30,290,291,29,'#33467c');
    for(let i=0;i<42;i++){
      const x=60+i%7*80, y=100+Math.floor(i/7)*80;
      const v=s.board[i], focus=aim&&Math.floor((aim.x-20)/80)===i%7;
      disk(x,y,2,35,40,4,focus?'#879ed9':'#192753');
      if(v){
        ball(x,y+10,18,33,37,18,v===1?'#ff627f':'#4aaaff');
        face(x,y,35);
        if (s.last===i) hoop(x,y+13,25,33,39,28,gold);
      } else if (focus && (i>=35 || s.board[i+7])) dot(x,y,22,'#ff8a94cb',white,3);
      if(i<7&&!v)text('↓',x,25,30,ink);
    }
  }
  function pool(s,aim) {
    box(300,300,-10,265,267,10,'#0e896d');
    for(const d of [-1,1]){
      for(const side of [false,true]){
        const beam=(p,h,r,c)=>box(side?p:300,side?300:p,h,side?r:231,side?231:r,7,c);
        beam(300+d*272,6,28,'#9b4833');
        beam(300+d*249,12,9,'#12a478');
        for(let j=1;j<8;j++) {
          const x=60+60*j, y=300+d*273;
          rock(side?y:x,side?x:y,15,5,7,3,'#ffdd92');
        }
      }
    }
    for(const x of [62,538])for(const y of [62,538]){
      const r=40-s.l*1.5;
      disk(x,y,15,r+5,r+5,4,'#e5ac58');
      disk(x,y,20,r,r,2,'#101a2a');
    }
    dot(300,300,57,null,'#ffffff30',2);
    line(47,300,553,300,'#ffffff30',2);
    if (!s.rolling && !aim) {
      const [a,b]=s.balls;
      for (let i=1;i<20;i++) {
        const u=.09+.82*i/20;
        dot(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,2.7,'#ffffff99');
      }
    }
    for(const [i,b] of s.balls.entries())if(!b.sunk) {
      shade(b.x,b.y,32,33);
      ball(b.x,b.y+3,22,22,22,22,i?red:white);
      if(i){dot(b.x,b.y,11,white);text('1',b.x,b.y,16,ink)}
      dot(b.x-8,b.y-10,4,'#fffc');
    }
    if (!s.rolling&&aim) {
      const [a,b]=s.balls, dx=aim.x-a.x,dy=aim.y-a.y, len=Math.hypot(dx,dy);
      if (len<12)return;
      const ux=dx/len,uy=dy/len;
      let x=a.x,y=a.y;
      for(let i=0;i<70;i++) {
        x+=ux*9; y+=uy*9;
        if(x<65||y<65||x>535||y>535)break;
        const d=Math.hypot(b.x-x,b.y-y);
        if(d<=44){
          dot(x,y,22,'#fff3',white,2);
          line(b.x,b.y,b.x+(b.x-x)*2,b.y+(b.y-y)*2,'#fff9',4);
          break;
        }
        if(i>2)dot(x,y,2.6,white);
      }
      line(a.x-ux*31,a.y-uy*31,a.x-ux*145,a.y-uy*145,'#ffcc7d',10);
      line(a.x-ux*31,a.y-uy*31,a.x-ux*42,a.y-uy*42,white,10);
      line(182,575,418,575,'#0006',12);
      line(182,575,182+236*Math.min(1,len/465),575,gold,10);
    }
  }
  function sea(s) {
    for(let j=0;j<20;j++){
      const x=(37+j*91)%600, y=548+24*Math.cos(j);
      rock(x,y,-48,49,36,33,'#20668d');
      for(let i=-1;i<2;i++) ball(x+i*9,y,-32,8,10,60+31*Math.sin(j),['#26baa8','#fd7374','#17a6a1'][j%3],-i*.23,-.85);
      dot((j*79)%600,600-(j*61+s.t*22)%600,3+j%5,null,'#ffffff63',2);
    }
    function fish(x,y,r,d,bad,player) {
      const tint=bad?'#ff5149':player?'#ffac13':'#89f2cf';
      const h=player?70:0, cy=y+stage.sin*h;
      ball(x,cy,h,r*.81,r*.62,r*.53,tint);
      cone(x-d*r*.83,cy,h,r*.40,r*.46,r*.42,tint,-d*Math.PI/2+.2*Math.sin(s.t*14),.5);
      ball(x-d*r*.28,cy+r*.35,h+.38*r,r*.31,r*.14,r*.14,white,d*.18);
      if(bad) for(let j=-1;j<=1;j++)cone(x+j*r*.26,cy-.39*r,h,r*.19,r*.21,.38*r,ink,0,-.94);
      dot(x+d*r*.3,y-.09*r,r*.2,white);
      dot(x+d*r*.35,y-.09*r,r*.106,ink);
      if(player)hoop(x,cy,h,46+2*s.n,53+2*s.n,24,s.safe>s.t?gold:white);
    }
    for(const b of s.school)fish(b.x,b.y,b.bad?61:24,b.dir,b.bad,false);
    fish(s.x,s.y,40+s.n*2,s.tx<s.x?-1:1,false,true);
  }
  function night(s) {
    for(let i=0;i<35;i++) if(id==='campfire'||i*47%600<35) dot(i*47%600,i*107%430,1+i%3,'#fffa');
    if(id==='campfire'){
      const wet=s.rain.includes(s.n);
      ball(300,373,-129,355,179,148,'#32937a');
      for (let i=0;i<9;i++)pine(31+68*i,272+26*Math.cos(i),-20,32+i%3*8);
      buddy('bear',153,384,69,24);
      if(s.tent) {
        cone(409,368,83,120,105,104,s.tent===2?gold:'#f18353');
        if(s.tent===2)cone(409,446,69,52,50,74,ink);
        flag(410,368,red);
      } else {
        for (let i=0;i<6;i++)disk(417+80*Math.cos(i*1.047),359+56*Math.sin(i*1.047),32,9,9,23,'#ffde8d');
        text('搭营地',415,336,26,white);
      }
      for(let i=0;i<8;i++)rock(273+43*Math.sin(i*.785),394+33*Math.cos(i*.785),27,14,15,11,'#655d78');
      for(let j=-1;j<=1;j++)cone(273+13*j,393,52,24,27,j===0?63:41,j===0?gold:'#fa5e26',-.33*j,-.64);
      if(wet)for(let i=0;i<55;i++)line(i*67%600,126+i*97%260,i*67%600-8,144+i*97%260,'#bfeaff88',2);
      text('食物 '+s.food+'     木柴 '+s.wood+'     帐篷 '+s.tent+'/2',300,51,32,white);
      text(wet?'雨夜  ·  用两根柴':'晴夜  ·  用一根柴',300,104,24,'#ffdb92');
      range(s.goal,k=>dot(300+(k-(s.goal-1)/2)*31,456,11,s.rain.includes(k)?'#3889ef':gold,k===s.n?white:ink,k===s.n?5:2));
      bar(['食物 +4','木柴 +4',s.tent===2?'已搭好':'搭帐篷']);
    }else{
      s.guests.slice(s.n,s.n+2).forEach((g,i)=>{
        const x=163+274*i;
        box(x,132,-15,126,120,15,i?'#644583':'#ffeabb');
        for(let j=0;j<g.size;j++)buddy(['rabbit','cat','bear'][(s.n+j+i)%3],x+68*(j-(g.size-1)/2),143,33,1);
        text(i?'明天':'今天',x,51,25,i?white:ink);
        text(g.size+' 人住 '+g.days+' 晚',x,190,26,i?white:ink);
      });
      s.busy.forEach((n,i)=>{
        const x=i*180+120, ok=!n && i+1>=s.guests[s.n]?.size;
        box(x,412,-10,84,153,10,ok?'#8de5d1':'#b89ac9');
        box(x,393,11,66,70,12,'#965244');
        for(let j=0;j<=i;j++){
          const w=114/(i+1), bx=x+w*(j-i/2);
          box(bx,394,25,w*.47,60,10,'#fff7db');
          box(bx,361,37,w*.42,23,8,'#fffafd');
          box(bx,424,35,w*.47,38,7,ok?'#23abab':'#e06579');
        }
        if(n)buddy('bear',x,404,48,43);
        text(i+1+' 床房',x,309,26,ink);
        text(n?'还住 '+n+' 晚':ok?'入住':'床位不足',x,506,25,ink);
      });
    }
  }
  const draw = {twinhike:hike,den:woodland,leapfrog:woodland,fourfall:clouds,cushion:pool,minnows:sea,campfire:night,mooninn:night}[id];
  return (s,aim)=>{
    if(stage.canvas.hidden) return false;
    ctx.clearRect(0,0,600,600);
    stage.begin();
    draw(s,aim);
    stage.end();
    return true;
  };
}
