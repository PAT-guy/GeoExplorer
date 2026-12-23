// Clavier dans la Zone 3D et le didacticiel (V5.300, calculatrice flottante comprise depuis la V5.301) : le focus entre dans la fenêtre, Tab et Maj+Tab n'en sortent pas, Échap ferme, le focus revient au bouton d'origine, et 8 ou 9 ne fore pas derrière une fenêtre.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); }; const errs=[];
  const url='file://'+path.resolve(__dirname,'../../index.html');
  const page=async(seen)=>{ const pg=await (await br.newContext({viewport:{width:1300,height:850}})).newPage(); pg.on('pageerror',e=>errs.push(e.message)); if(seen) await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}}); await pg.goto(url); await pg.waitForTimeout(500); return pg; };
  const shown=(pg,id)=>pg.evaluate(id=>document.getElementById(id).getClientRects().length>0,id), inside=(pg,id)=>pg.evaluate(id=>document.getElementById(id).contains(document.activeElement),id);
  const loop=async(pg,id,name)=>{ for(const k of ['Tab','Shift+Tab']){ let out=0; const seen=new Set(); for(let i=0;i<40;i++){ await pg.keyboard.press(k); if(!(await inside(pg,id)) && !(await pg.evaluate(()=>!!document.activeElement.closest('#calcFab, #calcPanel')))) out++;   /* la calculatrice flotte au-dessus des fenêtres et reste atteignable */
       seen.add(await pg.evaluate(()=>document.activeElement.id||document.activeElement.textContent.slice(0,20))); } ok(out===0 && seen.size>=2,`${name}, ${k} : 40 appuis sans sortir de la fenêtre (${seen.size} commandes atteintes)`); } };

  // Didacticiel ouvert tout seul à la première visite, puis par son bouton
  let pg=await page(false); ok(await shown(pg,'tutorialModal') && await inside(pg,'tutorialModal'),'première visite : le focus est dans le didacticiel');
  await loop(pg,'tutorialModal','didacticiel'); await pg.focus('#tutoNextBtn'); await pg.keyboard.press('Enter'); ok(/^2\//.test(await pg.textContent('#tutoSlideTitle')),'Entrée sur « Suivant » passe à la page 2');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(100); ok(!(await shown(pg,'tutorialModal')) && await pg.evaluate(()=>localStorage.getItem('geoexplorer_tutorialSeen')==='1'),'Échap ferme le didacticiel, qui ne reviendra pas tout seul');
  await pg.evaluate(()=>{ const b=document.createElement('button'); b.id='essai'; b.textContent='x'; b.style.cssText='position:fixed;top:0;left:0;z-index:9'; b.onclick=()=>window.__tutoOpen(true); document.body.appendChild(b); b.focus(); }); await pg.keyboard.press('Enter'); await pg.waitForTimeout(100);
  ok(await inside(pg,'tutorialModal'),'ouvert par un bouton : le focus entre'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(100); ok(await pg.evaluate(()=>document.activeElement.id==='essai'),'à la fermeture, le focus revient au bouton d\'origine'); await pg.close();

  // Zone 3D : devis, puis modèle et ses onglets
  pg=await page(true); await pg.evaluate(()=>{ Object.assign(menuConfig,{mode:'expert',gridSize:24,seed:'5',basinType:'permian'}); labOptLaunch(); }); await pg.waitForTimeout(1200);
  await pg.evaluate(()=>{ setSpeed(0); G.budget=1e9; performStudy(null,'gravity'); const N=24, a=blocks[2*N+2].id, b=blocks[5*N+5].id; z3dClick(a); z3dClick(b); }); await pg.waitForTimeout(200);
  ok(await shown(pg,'z3dModal') && await inside(pg,'z3dModal'),'Zone 3D, devis : le focus est dans la fenêtre'); const b0=await pg.evaluate(()=>G.budget);
  await loop(pg,'z3dModal','Zone 3D, devis'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(100); ok(!(await shown(pg,'z3dModal')) && await pg.evaluate(b=>G.budget===b && !document.querySelector('.zone-sel'),b0),'Échap annule le devis sans rien payer');
  await pg.evaluate(()=>{ const N=24; z3dClick(blocks[2*N+2].id); z3dClick(blocks[5*N+5].id); }); await pg.focus('#z3dGo'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(500); ok(await shown(pg,'z3dView'),'Entrée lance l\'acquisition et ouvre le modèle');
  await pg.keyboard.press('Tab'); ok(await inside(pg,'z3dModal'),'le bouton utilisé a disparu : Tab revient dans la fenêtre'); await loop(pg,'z3dModal','modèle, carte');
  await pg.click('#z3dTabVol'); await pg.waitForTimeout(300); await loop(pg,'z3dModal','modèle, volume'); await pg.focus('#z3dCv'); await pg.keyboard.press('ArrowRight'); ok(await pg.evaluate(()=>!!document.getElementById('z3dPickBlk')),'les flèches choisissent toujours un bloc dans la vue 3D');
  // une confirmation ouverte par-dessus garde Échap
  await pg.evaluate(()=>askConfirm('Essai','','Oui',()=>{})); await pg.keyboard.press('Escape'); await pg.waitForTimeout(100); ok(await shown(pg,'z3dModal') && !(await shown(pg,'confirmModal')),'Échap ferme d\'abord la confirmation ouverte par-dessus');
  // 8 et 9 ne forent pas derrière une fenêtre, mais forent encore sans fenêtre
  await pg.evaluate(()=>{ window.__n=0; launchDrill=()=>{ window.__n++; }; const b=blocks.find(b=>!b.well&&!b.inSalt&&!b.isOffshore); selectedBlock=b.id; renderStudiesPanel(b); if(!document.getElementById('drillBtn')){ const x=document.createElement('button'); x.id='drillBtn'; document.body.appendChild(x); } document.getElementById('z3dCv').focus(); });
  await pg.keyboard.press('9'); ok(await pg.evaluate(()=>window.__n===0),'fenêtre ouverte : la touche 9 ne lance pas de forage'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(100); ok(!(await shown(pg,'z3dModal')),'Échap ferme le modèle');
  await pg.evaluate(()=>document.activeElement.blur()); await pg.keyboard.press('9'); ok(await pg.evaluate(()=>window.__n===1),'fenêtre fermée : la touche 9 lance toujours un forage');
  await br.close(); ok(errs.length===0,'aucune erreur JS '+errs.join('|')); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
