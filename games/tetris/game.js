const COLS = 10;
const ROWS = 20;
const BEST_KEY = "childgame.tetris.best";
const SOUND_KEY = "childgame.sound";
const gameAudio = createGameAudio({
  game: "tetris",
  isEnabled: () => soundOn,
  isPlaying: () => state === "playing",
  isPaused: () => state === "paused",
});

const COLORS = {
  I: "#79dce5",
  J: "#9f8bea",
  L: "#ffb06f",
  O: "#ffd76f",
  S: "#83d6a1",
  T: "#d58ee6",
  Z: "#ff87a7",
};

const SHAPES = {
  I: [
    [[0, 1], [1, 1], [2, 1], [3, 1]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]],
    [[1, 0], [1, 1], [1, 2], [1, 3]],
  ],
  J: [
    [[0, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 0], [1, 1], [0, 2], [1, 2]],
  ],
  L: [
    [[2, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 1], [0, 2]],
    [[0, 0], [1, 0], [1, 1], [1, 2]],
  ],
  O: [
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
  ],
  S: [
    [[1, 0], [2, 0], [0, 1], [1, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 2]],
    [[1, 1], [2, 1], [0, 2], [1, 2]],
    [[0, 0], [0, 1], [1, 1], [1, 2]],
  ],
  T: [
    [[1, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [1, 2]],
    [[1, 0], [0, 1], [1, 1], [1, 2]],
  ],
  Z: [
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[2, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[1, 0], [0, 1], [1, 1], [0, 2]],
  ],
};

const boardCanvas = document.querySelector("#board");
const nextCanvas = document.querySelector("#next");
const boardCtx = boardCanvas.getContext("2d");
const nextCtx = nextCanvas.getContext("2d");
const scoreEl = document.querySelector("#score");
const bestEl = document.querySelector("#best");
const levelEl = document.querySelector("#level");
const linesEl = document.querySelector("#lines");
const hintEl = document.querySelector("#hint");
const pauseBtn = document.querySelector("#pause");
const restartBtn = document.querySelector("#restart");
const soundBtn = document.querySelector("#sound");
const overlay = document.querySelector("#overlay");
const overlayTitle = document.querySelector("#overlay-title");
const overlayText = document.querySelector("#overlay-text");
const againBtn = document.querySelector("#again");

let board = [];
let bag = [];
let active = null;
let nextType = null;
let exchanged = false;
let combo = 0;
let impact=null;
const previewLabel=document.getElementById("preview-label");
const reduceDropMotion=matchMedia("(prefers-reduced-motion: reduce)");
let score = 0;
let best = 0;
let lines = 0;
let level = 1;
let state = "playing";
let lastTime = 0;
let fallElapsed = 0;
let boardCell = 0;
let soundOn = true;
const heldInputs = new Map();
const repeatTimes = new Map();
let touchControls = null;
let stickKeys = [];
let frameId = 0;
const settledImage = document.createElement("canvas");
let settledDirty = true;

function readNumber(key) {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch (error) {
    return 0;
  }
}

function readSound() {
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
    /* 无痕模式可能无法保存，但本局仍可继续。 */
  }
}

function updateInfo() {
  saveBest();
  scoreEl.textContent = String(score);
  bestEl.textContent = String(best);
  levelEl.textContent = String(level);
  linesEl.textContent = String(lines);
}

function paintSound() {
  gameAudio.sync();
}

function unlockAudio() {
  gameAudio.unlock();
}

function shuffledBag() {
  const pieces = Object.keys(SHAPES);
  for (let index = pieces.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [pieces[index], pieces[swapIndex]] = [pieces[swapIndex], pieces[index]];
  }
  return pieces;
}

function takePiece() {
  if (!bag.length) bag = shuffledBag();
  return bag.pop();
}

function cellsOf(piece, rotation = piece.rotation, x = piece.x, y = piece.y) {
  return SHAPES[piece.type][rotation].map(([offsetX, offsetY]) => ({
    x: x + offsetX,
    y: y + offsetY,
  }));
}

