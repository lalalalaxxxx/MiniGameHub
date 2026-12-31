const COLS = 12;
const BEST_KEY = "childgame.snake.best";
const SOUND_KEY = "childgame.sound";
const gameAudio = createGameAudio({
  game: "snake",
  isEnabled: () => soundOn,
  isPlaying: () => running && !paused && !over,
  isPaused: () => paused,
});
const HEAD_RADIUS = 0.34;
const FOOD_RADIUS = 0.26;
const EAT_PADDING = 0.08;
const BODY_HIT_DISTANCE = 0.58;

const canvas = document.querySelector("#board");
const boardWrap = document.querySelector("#boardWrap");
const ctx = canvas.getContext("2d");
const scoreEl = document.querySelector("#score");
const bestEl = document.querySelector("#best");
const hintEl = document.querySelector("#hint");
const pauseBtn = document.querySelector("#pause");
const restartBtn = document.querySelector("#restart");
const soundBtn = document.querySelector("#sound");
const overlay = document.querySelector("#overlay");
const overlayTitle = document.querySelector("#overlay-title");
const overlayText = document.querySelector("#overlay-text");
const againBtn = document.querySelector("#again");

const snake = [];
let dir = { x: 1, y: 0 };
let queuedDir = null;
let food = null;
let coolDown = 0;
const calmGarden=matchMedia("(prefers-reduced-motion: reduce)");
let facing=0,travelTime=0,lastBite=-10;
let shield = false;
const gardens = [
  { grass:["#ebf5be","#dceba6"], skin:0x3ebe97, tail:0x87d455 },
  { grass:["#fce9bb","#f8ddab"], skin:0x6d77dd, tail:0xb989ee },
  { grass:["#d9f4ed","#bce8da"], skin:0xeb6391, tail:0xf8a347 },
];

let score = 0;
let best = 0;
let speed = 3.5;
let running = false;
let paused = false;
let over = false;
let lastTs = 0;
let cell = 0;
let soundOn = true;
let touchControls = null;
let padPointer = null;
let frameId = 0;
const boardImage = document.createElement("canvas");

function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch (error) {
    return 0;
  }
}

function loadSound() {
  try {
    return localStorage.getItem(SOUND_KEY) !== "off";
  } catch (error) {
    return true;
  }
}

function paintSound() {
  gameAudio.sync();
}

function unlock() {
  gameAudio.unlock();
}

function remember() {
  if (score > best) {
    best = score;
    try {
      localStorage.setItem(BEST_KEY, String(best));
    } catch (error) {
      /* 无痕模式可能写不进去，这一局仍然照常玩 */
    }
  }
  scoreEl.textContent = String(score);
  bestEl.textContent = String(best);
}

function placeFood() {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const candidate = {
      x: 0.7 + Math.random() * (COLS - 1.4),
      y: 0.7 + Math.random() * (COLS - 1.4),
    };
    const clear = snake.every((part) => Math.hypot(part.x - candidate.x, part.y - candidate.y) > 1.2);
    if (clear) {
      food = candidate;
      return;
    }
  }
  food = { x: 1, y: 1 };
}

function reset() {
  clearControls();
  snake.splice(
    0,
    snake.length,
    { x: 6.2, y: 6 },
    { x: 5.45, y: 6 },
    { x: 4.7, y: 6 },
    { x: 3.95, y: 6 },
  );
  dir = { x: 1, y: 0 };
  queuedDir = null;
  score = 0;
  coolDown = 0;
  facing=0;travelTime=0;lastBite=-10;
  shield = false;
  speed = 3.5;
  running = false;
  paused = false;
  over = false;
  lastTs = performance.now();
  pauseBtn.disabled = true;
  pauseBtn.textContent = "暂停";
  hintEl.textContent = "轻点出发 · 滑动或推摇杆转弯";
  overlay.hidden = true;
  food = {x:9.3,y:6};
  remember();
  draw();
  syncTouch();
}

function finish(title, text) {
  clearControls();
  over = true;
  running = false;
  pauseBtn.disabled = true;
  hintEl.textContent = title;
  remember();
  gameAudio.effect("over");
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlay.hidden = false;
  againBtn.focus();
  draw();
  syncTouch();
}

