// V5.235 : « Lire une anomalie gravimétrique » : signe/largeur → structure, demi-largeur → profondeur, score enregistré.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); }; const errs=[];
  for(const lang of ['fr','en']){
    const ctx=await br.newContext({viewport:{width:390,height:844}}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
    await pg.addInitScript(l=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1'); if(l==='en') localStorage.setItem('geoexplorer_lang','en');}catch(e){}},lang);
    await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
    await pg.locator('#quickMiniBtn').click(); await pg.waitForTimeout(150);
    await pg.locator('#quickTrain button[data-open="gravi"]').click(); await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>document.getElementById('grGameModal').classList.contains('open')), lang+' : le jeu s\'ouvre depuis la liste');
    const gen = await pg.evaluate(()=>{ const bad=[]; for(let s=1;s<=100;s++){ __gr.setSeed(s); const Q=__gr.make();
        const ks=Q.slice(0,4).map(q=>q.T.k); if(new Set(ks).size!==4) bad.push([s,'types']);
        Q.slice(0,4).forEach(q=>{ if(Math.sign(q.A)!==q.T.sign) bad.push([s,'signe']); if(q.T.wide!==(q.z>=6)) bad.push([s,'largeur',q.z]); });
        if(Math.abs(Q[4].ans-1.305*Q[4].x12)>0.01||Q[4].z<2) bad.push([s,'q5']); }
      __gr.setSeed(null); return bad; });
    ok(gen.length===0, lang+' : 100 tirages cohérents '+JSON.stringify(gen.slice(0,3)));
    await pg.evaluate(()=>{ document.getElementById('grClose').click(); __gr.setSeed(5); document.getElementById('grOpenBtn').click(); });
    const Q = await pg.evaluate(()=>__gr.questions().map(q=>q.kind==='choice'?q.T.k:q.z));
    // Q1 juste, Q2 juste, Q3 faux (autre type), Q4 juste, Q5 juste : 4/5 = 80
    for(let n=0;n<4;n++){ let k=Q[n]; if(n===2) k=(await pg.evaluate(()=>__gr.TYPES.map(t=>t.k))).find(x=>x!==Q[2]);
      await pg.click('.gr-ch button[data-k="'+k+'"]'); await pg.click('#grGo'); await pg.click('#grGo'); await pg.waitForTimeout(50); }
    await pg.fill('#grVal', String(Q[4])); await pg.click('#grGo'); await pg.click('#grGo'); await pg.waitForTimeout(100);
    const end = await pg.evaluate(()=>({ best:mgBest('gravi'), back:!!document.querySelector('#grQ .mg-back') }));
    ok(end.best && end.best.n===100 && end.best.s===80, lang+' : 4/5 = 80 enregistré '+JSON.stringify(end.best));
    ok(end.back, lang+' : bilan avec bouton retour');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>!mgOpenModal() && getComputedStyle(document.getElementById('miniGamesModal')).display!=='none'), lang+' : Échap ferme le jeu et rouvre la liste');
    if(lang==='en'){ const fr = await pg.evaluate(()=>{ document.getElementById('grOpenBtn').click(); return [...document.querySelectorAll('#grGameModal *')].filter(e=>e.children.length===0 && /\b(Valider|Question suivante|Dôme|Haut de socle|Bassin|Fermer|profil)\b/.test(e.textContent)).length; }); ok(fr===0, 'anglais : aucun libellé français résiduel ('+fr+')'); }
    await ctx.close(); }
  ok(errs.length===0,'aucune erreur JS '+JSON.stringify(errs)); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
