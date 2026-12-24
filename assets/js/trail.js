// Optional, local-only sticker book. Gameplay reports successful actions,
// independent of sound playback, restoring a save or rendering a scene.
(() => {
  'use strict';
  const prefix = 'childgame.stamps.v1.';
  const goals = {};
  function group(ids, theme, label, steps, kind = 'sum') {
    for (const id of ids.split(' ')) goals[id] = {theme, label, steps, kind};
  }
  group('pawarcher', 1, '攻克不同关卡', [1, 5, 15], 'levels');
  group('mirrorlight firefly boxtrail colorsort starpath sheepguard', 0, '解开不同的谜题', [1, 5, 15], 'levels');
  group('fireice buildracer mushroomwar zumapath slingblocks bombergarden tankguard tripletown waterworks trafficpark bubblepop brickball goldminer ropefeast snailquest pvz', 1, '攻克不同关卡', [1, 3, 8], 'levels');
  group('candyland gemquest petlink', 2, '通过不同关卡', [1, 6, 18], 'levels');
  group('gardenwatch toydefense', 1, '一局守住的波数', [1, 4, 6], 'best');
  group('birdblast', 2, '一次解救小鸟', [3, 6, 10], 'best');
  group('toyblast', 2, '一次收走玩具', [4, 8, 14], 'best');
  group('fruitgarden', 2, '一次收集水果', [4, 10, 18], 'best');
  group('icecream', 3, '招待顾客', [1, 6, 18]);
  group('aquarium', 3, '同时养不同种类', [3, 5, 8], 'best');
  group('quietbook', 3, '试穿不同衣饰', [2, 6, 12], 'levels');
  group('colormix', 3, '调出不同颜色', [2, 6, 12], 'levels');
  group('hanzi mathtrain englishisland wordbuilder sentencepost bearclock fairshare englishshop', 4, '答对题目', [1, 6, 18]);
  group('pipes tangram market robot bento shadow patterns memory bridge rhythm sudoku', 4, '完成整轮挑战', [1, 3, 6]);
  group('snake', 5, '一局吃到果子', [2, 6, 12], 'best');
  group('2048', 0, '拼出大数字', [32, 128, 512], 'best');
  group('tetris', 0, '一局消除行数', [1, 5, 12], 'best');
  group('whack', 5, '连续打中地鼠', [3, 7, 12], 'best');
  group('fruitcut', 5, '一划连切水果', [2, 3, 5], 'best');
  group('racing', 5, '一局行驶米数', [50, 200, 500], 'best');
  group('shooter', 5, '一局获得分数', [50, 200, 500], 'best');
  group('watermelon', 3, '一局合成次数', [3, 10, 25], 'best');
  group('critterdrop', 1, '一局合成小动物', [3, 15, 45], 'best');
  group('bubblebay', 3, '一局合成海洋伙伴', [3, 15, 45], 'best');
  group('orbitmerge', 0, '一局合成小星球', [3, 15, 45], 'best');

  // Fair games
  group('feather looprace busbay hoop cushion', 0, '完成不同关卡', [1, 3, 6], 'levels');
  group('skydots bankshot outpost woolshot breeze', 1, '完成不同关卡', [1, 3, 6], 'levels');
  group('leafpairs raincut softland beadline raybeans', 2, '完成不同关卡', [1, 3, 6], 'levels');
  group('twinhike jellycave nightwalk starhop raftwood', 3, '完成不同关卡', [1, 3, 6], 'levels');
  group('den fourfall petals airpost leapfrog', 4, '完成不同关卡', [1, 3, 6], 'levels');
  group('dewguard bendfort flagduel portmap campfire', 5, '完成不同关卡', [1, 3, 6], 'levels');
  group('minnows pinwheel hillrun tintgate pondline', 0, '完成不同关卡', [1, 3, 6], 'levels');
  group('beeplot creamart gemdrill inkpond seashow', 1, '完成不同关卡', [1, 3, 6], 'levels');
  group('townblocks toothbrush dialbell tidyroom tilepaint', 2, '完成不同关卡', [1, 3, 6], 'levels');
  group('bunshop toastbay ribbon mooninn sproutshop', 3, '完成不同关卡', [1, 3, 6], 'levels');
  // End fair
  const themes = [
    ['月光兔', '#a79bec', '#fff3fc', '#ffb6c9', 'bunny'],
    ['探险熊', '#6bc5b1', '#e79756', '#ffca8c', 'bear'],
    ['蜜糖猫', '#ff9eb2', '#fff0b5', '#f89d86', 'cat'],
    ['花园蛙', '#8ac7ed', '#bce577', '#70be80', 'frog'],
    ['书香熊', '#ffbf60', '#c08767', '#f7be90', 'bear'],
    ['飞毛兔', '#70cbe0', '#fff7de', '#ffab81', 'bunny']
  ];
  // A stamp is vector art, including its tier ribbon and earned stars.
  function stamp(theme, tier, id=current) {
    const [name, sky, coat, ear, animal] = themes[theme];
    const index = Object.keys(goals).indexOf(id);
    const pin = ['★','✿','♥','♦','✦','☀'][index%6];
    const pinColor = ['#da557c','#497dbb','#8056a6','#258b74'][Math.floor(index/6)%4];
    const frog = animal === 'frog';
    const ears = {
      bunny:'<ellipse cy="26" rx="9" ry="22"/><ellipse cy="26" rx="4" ry="15" fill="'+ear+'"/>',
      bear:'<circle cy="34" r="13"/><circle cy="34" r="7" fill="'+ear+'"/>',
      cat:'<path d="M-12 48L-10 18Q-8 13 -3 18L15 34Z"/><path fill="'+ear+'" d="M-7 39L-6 23L6 34Z"/>',
      frog:'<circle cy="37" r="14"/>'
    };
    const eyes = [-1,1].map(sign=>`<g transform="translate(${50+sign*12} ${frog?36:49})">
      ${frog?'<circle r="9" fill="white"/>':''}<ellipse rx="3.3" ry="4.6" fill="#453454"/><circle cx="-1" cy="-1.6" r="1.2" fill="white"/>
      <ellipse cx="${sign*6}" cy="${frog?17:7}" rx="5" ry="3" fill="#ff8294" opacity=".72"/></g>`).join('');
    return `<svg class="stamp-art" viewBox="0 0 100 100" role="img" aria-label="${name} ${tier} 星">
      <circle cx="50" cy="53" r="44" fill="${sky}" stroke="white" stroke-width="4"/>
      <circle cx="50" cy="53" r="37" fill="none" stroke="#fff9" stroke-width="2" stroke-dasharray="3 4"/>
      <g fill="${coat}"><g transform="translate(32 0) rotate(-14 0 40)">${ears[animal]}</g><g transform="translate(68 0) scale(-1 1) rotate(-14 0 40)">${ears[animal]}</g>
      <path d="M20 54Q20 29 50 29T80 54Q84 75 50 75T20 54"/></g>
      ${eyes}<path d="M44 56q6 9 12 0" stroke="#62405a" stroke-width="2.5" stroke-linecap="round" fill="none"/>
      <g transform="translate(73 30) rotate(12)"><circle r="10" fill="${pinColor}" stroke="white" stroke-width="1.6"/>
        <text y="5" font-size="14" text-anchor="middle" fill="white">${pin}</text></g>
      <path fill="#a14462" d="M6 68h88l-6 8 6 10H6l6-10Z"/><rect x="18" y="65" width="64" height="19" rx="6" fill="#e95773"/>
      ${[0,1,2].map(i=>`<path transform="translate(${31+i*19} 74)" d="M0-8L2-3L8-2L4 2L5 7L0 4L-5 7L-4 2L-8-2L-2-3Z" fill="${tier>i?'#fff684':'#9c3755'}"/>`).join('')}
      </svg>`;
  }
  const current = location.pathname.match(/\/games\/([^/]+)\//)?.[1];
  const memory = new Map();
  function read(id) {
    const {kind, steps} = goals[id];
    let value = memory.get(id);
    try { value = JSON.parse(localStorage.getItem(prefix+id)); } catch {}
    if (kind === 'levels') return new Set(Array.isArray(value) ? value.filter(x=>typeof x==='string').slice(0,steps[2]) : []);
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
  }
  function info(id, saved) {
    if (!Object.hasOwn(goals,id)) return null;
    saved ??= read(id);
    const {theme,label,kind,steps} = goals[id];
    const count = kind === 'levels' ? saved.size : saved;
    const tier = steps.filter(step=>count>=step).length;
    const goal = steps[tier] || steps[2];
    return {theme, tier, label, count, goal, title:themes[theme][0]};
  }
  let record = goals[current] && read(current);
  let panel, toast, timer;
  function draw() {
    if (!panel) return;
    const p = info(current,record);
    panel.innerHTML = stamp(p.theme,p.tier)+`<div><strong>${p.title} · ${p.tier===3?'三星达成':'贴纸挑战'}</strong>
      <span>${p.label}　${p.tier===3?p.count:p.count+' / '+p.goal}</span>
      <progress value="${p.count}" max="${p.goal}"></progress></div>`;
  }
  function clear() { clearTimeout(timer); toast?.remove(); }
  function earn(value=1) {
    const config = goals[current];
    if (!config || document.hidden) return;
    const count = record instanceof Set ? record.size : record;
    if (count>=config.steps[2]) return;
    if (config.kind==='levels') {
      if (record.has(String(value))) return;
      record.add(String(value));
    } else {
      if (!Number.isSafeInteger(value) || value<=0) return;
      if (config.kind==='best' && value<=record) return;
      record=config.kind==='best'?value:record+value;
    }
    const data=record instanceof Set?[...record]:record;
    memory.set(current,data);
    try { localStorage.setItem(prefix+current,JSON.stringify(data)); } catch {}
    const p=info(current,record);
    if (!config.steps.some(step=>count<step && step<=p.count)) return;
    clear();
    toast=document.createElement('div');
    toast.className='stamp-toast';
    toast.setAttribute('role','status');
    toast.innerHTML=stamp(p.theme,p.tier)+'<strong>'+p.title+' · '+p.tier+' 星</strong>';
    document.body.append(toast);
    timer=setTimeout(clear,1900);
    window.dispatchEvent(new CustomEvent('stamp:earned',{detail:p.tier}));
  }
  window.Stamps={earn,info,stamp};
  if (!goals[current]) return;
  addEventListener('storage',e=>{
    if (e.key===prefix+current || e.key===null) { record=read(current); draw(); }
  });
  addEventListener('gameux:menu',()=>{clear();draw();});
  addEventListener('pagehide',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  document.addEventListener('DOMContentLoaded',()=>{
    document.body.dataset.stampTheme=goals[current].theme;
    panel=document.createElement('div');
    panel.className='stamp-panel';
    document.querySelector('#game-tools-title').after(panel);
    draw();
  });
})();
