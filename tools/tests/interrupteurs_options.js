// Interrupteurs du panneau « Options de la partie » : l'entrée doit remplir son interrupteur (42 x 24) sur téléphone.
const { chromium, devices } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const ctx=await br.newContext({...devices['iPhone 13']}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const R=await pg.evaluate(()=>{
    labOptOpen('start');
    const switches=[...document.querySelectorAll('.lo-sw')].map(label=>{
      const input=label.querySelector('input').getBoundingClientRect();
      const track=label.getBoundingClientRect();
      return {input,track};
    });
    const rules=[...document.styleSheets].flatMap(sheet=>{
      try { return [...sheet.cssRules]; }
      catch(error){ if(error.name!=='SecurityError') throw error; return []; }
    });
    return {
      n:switches.length,
      bad:switches.filter(({input,track})=>Math.abs(input.width-track.width)>0.5 ||
        Math.abs(input.height-track.height)>0.5).length,
      wset:rules.some(rule=>rule.selectorText==='.lo-sw input' && /^(100%|42px)$/.test(rule.style.width)),
    };
  });
  ok(R.n>=8 && R.bad===0, R.n+' interrupteurs, tous de la taille de leur piste');
  ok(R.wset, 'la largeur de l\'entrée est posée explicitement (WebKit ne l\'étire pas avec inset:0)');
  ok(errs.length===0,'aucune erreur JS');
  await br.close(); console.log(ko? 'ECHECS: '+ko : 'TOUT OK'); process.exit(ko?1:0); })();
