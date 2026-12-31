(function(root) {
  function shuffle(list,seed) {
    const result=[...list]; let n=seed>>>0;
    for(let i=result.length-1;i>0;i--){n=(Math.imul(n,1664525)+1013904223)>>>0;const j=n%(i+1);[result[i],result[j]]=[result[j],result[i]];}
    return result;
  }
  function questions(config,level,seed){return shuffle(config.banks[level],seed).slice(0,6);}
  // Keep the existing seed-only question order reproducible on reload.
  // Prefer two questions that needed help and fill the rest with new ones.
  function nextSeed(config, previous, initial, visited=[]) {
    const recent = new Set(questions(config, previous.level, previous.seed).map(q=>q.id));
    const revisit = new Set((previous.practice || []).slice(-2));
    const familiar = new Set(visited);
    let selected = initial, best = -1;
    for (let i=0; i<128; i++) {
      const candidate = (initial + i*7919) % 1000000000;
      const round = questions(config, previous.level, candidate);
      const score = round.reduce((sum,q)=>sum+(revisit.has(q.id)?16:recent.has(q.id)?0:familiar.has(q.id)?1:2),0);
      if (score>best) { best=score; selected=candidate; }
      if (score===12+14*revisit.size) break;
    }
    return selected;
  }
  function fresh(level=0){return {version:1,level,seed:Math.floor(Math.random()*1000000000),index:0,cargo:0,solved:false,started:false,sticker:0};}
  function restore(raw,config) {
    if(!raw||raw.version!==1||![0,1].includes(raw.level)||!Number.isInteger(raw.seed)||raw.seed<0||raw.seed>=1000000000||!Number.isInteger(raw.index)||raw.index<0||raw.index>6||!Number.isInteger(raw.cargo)||raw.cargo<0||raw.cargo>(raw.level?100:10)||typeof raw.solved!=='boolean'||typeof raw.started!=='boolean'||!Number.isInteger(raw.sticker)||raw.sticker<0||raw.sticker>3)return fresh();
    if(raw.index===6&&!raw.started||raw.solved&&!raw.started)return fresh();
    if(config===undefined)return fresh();
    const practice = Array.isArray(raw.practice) ? [...new Set(raw.practice.slice(0,6))]
      .filter(id=>config.banks[raw.level].some(q=>q.id===id)) : [];
    return {...(practice.length?{practice}:{}),version:1,level:raw.level,seed:raw.seed,index:raw.index,cargo:raw.cargo,solved:raw.solved,started:raw.started,sticker:raw.sticker,...(config.kind?{work:raw.work}: {})};
  }
  const api={shuffle,questions,nextSeed,fresh,restore};if(typeof module!=='undefined')module.exports=api;else root.AcademyCore=api;
})(typeof window!=='undefined'?window:globalThis);
