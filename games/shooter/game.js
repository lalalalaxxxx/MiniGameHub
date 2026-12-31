"use strict";

const WORLD = { width: 800, height: 1000 };
const BEST_KEY = "childgame.shooter.best";
const SOUND_KEY = "childgame.sound";
const gameAudio = createGameAudio({
  game: "shooter",
  isEnabled: () => soundOn,
  isPlaying: () => gameState === "playing",
  isPaused: () => gameState === "paused",
});
const PLAYER_RADIUS = 39;

const canvas = document.querySelector("#game");
const gameShell = document.querySelector("#gameShell");
const ctx = canvas.getContext("2d");
const scoreEl = document.querySelector("#score");
const bestEl = document.querySelector("#best");
const livesEl = document.querySelector("#lives");
const hintEl = document.querySelector("#hint");
const pauseBtn = document.querySelector("#pause");
const restartBtn = document.querySelector("#restart");
const soundBtn = document.querySelector("#sound");
const overlay = document.querySelector("#overlay");
const overlayTitle = document.querySelector("#overlay-title");
const overlayText = document.querySelector("#overlay-text");
const againBtn = document.querySelector("#again");

const player = { x: 400, y: 850, targetX: 400, targetY: 850, invincible: 0 };
const bullets = [];
const enemies = [];
const sparks = [];
const keys = new Set();
const skyDots = Array.from({ length: 52 }, (_, index) => ({
  x: (index * 173 + 47) % WORLD.width,
  y: (index * 257 + 83) % WORLD.height,
  radius: 1.5 + (index % 4) * 0.7,
  speed: 16 + (index % 7) * 6,
  phase: index * 0.73,
}));

let score = 0;
let best = loadNumber(BEST_KEY);
let lives = 3;
let gameState = "playing";
let elapsed = 0;
let bankAngle=0,lastShot=-10;
let fireTimer = 0;
let spawnTimer = 0.65;
let lastTime = performance.now();
let pointerId = null;
let pointerOrigin = null;
let touchControls = null;
const touchVector = { x: 0, y: 0 };
let soundOn = loadSound();
let frameId = 0;
const routes = [
  {name:"薄荷星环", color:0x72dcd4, sky:["#17183f","#3a398a","#467cb1"]},
  {name:"琥珀星云", color:0xffbd61, sky:["#261c53","#763765","#dc716d"]},
  {name:"冰晶轨道", color:0xa997ff, sky:["#101633","#124a75","#378f99"]},
];
const calmSky = matchMedia("(prefers-reduced-motion: reduce)");
let wave=0, charge=0, power=0, skyGradient=null, waveStart=0, guardianSent=false;
let sessionBest=0;

