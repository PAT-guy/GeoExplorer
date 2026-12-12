// V5.234 : « Du temps à la profondeur » : conversions Z=V·T/2, couche par couche, pull-up, score enregistré.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); }; const errs=[];
  for(const lang of ['fr','en']){
    const ctx=await br.newContext({viewport:{width:390,height:844}}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
    await pg.addInitScript(l=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1'); if(l==='en') localStorage.setItem('geoexplorer_lang','en');}catch(e){}},lang);
    await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
    await pg.locator('#quickMiniBtn').click(); await pg.waitForTimeout(150);
    await pg.locator('#quickTrain button[data-open="tempsprof"]').click(); await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>document.getElementById('tpGameModal').classList.contains('open')), lang+' : le jeu s\'ouvre depuis la liste');
    // cohérence des 100 tirages : réponses attendues, pull-up réel (tA<tB), couche 2 plus rapide
    const gen = await pg.evaluate(()=>{ const bad=[]; for(let s=1;s<=100;s++){ __tp.setSeed(s); const Q=__tp.make();
        if(Math.abs(Q[0].ans-Q[0].V*Q[0].T/2000)>1e-6) bad.push([s,'q1']);
        const t1=2000*Q[1].h/Q[1].va; if(Math.abs(Q[1].ans-(Q[1].h+Q[1].vb*(Q[1].T-t1)/2000))>8||Q[1].T<=t1) bad.push([s,'q2']);
        if(!(Q[2].tA<Q[2].tB)) bad.push([s,'pullup',Q[2].tA,Q[2].tB]);
        if(Q[2].ans!==(Q[2].rel===0?1:2)) bad.push([s,'ans3']);
        const t=2000*Q[3].b/Q[3].vf; if(Math.abs(Q[3].ans-(Q[3].b+Q[3].vs*(Q[3].tA-t)/2000))>8) bad.push([s,'q4']); }
      __tp.setSeed(null); return bad; });
    ok(gen.length===0, lang+' : 100 tirages cohérents '+JSON.stringify(gen.slice(0,3)));
    await pg.evaluate(()=>{ document.getElementById('tpClose').click(); __tp.setSeed(3); document.getElementById('tpOpenBtn').click(); });
    const ans = await pg.evaluate(()=>__tp.questions().map(q=>q.ans));
    // Q1 juste, Q2 faux (0), Q3 juste, Q4 à 5 % (0,5)
    await pg.fill('#tpVal', String(ans[0])); await pg.click('#tpGo');
    ok(await pg.evaluate(()=>/ok/.test(document.getElementById('tpFb').className)), lang+' : Q1 juste');
    await pg.click('#tpGo'); await pg.waitForTimeout(60);
    await pg.fill('#tpVal', '123'); await pg.click('#tpGo'); await pg.click('#tpGo'); await pg.waitForTimeout(60);
    await pg.click('.tp-ch button[data-k="'+ans[2]+'"]'); await pg.click('#tpGo');
    ok(await pg.evaluate(()=>/pull-up/.test(document.getElementById('tpFb').textContent)||/[Rr]eversed|inverser|reverse/.test(document.getElementById('tpFb').textContent)), lang+' : explication du pull-up');
    await pg.click('#tpGo'); await pg.waitForTimeout(60);
    await pg.fill('#tpVal', String(Math.round(ans[3]*1.05))); await pg.click('#tpGo'); await pg.click('#tpGo'); await pg.waitForTimeout(100);
    const end = await pg.evaluate(()=>({ best:mgBest('tempsprof'), back:!!document.querySelector('#tpQ .mg-back'), txt:document.getElementById('tpQ').textContent }));
    ok(end.best && end.best.n===100 && end.best.s===63, lang+' : (1+0+1+0,5)/4 = 63 enregistré '+JSON.stringify(end.best));
    ok(end.back, lang+' : bilan avec bouton retour');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>!mgOpenModal() && getComputedStyle(document.getElementById('miniGamesModal')).display!=='none'), lang+' : Échap ferme le jeu et rouvre la liste');
    if(lang==='en'){ const fr = await pg.evaluate(()=>{ document.getElementById('tpOpenBtn').click(); return [...document.querySelectorAll('#tpGameModal *')].filter(e=>e.children.length===0 && /\b(Valider|Question suivante|Temps double|Vitesse|Profondeur|sédiments|Fermer)\b/.test(e.textContent)).length; }); ok(fr===0, 'anglais : aucun libellé français résiduel ('+fr+')'); }
    await ctx.close(); }
  ok(errs.length===0,'aucune erreur JS '+JSON.stringify(errs)); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
