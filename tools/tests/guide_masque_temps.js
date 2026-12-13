// V5.242 : en Découverte, masquer le guide libère le temps (il restait figé tant que le guide attendait un clic).
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await (await br.newContext({viewport:{width:390,height:844}})).newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1');localStorage.removeItem('geoexplorer_guide')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const R=await pg.evaluate(async()=>{ const wait=ms=>new Promise(r=>setTimeout(r,ms)); document.getElementById('geoSeed').value='5'; menuConfig.daily=null; menuConfig.mode='decouverte'; labOptLaunch(); await wait(900); const o={};
    o.wait0=G.guideWaiting; let m=G.month; monthTick(); o.frozen=G.month===m;
    guideToggle(); await wait(200); o.waitHidden=G.guideWaiting; m=G.month; monthTick(); o.runs=G.month===m+1;
    guideToggle(); await wait(700); o.waitShown=G.guideWaiting; return o; });
  ok(R.wait0 && R.frozen,'guide affiché : le temps attend le clic surligné'); ok(!R.waitHidden && R.runs,'guide masqué : le temps avance'); ok(R.waitShown,'guide réaffiché : l\'attente revient');
  ok(errs.length===0,'aucune erreur JS'); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
