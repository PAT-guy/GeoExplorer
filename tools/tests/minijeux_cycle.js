// V5.228 : cycle de vie commun des mini-jeux : Échap ferme le jeu, la liste revient, confirmation pour les simulations, bouton « Autres mini-jeux » sur l'écran de fin.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); }; const errs=[];
  const ctx=await br.newContext({viewport:{width:1280,height:900}}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const listOpen = ()=>pg.evaluate(()=>getComputedStyle(document.getElementById('miniGamesModal')).display!=='none');
  const gameOpen = ()=>pg.evaluate(()=>!!mgOpenModal());
  // jeux directs : Échap ferme, la liste revient
  for(const k of ['lithofacies','logs','dg','sei','gs','cards']){
    await pg.locator('#quickMiniBtn').click(); await pg.waitForTimeout(150);
    await pg.locator(`#quickTrain button[data-quiz="${k}"], #quickTrain button[data-open="${k}"]`).first().click(); await pg.waitForTimeout(350);
    const opened = await gameOpen(); const listHidden = !(await listOpen());
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(350);
    ok(opened && listHidden && !(await gameOpen()) && (await listOpen()), k+' : ouvert depuis la liste, Échap le ferme et ramène à la liste');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
    ok(!(await listOpen()), k+' : un second Échap ferme la liste'); }
  // simulations : confirmation
  for(const k of ['rig','wsg']){
    await pg.locator('#quickMiniBtn').click(); await pg.waitForTimeout(150);
    await pg.locator(`#quickTrain button[data-open="${k}"]`).click(); await pg.waitForTimeout(400);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(250);
    const conf = await pg.evaluate(()=>document.getElementById('confirmModal').classList.contains('open')), still = await gameOpen();
    ok(conf && still, k+' : Échap demande confirmation et laisse le jeu ouvert');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(250);
    ok(!(await pg.evaluate(()=>document.getElementById('confirmModal').classList.contains('open'))) && (await gameOpen()), k+' : Échap sur la confirmation ne ferme que la confirmation');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(250); await pg.locator('#confirmYes').click(); await pg.waitForTimeout(400);
    ok(!(await gameOpen()) && (await listOpen()), k+' : confirmé, jeu fermé, liste de retour');
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(150); }
  // un jeu ouvert hors liste ne rouvre pas la liste
  await pg.evaluate(()=>{ window.__mgFromList = false; document.getElementById('logGameOpenBtn').click(); }); await pg.waitForTimeout(300);
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  ok(!(await gameOpen()) && !(await listOpen()), 'jeu lancé hors liste : fermé sans rouvrir la liste');
  // écran de fin : bouton retour
  await pg.locator('#quickMiniBtn').click(); await pg.waitForTimeout(150);
  await pg.locator('#quickTrain button[data-quiz="lithofacies"]').click(); await pg.waitForTimeout(400);
  const back = await pg.evaluate(()=>{ const h = mgResultHtml({score:5,max:8,verdict:'v',kicker:'k',best:'5/8'}); return /mg-back/.test(h); });
  ok(back,'écran de fin : bouton « Autres mini-jeux » présent depuis la liste');
  await pg.evaluate(()=>{ document.getElementById('qzQuestion')||0; const d=document.createElement('div'); d.innerHTML = mgResultHtml({score:1,max:2,verdict:'v',kicker:'k'}); document.getElementById('quizModal').appendChild(d); });
  await pg.locator('#quizModal .mg-back').click(); await pg.waitForTimeout(350);
  ok(!(await gameOpen()) && (await listOpen()),'bouton « Autres mini-jeux » : ferme le jeu, rouvre la liste');
  ok(errs.length===0,'aucune erreur JS '+JSON.stringify(errs)); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