function setDir(x, y) {
  unlock();
  if (over || paused) return;
  if (dir.x === -x && dir.y === -y) {
    if (!running) hintEl.textContent = "这个方向会回头咬到自己";
    return;
  }
  queuedDir = { x, y };
  if (!running) {
    running = true;
    pauseBtn.disabled = false;
    hintEl.textContent = "吃果子变长 · 金果送护盾";
    lastTs = performance.now();
    syncTouch();
  }
}

function update(dt) {
  if (!running || paused || over) return;
  if (queuedDir) {
    dir = queuedDir;
    queuedDir = null;
  }
  const head = snake[0];
  travelTime+=dt/1000;
  const delta=Math.atan2(dir.y,dir.x)-facing;
  facing+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*.027));
  const before = coolDown;
  coolDown = Math.max(0,coolDown-dt);
  if (before && !coolDown) hintEl.textContent = shield ? "护盾亮起 · 可以挡一次撞墙" : "再吃 "+(5-score%5)+" 颗就能拿到金果";
  const distance = speed * (coolDown ? .73 : 1) * dt / 1000;
  head.x += dir.x * distance;
  head.y += dir.y * distance;

  const edge = HEAD_RADIUS;
  if (head.x < edge || head.y < edge || head.x > COLS - edge || head.y > COLS - edge) {
    head.x = Math.max(edge, Math.min(COLS - edge, head.x));
    head.y = Math.max(edge, Math.min(COLS - edge, head.y));
    if (shield) {
      shield = false;
      // A single safe turn towards the centre keeps the body continuous.
      dir=dir.x ? {x:0,y:head.y>COLS/2?-1:1} : {x:head.x>COLS/2?-1:1,y:0};
      hintEl.textContent="护盾帮你转弯啦！";
      gameAudio.effect("clear",{volume:.35});
    } else finish("撞到墙啦", "快碰到边缘时，沿着亮边转弯。");
    return;
  }

  const spacing = 0.74;
  for (let index = 1; index < snake.length; index += 1) {
    const leader = snake[index - 1];
    const part = snake[index];
    const dx = leader.x - part.x;
    const dy = leader.y - part.y;
    const gap = Math.hypot(dx, dy);
    if (gap > spacing) {
      const move = gap - spacing;
      part.x += dx / gap * move;
      part.y += dy / gap * move;
    }
  }

  let hitBody = false;
  for (let i = 5; i < snake.length; i += 1) {
    const dx = head.x - snake[i].x, dy = head.y - snake[i].y;
    if (dx * dx + dy * dy < BODY_HIT_DISTANCE * BODY_HIT_DISTANCE) { hitBody = true; break; }
  }
  if (hitBody) {
    finish("咬到自己啦", "身体变长以后，要给自己留一条路。");
    return;
  }

  const eatDistance = HEAD_RADIUS + FOOD_RADIUS + EAT_PADDING;
  if (food && Math.hypot(head.x - food.x, head.y - food.y) <= eatDistance) {
    const tail = snake[snake.length - 1];
    snake.push({ x: tail.x, y: tail.y });
    score += 1;
    lastBite=travelTime;
    Stamps.earn(score);
    remember();
    if (score % 5 === 0) {
      coolDown = 4000;
      shield=true;
      hintEl.textContent = "金果减速 4 秒 · 获得一次护盾";
      gameAudio.effect("clear", {volume:.42});
    } else if (score % 5 === 4) {
      hintEl.textContent = "吃金果，慢下来 4 秒！";
    }
    gameAudio.effect("collect");
    placeFood();
    speed = Math.min(6.2, 3.5 + score * 0.12);
  }
}

function drawFood(x,y) {
  const gold=score%5===4;
  const kind=gold?3:score%3;
  const fruit=ArcadeModels.berry(kind);
  const cx=x*cell,cy=y*cell;
  ctx.beginPath();ctx.ellipse(cx,cy+.26*cell,cell*.3,cell*.092,0,0,Math.PI*2);
  ctx.fillStyle="#49392635";ctx.fill();
  if(gold) {
    ctx.beginPath();ctx.arc(cx,cy,cell*.46,0,Math.PI*2);
    ctx.fillStyle="#fff9cd";ctx.fill();ctx.strokeStyle="#e5a134";ctx.lineWidth=cell*.055;ctx.stroke();
  }
  Arcade3D.paint(ctx,fruit,cx,cy,cell*.43);
}

