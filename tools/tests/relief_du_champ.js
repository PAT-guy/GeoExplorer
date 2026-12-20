// Relief du champ (V5.284) : vue isométrique du toit du réservoir sur tout le champ, gratuite, construite sur le krigeage
// déjà existant (gsSurface) et pâlie vers le gris là où la confiance manque. Vérifie : rien à montrer tant qu'aucune mesure
// n'existe, un modèle non vide après quelques forages avec une confiance haute près des puits et basse loin d'eux, le clic
// qui sélectionne un bloc sur le canevas, et le bouton qui rouvre la fiche du bloc exactement comme depuis la carte 2D.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1300,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1');localStorage.setItem('geoexplorer_lang','fr');}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  await pg.evaluate(()=>{ document.getElementById('geoSeed').value='41'; Object.assign(menuConfig,{mode:'expert',basinType:'north_sea',gridSize:15,seed:'41',offshore:true}); labOptLaunch(); });
  await pg.waitForTimeout(800);

  const r0 = await pg.evaluate(()=>{ setSpeed(0); G.budget=5e8; checkEndConditions=function(){};
    const M = window.__fieldView.buildModel(); return { modelBeforeDrilling: M }; });
  ok(r0.modelBeforeDrilling===null, 'aucune mesure au début : pas de modèle (rien à montrer plutôt qu\'une fausse carte)');

  const r1 = await pg.evaluate(()=>{
    LABOPT.rigprog = false;
    const best = blocks.filter(b=>!b.inSalt).sort((a,b)=>b.trueProbability-a.trueProbability);
    const picks = [...best.filter(b=>!b.isOffshore).slice(0,3), ...best.filter(b=>b.isOffshore).slice(0,2)];
    const eqk = Object.keys(EQUIPMENT).sort((a,c)=>EQUIPMENT[c].maxDepth-EQUIPMENT[a].maxDepth)[0];
    for(const b of picks){ b.studyLevel = Math.max(1, b.studyLevel||0); b.studies.push({type:'seismic2d',cost:0,month:0,result:{topReservoirEst:b.topOfReservoir,topErr:80,horizonTops:[]}}); drillBlock(b.id,'vertical',eqk); }
    for(let i=0;i<30;i++) monthTick();
    const w = G.wells.find(w=>w.status==='producing' && !blocks[w.blockId].isOffshore);
    if(w && rigCanBuild(blocks[w.blockId])) rigBuild(w.blockId);
    document.querySelectorAll('.open').forEach(e=>e.classList.remove('open'));
    return { wells: G.wells.length, pads: (G.pads||[]).length, drilledIds: picks.map(b=>b.id) };
  });
  ok(r1.wells>=4, `des puits ont été forés (${r1.wells})`);
  ok(r1.pads>=1, 'un RIG a été posé');

  await pg.click('#fieldViewBtn');
  await pg.waitForTimeout(400);
  const r2 = await pg.evaluate((drilledIds)=>{
    const modalOpen = document.getElementById('fieldModal').classList.contains('open');
    const M = window.__fieldView.FS.model;
    if(!M) return { modalOpen, model:null };
    const confDrilled = drilledIds.map(id=>{ const b=blocks[id]; const i=Math.round(b.x*(M.NX-1)/(M.N-1)), j=Math.round(b.y*(M.NX-1)/(M.N-1)); return M.C[j][i]; });
    const far = (M.N>6) ? M.C[1][1] : null;   // coin éloigné de tout : devrait être pâli (confiance basse)
    return { modalOpen, model:true, N:M.N, nCoarse:M.nCoarse, confDrilled, far, relief:M.relief };
  }, r1.drilledIds);
  ok(r2.modalOpen, 'le bouton ouvre le modal');
  ok(r2.model, 'un modèle existe après les forages');
  if(r2.model){
    ok(r2.confDrilled.every(c=>c>=0.9), `confiance haute sur les blocs forés (${JSON.stringify(r2.confDrilled.map(c=>+c.toFixed(2)))})`);
    ok(r2.far===null || r2.far<0.5, `confiance basse loin de toute mesure (${r2.far})`);
    ok(r2.nCoarse>0, `des blocs restent pâlis faute de mesure (${r2.nCoarse} sur ${r2.N*r2.N})`);
  }

  // clic sur le canevas : doit sélectionner un bloc et afficher le bouton d'ouverture de sa fiche
  const box = await pg.locator('#fieldCv').boundingBox();
  await pg.mouse.click(box.x+box.width/2, box.y+box.height/2);
  await pg.waitForTimeout(200);
  const r3 = await pg.evaluate(()=>({ sel: window.__fieldView.FS.sel, hasBtn: !!document.getElementById('fieldPickBlk') }));
  ok(r3.sel!=null, 'un clic sur le relief sélectionne un bloc');
  ok(r3.hasBtn, 'le bouton « ouvrir la fiche » apparaît après la sélection');

  if(r3.hasBtn){
    await pg.click('#fieldPickBlk'); await pg.waitForTimeout(200);
    const r4 = await pg.evaluate((sel)=>({ closed: !document.getElementById('fieldModal').classList.contains('open'), selectedBlock, matches: selectedBlock===sel }), r3.sel);
    ok(r4.closed, 'le bouton ferme le modal');
    ok(r4.matches, 'le bloc sélectionné dans le relief redevient le bloc sélectionné du jeu (même fiche que depuis la carte 2D)');
  }

  // glisser pour tourner la caméra sans planter
  await pg.click('#fieldViewBtn'); await pg.waitForTimeout(300);
  await pg.mouse.move(box.x+box.width/2, box.y+box.height/2);
  await pg.mouse.down();
  await pg.mouse.move(box.x+box.width/2+100, box.y+box.height/2+50, {steps:5});
  await pg.mouse.up();
  await pg.waitForTimeout(200);
  const az = await pg.evaluate(()=>window.__fieldView.FS.az);
  ok(az!==35, 'glisser sur le relief tourne la caméra');

  ok(errs.length===0, 'aucune erreur JS ' + errs.join('|'));
  await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
