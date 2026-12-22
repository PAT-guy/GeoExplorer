// V5.230 : « Étalonner son incertitude » : dix intervalles à 90 %, largeur maximale, bilan, score enregistré, Échap.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); }; const errs=[];
  for(const lang of ['fr','en']){
    const ctx=await br.newContext({viewport:{width:390,height:844}}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
    await pg.addInitScript(l=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1'); if(l==='en') localStorage.setItem('geoexplorer_lang','en');}catch(e){}},lang);
    await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
    ok(await pg.evaluate(()=>MINIGAMES.length===21 && document.querySelectorAll('#quickTrain .mg-grid button').length===22), lang+' : 21 jeux notés et Chef de forage dans la liste');
    await pg.locator('#quickMiniBtn').click(); await pg.waitForTimeout(150);
    await pg.locator('#quickTrain button[data-open="calib"]').click(); await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>document.getElementById('calGameModal').classList.contains('open')), lang+' : le jeu s\'ouvre depuis la liste');
    // saisie invalide
    await pg.fill('#calLo','10'); await pg.fill('#calHi','5'); await pg.click('#calGo'); 
    ok(await pg.evaluate(()=>/show ko/.test(document.getElementById('calFb').className) && !!document.getElementById('calLo') && !document.getElementById('calLo').disabled), lang+' : bornes inversées refusées, on reste sur la question');
    // 10 questions : 8 bien réglées, 1 hors intervalle, 1 trop large
    for(let q=0;q<10;q++){
      const plan = await pg.evaluate((q)=>{ const t = document.querySelector('#calQ .cal-ask').textContent; const it = window.__calItems.find(x=>x.fr===t||x.en===t); return { v:it.v, max:it.max, tol:it.tol||0 }; }, q);
      let lo, hi; if(q===8){ lo = plan.v*3+10; hi = lo+plan.max/10; } else if(q===9){ lo = plan.v-plan.max*2; hi = plan.v+plan.max*2; } else { lo = plan.v - plan.max/8; hi = plan.v + plan.max/8; }
      await pg.fill('#calLo', String(lo).replace('.',lang==='fr'?',':'.')); await pg.fill('#calHi', String(hi).replace('.',lang==='fr'?',':'.')); await pg.click('#calGo'); await pg.waitForTimeout(60);
      const cls = await pg.evaluate(()=>document.getElementById('calFb').className); 
      if(q<8) ok(/ok/.test(cls), lang+' q'+(q+1)+' : intervalle utile compté');
      if(q===8) ok(/ko/.test(cls), lang+' q9 : hors intervalle');
      if(q===9) ok(/ko/.test(cls) && /(trop large|too wide)/.test(await pg.evaluate(()=>document.getElementById('calFb').textContent)), lang+' q10 : dedans mais trop large, non compté');
      await pg.click('#calGo'); await pg.waitForTimeout(60); }
    const end = await pg.evaluate(()=>({ txt:document.getElementById('calQ').textContent, best:mgBest('calib'), rows:document.querySelectorAll('.cal-tbl tbody tr').length, back:!!document.querySelector('#calQ .mg-back') }));
    ok(end.best && end.best.s===8 && end.best.n===10, lang+' : score 8/10 enregistré ('+JSON.stringify(end.best)+')');
    ok(end.rows===10 && end.back && /(Capen|Bien réglé|Presque|Well tuned|Close)/.test(end.txt), lang+' : bilan avec tableau et bouton retour');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>!mgOpenModal() && getComputedStyle(document.getElementById('miniGamesModal')).display!=='none'), lang+' : Échap ferme le jeu et rouvre la liste');
    if(lang==='en'){ const fr = await pg.evaluate(()=>[...document.querySelectorAll('#calGameModal *')].filter(e=>e.children.length===0 && /\b(Estimation|Valider|intervalle|Bilan)\b/.test(e.textContent)).length); ok(fr===0, 'anglais : aucun libellé français résiduel ('+fr+')'); }
    await ctx.close(); }
  // les valeurs de référence : cohérence interne
  const pg2 = await (await br.newContext()).newPage(); await pg2.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg2.waitForTimeout(300);
  ok(await pg2.evaluate(()=>window.__calItems.length>=12 && window.__calItems.every(x=>x.v>0 && x.max>0 && x.fr && x.en && x.u)), 'banque : au moins 12 valeurs, toutes complètes');
  ok(errs.length===0,'aucune erreur JS '+JSON.stringify(errs)); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