function collides(piece, rotation = piece.rotation, x = piece.x, y = piece.y) {
  for (const offset of SHAPES[piece.type][rotation]) {
    const cx = x + offset[0], cy = y + offset[1];
    if (cx < 0 || cx >= COLS || cy >= ROWS || (cy >= 0 && board[cy][cx])) return true;
  }
  return false;
}

function spawnPiece() {
  exchanged=false;
  active = {
    type: nextType,
    rotation: 0,
    x: 3,
    y: 0,
    slideFromX: 3,
    slideStartedAt: 0,
  };
  nextType = takePiece();
  drawNext();
  if (collides(active)) finishGame();
}

function dropDelay() {
  return Math.max(95, 800 * Math.pow(0.84, level - 1));
}

function visualX(now = performance.now()) {
  if (reduceDropMotion.matches || !active || !active.slideStartedAt) return active?.x ?? 0;
  const progress = Math.min(1, (now - active.slideStartedAt) / 85);
  const eased = 1 - Math.pow(1 - progress, 3);
  return active.slideFromX + (active.x - active.slideFromX) * eased;
}

function visualY() {
  if (!active || state === "over") return active?.y ?? 0;
  if (collides(active, active.rotation, active.x, active.y + 1)) return active.y;
  return active.y + Math.min(1, fallElapsed / dropDelay());
}

function moveHorizontal(amount) {
  if (state !== "playing" || collides(active, active.rotation, active.x + amount, active.y)) return false;
  active.slideFromX = visualX();
  active.slideStartedAt = performance.now();
  active.x += amount;
  gameAudio.effect("move", { volume: .45 });
  return true;
}

function moveDown(manual = false) {
  if (state !== "playing") return false;
  if (!collides(active, active.rotation, active.x, active.y + 1)) {
    active.y += 1;
    if (manual) {
      score += 1;
      updateInfo();
      fallElapsed = 0;
    }
    return true;
  }
  lockPiece();
  return false;
}

function rotatePiece() {
  if (state !== "playing") return;
  const nextRotation = (active.rotation + 1) % 4;
  const kicks = [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]];
  for (const [kickX, kickY] of kicks) {
    const x = active.x + kickX;
    const y = active.y + kickY;
    if (!collides(active, nextRotation, x, y)) {
      active.rotation = nextRotation;
      active.turnedAt=performance.now();
      active.x = x;
      active.y = y;
      gameAudio.effect("rotate");
      drawBoard();
      return;
    }
  }
}

function ghostY() {
  let y = active.y;
  while (!collides(active, active.rotation, active.x, y + 1)) y += 1;
  return y;
}

function hardDrop() {
  if (state !== "playing") return;
  const landingY = ghostY();
  const distance = landingY - active.y;
  active.y = landingY;
  active.dropDistance=distance;
  score += distance * 2;
  gameAudio.effect("drop");
  lockPiece();
}

function clearLines() {
  let cleared = 0;
  for (let row = ROWS - 1; row >= 0; row -= 1) {
    if (!board[row].every(Boolean)) continue;
    if(impact)impact.rows.push(row-cleared);
    board.splice(row, 1);
    board.unshift(Array(COLS).fill(null));
    cleared += 1;
    row += 1;
  }
  if (!cleared) { combo=0; return; }

  const rewards = [0, 100, 300, 500, 800];
  combo++;
  score += (rewards[cleared]+(combo-1)*50) * level;
  lines += cleared;
  Stamps.earn(lines);
  level = Math.floor(lines / 10) + 1;
  hintEl.textContent = cleared === 4 ? "太厉害啦！一次消掉四行！" : `消掉 ${cleared} 行，继续加油！`;
  if(combo>1)hintEl.textContent=combo+" 连消 · 奖励 "+(combo-1)*50*(Math.floor((lines-cleared)/10)+1)+" 分！";
  gameAudio.effect("clear");
}