function draw() {
  if(!cell)return;
  const garden=Math.floor(score/5)%gardens.length;
  const theme=gardens[garden],size=cell*COLS;
  if(boardImage.dataset.theme!==String(garden)) {
    const g=boardImage.getContext("2d");
    for(let y=0;y<COLS;y++)for(let x=0;x<COLS;x++) {
      g.fillStyle=theme.grass[(x+y)%2];
      g.fillRect(x*cell,y*cell,cell+.5,cell+.5);
      if((x*13+y*19)%8===0) {
        g.fillStyle="#487e441f";
        for(const sign of [-1,1]) {
          g.beginPath();g.ellipse((x+.5+sign*.085)*cell,(y+.58)*cell,.04*cell,.12*cell,sign*.64,0,Math.PI*2);
          g.fill();
        }
      }
    }
    boardImage.dataset.theme=garden;
  }
  ctx.drawImage(boardImage,0,0,size,size);
  if(food)drawFood(food.x,food.y);
  const head=snake[0],near=dir.x?(dir.x>0?COLS-head.x:head.x):(dir.y>0?COLS-head.y:head.y);
  if(near<1.8 && running) {
    ctx.lineWidth=.16*cell;
    ctx.strokeStyle=shield?"#439daa":"#ee7963";
    ctx.beginPath();
    if(dir.x){const x=dir.x>0?size:0;ctx.moveTo(x,0);ctx.lineTo(x,size);}
    else {const y=dir.y>0?size:0;ctx.moveTo(0,y);ctx.lineTo(size,y);}
    ctx.stroke();
  }
  for(let i=snake.length-1;i>=0;i--) {
    const part=snake[i],cx=part.x*cell,cy=part.y*cell;
    const color=i===0?theme.skin:coolDown?(i%2?0x80eced:0x4aaaca):i%2?theme.tail:theme.skin;
    const direction=calmGarden.matches?Math.atan2(dir.y,dir.x):facing;
    const u=(travelTime-lastBite-i*.055)/.265;
    const swell=calmGarden.matches||u<0||u>1?0:Math.sin(u*Math.PI)*.064;
    const scale=(i===0?.48:i===snake.length-1?.387:i===snake.length-2?.413:.431)+swell;
    ctx.beginPath();ctx.ellipse(cx,cy+.12*cell,scale*cell*.87,scale*cell*.75,0,0,Math.PI*2);
    ctx.fillStyle="#2d554537";ctx.fill();
    if(i===0&&shield) {
      ctx.beginPath();ctx.arc(cx,cy,.54*cell,0,Math.PI*2);
      ctx.fillStyle="#91eefa70";ctx.strokeStyle="#1798b1";ctx.lineWidth=.04*cell;ctx.fill();ctx.stroke();
    }
    const body=ArcadeModels.segment(i,color);
    if(i){Arcade3D.paint(ctx,body,cx,cy,scale*cell);continue;}
    ctx.save();ctx.translate(cx,cy);ctx.rotate(direction);
    if(!calmGarden.matches&&food){
      const dx=food.x-head.x,dy=food.y-head.y;
      if(Math.hypot(dx,dy)<2.25&&dx*dir.x+dy*dir.y>0){
        const reach=(.58+.09*Math.sin(22*travelTime))*cell;
        ctx.lineCap='round';ctx.lineWidth=.056*cell;ctx.strokeStyle='#ee4f6f';
        for(const sign of [-1,1]){
          ctx.beginPath();ctx.moveTo(cell*.36,0);ctx.lineTo(reach-.07*cell,0);
          ctx.lineTo(reach,sign*.057*cell);ctx.stroke();
        }
      }
    }
    Arcade3D.paint(ctx,body,0,0,scale*cell);ctx.restore();
  }
}

