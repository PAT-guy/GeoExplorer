// Sondage stratigraphique (V5.282) : sans puits (b.strati seul, b.td jamais défini par labResolveStrati), la
// carotte doit pouvoir atteindre tout réservoir de la colonne jusqu'au socle (exclu), pas seulement ceux au-dessus
// de la TD par défaut d'un puits (wellTdDefault, qui s'arrête sous la roche-mère du réservoir principal). Un vrai
// puits garde, lui, son comportement habituel (TD réelle).
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1300,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const r = await pg.evaluate(async()=>{ const o={};
    // Trouver une carte avec un second réservoir (ex. deepResProb, pool reservoir#deep) sous la TD par défaut
    // d'un puits normal — le cas concret qui a révélé le bug (un sondage ne pouvait pas le carotter).
    let B=null, secIdx=-1;
    for(const sd of ['1','2','3','4','5','6','7','8','9','10']){
      generateGeology(12, 'paris', false, sd*131+7);
      const cand = blocks.find(b=>{ if(b.isOffshore) return false; const th=h=>h.thicknessLocal??h.thickness, td=wellTdDefault(b);
        return b.horizons.some(h=>h.role==='reservoir' && th(h)>=3 && h.top>=td); });
      if(cand){ B=cand; const th=h=>h.thicknessLocal??h.thickness, td=wellTdDefault(B); secIdx = B.horizons.findIndex(h=>h.role==='reservoir' && th(h)>=3 && h.top>=td); break; }
    }
    o.found = !!B; if(!B) return o;
    o.secIdx = secIdx;
    const H = B.horizons, th = h=>h.thicknessLocal ?? h.thickness;
    const lastNonBasement = H.findLast(h=>h.role!=='basement');
    o.secBelowDefaultTd = H[secIdx].top >= wellTdDefault(B);   // le point du test : ce réservoir doit être SOUS la TD par défaut d'un puits
    // 1. puits normal (B.well) : TD habituelle, le réservoir secondaire profond n'est PAS carottable
    B.well = {cost:1e6, method:'vertical'}; B.studyLevel = 1; B.td = wellTdDefault(B); B.strati = false;
    o.wellChoices = coreChoices(B);
    B.well = null; B.td = undefined;
    // 2. sondage seul (B.strati), aucune TD définie : tous les réservoirs jusqu'au socle (exclu) doivent être carottables
    B.strati = true; B.dryHole = false;
    const ch = coreChoices(B); o.stratiChoices = ch;
    o.secInChoices = ch.includes(secIdx);
    o.lastNonBasementInChoices = lastNonBasement && lastNonBasement.role==='reservoir' ? ch.includes(H.indexOf(lastNonBasement)) : true;
    o.basementExcluded = !ch.some(i=>H[i].role==='basement');
    return o; });
  ok(r.found, 'carte avec réservoir secondaire profond trouvée');
  if(r.found){
    ok(r.secBelowDefaultTd, 'le réservoir secondaire choisi est bien sous la TD par défaut d\'un puits (cas utile au test)');
    ok(!r.wellChoices.includes(r.secIdx), 'puits normal : le réservoir profond reste hors de portée (comportement inchangé)');
    ok(r.secInChoices, 'sondage seul : le réservoir secondaire profond est carottable');
    ok(r.basementExcluded, 'sondage seul : le socle n\'est jamais proposé à la carotte');
    ok(r.lastNonBasementInChoices, 'sondage seul : la dernière couche avant le socle est atteinte si c\'est un réservoir');
  }
  ok(errs.length===0,'aucune erreur JS '+errs.join('|'));
  await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