function lockPiece() {
  settledDirty = true;
  const cells = cellsOf(active);
  if (cells.some((cell) => cell.y < 0)) {
    finishGame();
    return;
  }
  cells.forEach((cell) => {
    board[cell.y][cell.x] = active.type;
  });
  impact=reduceDropMotion.matches?null:{
    at:performance.now(),cells,rows:[],travel:Math.min(6,active.dropDistance||0),type:active.type
  };
  clearLines();
  updateInfo();
  spawnPiece();
  fallElapsed = 0;
  drawBoard();
}

function finishGame() {
  stopHold();
  state = "over";
  pauseBtn.disabled = true;
  hintEl.textContent = "方块装满啦";
  updateInfo();
  gameAudio.effect("over");
  overlayTitle.textContent = "方块装满啦";
  overlayText.textContent = `这次得到 ${score} 分，已经很棒啦！`;
  overlay.hidden = false;
  againBtn.focus();
  syncTouch();
}

function setPaused(paused, message = "暂停中") {
  if (state === "over") return;
  if (paused) stopHold();
  state = paused ? "paused" : "playing";
  drawNext();
  pauseBtn.textContent = paused ? "继续" : "暂停";
  hintEl.textContent = paused ? message : "点方块旋转 · 下滑直落 · 点预览换块";
  if (!paused) {
    lastTime = performance.now();
    fallElapsed = 0;
  }
  drawBoard();
  syncTouch();
}

function togglePause() {
  unlockAudio();
  if (state === "over") return;
  setPaused(state === "playing");
}

function newGame() {
  impact=null;
  stopHold();
  settledDirty = true;
  board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  bag = [];
  score = 0;
  lines = 0;
  combo = 0;
  level = 1;
  state = "playing";
  nextType = takePiece();
  fallElapsed = 0;
  lastTime = performance.now();
  pauseBtn.disabled = false;
  pauseBtn.textContent = "暂停";
  hintEl.textContent = "点方块旋转 · 下滑直落 · 点预览换块";
  overlay.hidden = true;
  spawnPiece();
  updateInfo();
  drawBoard();
  syncTouch();
}

function roundedCell(context, x, y, size, color, alpha = 1) {
  const brick=Arcade3D.block(parseInt(color.slice(1),16));
  context.globalAlpha=alpha===1?1:.45;
  context.drawImage(brick,x,y,size,size);
  context.globalAlpha=1;
}

function drawLanding(now,width) {
  if(!impact)return;
  const u=(now-impact.at)/235;
  if(u>=1||reduceDropMotion.matches){impact=null;return;}
  boardCtx.save();
  for(const row of impact.rows){
    boardCtx.fillStyle='#fff5b8';
    boardCtx.globalAlpha=.65*(1-u);
    boardCtx.fillRect(0,(row+u*.5)*boardCell,width,boardCell*(1-u));
  }
  for(const {x,y} of impact.cells){
    if(impact.rows.includes(y))continue;
    const end=y+impact.rows.filter(r=>r>y).length;
    if(impact.travel&&u<.65){
      boardCtx.fillStyle=COLORS[impact.type];
      boardCtx.globalAlpha=.25*(1-u/.65);
      const length=boardCell*impact.travel*(1-u/.65)**2;
      boardCtx.fillRect((x+.15)*boardCell,end*boardCell-length,boardCell*.7,length);
    }
    boardCtx.globalAlpha=.93*(1-u);
    boardCtx.fillStyle='#fffce6';boardCtx.beginPath();
    boardCtx.roundRect((x+.048)*boardCell,(end+.78-u*.62)*boardCell,.9*boardCell,.12*boardCell,.04*boardCell);
    boardCtx.fill();
  }
  boardCtx.restore();
}

