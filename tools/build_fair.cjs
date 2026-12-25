'use strict';
const fs = require('node:fs'),
  path = require('node:path');
const { chromium } = require('playwright');
const retired = require('./retired-games.json');
const catalog = require('./fair-catalog.json').map((group) => ({
  ...group,
  games: group.games.filter(([, , id]) => !Object.hasOwn(retired, id)),
}));
const root = path.resolve(__dirname, '..');
function write(file, text) {
  const dest = path.join(root, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, text);
}
const games = [];
const themes = [];
function page({ id, title, category }, key, guide, index) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
  <title>${title} · 软软游戏屋</title>
  <link rel="icon" href="../../assets/img/favicon.svg">
  <link rel="stylesheet" href="../../assets/css/game-ux.css">
  <link rel="stylesheet" href="../../assets/css/fair.css">
</head>
<body data-game="${id}" style="--accent:${['#126c71', '#4565a4', '#975033', '#674f9d', '#b04762'][index % 5]}">
  <header>
    <a href="../../index.html#fair">‹ 大厅</a>
    <h1>${title}</h1>
    <button id="pause">暂停</button>
    <button id="sound">声音</button>
    <button id="restart">重玩本关</button>
    <label>自由选关<select id="levels"></select></label>
  </header>
  <main>
    <section class="scene">
      <canvas id="board" width="1200" height="1200" aria-label="${title}" aria-describedby="guide"></canvas>
      <div id="overlay" hidden>
        <div id="result">
          <h2 id="outcome"></h2>
          <p id="detail"></p>
          <button id="resume">继续游戏</button>
          <button id="retry">重玩本关</button>
          <button id="backstep">撤销</button>
        </div>
      </div>
    </section>
    <aside>
      <div class="status"><b id="level"></b><span id="hearts"></span><strong id="count"></strong></div>
      <div class="track"><div id="meter"></div></div>
      <div id="pins"></div>
      <div class="tips">
        <h2>${category} · 玩法</h2>
        <p id="guide">${guide}</p>
      </div>
      <div class="prompt"><span id="message" role="status"></span><button id="undo">撤销</button></div>
    </aside>
  </main>
  ${['game-ux', 'trail', 'audio', 'fair/core', 'fair/art', 'fair/' + key, 'fair/play', 'offline'].map((f) => '<script src="../../assets/js/' + f + '.js"></script>').join('\n  ')}
