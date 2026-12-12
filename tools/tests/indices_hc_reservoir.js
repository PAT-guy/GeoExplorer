// Fluorescence UV sur la carotte : la carte « Réservoir » porte la pastille « Indices HC » (huile) ou « Traces UV » (migration sans accumulation) ; rien si la carotte ne fluoresce pas.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await br.newPage({viewport:{width:1100,height:1000}, reducedMotion:'reduce'}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const R=await pg.evaluate(async()=>{ document.getElementById('geoSeed').value='1001'; menuConfig.mode='junior'; menuConfig.basinType='paris'; labOptLaunch(); await new Promise(r=>setTimeout(r,900)); setSpeed(0); G.budget=60e6; performStudy(null,'gravity');
    const tags=b=>{ renderGeoPanel(b); return [...document.querySelectorAll('#geoContent .kcard')].filter(c=>/Réservoir|Reservoir/.test(c.querySelector('.k-name').textContent)).map(c=>({tag:c.querySelector('.k-tag')?.textContent||null, txt:c.querySelector('.k-txt').textContent})); };
    const all=blocks.filter(x=>!x.inSalt && !x.isOffshore).sort((a,z)=>z.trueProbability-a.trueProbability), n=all.length, out={ oil:[], dry:[], none:[] };
    for(const b of [...all.slice(0,6), ...all.slice(n-8)]){ drillBlock(b.id,'vertical','renforce'); for(let i=0;i<40&&G.drilling.length;i++) monthTick(); drillRevealQueue.length=0; drillRevealPlaying=false; document.getElementById('drillRevealModal')?.classList.remove('open'); document.getElementById('alertModal')?.classList.remove('open');
      if(!(b.well||b.dryHole)) continue; selectedBlock=b.id; const before=tags(b); performStudy(b.id,'core'); const c=b.estimate&&b.estimate.core; if(!c) continue; const t=tags(b); out[c.odour ? (c.hcSaturation?'oil':'dry') : 'none'].push({ before:before.map(x=>x.tag), t }); }
    return out; });
  console.log('  huile fluo:',R.oil.length,' traces:',R.dry.length,' sans fluo:',R.none.length);
  ok(R.oil.length+R.dry.length+R.none.length>0, 'des carottes ont été prises');
  ok(R.oil.every(x=>x.t.some(y=>y.tag==='Indices HC' && /indice, pas une preuve/.test(y.txt))), 'huile fluorescente : pastille « Indices HC » et mise en garde');
  ok(R.dry.every(x=>x.t.some(y=>y.tag==='Traces UV')), 'traces sans accumulation : pastille « Traces UV »');
  ok(R.none.every(x=>x.t.every(y=>!y.tag)), 'carotte sans fluorescence : aucune pastille');
  ok([...R.oil,...R.dry,...R.none].every(x=>x.before.every(t=>!t)), 'avant la carotte : aucune pastille');
  ok(errs.length===0,'aucune erreur JS '+errs.join('|'));
  await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
