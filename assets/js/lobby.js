const state = {
  games: [],
  category: "全部",
  query: "",
  models: false,
  fair: location.hash === "#fair",
};

const filtersEl = document.querySelector("#filters");
const gridEl = document.querySelector("#grid");
const emptyEl = document.querySelector("#empty");
const searchEl = document.querySelector("#search");
const countEl = document.querySelector("#count");
const recentEl = document.querySelector("#recent");
const recentList = document.querySelector("#recent-list");
const resetEl = document.querySelector("#reset");
const fairEl = document.querySelector("#fair");
const recentKey = "childgame.lobby.recent.v1";
const icons = { 合成: "🍉", 解谜: "💡", 策略: "♟", 射击: "🎯", 冒险: "🧭", 消除: "🍬", 全部: "✦", 学习: "📚", 益智: "🧩", 休闲: "🌈", 经典: "🎮", 反应: "⚡", 动作: "🚀", 生活: "🛒", 观察: "🔎", 音乐: "♫" };
const aliases = { shooter: "飞机 打飞机 射击", quietbook: "换装 公主 娃娃", tangram: "七巧板 拼图", market: "购物 买东西 算钱 数学", robot: "编程 路线", memory: "翻牌 配对", rhythm: "乐器 音乐", sudoku: "数字 数学", pipes: "水管 接水", bridge: "搭桥 建造" };
Object.assign(icons, {体育:"🎱", 棋牌:"♟", 敏捷:"⚡", 模拟经营:"🏡", 塔防:"🏰"});
let recents = [], recentChapters = [];
const chapterRecentKey = "childgame.lobby.chapters.v1";
function readRecents() {
  try {
    const value = JSON.parse(localStorage.getItem(recentKey));
    const active = new Set(state.games.map(game => game.id));
    recents = Array.isArray(value) ? [...new Set(value.filter(id => active.has(id)))].slice(0, 6) : [];
  } catch { recents = []; }
  try {
    const modes = JSON.parse(localStorage.getItem(chapterRecentKey));
    recentChapters = Array.isArray(modes) ? modes.filter(id => recents.includes(id) && ChapterCatalog.chapters[id]) : [];
  } catch { recentChapters = []; }
}
function renderRecent() {
  const games = recents.map(id => state.games.find(game => game.id === id)).filter(Boolean);
  recentEl.hidden = state.models || state.fair || !games.length || !!state.query || state.category !== "全部";
  recentList.innerHTML = games.map(game => {
    const chapter = recentChapters.includes(game.id) && ChapterCatalog.chapters[game.id];
    const href = chapter ? "assets/chapters/play.html?id=" + encodeURIComponent(game.id) : game.entry;
    return `<a class="recent-game" data-game="${escapeHtml(game.id)}" href="${escapeHtml(href)}"><img src="${escapeHtml(game.cover)}" alt=""><span>${escapeHtml(chapter ? chapter.title : game.title)}</span><span aria-hidden="true">${chapter ? "★" : "↗"}</span></a>`;
  }).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);
}

function collection() {
  return state.fair ? state.games.filter(game => game.collection === "fair") : state.games;
}

function renderFilters() {
  const games = collection().filter(g=>!state.models || g.tags?.includes("3D"));
  fairEl.setAttribute("aria-pressed", String(state.fair));
  document.querySelector('#models').setAttribute('aria-pressed',String(state.models));
  filtersEl.classList.toggle("fair-filters", state.fair);
  const fair = state.games.filter(game => game.collection === "fair");
  fairEl.textContent = state.fair ? "‹ 返回全部游戏" : `★ 游园会 · ${fair.length} 款`;
  document.querySelector("#fair-summary").textContent = `${new Set(fair.map(game => game.category)).size} 个类别，每款 12 关`;
  const categories = ["全部", ...new Set(games.map((game) => game.category).filter(Boolean))];
  filtersEl.innerHTML = categories.map((category) => {
    const on = category === state.category;
    return `<button type="button" class="chip${on ? " is-on" : ""}" aria-pressed="${on}" data-category="${escapeHtml(category)}"><span aria-hidden="true">${icons[category] || "✦"}</span>${escapeHtml(category)}<small>${category === "全部" ? games.length : games.filter(g => g.category === category).length}</small></button>`;
  }).join("");
}

