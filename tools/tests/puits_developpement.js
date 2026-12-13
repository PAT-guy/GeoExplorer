// V5.240 : puits de développement (compte à rebours, résultat visible, bilan) et lame mince d'un puits productif (indice puis bouton).
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await (await br.newContext({viewport:{width:1280,height:900}})).newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const R=await pg.evaluate(async()=>{ const wait=ms=>new Promise(r=>setTimeout(r,ms)); document.getElementById('geoSeed').value='12'; menuConfig.daily=null; menuConfig.mode='junior'; labOptLaunch(); await wait(900); G.budget=1e10; LABOPT.pick=false;
    let prod=null; for(const b of blocks.filter(x=>!x.isOffshore&&!x.inSalt).slice(0,60)){ if(b.well||b.dryHole) continue; b.studyLevel=3; drillBlock(b.id,'vertical','standard',null,null); for(let i=0;i<40&&G.drilling.length;i++) monthTick(); [drillRevealCur,...drillRevealQueue].forEach(it=>{try{drillRevealFlush(it)}catch(e){}}); drillRevealQueue.length=0; drillRevealPlaying=false; document.getElementById('drillRevealModal').classList.remove('open'); if(b.well){ prod=b; break; } }
    if(!prod) return {noprod:true}; const o={}; selectedBlock=prod.id; renderGeoPanel(prod);
    const txt=()=>document.getElementById('geoPanel')?document.getElementById('geoPanel').textContent:document.body.textContent;
    o.hintLame=/Lame mince/.test(txt()) && /analyse de carotte/i.test(txt()) && !document.querySelector('[onclick*="lmOpenSoon"]');
    launchDevWell(prod.id,'standard'); renderGeoPanel(prod); o.compte=/résultat dans \d+ mois|result in \d+ month/.test(txt());
    for(let i=0;i<20&&G.drilling.length;i++) monthTick(); renderGeoPanel(prod); o.bilan=/Déjà forés : \d+ productif|Already drilled: \d+ productive/.test(txt()); o.devN=prod.well.devN;
    performStudy(prod.id,'core'); renderGeoPanel(prod); o.lame=!!document.querySelector('[onclick*="lmOpenSoon"]'); G.drilling.length=0; renderGeoPanel(prod); o.rigBloc=!!document.querySelector('#geoPanel [onclick*="rigBuild"]')||[...document.querySelectorAll('button')].some(b=>/rigBuild/.test(b.getAttribute('onclick')||'')); o.noPlan=!document.getElementById('toolPlan'); return o; });
  console.log(JSON.stringify(R));
  ok(!R.noprod,'un puits productif existe'); ok(R.hintLame,'sans carotte : la section Lame mince explique qu\'il faut l\'analyse de carotte');
  ok(R.compte,'pendant le forage : le panneau annonce le résultat dans N mois'); ok(R.bilan && R.devN===1,'après le forage : bilan « déjà forés : N productifs, M infructueux »');
  ok(R.lame,'après la carotte : le bouton de lame mince apparaît'); ok(R.rigBloc,'V5.241 : le bouton d\'installation du RIG est dans le panneau du Bloc'); ok(R.noPlan,'V5.241 : plus d\'outil « Planifier un forage »'); ok(errs.length===0,'aucune erreur JS '+errs.join('|')); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
