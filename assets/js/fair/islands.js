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
  // Keep visual moves separate from the rule state. Rapid taps, undo and
  // restart can always use the final board, even halfway through a jump.
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const smooth=t=>t*t*(3-2*t);
  const mix=(a,b,u)=>a+(b-a)*u;
  const clamp=t=>Math.max(0,Math.min(1,t));
  let action, progress=1, arc=0;
  function travel(from,to,at){
    const [a,b]=at(from),[x,y]=at(to),u=smooth(progress);
    const bounce=from===to?0:arc;
    return [mix(a,x,u),mix(b,y,u),{rise:bounce,step:Math.sin(progress*2*Math.PI)*bounce,
      look:Math.sign(x-a)*bounce,smile:bounce}];
  }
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
      const [x,y,pose]=travel(action?(d===1?action.prev.b:action.prev.pos):i,i,pos), share=s.pos===s.b;
      disk(x+(share?d*19:0),y+11,5,share?20:33,share?22:35,4,d===1?red:blue);
      buddy('rabbit',x+(share?d*19:0),y+19,share?19:29,8,d===1?'#ffa99a':'#dafbff',pose);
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
        if(s.frogs.includes(i)){
          const from=action&&!action.prev.frogs.includes(i)?action.prev.sel:i;
          const [px,py,pose]=travel(from,i,k=>[88+k%5*106,88+Math.floor(k/5)*106]);
          pose.rise*=2.1;
          buddy('frog',px,py+22,35,6,null,pose);
          if(pose.rise>.04)hoop(x,y,7,18+progress*28,21+progress*30,18,'#d0f9c2');
        }
        else if(!target&&i%6===0)flower(x+23,y-22,7,13,'#ff9fb5');
      }else{
        island(x,y,51,selected?gold:target?'#90edb3':last?'#ff9a96':i%2?'#f8d79e':white);
        if(i===2||i===22)flag(x,y+14,i===2?red:blue);
        const v=s.board[i];
        if(v){
          const prev=action?.prev.board.indexOf(v)??i;
          const [px,py,pose]=travel(prev<0?i:prev,i,k=>[88+k%5*106,88+Math.floor(k/5)*106]);
          shade(px,py,54,56,2);
          disk(px,py,8+pose.rise*10,45,50,7,v>0?blue:red);
          buddy(['','rabbit','cat','bear','wolf'][Math.abs(v)],px-3,py+22,31,14,null,pose);
          dot(px+28,py+24,19,white,ink,2);
          text(Math.abs(v),px+28,py+24,25);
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
        const u=action&&!action.prev.board[i]?clamp(progress*1.55-(v===2?.55:0)):1;
        const py=u<.81?mix(52,y,(u/.81)**2):y-9*Math.sin(Math.PI*(u-.81)/.19);
        disk(x,py+10,13,34,38,8,v===1?'#ac254e':'#1264c3');
        ball(x,py+10,18,33,37,18,v===1?'#ff627f':'#4aaaff');
        face(x,py,35);
        if (s.last===i) hoop(x,py+13,25,33,39,28,gold);
      } else if (focus && (i>=35 || s.board[i+7])) dot(x,y,22,'#ff8a94cb',white,3);
      if(i<7&&!v&&(!action||!s.board.some((piece,j)=>piece && !action.prev.board[j] && j%7===i)))
        text('↓',x,25,30,ink);
    }
  }
  const ballSpin=[0,0],lastBall=new WeakMap();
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
      const point=lastBall.get(b);
      if(!reduced.matches && point)ballSpin[i]+=((b.x-point.x)+(b.y-point.y)*.72)/22;
      lastBall.set(b,{x:b.x,y:b.y});
      shade(b.x,b.y,32,33);
      ball(b.x,b.y+3,22,22,22,22,i?red:white);
      if(i){
        const spin=ballSpin[i];
        const dx=7*Math.sin(spin),dy=5*Math.sin(spin*.5);
        dot(b.x+dx,b.y+dy,11,white);text('1',b.x+dx,b.y+dy,16,ink);
      }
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
    const time=reduced.matches?0:s.t;
    for(let j=0;j<20;j++){
      const x=(37+j*91)%600, y=548+24*Math.cos(j);
      rock(x,y,-48,49,36,33,'#20668d');
      for(let i=-1;i<2;i++) ball(x+i*9,y,-32,8,10,60+31*Math.sin(j),['#26baa8','#fd7374','#17a6a1'][j%3],-i*.23,-.85);
      dot((j*79)%600,600-(j*61+time*22)%600,3+j%5,null,'#ffffff63',2);
    }
    function fish(x,y,r,d,bad,player) {
      const tint=bad?'#ff5149':player?'#ffac13':'#89f2cf';
      const h=player?70:0, cy=y+stage.sin*h;
      ball(x,cy,h,r*.81,r*.62,r*.53,tint);
      const beat=Math.sin(time*(bad?8:player?11:15)+y*.018);
      for(const side of [-1,1]){
        ball(x-d*r*.83,cy+side*r*.189,h+beat*.25*r,r*.32,.22*r,.16*r,tint,
          beat*.42,.3,side*d*.69);
        ball(x-d*r*.16,cy+side*r*.39,h+.21*r,.32*r,.145*r,.125*r,player?'#f97517':bad?'#d13349':'#24baad',
          beat*.43,.16,side*(.43+.23*beat));
      }
      for(let j=0;j<3;j++)ball(x-d*r*(.16+j*.128),cy-r*.052,h+r*(.51-.073*j),.055*r,.092*r,.042*r,white);
      ball(x-d*r*.28,cy+r*.35,h+.38*r,r*.31,r*.14,r*.14,white,d*.18);
      if(bad) for(let j=-1;j<=1;j++)cone(x+j*r*.26,cy-.39*r,h,r*.19,r*.21,.38*r,ink,0,-.94);
      dot(x+d*r*.3,y-.09*r,r*.2,white);
      dot(x+d*r*.35,y-.09*r,r*.106,ink);
      dot(x+d*r*.35-1.3,y-.12*r,r*.045,'#fff');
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
      buddy('bear',153,384,69,24,null,{look:arc,rise:.22*arc,step:arc,smile:arc});
      if(s.tent) {
        const tent=s.tent===2?gold:'#f18353';
        const height=76+7*arc;
        disk(436,341,10,94,93,8,'#76414d');
        cone(436,341,height,93,91,height-10,tent);
        cone(436,395,height*.63,41,44,height*.65,'#913d37');
        if(s.tent===2)cone(436,403,41,34,38,43,ink);
        else box(436,409,49,2,3,36,white,0,-.44);
        for(const d of [-1,1]){
          ball(436+d*33,397,43,7,8,8,'#f9ce81');
          disk(436+d*83,389,12,6,7,14,white);
        }
        disk(436,341,169,3,3,37,'#824730');
        box(454,341,194,17,5,13,red,0,-.7);
      } else {
        for (let i=0;i<6;i++)disk(417+80*Math.cos(i*1.047),359+56*Math.sin(i*1.047),32,9,9,23,'#ffde8d');
        text('搭营地',415,336,26,white);
      }
      for(let i=0;i<8;i++)rock(273+43*Math.sin(i*.785),394+33*Math.cos(i*.785),27,14,15,11,'#655d78');
      for(const d of [-1,1])disk(273,396,33,12,13,47,'#814334',Math.PI/2,0,d*.52);
      for(let j=-1;j<=1;j++){
        const flare=arc*Math.sin(progress*11+j*1.8);
        cone(273+13*j,393,52,24,27,(j===0?63:41)+9*flare,j===0?gold:'#fa5e26',-.33*j+.14*flare,-.64);
        if(arc>.01)ball(275+j*22+flare*13,393,105+progress*90,3*arc,3*arc,6*arc,'#fff294');
      }
      if(wet)for(let i=0;i<55;i++)line(i*67%600,126+i*97%260,i*67%600-8,144+i*97%260,'#bfeaff88',2);
      text('食物 '+s.food+'     木柴 '+s.wood+'     帐篷 '+s.tent+'/2',300,51,32,white);
      text(wet?'雨夜  ·  用两根柴':'晴夜  ·  用一根柴',300,104,24,'#ffdb92');
      range(s.goal,k=>dot(300+(k-(s.goal-1)/2)*31,456,11,s.rain.includes(k)?'#3889ef':gold,k===s.n?white:ink,k===s.n?5:2));
      bar(['食物 +4','木柴 +4',s.tent===2?'已搭好':'搭帐篷']);
    }else{
      s.guests.slice(s.n,s.n+2).forEach((g,i)=>{
        const x=163+274*i;
        box(x,132,-15,126,120,15,i?'#644583':'#ffeabb');
        for(let j=0;j<g.size;j++)buddy(['rabbit','cat','bear'][(s.n+j+i)%3],x+68*(j-(g.size-1)/2),143,33,1,null,{rise:arc*(.34+j*.24),smile:arc,step:arc});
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
        if(n){
          const guest=s.visitors[i], size=s.guests[guest].size;
          for(let j=0;j<size;j++){
            const r=Math.min(37,64/size);
            buddy(['rabbit','cat','bear'][(guest+j)%3],x+(j-(size-1)/2)*r*2.04,417,r,43,null,
              {blink:.84,smile:arc,rise:arc*.26});
          }
        }
        text(i+1+' 床房',x,309,26,ink);
        text(n?'还住 '+n+' 晚':ok?'入住':'床位不足',x,506,25,ink);
      });
    }
  }
  const draw = {twinhike:hike,den:woodland,leapfrog:woodland,fourfall:clouds,cushion:pool,minnows:sea,campfire:night,mooninn:night}[id];
  function render(s,aim){
    render.moving=false;
    if(stage.canvas.hidden) return false;
    if(action && (action.owner!==s || reduced.matches || s.phase!=='play'))action=null;
    progress=action?clamp((performance.now()-action.time)/action.duration):1;
    if(progress===1)action=null;
    arc=action?Math.sin(progress*Math.PI):0;
    render.moving=!!action;
    ctx.clearRect(0,0,600,600);
    stage.begin();
    draw(s,aim);
    stage.end();
    return true;
  }
  render.move=(s,prev)=>{
    if(id==='leapfrog' && (prev.sel<0||s.frogs.length===prev.frogs.length))return;
    if(id==='den' && s.sel>=0)return;
    if(s.n===prev.n && id!=='den' && id!=='fourfall' && id!=='twinhike')return;
    action={owner:s,prev,time:performance.now(),duration:id==='fourfall'?375:id==='campfire'?420:242};
  };
  return render;
}
