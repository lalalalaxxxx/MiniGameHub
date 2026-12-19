// The solver always advances by one 1/90 s tick, independent of display refresh.
(function(root) {
  'use strict';
  const games = {
    critterdrop: {
      title:'萌兽叠叠岛', names:'小鸡 青蛙 小猪 奶猫 垂耳兔 狐狸 棕熊 熊猫 狮子王',
      hint:'左右拖动，松手让小动物落下来', skill:'口袋',
      help:'点一下就能投放，也可以拖到合适的位置再松手。口袋能留住一只小动物，再点就能和手里的交换。每次投放前可以用一次。'
    },
    bubblebay: {
      title:'泡泡鲸鱼湾', names:'小虾 河豚 水母 小丑鱼 章鱼 海龟 海豹 鲨鱼 蓝鲸',
      hint:'松手让泡泡上浮，切换水流可以反弹', skill:'水流',
      help:'泡泡会浮到水面。点水流切换直上、向右、向左，虚线会预告路线。让泡泡从侧壁反弹，绕开挡路的伙伴。'
    },
    orbitmerge: {
      title:'星球抱抱团', names:'月牙石 薄荷星 火星 海洋星 沙丘星 紫环星 翡翠星 彩虹星 小太阳',
      hint:'绕着星核拖动，从任意方向松手发射', skill:'旋风',
      help:'手指绕着星核转，选好方向再松手。小星球会被吸到中心。旋风能让星球绕着星核转动，小的转得更快。每发射三次可再用一次。'
    }
  };
  const dt=1/90, radii=[17,21,26,32,39,47,56,66,78], last=radii.length-1;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const space=s=>s.id==='orbitmerge', sea=s=>s.id==='bubblebay';
  const radius=(s,k)=>radii[k]*(space(s)?.86:1);
  const width=s=>space(s)?500:420;
  const height=540, center=250, core=31, limit=203, line=102;
  function ball(k,x,y,vx=0,vy=0,age=0) {
    return {k,x,y,vx,vy,age,angle:0};
  }
  function fresh(id,seed) {
    if (!Object.hasOwn(games,id)) throw Error('Unknown game');
    const s={version:1,id,seed:seed>>>0,balls:[],turn:0,score:0,merges:0,combo:0,
      next:0,after:1,pocket:-1,held:false,flow:0,spin:0,cool:0,danger:0,over:false,quiet:0};
    if (space(s)) {
      for (const [k,a] of [[1,0],[2,2.3],[0,4.2]]) {
        const d=core+radius(s,k);
        s.balls.push(ball(k,center+d*Math.cos(a),270+d*Math.sin(a),0,0,2));
      }
    } else {
      for (const [k,x] of [[2,66],[0,142],[1,274],[2,357]]) {
        const y=15+radius(s,k);
        s.balls.push(ball(k,x,sea(s)?y:height-y,0,0,2));
      }
    }
    return s;
  }
  function advance(s) {
    s.next=s.after;
    s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;
    const n=s.seed/4294967296;
    s.after=n<.42?0:n<.77?1:n<.95||s.turn<10?2:3;
  }
  const aim=(s,x,y)=>space(s)?Math.atan2(y-270,x-center):x;
  function preview(s,a) {
    const r=radius(s,s.next);
    if (space(s)) {
      const x=Math.cos(a),y=Math.sin(a);
      return ball(s.next,center+(246-r)*x,270+(246-r)*y,-110*x,-110*y);
    }
    return ball(s.next,clamp(a,13+r,407-r),sea(s)?495:45,sea(s)?s.flow*390:0,sea(s)?-220:65);
  }
  function blocked(s,b) {
    return s.balls.some(p=>Math.hypot(b.x-p.x,b.y-p.y)<radius(s,b.k)+radius(s,p.k)-.5);
  }
  function fire(s,a) {
    if (s.over||s.cool>0||!Number.isFinite(a)) return false;
    const b=preview(s,a);
    if (blocked(s,b)) return false;
    // Break perfect vertical stacks without changing the intended landing spot.
    if (!space(s)) b.vx+=s.turn%2?.45:-.45;
    s.balls.push(b);
    s.turn++;
    s.combo=0;
    s.quiet=0;
    s.held=false;
    s.cool=.23;
    s.spin=Math.max(0,s.spin-1);
    advance(s);
    return true;
  }
  function skill(s) {
    if (s.over) return false;
    if (sea(s)) s.flow=s.flow===0?1:s.flow===1?-1:0;
    else if (space(s)) {
      if (s.spin) return false;
      for (const b of s.balls) {
        const a=Math.atan2(b.y-270,b.x-center),v=620-5*radius(s,b.k);
        b.vx-=v*Math.sin(a);
        b.vy+=v*Math.cos(a);
      }
      s.spin=3;
      s.quiet=0;
    } else {
      if (s.held) return false;
      const hold=s.pocket;
      s.pocket=s.next;
      if (hold<0) advance(s); else s.next=hold;
      s.held=true;
    }
    return true;
  }
  function bounds(s,b) {
    const r=radius(s,b.k);
    if (space(s)) {
      const dx=b.x-center,dy=b.y-270,d=Math.hypot(dx,dy);
      if (d>=core+r&&d<=249-r) return;
      const x=d?dx/d:1,y=d?dy/d:0,v=x*b.vx+y*b.vy;
      const inner=d<core+r,t=inner?core+r:249-r;
      b.x=center+t*x; b.y=270+t*y;
      if (inner?v<0:v>0) { b.vx-=1.1*v*x; b.vy-=1.1*v*y; }
      b.vx*=.976; b.vy*=.976;
    } else {
      if (b.x<12+r||b.x>408-r) {
        b.x=clamp(b.x,12+r,408-r);
        b.vx=(b.x<210?1:-1)*Math.abs(b.vx)*(sea(s)?.86:.28);
      }
      if (b.y<15+r||b.y>525-r) {
        b.y=clamp(b.y,15+r,525-r);
        b.vy=(b.y<270?1:-1)*Math.abs(b.vy)*.1;
        b.vx*=.94;
      }
    }
  }
  function move(s,b) {
    b.age=Math.min(2,b.age+dt);
    if (space(s)) {
      const a=Math.atan2(270-b.y,center-b.x);
      b.vx=(b.vx+Math.cos(a)*790*dt)*.987;
      b.vy=(b.vy+Math.sin(a)*790*dt)*.987;
    } else {
      b.vx*=sea(s)?.996:.998;
      b.vy=(b.vy+(sea(s)?-540:1020)*dt)*.999;
    }
    b.vx=clamp(b.vx,-800,800);
    b.vy=clamp(b.vy,-930,930);
    b.x+=b.vx*dt; b.y+=b.vy*dt;
    b.angle=clamp(b.angle*.975+b.vx*dt*.004,-.48,.48);
    bounds(s,b);
  }
  // Trace an isolated body using exactly the same forces and wall rebounds as play.
  function guide(s,a) {
    const b=preview(s,a),path=[];
    for (let i=0;i<110;i++) {
      const x=b.x,y=b.y;
      move(s,b);
      if (blocked(s,b)||Math.hypot(x-b.x,y-b.y)<.1) break;
      path.push([b.x,b.y]);
      if (space(s)&&Math.hypot(b.x-center,b.y-270)<=core+radius(s,b.k)+.01) break;
      if (!space(s)&&Math.abs(b.y-270)>=255-radius(s,b.k)) break;
    }
    return path;
  }
  function combine(s,a,b,events) {
    const k=a.k+1,x=(a.x+b.x)*.5,y=(a.y+b.y)*.5;
    s.combo++; s.merges++;
    const points=5*2**k*Math.min(s.combo,5);
    s.score+=points;
    events.push({x,y,k,points,combo:s.combo});
    if (k>last) return; // Two fully grown friends leave together, freeing space.
    const c=ball(k,x,y,(a.vx+b.vx)*.33,(a.vy+b.vy)*.33);
    bounds(s,c);
    s.balls.push(c);
  }
  function resolve(s,events) {
    // Removal is immediate so one body can never take part in two pairs.
    const list=s.balls;
    for (let i=list.length-1;i>=0;i--) {
      const a=list[i],r=radius(s,a.k);
      for (let j=i-1;j>=0;j--) {
        const b=list[j],t=radius(s,b.k),dx=b.x-a.x,dy=b.y-a.y;
        if (dx*dx+dy*dy>(r+t)**2) continue;
        if (a.k===b.k) {
          list.splice(i,1);list.splice(j,1);
          combine(s,a,b,events);
          i--;
          break;
        }
        const d=Math.hypot(dx,dy),x=d?dx/d:1,y=d?dy/d:0;
        const share=t*t/(r*r+t*t),overlap=r+t-d;
        a.x-=x*overlap*share; a.y-=y*overlap*share;
        b.x+=x*overlap*(1-share); b.y+=y*overlap*(1-share);
        const impact=Math.max(0,(a.vx-b.vx)*x+(a.vy-b.vy)*y)*1.09;
        a.vx-=x*impact*share; a.vy-=y*impact*share;
        b.vx+=x*impact*(1-share); b.vy+=y*impact*(1-share);
      }
    }
    for (const b of list) bounds(s,b);
  }
  function high(s,b) {
    if (b.age<.9) return false;
    const r=radius(s,b.k);
    return space(s)?Math.hypot(b.x-center,b.y-270)+r>limit:(sea(s)?height-b.y:b.y)-r<line;
  }
  function sleeping(s) {return s.over||s.quiet>=40;}
  function tick(s,events) {
    if (sleeping(s)) return;
    s.cool=Math.max(0,s.cool-dt);
    const starts=[];
    for (const b of s.balls) {
      starts.push(b,b.x,b.y);
      move(s,b);
    }
    for (let i=0;i<5;i++) resolve(s,events);
    // Several contacts can cancel a body's motion even though the last
    // collision left a residual velocity. Dampen only those supported bodies.
    for(let i=0;i<starts.length;i+=3) {
      const b=starts[i];
      if ((b.x-starts[i+1])**2+(b.y-starts[i+2])**2<.0016) {
        b.vx*=.12; b.vy*=.12;
      }
    }
    const danger=s.balls.some(b=>high(s,b));
    s.danger=clamp(s.danger+(danger?dt:-2*dt),0,2.5);
    if (s.danger>=2.5) s.over=true;
    const still=!s.danger&&!s.cool&&s.balls.every(b=>b.age>=1&&b.vx*b.vx+b.vy*b.vy<36);
    s.quiet=still?s.quiet+1:0;
    if(s.quiet===40)for(const b of s.balls){b.vx=b.vy=b.angle=0;}
  }
  const int=(n,max,min=0)=>Number.isInteger(n)&&n>=min&&n<=max;
  const real=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
  function valid(s,id) {
    if (!s||s.version!==1||s.id!==id||!Object.hasOwn(games,id)||!int(s.seed,4294967295)
      ||!['score','turn','merges','combo'].every(key=>int(s[key],Number.MAX_SAFE_INTEGER))
      ||!int(s.next,3)||!int(s.after,3)||!int(s.pocket,3,-1)||!int(s.flow,1,-1)||!int(s.spin,3)
      ||typeof s.held!=='boolean'||typeof s.over!=='boolean'||!int(s.quiet,40)
      ||!real(s.cool,0,.23)||!real(s.danger,0,2.5)||s.over!==(s.danger===2.5)
      ||!Array.isArray(s.balls)||s.balls.length>220) return false;
    return s.balls.every(b=>b&&int(b.k,last)&&real(b.x,0,width(s))&&real(b.y,0,height)
      &&real(b.vx,-3000,3000)&&real(b.vy,-3000,3000)&&real(b.age,0,2)&&real(b.angle,-.5,.5));
  }
  const api={games,fresh,dt,aim,preview,guide,blocked,fire,skill,tick,valid,sleeping,space,sea,
    radius,width,height,center,core,limit,line,last,clamp};
  if (typeof module!=='undefined') module.exports=api;
  else root.MergeCore=api;
})(globalThis);
