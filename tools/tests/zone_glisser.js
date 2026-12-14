// Choix de la zone 3D par glisser (V5.269) : appui sur un bloc, glisser jusqu'au coin opposé, relâcher ouvre le plan de la zone ; surbrillance en direct ; un simple clic garde le mode en deux temps ; sur écran tactile le glisser ne fait pas défiler la carte.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const br=await chromium.launch(); const errs=[];
  for(const [label, vp] of [['souris',{width:1300,height:900}],['téléphone 360 px',{width:360,height:740}]]){
    const pg=await br.newPage({viewport:vp, hasTouch: vp.width<500}); pg.on('pageerror',e=>errs.push(e.message));
    await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
    await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
    await pg.evaluate(async()=>{ menuConfig.mode='expert'; menuConfig.gridSize=10; menuConfig.basinType='paris'; document.getElementById('geoSeed').value='7'; labOptLaunch(); await new Promise(r=>setTimeout(r,500)); setSpeed(0); G.mode='sandbox'; setTool('zone'); });
    await pg.evaluate(()=>document.querySelector('.block[data-id="33"]').scrollIntoView({block:'center',inline:'center'}));
    const box = id => pg.evaluate(id=>{ const e = document.querySelector('.block[data-id="'+id+'"]'); const r = e.getBoundingClientRect(); return { x:r.x+r.width/2, y:r.y+r.height/2 }; }, id);
    const a = await box(2*10+2), c = await box(4*10+5);   // (2,2) à (5,4)
    const touchAct = await pg.evaluate(()=>getComputedStyle(document.getElementById('grid')).touchAction);
    ok(touchAct==='none','['+label+'] la carte ne défile pas pendant le glisser (touch-action : '+touchAct+')');
    await pg.mouse.move(a.x,a.y); await pg.mouse.down(); await pg.mouse.move((a.x+c.x)/2,(a.y+c.y)/2,{steps:6}); const mid = await pg.evaluate(()=>document.querySelectorAll('.block.zone-sel').length);
    await pg.mouse.move(c.x,c.y,{steps:6}); await pg.mouse.up(); await pg.waitForTimeout(200);
    const r = await pg.evaluate(()=>({ open: document.getElementById('z3dModal').classList.contains('open'), txt: document.getElementById('z3dPlan').textContent.slice(0,60), sel: document.querySelectorAll('.block.zone-sel').length }));
    ok(mid>=2,'['+label+'] surbrillance pendant le glisser ('+mid+' blocs)');
    ok(r.open && /4 × 3|4 × 3 blocs/.test(r.txt) && r.sel===12,'['+label+'] relâcher ouvre le plan de la zone 4 × 3 : '+r.txt+' ('+r.sel+' blocs)');
    await pg.evaluate(()=>{ document.getElementById('z3dCancel').click(); });
    await pg.mouse.move(a.x,a.y); await pg.mouse.down(); await pg.mouse.up(); await pg.waitForTimeout(100);
    const r2 = await pg.evaluate(()=>({ open: document.getElementById('z3dModal').classList.contains('open'), sel: document.querySelectorAll('.block.zone-sel').length }));
    ok(!r2.open && r2.sel===1,'['+label+'] un simple clic choisit seulement le premier coin');
    await pg.close();
  }
  ok(errs.length===0,'aucune erreur JS '+errs.join('|'));
  await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