function drawBoard() {
  if (!boardCell) return;
  const width = boardCell * COLS;
  const height = boardCell * ROWS;
  if (settledDirty) {
    settledImage.width = boardCanvas.width;
    settledImage.height = boardCanvas.height;
    const background = settledImage.getContext("2d");
    background.setTransform(boardCanvas.width / width, 0, 0, boardCanvas.height / height, 0, 0);
    for (let row = 0; row < ROWS; row += 1) for (let col = 0; col < COLS; col += 1) {
      background.fillStyle = (row + col) % 2 ? "#293959" : "#243451";
      background.fillRect(col * boardCell, row * boardCell, boardCell + .5, boardCell + .5);
      const type = board[row][col];
      if (type) roundedCell(background, col * boardCell, row * boardCell, boardCell, COLORS[type]);
    }
    settledDirty = false;
  }
  boardCtx.drawImage(settledImage, 0, 0, width, height);

  if (!active || state === "over") return;
  const now=performance.now();
  drawLanding(now,width);
  const drawX = visualX(now);
  const drawY = visualY();
  const landingY = ghostY();
  if (landingY !== active.y) {
    cellsOf(active, active.rotation, drawX, landingY).forEach((cell) => {
      if (cell.y >= 0) roundedCell(
        boardCtx,
        cell.x * boardCell,
        cell.y * boardCell,
        boardCell,
        COLORS[active.type],
        0.18,
      );
    });
  }
  const turn=reduceDropMotion.matches?1:Math.min(1,(now-(active.turnedAt??-1000))/112);
  const exchange=reduceDropMotion.matches?1:Math.min(1,(now-(active.exchangedAt??-1000))/165);
  boardCtx.save();
  if(turn<1||exchange<1){
    const pivot=active.type==='I'||active.type==='O'?2:1.5;
    const px=(drawX+pivot)*boardCell,py=(drawY+pivot)*boardCell;
    boardCtx.translate(px,py);
    boardCtx.rotate(-Math.PI*.5*(1-turn)**3);
    boardCtx.scale(1-.165*Math.sin(Math.PI*exchange),1+.09*Math.sin(Math.PI*exchange));
    boardCtx.translate(-px,-py);
  }
  cellsOf(active, active.rotation, drawX, drawY).forEach((cell) => {
    if (cell.y >= 0) roundedCell(
      boardCtx,
      cell.x * boardCell,
      cell.y * boardCell,
      boardCell,
      COLORS[active.type],
    );
  });

  boardCtx.restore();
  if (state === "paused") {
    boardCtx.fillStyle = "rgba(92,61,110,.2)";
    boardCtx.fillRect(0, 0, width, height);
  }
}

function exchange() {
  if(state!=="playing"||exchanged)return;
  const incoming={...active,type:nextType,rotation:0,slideStartedAt:0};
  for(const dx of [0,-1,1,-2,2]) {
    if(collides(incoming,0,active.x+dx,active.y))continue;
    nextType=active.type;
    active={...incoming,x:active.x+dx,turnedAt:null,exchangedAt:performance.now()};
    exchanged=true;
    unlockAudio();gameAudio.effect("rotate");
    drawNext();drawBoard();return;
  }
  hintEl.textContent="这里放不下下一块，先挪一挪";
}
nextCanvas.addEventListener("click",exchange);
nextCanvas.addEventListener("keydown",e=>{
  if([" ","Enter"].includes(e.key)) {
    e.preventDefault();e.stopPropagation();
    if(!e.repeat)exchange();
  }
});

