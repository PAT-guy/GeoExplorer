// V5.273 : l'équipe commente un puits très ou peu productif, comparé net (wellEconomics) à la médiane des autres puits actifs du joueur (même nature huile/gaz), jamais à un barème fixe. Marc pour un gros puits, Hélène pour un puits marginal ou déficitaire ; rien à dire pour un puits dans la norme, ni s'il n'y a pas assez de puits comparables.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br = await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg = await (await br.newContext({viewport:{width:1300,height:900}})).newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const R = await pg.evaluate(async()=>{ document.getElementById('geoSeed').value='2'; menuConfig.mode='expert'; menuConfig.basinType='paris'; menuConfig.seed='2'; menuConfig.gridSize=12; labOptLaunch(); await new Promise(r=>setTimeout(r,400)); setSpeed(0); G.budget=1e9;
    const mk = (b,prod,isGas)=>{ const w = {blockId:b.id, method:'vertical', production:prod, comps:[{q0:prod,t0:0}], wp:null, fp:null, rd:null, cum:0, monthsActive:0, status:'producing', isGas:!!isGas, offshore:false}; G.wells.push(w); b.well=w; return w; };
    const b1=blocks[10], b2=blocks[11], b3=blocks[12];
    mk(b1,1000); mk(b2,1100); mk(b3,900);   // trois puits « normaux » pour fixer la médiane
    const bBig=blocks[13]; mk(bBig,20000); const lineBig = productivityLine(bBig);
    const bLow=blocks[14]; mk(bLow,50); const lineLow = productivityLine(bLow);
    const bMid=blocks[15]; mk(bMid,1050); const lineMid = productivityLine(bMid);
    // un seul puits de référence : pas assez de données pour comparer
    const bAlone=blocks[16]; const solo = { ...bAlone }; G.wells.length=0; mk(b1,1000); const bOnly=blocks[17]; mk(bOnly,50000); const lineNoPeers = productivityLine(bOnly);
    // puits gaz comparé seulement aux autres puits gaz (unités différentes)
    G.wells.length=0; mk(b1,1000); mk(b2,1100); mk(b3,900);
    const bGas1=blocks[18]; mk(bGas1,5000,true); const bGas2=blocks[19]; mk(bGas2,5200,true); const bGas3=blocks[20]; mk(bGas3,60000,true); const lineGas = productivityLine(bGas3);
    return { lineBig, lineLow, lineMid, lineNoPeers, lineGas };
  });
  ok(R.lineBig && R.lineBig[0]==='rig' && /largement au-dessus/.test(R.lineBig[1]), 'puits très productif : avis de Marc (chef de forage)');
  ok(R.lineLow && R.lineLow[0]==='fin' && /coûte plus qu\'il ne rapporte|en dessous/.test(R.lineLow[1]), 'puits peu productif : avis d\'Hélène (finances)');
  ok(R.lineMid===null, 'puits dans la norme : aucun avis sur la productivité');
  ok(R.lineNoPeers===null, 'pas assez de puits comparables : aucun avis (pas de barème fixe)');
  ok(R.lineGas && R.lineGas[0]==='rig', 'puits gaz comparé aux autres puits gaz, pas aux puits huile');
  ok(errs.length===0,'aucune erreur JS '+errs.join('|'));
  await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