function renderAlbum() {
  let stars = 0;
  const rows = [];
  for (const game of state.games) {
    const p = Stamps.info(game.id);
    if (!p) continue;
    stars += p.tier;
    rows.push({game,p});
  }
  document.querySelector('#album-open').hidden = !rows.length;
  if (!rows.length) return;
  const unlocked = rows.filter(row=>row.p.tier);
  document.querySelector('#album-open').innerHTML =
    Stamps.stamp(unlocked[0]?.p.theme ?? 0,unlocked[0]?.p.tier ?? 0,unlocked[0]?.game.id ?? rows[0]?.game.id) +
    `我的贴纸册　<strong>★ ${stars} / ${rows.length * 3}</strong>`;
  document.querySelector('#album-grid').innerHTML = rows.sort((a,b)=>b.p.tier-a.p.tier).map(({game,p})=>
    `<a data-game="${escapeHtml(game.id)}" href="${escapeHtml(game.entry)}">
      ${Stamps.stamp(p.theme,p.tier,game.id)}<b>${escapeHtml(game.title)}</b>
      <span>${p.label}</span><strong>${p.tier===3?'三星达成':p.count+' / '+p.goal}</strong></a>`).join('');
}
function progress(id) {
  const n = ChapterCatalog.read(id).length;
  return n ? '★ ' + n + ' / ' + ChapterCatalog.count : '新篇章';
}
function refreshChapters() {
  const ids = Object.keys(ChapterCatalog.chapters);
  const total = ids.length * ChapterCatalog.count;
  const stars = ids.reduce((sum, id) => sum + ChapterCatalog.read(id).length, 0);
  document.querySelector('.hero .lead').textContent = stars
    ? '新篇章　★ ' + stars + ' / ' + total + ' 关'
    : state.games.length+' 款游戏　·　'+total+' 关篇章挑战';
  for (const el of gridEl.querySelectorAll('[data-stars]')) el.textContent = progress(el.dataset.stars);
}
function cardHtml(game) {
  const chapter = ChapterCatalog.chapters[game.id];
  const id = escapeHtml(game.id);
  const launch = chapter ? `
    <a class="chapter-link" href="assets/chapters/play.html?id=${id}" data-game="${id}">
      <span class="chapter-badge" data-stars="${id}">${progress(game.id)}</span>
      <strong>${escapeHtml(chapter.title)}</strong><span>8 关 ›</span>
    </a>` : "";
  return `<article class="game-tile">
    <a class="card" data-game="${escapeHtml(game.id)}" href="${escapeHtml(game.entry)}">
      <span class="cover">
        <img src="${escapeHtml(game.cover || "")}" alt="" decoding="async">
        ${game.tags?.includes("3D") ? '<span class="model-badge">3D</span>' : ""}
      </span>
      <span class="card-body">
        <span class="card-top">
          <h2>${escapeHtml(game.title)}</h2>
          <span class="pill">${escapeHtml(game.category || "游戏")}</span>
        </span>
        <p>${escapeHtml(game.blurb || "")}</p>
        <span class="play">${chapter ? "经典模式" : "开始玩"} ›</span>
      </span>
    </a>${launch}</article>`;
}

function visibleGames() {
  const query = state.query.toLowerCase();
  return collection().filter((game) => {
    const categoryOk = state.category === "全部" || game.category === state.category;
    const chapter = ChapterCatalog.chapters[game.id];
    const haystack = `${game.title} ${game.blurb || ""} ${game.category} ${(game.tags || []).join(" ")} ${aliases[game.id] || ""} ${game.id} ${chapter?.title || ""}`.toLowerCase();
    return (!state.models || game.tags?.includes("3D")) && categoryOk && (!query || query.split(/\s+/).every(word => haystack.includes(word)));
  });
}