function loadNumber(key) {
  try {
    return Math.max(0, Number(localStorage.getItem(key)) || 0);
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

function saveBest() {
  if (score <= best) return;
  best = score;
  try {
    localStorage.setItem(BEST_KEY, String(best));
  } catch (error) {
    /* The game still works when storage is unavailable. */
  }
}

function updateHud() {
  scoreEl.textContent = String(score);
  bestEl.textContent = String(best);
  livesEl.textContent = `${"\u2665 ".repeat(lives)}${"\u2661 ".repeat(3 - lives)}`.trim();
  livesEl.setAttribute("aria-label", `\u5269\u4f59 ${lives} \u9897\u7231\u5fc3`);
}

function updateSoundButton() {
  gameAudio.sync();
}

function unlockAudio() {
  gameAudio.unlock();
}

function resetGame() {
  clearInput();
  score = 0;
  lives = 3;
  elapsed = 0;
  wave = waveStart = charge = power = 0;
  guardianSent = false;
  skyGradient = null;
  sessionBest = best;
  fireTimer = 0;
  spawnTimer = 0.7;
  bullets.length = 0;
  enemies.length = 0;
  sparks.length = 0;
  player.x = WORLD.width / 2;
  player.y = WORLD.height * 0.84;
  player.targetX = player.x;
  player.targetY = player.y;
  player.invincible = 0;
  bankAngle=0;lastShot=-10;
  gameState = "playing";
  lastTime = performance.now();
  pauseBtn.disabled = false;
  pauseBtn.textContent = "\u6682\u505c";
  hintEl.textContent = "拖动飞行 · 击中 5 架开启双星炮";
  overlay.hidden = true;
  updateHud();
  syncTouch();
}

function finishGame() {
  clearInput();
  gameState = "over";
  const newRecord = score > sessionBest;
  saveBest();
  updateHud();
  pauseBtn.disabled = true;
  hintEl.textContent = "\u98de\u884c\u7ed3\u675f\uff0c\u4f11\u606f\u4e00\u4e0b\u5427";
  overlayTitle.textContent = newRecord ? "\u65b0\u7eaa\u5f55\uff01" : "\u98de\u884c\u7ed3\u675f";
  overlayText.textContent = `\u8fd9\u6b21\u6536\u96c6\u4e86 ${score} \u5206\uff0c\u518d\u98de\u4e00\u6b21\u4f1a\u66f4\u68d2\uff01`;
  overlay.hidden = false;
  gameAudio.effect("over");
  againBtn.focus();
  syncTouch();
}

function setPaused(paused) {
  if (gameState === "over") return;
  clearInput();
  gameState = paused ? "paused" : "playing";
  pauseBtn.textContent = paused ? "\u7ee7\u7eed" : "\u6682\u505c";
  hintEl.textContent = paused
    ? "\u6682\u505c\u4e2d\uff0c\u51c6\u5907\u597d\u518d\u7ee7\u7eed"
    : "拖动飞行 · 击中 5 架开启双星炮";
  if (!paused) lastTime = performance.now();
  draw();
  syncTouch();
}

function clampPlayer() {
  player.targetX = Math.max(PLAYER_RADIUS + 8, Math.min(WORLD.width - PLAYER_RADIUS - 8, player.targetX));
  player.targetY = Math.max(WORLD.height * 0.38, Math.min(WORLD.height - PLAYER_RADIUS - 12, player.targetY));
}

function moveTargetFromPointer(event) {
  if (!pointerOrigin) return;
  const rect = canvas.getBoundingClientRect();
  player.targetX = pointerOrigin.x + (event.clientX - pointerOrigin.clientX) / rect.width * WORLD.width;
  player.targetY = pointerOrigin.y + (event.clientY - pointerOrigin.clientY) / rect.height * WORLD.height;
  clampPlayer();
}

function fireStar() {
  lastShot=elapsed;
  for(const dx of power ? [-31,31] : [0]) {
    bullets.push({ x: player.x + dx, y: player.y - (dx ? 10 : 48), speed: 680, rotation: 0 });
  }
  gameAudio.effect("shoot", { volume: .55 });
}

function spawnEnemy() {
  const difficulty = Math.min(1, elapsed / 85 + score / 1600);
  const sturdy = difficulty > 0.25 && Math.random() < 0.18 + difficulty * 0.15;
  const radius = sturdy ? 47 : 34 + Math.random() * 9;
  enemies.push({
    x: radius + 18 + Math.random() * (WORLD.width - radius * 2 - 36),
    y: -radius - 12,
    radius,
    speed: 125 + Math.random() * 75 + difficulty * 180,
    drift: (Math.random() - 0.5) * (50 + difficulty * 55),
    wave: 1.4 + Math.random() * 1.8,
    phase: Math.random() * Math.PI * 2,
    hp: sturdy ? 2 : 1,
    sturdy,
  });
}

function burst(x, y, color, amount = 10) {
  for (let index = 0; index < amount; index += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 70 + Math.random() * 180;
    sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.35 + Math.random() * 0.35,
      maxLife: 0.7,
      size: 4 + Math.random() * 7,
      color,
    });
  }
}

function hitPlayer(enemy) {
  enemy.dead = true;
  if (player.invincible > 0) return;
  lives -= 1;
  player.invincible = 1.8;
  burst(player.x, player.y, "#ff7da8", 18);
  gameAudio.effect("crash");
  if (lives <= 0) {
    finishGame();
  } else {
    hintEl.textContent = `\u8fd8\u6709 ${lives} \u9897\u7231\u5fc3\uff0c\u52a0\u6cb9\uff01`;
  }
  updateHud();
}