</body>
</html>
`;
}

async function covers() {
  const local = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
  const browser = await chromium.launch(fs.existsSync(local) ? { executablePath: local } : {});
  try {
    const p = await browser.newPage();
    await p.setContent('<canvas width="600" height="300"></canvas>');
    for (const file of ['core', 'art', ...catalog.map((g) => g.key)])
      await p.addScriptTag({ path: path.join(root, 'assets/js/fair/' + file + '.js') });
    for (const [index, entry] of games.entries()) {
      const image = await p.evaluate(
        ({ index, id }) => {
          const { dot, box, backdrop, local, star, pet, setContext, fresh } = Arcade;
          const canvas = document.querySelector('canvas'),
            c = canvas.getContext('2d');
          setContext(c);
          backdrop('sky', (index + Math.floor(index / 5)) % 5);
          const left = index % 2 === 0,
            px = left ? 146 : 454;
          for (let i = 0; i < 5; i++)
            dot(150 * i, 333, 108, ['#9fd8b5', '#6ab6b2', '#ed9e95', '#e7ae6a', '#a9a4d8'][index % 5]);
          local(left ? 435 : 165, 150, 0.398, left ? 0.075 : -0.075, () => {
            c.translate(-300, -300);
            box(-18, 3, 636, 637, 58, '#31486250');
            box(-17, -17, 634, 634, 54, 'white');
            c.beginPath();
            c.roundRect(0, 0, 600, 600, 43);
            c.clip();
            Arcade.games[id].draw(fresh(id, 1));
          });
          dot(px, 275, 110, '#27425633', null, 0, 17);
          pet(px, 163, 124, index % 6, left ? -0.13 : 0.13);
          for (const k of [-1, 1]) dot(px + k * 62, 250, 25, '#fffbef', '#503e58', 4, 18);
          star(px + (left ? 111 : -111), 69, 30);
          star(px + (left ? -106 : 106), 117, 18);
          return canvas.toDataURL('image/webp', 0.91).split(',')[1];
        },
        { index, id: entry.id },
      );
      write(entry.cover, Buffer.from(image, 'base64'));
    }
  } finally {
    await browser.close();
  }
}
async function main() {
  let doc =
    '# 4399 分类总排行与游戏屋新作\n\n2026-12-22 整理。采用 [4399 小游戏排行榜](https://www.4399.com/top/) 的分类总排行，名次按各页从上到下的顺序记录。网站会更新，未提供可比较的全站游玩次数。下表保留各类前五，后面仅列出目前仍在游戏库内的作品。选题优先考虑触控、儿童适用性和玩法差异。\n\n每款新作单人游玩，共六关。只参考常见玩法，独立编写规则与绘制图形。部分题材和操作已简化或改变。\n\n| 分类总榜 | 第 1 名 | 第 2 名 | 第 3 名 | 第 4 名 | 第 5 名 |\n|---|---|---|---|---|---|\n';
  for (const g of catalog) doc += '| [' + g.category + '](' + g.source + ') | ' + g.top.join(' | ') + ' |\n';
  for (const [i, g] of catalog.entries()) {
    // Preserve the original category index for colours and sticker themes.
    if (!g.games.length) continue;
    const { category, key, source } = g;
    doc +=
      '\n## [' +
      category +
      '](' +
      source +
      ')\n\n| 类内名次 | 参考条目 | 游戏屋新作 | 操作与目标 |\n|---|---|---|---|\n';
    themes.push(
      "  group('" +
        g.games.map((r) => r[2]).join(' ') +
        "', " +
        (i % 6) +
        ", '完成不同关卡', [1, 3, 6], 'levels');",
    );
    for (const [rank, name, id, title, tag, guide] of g.games) {
      const entry = {
        id,
        title,
        blurb: guide.split('。')[0],
        category,
        tags: [tag, '新游', '游园会'],
        collection: 'fair',
        cover: 'games/' + id + '/cover.webp',
        entry: 'games/' + id + '/index.html',
      };
      games.push(entry);
      write(entry.entry, page(entry, key, guide, i));
      doc += '| ' + rank + ' | ' + name + ' | [' + title + '](' + entry.entry + ') | ' + guide + ' |\n';
    }
  }
  write('FAIR.md', doc);
  const raw = fs.readFileSync(path.join(root, 'games/manifest.json'), 'utf8').trim();
  const entries = JSON.parse(raw);
  const existing = entries.filter((g) => g.collection !== 'fair');
  // Keep existing hand-formatted rows verbatim, including games added after this set.
  const rows = raw.match(/^  \{[\s\S]*?^  \}/gm);
  if (rows?.length !== entries.length) throw Error('Unexpected manifest formatting');
  const retained = rows.filter((row, i) => entries[i].collection !== 'fair');
  if (new Set([...games, ...existing].map((g) => g.id)).size !== games.length + existing.length)
    throw Error('duplicate game');
  write(
    'games/manifest.json',
    '[\n' + retained.join(',\n') + ',\n' + JSON.stringify(games, null, 2).slice(2) + '\n',
  );
  const trail = fs.readFileSync(path.join(root, 'assets/js/trail.js'), 'utf8');
  write(
    'assets/js/trail.js',
    trail.replace(
      /(  \/\/ Fair games\n[\s\S]*?  \/\/ End fair\n)?  const themes = /,
      '  // Fair games\n' + themes.join('\n') + '\n  // End fair\n  const themes = ',
    ),
  );
  if (!process.argv.includes('--pages-only')) await covers();
  console.log('Generated ' + games.length + ' games');
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