function renderGrid() {
  const list = visibleGames();
  countEl.textContent = `${list.length} 个游戏`;
  document.querySelector("#library-title").textContent = state.query ? "搜索结果" : state.category === "全部" ? "全部游戏" : state.category === "学习" ? "学习乐园 · 幼儿园 / 二年级" : `${state.category}游戏`;
  if (state.fair && !state.query && state.category === "全部") document.querySelector("#library-title").textContent = "游园会";
  if(state.models && !state.query && state.category==="全部")document.querySelector('#library-title').textContent='3D 游戏';
  resetEl.hidden = !state.query && state.category === "全部" && !state.fair && !state.models;
  renderRecent();
  emptyEl.hidden = list.length !== 0;
  gridEl.innerHTML = list.map(cardHtml).join("");
}

function showLoadError() {
  countEl.textContent = "";
  emptyEl.hidden = true;
  gridEl.innerHTML = `<p class="empty">游戏清单没有加载出来。请用网站服务打开这个页面，不要直接双击文件。</p>`;
}

async function init() {
  try {
    const response = await fetch("games/manifest.json", { cache: "no-store" });
    if (!response.ok) throw new Error(String(response.status));
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("format");
    state.games = data.filter((game) => game && game.title && game.entry);
  } catch (error) {
    showLoadError();
    return;
  }

  renderFilters();
  readRecents();
  renderGrid();
  renderAlbum();
  refreshChapters();
  const album = document.querySelector('#album');
  document.querySelector('#album-open').onclick = () => {renderAlbum();album.showModal();};
  document.querySelector('#album-close').onclick = () => album.close();
  window.addEventListener('pageshow', renderAlbum);
  window.addEventListener('pageshow', refreshChapters);
  window.addEventListener('storage', e => {
    if (!e.key || e.key.startsWith('childgame.stamps.')) renderAlbum();
    if (!e.key || e.key.startsWith('childgame.chapter.')) refreshChapters();
  });

  filtersEl.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-category]");
    if (!button) return;
    state.category = button.dataset.category;
    filtersEl.querySelectorAll("button").forEach(el => { const on = el === button; el.classList.toggle("is-on", on); el.setAttribute("aria-pressed", String(on)); });
    renderGrid();
  });

  searchEl.addEventListener("input", () => {
    state.query = searchEl.value.trim();
    renderGrid();
  });
  function selectCollection(fair,models=false) {
    state.models=models;
    filtersEl.scrollLeft=0;
    state.fair = fair; state.category = "全部"; state.query = ""; searchEl.value = "";
    history.replaceState(null, "", location.pathname + location.search + (fair ? "#fair" : ""));
    renderFilters(); renderGrid();
  }
  document.querySelector('#models').onclick=()=>selectCollection(false,!state.models);
  fairEl.addEventListener("click", () => selectCollection(!state.fair));
  resetEl.addEventListener("click", () => {
    selectCollection(false); searchEl.focus();
  });
  document.addEventListener("click", event => {
    const link = event.target.closest("a[data-game]");
    if (!link) return;
    readRecents(); recents = [link.dataset.game, ...recents.filter(id => id !== link.dataset.game)].slice(0, 6);
    recentChapters = recentChapters.filter(id => id !== link.dataset.game && recents.includes(id));
    if (link.pathname.endsWith('/chapters/play.html')) recentChapters.push(link.dataset.game);
    try {
      localStorage.setItem(chapterRecentKey, JSON.stringify(recentChapters));
      localStorage.setItem(recentKey, JSON.stringify(recents));
    } catch { /* Private browsing can disable storage. */ }
  });
  window.addEventListener("pageshow", () => { readRecents(); renderRecent(); });
  window.addEventListener("storage", event => { if ([recentKey, chapterRecentKey, null].includes(event.key)) { readRecents(); renderRecent(); } });
}

init();
