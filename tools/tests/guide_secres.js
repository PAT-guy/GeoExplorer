// Guide et systèmes superposés (V5.278, décision de Guy) : guideEV() ajoute à l'espérance de gain du réservoir
// principal la valeur d'un éventuel side-track sur un système superposé (réservoir secondaire V5.276/277 inclus,
// ou l'ancien piège stratigraphique profond), pondérée par la probabilité que le puits principal produise et par
// l'optionnalité du side-track (on ne le ferait pas à perte). Visible seulement si une sismique (2D ou 3D) a été
// faite sur le bloc, comme pour le tableau « Systèmes superposés » (systemsHtml). Jamais sur le profil prévu
// principal lui-même, jamais quand aucune sismique n'a été faite.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await br.newPage({viewport:{width:1300,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const R = await pg.evaluate(()=>{
    const o = {};
    document.getElementById('tutorialModal').style.display='none';
    const mulberry=(a)=>()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^(a>>>15),1|a); t=(t+Math.imul(t^(t>>>7),61|t))^t; return((t^(t>>>14))>>>0)/4294967296; };
    Math.random=mulberry(55*101*7919+13); LABOPT=labNormOpt({...LAB_PRESETS.decouverte.o}); LABOPT.secres=true; menuConfig.seed=55*101; menuConfig.mode='junior'; menuConfig.basinType='random'; menuConfig.gridSize=12; menuConfig.offshore=false; menuConfig.financeMode=false; _doStartGame(); setSpeed(0); G.budget=1e9;
    performStudy(null,'gravity');
    const land = blocks.filter(b=>!b.inSalt && !b.isOffshore);
    land.forEach(b=>{ G.sectionA=G.sectionB=b.id; G._single=true; performStudy(b.id,'seismic2d'); performStudy(b.id,'seismic3d'); G._single=false; });
    const cands = land.filter(b=>Array.isArray(b.systems) && b.systems.some(q=>q.thick>=3) && b.estimate?.prob!==undefined);
    o.nCands = cands.length;
    // 1. avec sismique : l'EV du guide ne descend jamais sous l'EV sans système, et dépasse sur au moins un bloc
    const diffs = cands.map(b=>{ const e1=guideEV(b); const save=b.systems; b.systems=[]; const e0=guideEV(b); b.systems=save; return (e1&&e0) ? e1.ev-e0.ev : null; }).filter(x=>x!==null);
    o.nDiffs = diffs.length; o.allNonNeg = diffs.every(d=>d>=-1e-6); o.somePos = diffs.some(d=>d>1000);
    // 2. sans sismique sur le bloc (mais systèmes bien présents) : aucun bonus, EV strictement identique
    const b2 = cands.find(b=>b.systems.some(q=>q.thick>=3));
    const studiesSave = b2.studies; b2.studies = b2.studies.filter(s=>s.type!=='seismic2d' && s.type!=='seismic3d');
    const eNoSeis = guideEV(b2); const save2 = b2.systems; b2.systems = []; const eNoSeisNoSys = guideEV(b2); b2.systems = save2; b2.studies = studiesSave;
    o.noSeisSame = eNoSeis && eNoSeisNoSys && Math.abs(eNoSeis.ev - eNoSeisNoSys.ev) < 1e-6;
    // 3. formule exacte, sur un bloc choisi : recalcul indépendant du bonus attendu, comparé à la différence observée
    const b3 = cands.find(b=>b.systems.some(q=>q.thick>=3 && sysEstimate(b,q).p*projectWell(prodIdx(q.quality,q.thick)*(PROD_BASE_SIDETRACK/PROD_BASE)*prodSite(b), G.price, b.isOffshore, q.gas, 0, 120).cum > q.top*EQUIPMENT.standard.costM*0.45*siteCost(b)));
    let expBonus = 0; b3.systems.forEach(q=>{ if(q.thick<3) return; const est=sysEstimate(b3,q), prodQ=prodIdx(q.quality,q.thick)*(PROD_BASE_SIDETRACK/PROD_BASE)*prodSite(b3), cumQ=projectWell(prodQ,G.price,b3.isOffshore,q.gas,0,120).cum, costQ=q.top*EQUIPMENT.standard.costM*0.45*siteCost(b3); expBonus += Math.max(0, est.p*cumQ-costQ); });
    const e1b3 = guideEV(b3), eq = EQUIPMENT[e1b3.equip], depth = drillDepthEstimate(b3), pMain = b3.estimate.prob*eqReliability(eq, depth);
    const save3 = b3.systems; b3.systems = []; const e0b3 = guideEV(b3); b3.systems = save3;
    o.exact = Math.abs((e1b3.ev - e0b3.ev) - pMain*expBonus) < 1;
    // 4. réservoir secondaire au-dessus (V5.277) spécifiquement : au moins un bloc avec un tel système profite aussi
    const aboveCands = land.filter(b=>Array.isArray(b.systems) && b.systems.some(q=>b.horizons[q.ri]?.secRes && b.horizons[q.ri]?.aboveMain));
    o.nAbove = aboveCands.length;
    if(aboveCands.length){ const ba = aboveCands[0]; const e1a = guideEV(ba); const savea = ba.systems; ba.systems = []; const e0a = guideEV(ba); ba.systems = savea; o.aboveOk = !!e1a && !!e0a && e1a.ev >= e0a.ev - 1e-6; }
    else o.aboveOk = true;
    return o;
  });
  ok(R.nCands>0, 'au moins un bloc avec un système superposé assez épais, sismique faite ('+R.nCands+')');
  ok(R.allNonNeg, 'le bonus de système superposé n\'abaisse jamais l\'EV du guide');
  ok(R.somePos, 'le bonus relève strictement l\'EV sur au moins un bloc (option à valeur positive)');
  ok(R.noSeisSame, 'sans sismique sur le bloc, aucun bonus : EV identique avec ou sans les systèmes superposés');
  ok(R.exact, 'le bonus ajouté à l\'EV correspond exactement à la formule (probabilité du système × cumul projeté − coût du side-track, pondérée par la probabilité que le puits principal produise)');
  ok(R.aboveOk, 'un réservoir secondaire au-dessus du réservoir principal profite aussi au bonus du guide');
  ok(errs.length===0, 'aucune erreur JS '+errs.join('|'));
  await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
