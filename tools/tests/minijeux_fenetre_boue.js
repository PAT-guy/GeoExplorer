// V5.233 : « Fenêtre de boue et tubage » : mêmes constantes que le programme de forage du jeu, bande d'incertitude, programme robuste toujours possible, score sur la vérité.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); }; const errs=[];
  for(const lang of ['fr','en']){
    const ctx=await br.newContext({viewport:{width:390,height:900}}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
    await pg.addInitScript(l=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1'); if(l==='en') localStorage.setItem('geoexplorer_lang','en');}catch(e){}},lang);
    await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
    ok(await pg.evaluate(()=>MINIGAMES.length===21 && document.querySelectorAll('#quickTrain .mg-grid button').length===22), lang+' : 21 jeux notés et Chef de forage dans la liste');
    await pg.locator('#quickMiniBtn').click(); await pg.waitForTimeout(150);
    await pg.locator('#quickTrain button[data-open="fenetre"]').click(); await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>document.getElementById('mwGameModal').classList.contains('open') && !!document.querySelector('#mwQ .mw-chart')), lang+' : le jeu s\'ouvre et trace le graphique');
    // 150 mondes : un programme robuste existe, il obtient au moins 85 sur la vérité, le programme naïf « courbe prévue + 0,03 sans marge ni tubage » est souvent puni
    const stat = await pg.evaluate(()=>{ let bad=[], naiveLow=0, nOver=0, shoes=[0,0,0];
      for(let s=1;s<=150;s++){ __mw.setSeed(s); document.getElementById('mwClose').click(); document.getElementById('mwOpenBtn').click(); const W=__mw.world(), P=__mw.prog();
        if(!W.best){ bad.push([s,'sans solution']); continue; }
        P.shoes = W.best.shoes.slice(); P.mud = W.best.mud.slice(); const r = __mw.evaluate(); shoes[W.best.shoes.length]++; if(r.score < 85) bad.push([s, r.score, W.over]);
        if(W.over){ nOver++; P.shoes = []; let m=0; for(let z=10; z<=W.TD; z+=10) m = Math.max(m, W.pred(z)); P.mud = [Math.round((m+0.03)*50)/50]; if(__mw.evaluate().score < 70) naiveLow++; } }
      __mw.setSeed(null); return { bad, naiveLow, nOver, shoes }; });
    ok(stat.bad.length===0, lang+' : 150 mondes, programme robuste ≥ 85 ('+JSON.stringify(stat.bad.slice(0,3))+') répartition sabots '+stat.shoes);
    ok(stat.nOver>40 && stat.naiveLow/stat.nOver>0.3, lang+' : le programme naïf est puni dans '+Math.round(100*stat.naiveLow/stat.nOver)+' % des puits surpressurisés');
    // parcours : trois puits
    await pg.evaluate(()=>{ __mw.setSeed(5); document.getElementById('mwClose').click(); document.getElementById('mwOpenBtn').click(); });
    for(let k=0;k<3;k++){
      if(k===1){ await pg.evaluate(()=>{ const b=document.querySelector('.mw-shoes button[data-k="1"]'); b.click(); }); await pg.waitForTimeout(60); ok(await pg.evaluate(()=>document.querySelectorAll('input[data-shoe]').length===1 && document.querySelectorAll('input[data-mud]').length===2), lang+' : un tubage = 1 curseur de sabot, 2 sections'); }
      await pg.evaluate(()=>{ const W=__mw.world(); const P=__mw.prog(); const bs=W.best; document.querySelector('.mw-shoes button[data-k="'+bs.shoes.length+'"]').click(); bs.shoes.forEach((z,i)=>{ const r=document.querySelector('input[data-shoe="'+i+'"]'); r.value=z; r.dispatchEvent(new Event('input',{bubbles:true})); }); bs.mud.forEach((w,i)=>{ const r=document.querySelector('input[data-mud="'+i+'"]'); r.value=w; r.dispatchEvent(new Event('input',{bubbles:true})); }); });
      await pg.click('#mwGo'); await pg.waitForTimeout(80);
      const sc = await pg.evaluate(()=>({ fb:document.getElementById('mwFb').textContent, dashed:document.querySelectorAll('.mw-chart polyline[stroke-dasharray]').length }));
      ok(/[0-9]+ \/ 100/.test(sc.fb) && sc.dashed===2, lang+' : puits '+(k+1)+' : score affiché et vrai profil en pointillés');
      await pg.click('#mwGo'); await pg.waitForTimeout(80); }
    const end = await pg.evaluate(()=>({ txt:document.getElementById('mwQ').textContent, best:mgBest('fenetre'), back:!!document.querySelector('#mwQ .mg-back') }));
    ok(end.best && end.best.n===100 && end.best.s>=80, lang+' : bilan, score enregistré ('+JSON.stringify(end.best)+')'); ok(end.back, lang+' : bouton retour au bilan');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(250);
    ok(await pg.evaluate(()=>!mgOpenModal() && getComputedStyle(document.getElementById('miniGamesModal')).display!=='none'), lang+' : Échap ferme et rouvre la liste');
    if(lang==='en'){ const fr = await pg.evaluate(()=>{ document.getElementById('mwOpenBtn').click(); return [...document.querySelectorAll('#mwGameModal *')].filter(e=>e.children.length===0 && /\b(Forer|Boue|boue|Sabot|sabot|pores|Tubages|prévue|Puits)\b/.test(e.textContent)).map(e=>e.textContent.slice(0,40)); }); ok(fr.length===0, 'anglais : aucun libellé français résiduel '+JSON.stringify(fr)); }
    await ctx.close(); }
  // les constantes viennent du moteur
  const pg2 = await (await br.newContext()).newPage(); await pg2.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg2.waitForTimeout(300);
  ok(await pg2.evaluate(()=>PROG_KF>0.53 && PROG_KF<0.54 && PROG_RAMP===250 && Math.abs(progSv(0)-2.05)<1e-9), 'constantes PROG_KF, PROG_RAMP et progSv issues du moteur');
  ok(errs.length===0,'aucune erreur JS '+JSON.stringify(errs)); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
