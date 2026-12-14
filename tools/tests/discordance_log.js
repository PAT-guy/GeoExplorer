// V5.245 : la discordance se lit dans le log de puits (et pas avant), avec les mètres érodés ; la carte 3D adoucit les corps de sable.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br = await chromium.launch(); const pg = await (await br.newContext({ viewport:{ width:1100, height:900 } })).newPage(); const errs = []; let ok = true; const chk=(c,m)=>{ console.log((c?'ok  ':'ECHEC ')+m); if(!c) ok=false; };
  pg.on('pageerror', e=>errs.push(e.message)); await pg.addInitScript(()=>{ try{ localStorage.setItem('geoexplorer_tutorialSeen','1'); localStorage.setItem('geoexplorer_played','1'); }catch(e){} });
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const R = await pg.evaluate(async()=>{ const wait=ms=>new Promise(r=>setTimeout(r,ms)); document.getElementById('geoSeed').value='5'; menuConfig.daily=null; menuConfig.mode='expert'; menuConfig.basinType='foreland'; labOptLaunch(); await wait(800); G.budget=5e8;
    const b = blocks.find(x=>x.unconf && x.unconf.removed>5 && !x.inSalt); const out = { has:!!b };
    if(!b) return out; selectedBlock=b.id; renderGeoPanel(b); out.before=/Discordance|Unconformity/.test(document.getElementById('geoContent').textContent);
    b.estimate = b.estimate || {}; b.estimate.horizons = b.horizons.map(h=>({...h})); renderGeoPanel(b); const t=document.getElementById('geoContent').textContent; out.after=/Discordance vers \d+ m/.test(t); out.metres=new RegExp('Environ '+b.unconf.removed+' m').test(t);
    document.documentElement.lang='en'; renderGeoPanel(b); out.en=/Unconformity at about/.test(document.getElementById('geoContent').textContent); document.documentElement.lang='fr';
    G.simple=true; renderGeoPanel(b); out.simple=!/Discordance vers/.test(document.getElementById('geoContent').textContent); G.simple=false; return out; });
  chk(R.has,'un bloc avec discordance existe'); chk(R.has && !R.before,'rien avant d\'avoir le log'); chk(R.after,'le log affiche la discordance et sa profondeur'); chk(R.metres,'les mètres érodés sont affichés'); chk(R.en,'version anglaise'); chk(R.simple,'absente en Découverte');
  chk(errs.length===0,'aucune erreur JS '+errs.slice(0,2).join('|')); console.log(ok?'TOUT OK':'ECHEC'); await br.close(); process.exit(ok?0:1); })();