function drawNext() {
  previewLabel.textContent=exchanged?"下一块":"点按换块";
  nextCanvas.setAttribute("aria-label","下一块 "+nextType+(exchanged?"，已交换":"，点按或按 C 交换一次"));
  nextCanvas.setAttribute("aria-disabled",String(exchanged||state!=="playing"));
  const cssSize = nextCanvas.clientWidth;
  if (!cssSize || !nextType) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const bitmap = Math.floor(cssSize * dpr);
  if (nextCanvas.width !== bitmap || nextCanvas.height !== bitmap) {
    nextCanvas.width = bitmap;
    nextCanvas.height = bitmap;
  }
  nextCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  nextCtx.clearRect(0, 0, cssSize, cssSize);

  const shape = SHAPES[nextType][0];
  const minX = Math.min(...shape.map(([x]) => x));
  const maxX = Math.max(...shape.map(([x]) => x));
  const minY = Math.min(...shape.map(([, y]) => y));
  const maxY = Math.max(...shape.map(([, y]) => y));
  const cell = Math.min(cssSize / 4.6, cssSize / (Math.max(maxX - minX, maxY - minY) + 1.7));
  const offsetX = (cssSize - (maxX - minX + 1) * cell) / 2 - minX * cell;
  const offsetY = (cssSize - (maxY - minY + 1) * cell) / 2 - minY * cell;
  shape.forEach(([x, y]) => roundedCell(
    nextCtx,
    offsetX + x * cell,
    offsetY + y * cell,
    cell,
    COLORS[nextType],
  ));
}

function layout() {
  const width = boardCanvas.clientWidth;
  const height = boardCanvas.clientHeight;
  if (width < 20 || height < 40) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const bitmapWidth = Math.floor(width * dpr);
  const bitmapHeight = Math.floor(height * dpr);
  if (boardCanvas.width !== bitmapWidth || boardCanvas.height !== bitmapHeight) {
    boardCanvas.width = bitmapWidth;
    boardCanvas.height = bitmapHeight;
    settledDirty = true;
  }
  boardCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  boardCell = width / COLS;
  drawBoard();
  drawNext();
}

function perform(action) {
  unlockAudio();
  if (action === "left") moveHorizontal(-1);
  if (action === "right") moveHorizontal(1);
  if (action === "down") moveDown(true);
  if (action === "rotate") rotatePiece();
  if (action === "drop") hardDrop();
}

function stopHold() {
  heldInputs.clear();
  repeatTimes.clear();
  touchControls?.reset();
  document.querySelectorAll(".controls .active").forEach((button) => button.classList.remove("active"));
}

function holdAction(source, action, pressed) {
  if (!pressed) {
    heldInputs.delete(source);
    if (![...heldInputs.values()].includes(action)) repeatTimes.delete(action);
    return;
  }
  if (state !== "playing" || heldInputs.has(source)) return;
  const alreadyHeld = [...heldInputs.values()].includes(action);
  heldInputs.set(source, action);
  if (!alreadyHeld) {
    perform(action);
    repeatTimes.set(action, action === "down" ? 90 : 220);
  }
}

function repeatHeld(delta) {
  const actions = [...heldInputs.values()];
  const horizontal = actions.filter(a => a === "left" || a === "right").at(-1);
  for (const action of [horizontal, actions.includes("down") ? "down" : null]) {
    if (!action) continue;
    let remaining = (repeatTimes.get(action) ?? 0) - delta;
    if (remaining <= 0) {
      perform(action);
      remaining = action === "down" ? 65 : 85;
    }
    repeatTimes.set(action, remaining);
  }
}

document.querySelectorAll(".controls button").forEach((button) => {
  button.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || state !== "playing") return;
    event.preventDefault();
    button.setPointerCapture?.(event.pointerId);
    button.classList.add("active");
    holdAction(`pointer:${event.pointerId}`, button.dataset.action, true);
  });
  const release = event => {
    holdAction(`pointer:${event.pointerId}`, button.dataset.action, false);
    if (![...heldInputs.values()].includes(button.dataset.action)) button.classList.remove("active");
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) button.addEventListener(type, release);
  button.addEventListener("click", event => {
    if (event.detail === 0) perform(button.dataset.action);
  });
});

