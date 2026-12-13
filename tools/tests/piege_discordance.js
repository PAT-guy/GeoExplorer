// V5.247 : piège par discordance (troncature) : généré sur une partie des cartes à discordance, aligné sur le pendage régional, sans changer la probabilité moyenne ni les cartes sans troncature.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br = await chromium.launch(); const pg = await (await br.newContext({ viewport:{ width:1100, height:900 } })).newPage(); const errs = []; let ok = true; const chk=(c,m)=>{ console.log((c?'ok  ':'ECHEC ')+m); if(!c) ok=false; };
  pg.on('pageerror', e=>errs.push(e.message)); await pg.addInitScript(()=>{ try{ localStorage.setItem('geoexplorer_tutorialSeen','1'); localStorage.setItem('geoexplorer_played','1'); }catch(e){} });
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const R = await pg.evaluate(async()=>{ const wait=ms=>new Promise(r=>setTimeout(r,ms)); const o={ unc:0, trunc:0, disc:0, sansTronc:0, discSansTronc:0, probTr:0, nTr:0, probSans:0, nSans:0 };
    for(let sd=1; sd<=40; sd++){ document.getElementById('geoSeed').value=String(sd); menuConfig.daily=null; menuConfig.mode='expert'; menuConfig.basinType=['paris','north_sea','passive','permian'][sd%4]; menuConfig.seed=String(sd); labOptLaunch(); await wait(100);
      const u=blocks.find(b=>b.unconf); const d=blocks.filter(b=>b.trapKind==='discordance').length; const p=blocks.reduce((t,b)=>t+b.trueProbability,0)/blocks.length;
      if(u){ o.unc++; if(u.unconf.trunc){ if(!o.tseed) o.tseed={ sd, bt:menuConfig.basinType }; o.trunc++; o.probTr+=p; o.nTr++; } else { o.sansTronc++; o.probSans+=p; o.nSans++; } }
      o.disc+=d; if(!(u&&u.unconf.trunc)) o.discSansTronc+=d; }
    // texte du log en version troncature
    if(o.tseed){ document.getElementById('geoSeed').value=String(o.tseed.sd); menuConfig.basinType=o.tseed.bt; menuConfig.seed=String(o.tseed.sd); labOptLaunch(); await wait(300); }
    const t=blocks.find(b=>b.unconf&&b.unconf.trunc&&!b.inSalt); if(t){ t.estimate=t.estimate||{}; t.estimate.horizons=t.horizons.map(h=>({...h})); selectedBlock=t.id; renderGeoPanel(t); o.logTxt=/piège par discordance/.test(document.getElementById('geoContent').textContent); document.documentElement.lang='en'; renderGeoPanel(t); o.logEn=/unconformity trap/.test(document.getElementById('geoContent').textContent); document.documentElement.lang='fr'; }
    // la surface d'érosion coupe le réservoir : sur un bloc à piège par discordance, les couches plissées entre la discordance et le réservoir sont nettement amincies
    { let n=0, ok=0; for(let sd=1; sd<=40 && n<6; sd++){ document.getElementById('geoSeed').value=String(sd); menuConfig.basinType='permian'; menuConfig.seed=String(sd); labOptLaunch(); await wait(100);
        const S=b=>{ const ri=b.horizons.findIndex(h=>h.role==='reservoir'), iu=b.unconf?b.unconf.iu:0; return b.horizons.slice(iu,ri).reduce((t,h)=>t+h.thicknessLocal,0); };
        const mx=Math.max(...blocks.filter(b=>b.unconf).map(S)); blocks.filter(b=>b.trapKind==='discordance').forEach(b=>{ n++; if(S(b) < 0.6*mx) ok++; }); }
      o.coverN=n; o.coverOk=ok; }
    o.gloss=GLOSSARY_ENTRIES.some(g=>/discordance \(troncature\)/i.test(String(g.term))); return o; });
  console.log(JSON.stringify(R));
  chk(R.unc>=8,'des cartes à discordance existent ('+R.unc+')'); chk(R.trunc>0 && R.trunc<R.unc+1,'une part tronque le réservoir ('+R.trunc+')'); chk(R.disc>0,'des blocs portent un piège par discordance ('+R.disc+')');
  chk(R.coverN>0 && R.coverOk===R.coverN,'les couches recouvrant le réservoir sont amincies sur le piège ('+R.coverOk+'/'+R.coverN+')');
  chk(R.discSansTronc===0,'aucun piège par discordance sur les cartes sans troncature'); chk(R.logTxt && R.logEn,'le log signale la troncature (FR et EN)'); chk(R.gloss,'entrée de glossaire');
  chk(Math.abs(R.probTr/R.nTr - R.probSans/Math.max(1,R.nSans)) < 0.03,'probabilité moyenne comparable avec ou sans troncature');
  chk(errs.length===0,'aucune erreur JS '+errs.slice(0,2).join('|')); console.log(ok?'TOUT OK':'ECHEC'); await br.close(); process.exit(ok?0:1); })();
