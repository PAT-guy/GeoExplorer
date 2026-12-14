// La barre en haut de la feuille de pause se glisse vers le bas pour reprendre la partie (V5.269) ; un petit glissement la laisse ouverte ; toucher le fond sombre reprend aussi.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:390,height:780}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  await pg.evaluate(async()=>{ menuConfig.mode='junior'; menuConfig.gridSize=8; labOptLaunch(); await new Promise(r=>setTimeout(r,500)); });
  const isOpen = () => pg.evaluate(()=>document.getElementById('pauseMenu').classList.contains('open'));
  const openIt = async()=>{ await pg.evaluate(()=>{ document.getElementById('btnMenu').click(); }); await pg.waitForTimeout(300); };
  await openIt(); ok(await isOpen(),'le menu de pause s\'ouvre');
  const top = async()=>{ const r = await pg.evaluate(()=>{ const c = document.querySelector('#pauseMenu .menu-card').getBoundingClientRect(); return { x:c.x+c.width/2, y:c.y+10 }; }); return r; };
  let t = await top(); await pg.mouse.move(t.x,t.y); await pg.mouse.down(); await pg.mouse.move(t.x,t.y+30,{steps:4}); await pg.mouse.up(); await pg.waitForTimeout(300);
  ok(await isOpen(),'un petit glissement laisse la feuille ouverte');
  t = await top(); await pg.mouse.move(t.x,t.y); await pg.mouse.down(); await pg.mouse.move(t.x,t.y+160,{steps:8}); await pg.mouse.up(); await pg.waitForTimeout(300);
  ok(!(await isOpen()),'glisser la barre vers le bas reprend la partie');
  await openIt(); await pg.mouse.click(195, 20); await pg.waitForTimeout(300);
  ok(!(await isOpen()),'toucher le fond sombre reprend la partie');
  ok(errs.length===0,'aucune erreur JS '+errs.join('|'));
  await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
