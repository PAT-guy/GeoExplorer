// V5.225 : le modal d'accueil et l'onglet Mini-jeux listent les mêmes jeux, avec durée, format et niveau, sans emoji.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); }; const errs=[];
  for(const lang of ['fr','en']){
    const ctx=await br.newContext({viewport:{width:1280,height:800}}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
    await pg.addInitScript(l=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1'); if(l==='en') localStorage.setItem('geoexplorer_lang','en');}catch(e){}},lang);
    await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(400);
    const r = await pg.evaluate(()=>{ quickRefresh(); const idk=MG_ID_KEY;
      const A=[...document.querySelectorAll('#quickTrain button[data-quiz],#quickTrain button[data-open]')].map(b=>b.dataset.quiz||b.dataset.open).sort();
      const B=[...document.querySelectorAll('.mg-card:not(a)')].map(c=>c.dataset.quiz||idk[c.id]).sort();
      const em=/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
      const page='./chef-de-forage.html';   // simulation sur sa propre page : hors registre, mais présente dans les deux listes
      return { A, B, chef:[...document.querySelectorAll('#quickTrain button')].filter(b=>(b.getAttribute('onclick')||'').includes(page)).length===1 && document.querySelectorAll('a.mg-card[href="'+page+'"]').length===1, sans:[...document.querySelectorAll('#quickTrain button em.mg-m')].length, lv:document.querySelectorAll('.mg-card .mg-lvl').length,
        emo:[...document.querySelectorAll('#quickTrain button,.mg-card .mode-name')].filter(e=>em.test(e.textContent)).length, ex:document.querySelector('#quickTrain button[data-open="wsg"] em.mg-m')?.textContent };});
    ok(JSON.stringify(r.A)===JSON.stringify(r.B), lang+' : mêmes jeux dans les deux listes ('+r.A.length+'/'+r.B.length+')');
    ok(r.chef, lang+' : Chef de forage dans les deux listes'); ok(r.A.length===21 && r.sans===22 && r.lv===21, lang+' : 21 jeux avec méta et niveau, plus la méta de Chef de forage ('+r.sans+'/'+r.lv+')'); ok(r.emo===0, lang+' : aucun emoji ('+r.emo+')'); console.log('  ',r.ex);
    for(const k of ['wsg','gs']){ await pg.evaluate(()=>{window.__closeMiniGames&&0;}); await pg.locator('#quickMiniBtn').click(); await pg.waitForTimeout(150);
      await pg.locator(`#quickTrain button[data-open="${k}"]`).click(); await pg.waitForTimeout(400);
      const vis = await pg.evaluate(k=>{ const el=document.getElementById(k==='wsg'?'wsgOpenBtn':'gsOpenBtn'); const mods=[...document.querySelectorAll('[id]')].filter(x=>/^(wsg|gs)/i.test(x.id)&&getComputedStyle(x).display!=='none'&&x.offsetHeight>200); return mods.length; },k);
      ok(vis>0, lang+' : '+k+' s\'ouvre depuis l\'accueil');
      await pg.reload(); await pg.waitForTimeout(400); }
    await ctx.close(); }
  ok(errs.length===0,'aucune erreur JS '+JSON.stringify(errs)); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