bindSwipe(boardCanvas, {
  onInteract: unlockAudio,
  enabled: () => state === "playing",
  repeat: (direction) => direction === "left" || direction === "right",
  onDirection: (direction) => perform({ left: "left", right: "right", up: "rotate", down: "drop" }[direction]),
  onTap: () => perform("rotate"),
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "c" && !event.repeat) {exchange();return;}
  const action = {
    arrowleft: "left",
    arrowright: "right",
    arrowdown: "down",
    arrowup: "rotate",
    x: "rotate",
    " ": "drop",
  }[key];
  if (action) {
    event.preventDefault();
    if (event.repeat) return;
    holdAction(`key:${event.key.toLowerCase()}`, action, true);
    return;
  }
  if (key === "p" || key === "escape") {
    event.preventDefault();
    togglePause();
  }
});

window.addEventListener("keyup", event => {
  const source = `key:${event.key.toLowerCase()}`;
  const action = heldInputs.get(source);
  if (action) { event.preventDefault(); holdAction(source, action, false); }
});
window.addEventListener("blur", () => {
  stopHold();
  if (state === "playing") setPaused(true, "离开页面，已自动暂停");
});

pauseBtn.addEventListener("click", togglePause);
restartBtn.addEventListener("click", () => {
  unlockAudio();
  newGame();
});
againBtn.addEventListener("click", () => {
  unlockAudio();
  newGame();
});

soundBtn.addEventListener("click", () => {
  soundOn = gameAudio.toggle();
  if (soundOn) gameAudio.unlock(true);
  try {
    localStorage.setItem(SOUND_KEY, soundOn ? "on" : "off");
  } catch (error) {
    /* 无法保存时只维持当前页面设置。 */
  }
  paintSound();
  if (soundOn) gameAudio.effect("start");
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) { lastTime = performance.now(); syncAnimation(); return; }
  if (document.hidden && state === "playing") setPaused(true, "离开页面，已自动暂停");
});

document.addEventListener("touchmove", (event) => {
  if (event.target.closest(".stage")) event.preventDefault();
}, { passive: false });

function gameLoop(timestamp) {
  frameId = 0;
  if (!lastTime) lastTime = timestamp;
  const delta = Math.min(timestamp - lastTime, 100);
  lastTime = timestamp;
  if (state === "playing") {
    repeatHeld(delta);
    fallElapsed += delta;
    const delay = dropDelay();
    while (fallElapsed >= delay && state === "playing") {
      fallElapsed -= delay;
      if (!moveDown(false)) break;
    }
    drawBoard();
  }
  syncAnimation();
}

function syncAnimation() {
  const active = state === "playing" && !document.hidden;
  if (active && !frameId) frameId = requestAnimationFrame(gameLoop);
  else if (!active && frameId) { cancelAnimationFrame(frameId); frameId = 0; }
}

function syncTouch() {
  gameAudio.sync();
  syncAnimation();
  touchControls?.setEnabled(state !== "over");
  touchControls?.setActions([
    { id: "rotate", label: "↻ 旋转", primary: true, disabled: state !== "playing" },
    { id: "drop", label: "⤓ 落到底", disabled: state !== "playing" },
  ]);
}
if (window.createTouchControls) {
  touchControls = createTouchControls({
    mount: document.querySelector("#touchDock"), axis: "four", label: "左右移动 · 下推慢降",
    onMove: ({keys}) => {
      for (const key of stickKeys) if (!keys.includes(key)) holdAction(`stick:${key}`, key === "up" ? "rotate" : key, false);
      for (const key of keys) if (!stickKeys.includes(key)) holdAction(`stick:${key}`, key === "up" ? "rotate" : key, true);
      stickKeys = keys.slice();
    },
    onAction: (id, pressed, source) => {
      holdAction(`touch:${source}`, id, pressed);
    },
  });
  document.body.classList.add("touch-ready");
}

best = readNumber(BEST_KEY);
soundOn = readSound();
paintSound();
newGame();
layout();
new ResizeObserver(layout).observe(document.querySelector(".game-area"));
requestAnimationFrame(layout);
