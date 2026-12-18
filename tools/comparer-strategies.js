// Usage : node tools/comparer-strategies.js référence.log candidat.log
// Produire les journaux avec GEO_SIM_ROWS=1.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=file=>{
  for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)){
    if(!line.startsWith('{')) continue;
    const value=JSON.parse(line);
    if(value.version===1 && Array.isArray(value.rows)) return value;
  }
  throw Error('Aucun export par graine dans '+file);
};
const keys=['win','nw','wells','dry','months'];
const key=r=>JSON.stringify([r.seed,r.basin]);
const mean=(rows,k)=>rows.reduce((sum,row)=>sum+Number(row[k]),0)/rows.length;
let rng=5151;
const random=()=>{ rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/2**32; };
const compare=(base,candidate)=>{
  assert.equal(base.mode,candidate.mode,'Presets différents');
  const lookup=new Map(candidate.rows.map(row=>[key(row),row]));
  assert.equal(lookup.size,candidate.rows.length,'Graines dupliquées');
  assert.equal(new Set(base.rows.map(key)).size,base.rows.length,'Graines de référence dupliquées');
  assert.equal(base.rows.length,lookup.size,'Séries de tailles différentes');
  const matched=base.rows.map(a=>{
    const b=lookup.get(key(a));
    assert.ok(b,'Graine ou bassin manquant '+key(a));
    return [a,b];
  });
  const eligible=matched.filter(([a,b])=>!a.stalled && !b.stalled);
  const excluded=matched.length-eligible.length;
  const stalls={base:base.rows.filter(r=>r.stalled).length,candidate:candidate.rows.filter(r=>r.stalled).length};
  const counts={pairs:matched.length,completedPairs:eligible.length,excluded,stalls};
  if(eligible.length<2) return {mode:base.mode,...counts,metrics:null};
  const differences=eligible.map(([a,b])=>Object.fromEntries(keys.map(k=>[k,Number(b[k])-Number(a[k])])));
  const baseComplete=eligible.map(([a])=>a), candidateComplete=eligible.map(([,b])=>b);
  const draws=Array.from({length:2000},()=>Array.from({length:differences.length},()=>differences[Math.floor(random()*differences.length)]));
  return {mode:base.mode,strategies:[base.strategy,candidate.strategy],...counts,
    netWorthUnit:'M$',metrics:Object.fromEntries(keys.map(k=>{
      const sorted=draws.map(rows=>mean(rows,k)).sort((a,b)=>a-b);
      return [k,{base:mean(baseComplete,k),candidate:mean(candidateComplete,k),difference:mean(differences,k),bootstrap95:[sorted[50],sorted[1949]]}];
    }))};
};
const [baseFile,candidateFile]=process.argv.slice(2);
assert.ok(baseFile && candidateFile,'Deux journaux sont requis');
console.log(JSON.stringify(compare(read(baseFile),read(candidateFile)),null,2));
