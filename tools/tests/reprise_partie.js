// V5.243 : la partie est-elle réellement reprise après un rechargement de la page (sauvegarde automatique) ?
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br = await chromium.launch(); const ctx = await br.newContext({ viewport:{ width:390, height:844 } }); const pg = await ctx.newPage(); const errs = []; let ok = true; const chk=(c,m)=>{ console.log((c?'ok  ':'ECHEC ')+m); if(!c) ok=false; };
  pg.on('pageerror', e=>errs.push(e.message)); const url = 'file://'+path.resolve(__dirname,'../../index.html');
  await pg.addInitScript(()=>{ if(!sessionStorage.getItem('__init')){ try{ localStorage.setItem('geoexplorer_tutorialSeen','1'); localStorage.setItem('geoexplorer_played','1'); }catch(e){} sessionStorage.setItem('__init','1'); } });
  await pg.goto(url); await pg.waitForTimeout(500);
  const A = await pg.evaluate(async()=>{ const wait=ms=>new Promise(r=>setTimeout(r,ms)); document.getElementById('geoSeed').value='12'; menuConfig.daily=null; menuConfig.mode='junior'; labOptLaunch(); await wait(900); LABOPT.pick=false; LABOPT.rigprog=false; setSpeed(0); G.budget=3e7;
    for(const b of blocks.slice(0,40)){ if(G.wells.length>=2) break; b.studyLevel=3; drillBlock(b.id,'vertical','standard',null,null); for(let i=0;i<40&&G.drilling.length;i++){ if(G.guideWaiting) G.guideWaiting=false; monthTick(); } }
    for(let i=0;i<6;i++) monthTick(); await wait(22000);
    return { month:G.month, wells:G.wells.length, budget:Math.round(G.budget), keys:Object.keys(localStorage).filter(k=>/autosave/i.test(k)) }; });
  console.log('avant rechargement :', JSON.stringify(A)); chk(A.keys.length>0,'une sauvegarde existe dans localStorage');
  await pg.reload(); await pg.waitForTimeout(800);
  const btn = await pg.evaluate(()=>{ const b=document.getElementById('continueBtn')||[...document.querySelectorAll('button')].find(x=>/Reprendre|Resume|Continue/i.test(x.textContent)); return b ? { id:b.id, vis:b.offsetParent!==null, txt:b.textContent.trim().slice(0,80) } : null; });
  console.log('bouton de reprise :', JSON.stringify(btn)); chk(!!btn && btn.vis,'un bouton « Reprendre » est visible après rechargement');
  if(btn){ await pg.evaluate(id=>{ (document.getElementById(id)||[...document.querySelectorAll('button')].find(x=>/Reprendre|Resume|Continue/i.test(x.textContent))).click(); }, btn.id); await pg.waitForTimeout(1200);
    const B = await pg.evaluate(()=>({ month:G.month, wells:G.wells.length, budget:Math.round(G.budget) })); console.log('après reprise :', JSON.stringify(B));
    chk(B.month===A.month,'même mois'); chk(B.wells===A.wells,'mêmes puits'); chk(Math.abs(B.budget-A.budget)<2,'même budget'); }
  chk(errs.length===0,'aucune erreur JS '+errs.slice(0,2).join('|')); console.log(ok?'TOUT OK':'ECHEC'); await br.close(); process.exit(ok?0:1); })();