function update(dt) {
  elapsed += dt;
  power = Math.max(0, power-dt);
  // Each sector ends with one armoured carrier that sweeps across the lane.
  if (!guardianSent && elapsed-waveStart>=15) {
    guardianSent=true;
    const hp = Math.min(11,5+wave);
    enemies.push({x:400,y:-100,radius:91,sturdy:true,guardian:true,hp,max:hp,
      speed:110,phase:0,drift:0,wave:1});
    hintEl.textContent = "瞄准星环守卫 · 击破可恢复一颗心";
  } else if (guardianSent && !enemies.some(e=>e.guardian)) {
    wave++;
    waveStart=elapsed;
    guardianSent=false;
    skyGradient=null;
    hintEl.textContent="第 "+(wave+1)+" 站 · "+routes[wave%3].name;
  }
  player.invincible = Math.max(0, player.invincible - dt);

  const horizontal = (keys.has("ArrowRight") ? 1 : 0) - (keys.has("ArrowLeft") ? 1 : 0) + touchVector.x;
  const vertical = (keys.has("ArrowDown") ? 1 : 0) - (keys.has("ArrowUp") ? 1 : 0) + touchVector.y;
  if (horizontal || vertical) {
    const length = Math.max(1, Math.hypot(horizontal, vertical));
    player.targetX += horizontal / length * 520 * dt;
    player.targetY += vertical / length * 520 * dt;
    clampPlayer();
  }

  const follow = 1 - Math.exp(-18 * dt);
  const targetBank=Math.max(-5,Math.min(5,(player.targetX-player.x)/7));
  bankAngle+=(targetBank-bankAngle)*(1-Math.exp(-dt*14));
  player.x += (player.targetX - player.x) * follow;
  player.y += (player.targetY - player.y) * follow;

  fireTimer -= dt;
  if (fireTimer <= 0) {
    fireStar();
    fireTimer += Math.max(0.17, 0.31 - elapsed * 0.0007);
  }

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    if (!guardianSent) spawnEnemy();
    const difficulty = Math.min(1, elapsed / 90 + score / 1800);
    spawnTimer += Math.max(0.3, 0.9 - difficulty * 0.58) * (0.82 + Math.random() * 0.38);
  }

  bullets.forEach((bullet) => {
    bullet.y -= bullet.speed * dt;
    bullet.rotation += dt * 8;
    if (bullet.y < -30) bullet.dead = true;
  });

  enemies.forEach((enemy) => {
    if(enemy.guardian) {
      enemy.x=400+235*Math.sin((elapsed-waveStart-15)*1.12);
      enemy.y+=enemy.speed*dt*(enemy.y>150 && enemy.y<330 ? .32 : 1);
    } else enemy.y += enemy.speed * dt;
    enemy.x += Math.sin(elapsed * enemy.wave + enemy.phase) * enemy.drift * dt;
    enemy.x = Math.max(enemy.radius, Math.min(WORLD.width - enemy.radius, enemy.x));
    if (enemy.y > WORLD.height + enemy.radius) enemy.dead = true;

    const dx = enemy.x - player.x, dy = enemy.y - player.y;
    const hitRadius = enemy.radius * .72 + PLAYER_RADIUS * .72;
    if (!enemy.dead && dx * dx + dy * dy < hitRadius * hitRadius) {
      hitPlayer(enemy);
    }
  });

  for (const bullet of bullets) {
    if (bullet.dead) continue;
    for (const enemy of enemies) {
      if (enemy.dead) continue;
      const dx = bullet.x - enemy.x, dy = bullet.y - enemy.y, radius = enemy.radius + 14;
      if (dx * dx + dy * dy > radius * radius) continue;
      bullet.dead = true;
      enemy.hp -= 1;
      enemy.hitAt=elapsed;
      burst(bullet.x, bullet.y, "#ffe472", 5);
      if (enemy.hp <= 0) {
        enemy.dead = true;
        score += enemy.guardian ? 100 : enemy.sturdy ? 20 : 10;
        if (enemy.guardian) {
          lives=Math.min(3,lives+1);
          power=6;
          burst(enemy.x,enemy.y,"#ffda64",32);
        } else if (++charge===5) {
          charge=0;
          power=5;
          hintEl.textContent="双星炮启动 · 5 秒双倍火力";
        }
        Stamps.earn(score);
        saveBest();
        updateHud();
        burst(enemy.x, enemy.y, enemy.sturdy ? "#cdb7ff" : "#82dcff", 12);
        gameAudio.effect("hit", { rate: enemy.sturdy ? .9 : 1.1, volume: .65 });
      }
      break;
    }
  }

  const dragX = Math.pow(.08, dt), dragY = Math.pow(.18, dt);
  let aliveSparks = 0;
  sparks.forEach((spark) => {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= dragX;
    spark.vy = spark.vy * dragY + 75 * dt;
    spark.life -= dt;
    if (spark.life > 0) sparks[aliveSparks++] = spark;
  });
  sparks.length = aliveSparks;

  removeDead(bullets);
  removeDead(enemies);
}

