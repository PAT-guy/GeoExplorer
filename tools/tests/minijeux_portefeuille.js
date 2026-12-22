// V5.232 : « Choisir son portefeuille » : budget, valeur espérée, meilleur sous-ensemble, tirage, bilan, score enregistré.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); }; const errs=[];
  for(const lang of ['fr','en']){
    const ctx=await br.newContext({viewport:{width:390,height:844}}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
    await pg.addInitScript(l=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1'); if(l==='en') localStorage.setItem('geoexplorer_lang','en');}catch(e){}},lang);
    await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
    ok(await pg.evaluate(()=>MINIGAMES.length===21 && document.querySelectorAll('#quickTrain .mg-grid button').length===22), lang+' : 21 jeux notés et Chef de forage dans la liste');
    await pg.locator('#quickMiniBtn').click(); await pg.waitForTimeout(150);
    await pg.locator('#quickTrain button[data-open="portefeuille"]').click(); await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>document.getElementById('pfGameModal').classList.contains('open')), lang+' : le jeu s\'ouvre depuis la liste');
    // propriétés des manches générées (100 tirages)
    const gen = await pg.evaluate(()=>{ const bad=[]; for(let s=1;s<=100;s++){ document.getElementById('pfClose').click(); __pf.setSeed(s); document.getElementById('pfOpenBtn').click(); const R=__pf.state();
        const pos=R.items.filter(x=>__pf.emv(x)>0).length, neg=R.items.filter(x=>__pf.emv(x)<0).length, cs=R.items.reduce((t,x)=>t+x.c,0);
        if(R.items.length!==5||R.best<=0||pos<2||neg<1||R.B>=cs||R.B<Math.max(...R.items.map(x=>x.c))) bad.push([s,pos,neg,R.B,cs,R.best]); }
      __pf.setSeed(null); return bad; });
    ok(gen.length===0, lang+' : 100 manches valides (≥2 gains positifs, ≥1 perdant, budget serré, optimum >0) '+JSON.stringify(gen.slice(0,2)));
    await pg.evaluate(()=>{ document.getElementById('pfClose').click(); __pf.setSeed(7); document.getElementById('pfOpenBtn').click(); });
    // manche 1 : budget dépassé refusé
    await pg.evaluate(()=>{ const R=__pf.state(); document.querySelectorAll('.pf-card').forEach(b=>b.click()); });
    await pg.click('#pfGo'); ok(await pg.evaluate(()=>/show ko/.test(document.getElementById('pfFb').className) && document.querySelectorAll('.pf-card:not([disabled])').length===5), lang+' : tout cocher dépasse le budget, validation refusée');
    // manche 1 : portefeuille optimal = 100 %
    await pg.evaluate(()=>{ const R=__pf.state(); document.querySelectorAll('.pf-card[aria-pressed=true]').forEach(b=>b.click()); R.bestSet.forEach(id=>document.querySelector('.pf-card[data-id="'+id+'"]').click()); });
    await pg.click('#pfGo'); const t1 = await pg.evaluate(()=>({ fb:document.getElementById('pfFb').textContent, rows:document.querySelectorAll('.pf-tbl tbody tr').length }));
    ok(/100 %/.test(t1.fb) && t1.rows===5, lang+' : portefeuille optimal = 100 % et tableau de 5 lignes');
    // manche 2 : rien coché = 0 %
    await pg.click('#pfGo'); await pg.waitForTimeout(80); await pg.click('#pfGo'); 
    ok(await pg.evaluate(()=>/\b0 %/.test(document.getElementById('pfFb').textContent) && /(Aucun forage|No drilling)/.test(document.getElementById('pfFb').textContent)), lang+' : aucun forage = 0 % et pas de tirage');
    // manche 3 : choix « le plus de chance » (naïf), score < 100
    await pg.click('#pfGo'); await pg.waitForTimeout(80);
    await pg.evaluate(()=>{ const R=__pf.state(); const byP=R.items.slice().sort((a,b)=>b.p-a.p); let c=0; byP.forEach(x=>{ if(c+x.c<=R.B){ c+=x.c; document.querySelector('.pf-card[data-id="'+x.id+'"]').click(); } }); });
    await pg.click('#pfGo'); await pg.waitForTimeout(80); await pg.click('#pfGo'); await pg.waitForTimeout(100);
    const end = await pg.evaluate(()=>({ txt:document.getElementById('pfQ').textContent, best:mgBest('portefeuille'), back:!!document.querySelector('#pfQ .mg-back') }));
    ok(end.best && end.best.n===100 && end.best.s>=30 && end.best.s<=40, lang+' : moyenne ≈ (100+0+x)/3 enregistrée ('+JSON.stringify(end.best)+')');
    ok(end.back && /(Bilan du portefeuille|Portfolio summary)/.test(end.txt), lang+' : bilan avec bouton retour');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>!mgOpenModal() && getComputedStyle(document.getElementById('miniGamesModal')).display!=='none'), lang+' : Échap ferme le jeu et rouvre la liste');
    if(lang==='en'){ const fr = await pg.evaluate(()=>{ document.getElementById('pfOpenBtn').click(); return [...document.querySelectorAll('#pfGameModal *')].filter(e=>e.children.length===0 && /\b(Valider|Manche|Budget dépassé|Valeur si succès|Coût|Forer|FORER)\b/.test(e.textContent)).length; }); ok(fr===0, 'anglais : aucun libellé français résiduel ('+fr+')'); }
    await ctx.close(); }
  ok(errs.length===0,'aucune erreur JS '+JSON.stringify(errs)); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