function layout() {
  const size = Math.floor(boardWrap.clientWidth);
  if (size < 20) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const bitmap = Math.floor(size * dpr);
  if (canvas.width !== bitmap) {
    canvas.width = bitmap;
    canvas.height = bitmap;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cell = size / COLS;
  if (boardImage.width !== bitmap || boardImage.height !== bitmap) {
    boardImage.width = boardImage.height = bitmap;
    const background = boardImage.getContext("2d");
    background.setTransform(dpr, 0, 0, dpr, 0, 0);
    delete boardImage.dataset.theme;
  }
  draw();
}

function loop(ts) {
  frameId = 0;
  if (!lastTs) lastTs = ts;
  const dt = Math.min(ts - lastTs, 40);
  lastTs = ts;
  if (running && !paused && !over) {
    update(dt);
    if (!over) draw();
  }
  syncAnimation();
}

function syncAnimation() {
  const active = running && !paused && !over && !document.hidden;
  if (active && !frameId) frameId = requestAnimationFrame(loop);
  else if (!active && frameId) { cancelAnimationFrame(frameId); frameId = 0; }
}

function clearControls() {
  padPointer = null;
  queuedDir = null;
  touchControls?.reset();
  document.querySelectorAll(".pad .active").forEach(button => button.classList.remove("active"));
}

document.querySelectorAll(".pad button").forEach((button) => {
  button.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || padPointer !== null || paused || over) return;
    event.preventDefault();
    padPointer = event.pointerId;
    button.setPointerCapture?.(event.pointerId);
    button.classList.add("active");
    const [x, y] = button.dataset.dir.split(",").map(Number);
    setDir(x, y);
  });
  const release = event => {
    if (event.pointerId !== padPointer) return;
    padPointer = null;
    button.classList.remove("active");
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(type, release);
  button.addEventListener("click", event => {
    if (event.detail === 0) { const [x,y] = button.dataset.dir.split(",").map(Number); setDir(x,y); }
  });
});

bindSwipe(canvas, {
  onInteract: unlock,
  enabled: () => !paused && !over,
  repeat: () => true,
  threshold: 14,
  onTap: () => { if (!running) setDir(1,0); },
  onDirection: (direction) => {
    const [x, y] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[direction];
    setDir(x, y);
  },
});

window.addEventListener("keydown", (event) => {
  const map = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
  };
  const next = map[event.key];
  if (next) {
    event.preventDefault();
    setDir(next[0], next[1]);
    return;
  }
  if (event.key === " " && running && !over) {
    event.preventDefault();
    pauseBtn.click();
  }
});

pauseBtn.addEventListener("click", () => {
  unlock();
  if (!running || over) return;
  clearControls();
  paused = !paused;
  if (!paused) lastTs = performance.now();
  pauseBtn.textContent = paused ? "继续" : "暂停";
  hintEl.textContent = paused ? "暂停中" : "吃果子变长 · 金果送护盾";
  syncTouch();
});

function restart() {
  unlock();
  reset();
}

restartBtn.addEventListener("click", restart);
againBtn.addEventListener("click", restart);

soundBtn.addEventListener("click", () => {
  soundOn = gameAudio.toggle();
  if (soundOn) gameAudio.unlock(true);
  try {
    localStorage.setItem(SOUND_KEY, soundOn ? "on" : "off");
  } catch (error) {
    /* 记不住开关也没关系 */
  }
  paintSound();
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) { lastTs = performance.now(); syncAnimation(); return; }
  if (!document.hidden || !running || over || paused) return;
  clearControls();
  paused = true;
  pauseBtn.textContent = "继续";
  hintEl.textContent = "暂停中";
  syncTouch();
});

window.addEventListener("blur", () => {
  clearControls();
  if (!running || over || paused) return;
  paused = true;
  pauseBtn.textContent = "继续";
  hintEl.textContent = "离开页面，已自动暂停";
  syncTouch();
});

function syncTouch() {
  gameAudio.sync();
  syncAnimation();
  touchControls?.setEnabled(!over);

}

if (window.createTouchControls) {
  touchControls = createTouchControls({
    mount: document.querySelector("#touchDock"), axis: "four", label: "拇指转弯",
    onMove: ({keys}) => {
      const next = {left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[keys[0]];
      if (next) setDir(...next);
    },
  });
  document.body.classList.add("touch-ready");
}

document.addEventListener("touchmove", (event) => {
  if (event.target.closest(".stage")) event.preventDefault();
}, { passive: false });

best = loadBest();
soundOn = loadSound();
paintSound();
reset();
layout();
new ResizeObserver(() => layout()).observe(boardWrap);
requestAnimationFrame(() => layout());