function removeDead(items) {
  let count = 0;
  for (const item of items) if (!item.dead) items[count++] = item;
  items.length = count;
}

function drawRoundRect(x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function starPath(x, y, outer, inner, rotation = -Math.PI / 2) {
  ctx.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const radius = point % 2 === 0 ? outer : inner;
    const angle = rotation + point * Math.PI / 5;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (point === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawSky() {
  const route=routes[wave%3];
  if(!skyGradient) {
    skyGradient=ctx.createLinearGradient(0,0,0,WORLD.height);
    route.sky.forEach((color,i)=>skyGradient.addColorStop(i/2,color));
  }
  ctx.fillStyle=skyGradient;
  ctx.fillRect(0,0,WORLD.width,WORLD.height);
  const planet=Arcade3D.image('planet'+route.color,300,({ball})=>{
    ball(0,0,0,.96,.96,.96,(_x,y,z)=>Math.sin(19*y+.7*z)>0?route.color:route.color&0xedefef,0,0);
  },.15,0,-.44);
  const t=calmSky.matches?0:elapsed;
  const px=wave%2 ? 134:660,py=245+Math.sin(t*.12)*120;
  ctx.globalAlpha=.38;
  ctx.strokeStyle="#a4d8ff";ctx.lineWidth=16;
  ctx.beginPath();ctx.ellipse(px,py,220,45,-.44,Math.PI,2*Math.PI);ctx.stroke();
  Arcade3D.paint(ctx,planet,px,py,144);
  ctx.beginPath();ctx.ellipse(px,py,220,45,-.44,0,Math.PI);ctx.stroke();
  for(const dot of skyDots) {
    const y=(dot.y+t*dot.speed)%(WORLD.height+20)-10;
    ctx.globalAlpha=.5+Math.sin(t*2+dot.phase)*.24;
    ctx.fillStyle="#e8fffd";
    if(dot.radius>3)starPath(dot.x,y,6,2);
    else {ctx.beginPath();ctx.arc(dot.x,y,dot.radius,0,Math.PI*2);}
    ctx.fill();
  }
  ctx.globalAlpha=1;
  ctx.fillStyle="#fcf8ff";ctx.textAlign="left";ctx.font="bold 27px sans-serif";
  ctx.fillText((wave+1)+" · "+route.name,38,55);
  for(let i=0;i<5;i++) {
    ctx.fillStyle=power ? (power>i?"#92ffea":"#ffffff32") : (charge>i?"#ffd25f":"#ffffff32");
    drawRoundRect(570+i*39,37,31,15,8);ctx.fill();
  }
}

function drawBullet(bullet) {
  ctx.save();
  ctx.translate(bullet.x,bullet.y);
  ctx.fillStyle=power?"#7efff75e":"#ffe78059";
  ctx.beginPath();ctx.ellipse(0,15,9,29,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=power?"#9dfff6":"#ffe156";
  starPath(0,0,18,8,bullet.rotation);
  ctx.fill();
  ctx.fillStyle="#fff";starPath(0,0,10,5,bullet.rotation);ctx.fill();
  ctx.restore();
}

function drawEnemy(enemy) {
  const rank=enemy.guardian?2:enemy.sturdy?1:0;
  const turn=enemy.guardian?Math.cos((elapsed-waveStart-15)*1.12):Math.sin(elapsed*enemy.wave+enemy.phase);
  const angle=calmSky.matches?0:turn*3,lean=Math.round(angle);
  const ship=ArcadeModels.drone(rank,lean);
  const u=calmSky.matches?1:Math.min(1,(elapsed-(enemy.hitAt??-10))/.19);
  const hit=.145*Math.sin(5.5*u)*(1-u);
  ctx.save();ctx.translate(enemy.x,enemy.y-enemy.radius*hit);
  ctx.rotate((angle-lean)*.06);ctx.scale(1+hit,1-hit);
  Arcade3D.paint(ctx,ship,0,0,enemy.radius*1.18);
  ctx.restore();
  if(enemy.sturdy) {
    ctx.fillStyle="#191a43";drawRoundRect(enemy.x-48,enemy.y-enemy.radius-15,96,10,5);ctx.fill();
    ctx.fillStyle="#ffd959";drawRoundRect(enemy.x-48,enemy.y-enemy.radius-15,96*enemy.hp/(enemy.max||2),10,5);ctx.fill();
  }
}

function drawPlayer() {
  const angle=calmSky.matches?0:bankAngle,bank=Math.round(angle);
  const recoil=calmSky.matches?0:Math.max(0,1-(elapsed-lastShot)/.13);
  const ship=ArcadeModels.pilot(bank);
  ctx.save();
  ctx.translate(player.x,player.y);
  if(player.invincible>0) {
    ctx.fillStyle="#95ffef44";ctx.strokeStyle="#baffef";ctx.lineWidth=5;
    ctx.beginPath();ctx.arc(0,0,76,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
  ctx.translate(0,Math.sin(recoil*Math.PI)*3.5);
  ctx.rotate((angle-bank)*.025);
  const flame=calmSky.matches?34:35+Math.cos(elapsed*32)*6+Math.abs(angle)*1.7;
  for(const side of [-1,1]) {
    const x=side*42*Math.cos(angle*.094);
    ctx.fillStyle="#65d8ff77";ctx.beginPath();ctx.ellipse(x,55,10,flame,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#cbfff6";ctx.beginPath();ctx.ellipse(x,51,5,flame*.61,0,0,Math.PI*2);ctx.fill();
  }
  Arcade3D.paint(ctx,ship,0,0,80);
  if(recoil){
    ctx.globalAlpha=recoil;
    for(const dx of power?[-31,31]:[0]){
      ctx.fillStyle=power?'#abfff9':'#fff4a4';
      starPath(dx,dx?-18:-64,7+11*recoil,4,Math.PI/4);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSparks() {
  sparks.forEach((spark) => {
    ctx.globalAlpha = Math.max(0, spark.life / spark.maxLife);
    ctx.fillStyle = spark.color;
    starPath(spark.x, spark.y, spark.size, spark.size * 0.45, elapsed * 4);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawPauseCard() {
  if (gameState !== "paused") return;
  ctx.fillStyle = "rgba(72,59,103,.26)";
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.fillStyle = "rgba(255,255,255,.94)";
  drawRoundRect(210, 420, 380, 140, 34);
  ctx.fill();
  ctx.fillStyle = "#5c3d6e";
  ctx.font = '800 42px "Microsoft YaHei", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("\u6682\u505c\u4e2d", WORLD.width / 2, 478);
  ctx.font = '700 22px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = "#8a6d96";
  ctx.fillText("\u70b9\u201c\u7ee7\u7eed\u201d\u518d\u51fa\u53d1", WORLD.width / 2, 523);
}

function draw() {
  ctx.setTransform(canvas.width / WORLD.width, 0, 0, canvas.height / WORLD.height, 0, 0);
  drawSky();
  bullets.forEach(drawBullet);
  enemies.forEach(drawEnemy);
  drawSparks();
  drawPlayer();
  drawPauseCard();
}

function resizeCanvas() {
  const rect = gameShell.getBoundingClientRect();
  if (rect.width < 20 || rect.height < 20) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(rect.width * dpr);
  const height = Math.round(rect.height * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    skyGradient = null;
  }
  draw();
}

function frame(now) {
  frameId = 0;
  const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  if (gameState === "playing") update(dt);
  draw();
  syncAnimation();
}

function syncAnimation() {
  const active = gameState === "playing" && !document.hidden;
  if (active && !frameId) frameId = requestAnimationFrame(frame);
  else if (!active && frameId) { cancelAnimationFrame(frameId); frameId = 0; }
}

canvas.addEventListener("pointerdown", (event) => {
  // Keep control with the first finger until it is released. Extra fingers
  // must never replace its ID or move the target to their contact position.
  if (gameState !== "playing" || pointerId !== null || touchVector.x || touchVector.y || !event.isPrimary || event.button !== 0) return;
  unlockAudio();
  pointerId = event.pointerId;
  pointerOrigin = { clientX: event.clientX, clientY: event.clientY, x: player.x, y: player.y };
  try { canvas.setPointerCapture(pointerId); } catch { /* A cancelled touch may already have ended. */ }
  player.targetX = player.x;
  player.targetY = player.y;
  event.preventDefault();
});

canvas.addEventListener("pointermove", (event) => {
  if (event.pointerId !== pointerId || gameState !== "playing") return;
  moveTargetFromPointer(event);
  event.preventDefault();
});

function clearPointer() {
  const previousId = pointerId;
  pointerId = null;
  pointerOrigin = null;
  player.targetX = player.x;
  player.targetY = player.y;
  if (previousId !== null && canvas.hasPointerCapture(previousId)) {
    canvas.releasePointerCapture(previousId);
  }
}

function clearInput() {
  keys.clear();
  touchVector.x = touchVector.y = 0;
  touchControls?.reset();
  clearPointer();
}

function releasePointer(event) {
  if (event.pointerId === pointerId) clearPointer();
}

canvas.addEventListener("pointerup", releasePointer);
canvas.addEventListener("pointercancel", releasePointer);
canvas.addEventListener("lostpointercapture", releasePointer);

window.addEventListener("keydown", (event) => {
  if (event.key.startsWith("Arrow")) {
    event.preventDefault();
    unlockAudio();
    keys.add(event.key);
  } else if (event.key === " " && gameState !== "over") {
    event.preventDefault();
    pauseBtn.click();
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key);
});

window.addEventListener("blur", () => {
  clearInput();
  if (gameState === "playing") setPaused(true);
});

pauseBtn.addEventListener("click", () => {
  unlockAudio();
  setPaused(gameState === "playing");
});

function restart() {
  unlockAudio();
  resetGame();
}

restartBtn.addEventListener("click", restart);
againBtn.addEventListener("click", restart);

soundBtn.addEventListener("click", () => {
  soundOn = gameAudio.toggle();
  if (soundOn) gameAudio.unlock(true);
  try {
    localStorage.setItem(SOUND_KEY, soundOn ? "on" : "off");
  } catch (error) {
    /* Ignore storage errors in private browsing. */
  }
  updateSoundButton();
  if (soundOn) gameAudio.effect("start");
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) { lastTime = performance.now(); syncAnimation(); return; }
  if (document.hidden && gameState === "playing") setPaused(true);
});

document.addEventListener("touchmove", (event) => {
  if (event.target.closest(".game-shell")) event.preventDefault();
}, { passive: false });

function syncTouch() {
  gameAudio.sync();
  syncAnimation();
  touchControls?.setEnabled(gameState !== "over");

}
if (window.createTouchControls) {
  touchControls = createTouchControls({
    mount: document.querySelector("#touchDock"), axis: "free", label: "按住飞行",
    onMove: ({x, y}) => {
      if (gameState !== "playing" || pointerId !== null) { touchVector.x = touchVector.y = 0; return; }
      touchVector.x = x; touchVector.y = y;
      if (x || y) unlockAudio();
      else { player.targetX = player.x; player.targetY = player.y; }
    },
  });
  document.body.classList.add("touch-ready");
}

bestEl.textContent = String(best);
updateSoundButton();
resetGame();
resizeCanvas();
if ("ResizeObserver" in window) {
  new ResizeObserver(resizeCanvas).observe(gameShell);
} else {
  window.addEventListener("resize", resizeCanvas);
}
requestAnimationFrame(resizeCanvas);
