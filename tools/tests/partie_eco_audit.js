// V5.242 : audit de l'économie d'un champ : puits productif, puits de développement, RIG, satellites horizontaux, carotte, lame mince.
// Joue sur un écran de téléphone, rend chaque panneau après chaque action et relève erreurs JS, refus inattendus et messages du journal.
// Usage : node tools/tests/partie_eco_audit.js [mode] [graine]
const { chromium } = require('playwright'); const path = require('path');
const MODE = process.argv[2] || 'junior', SEED = process.argv[3] || '12';
(async()=>{ const br = await chromium.launch(); const pg = await (await br.newContext({ viewport:{ width:390, height:844 }, hasTouch:true, isMobile:true })).newPage(); const errs = [];
  pg.on('pageerror', e=>errs.push(e.message));
  await pg.addInitScript(()=>{ try{ localStorage.setItem('geoexplorer_tutorialSeen','1'); localStorage.setItem('geoexplorer_played','1'); }catch(e){} });
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const R = await pg.evaluate(async ([mode, seed])=>{
    const wait = ms=>new Promise(r=>setTimeout(r,ms)), notes = [], note = m=>notes.push(m);
    document.getElementById('geoSeed').value = seed; menuConfig.daily = null; menuConfig.mode = mode; labOptLaunch(); await wait(900); G.budget = 3e7; LABOPT.pick = false; LABOPT.rigprog = false; setSpeed(0);
    const flush = ()=>{ try{ [drillRevealCur, ...drillRevealQueue].forEach(it=>{ try{ drillRevealFlush(it); }catch(e){} }); }catch(e){} drillRevealQueue.length = 0; drillRevealPlaying = false; document.getElementById('drillRevealModal').classList.remove('open'); };
    const advance = n=>{ for(let i=0;i<n && G.drilling.length;i++){ if(G.guideWaiting) G.guideWaiting = false; monthTick(); } flush(); };
    const panels = tag=>{ try{ const b = blocks[selectedBlock]; renderGeoPanel(b); renderStudiesPanel(b); updateHud(); rerenderAllBlocks(); }catch(e){ note('PANNEAU '+tag+' : '+e.message); } };
    let prod = null; for(const b of blocks.filter(x=>!x.isOffshore && !x.inSalt)){ if(b.well||b.dryHole) continue; b.studyLevel = 3; drillBlock(b.id,'vertical','standard',null,null); advance(40); if(b.well){ prod = b; break; } }
    if(!prod) return { notes:['aucun puits productif trouvé'] }; selectedBlock = prod.id; panels('productif'); const q0 = Math.round(prod.well.production);
    const tx = ()=>document.body.innerText;
    // carotte et lame mince
    const coreBefore = /Analyse de carotte|Core analysis/.test(tx()); performStudy(prod.id,'core'); panels('carotte'); const lm = !!document.querySelector('[onclick*="lmOpenSoon"]'); if(!lm) note('pas de bouton de lame mince après la carotte');
    // puits de développement ×4 (le quatrième doit être refusé)
    const dev = []; for(let i=0;i<4;i++){ const b0 = G.budget; try{ launchDevWell(prod.id,'standard'); }catch(e){ note('launchDevWell : '+e.message); } const started = G.drilling.length>0; advance(30); dev.push({ i, started, q:Math.round(prod.well.production), devN:prod.well.devN||0, failed:prod.well.devFailed||0 }); panels('dev'+i); }
    if(dev[3].started) note('un 4e puits de développement a été accepté (max 3)');
    // RIG
    const canBuild = rigCanBuild(prod); if(!canBuild) note('rigCanBuild faux sur un puits productif'); const bud0 = G.budget; rigBuild(prod.id); const rig = rigOf(prod); if(!rig) note('RIG non créé'); panels('rig');
    const cardTxt = [...document.querySelectorAll('#geoContent .study-card')].map(c=>c.textContent).join(' | ').slice(0,200);
    for(let i=0;i<8;i++){ G.drilling.push({ blockId:prod.id, endMonth:G.month+1, method:'vertical', equip:'standard', cost:0, depth:0, devwell:true, noop:true }); G.drilling.length = 0; G.month++; try{ monthTick(); }catch(e){ note('monthTick : '+e.message); } }
    // satellites horizontaux
    const near = blocks.filter(o=>o!==prod && !o.well && !o.dryHole && !o.isOffshore && !o.inSalt && rigDist(o, prod) <= rigReach()).slice(0,4); const sat = [];
    for(const o of near){ o.studyLevel = 3; const n0 = G.drilling.length; try{ drillBlock(o.id,'horizontal','standard',null,null); }catch(e){ note('satellite : '+e.message); } const st = G.drilling.length>n0; advance(40); sat.push({ id:o.id, started:st, outcome:o.well?'productif':o.dryHole?'sec':'?' }); }
    selectedBlock = prod.id; panels('satellites'); const cardAfter = [...document.querySelectorAll('#geoContent .study-card')].map(c=>c.textContent).filter(t=>/RIG/.test(t)).join(' | ').slice(0,220);
    // finance et journal
    let fin = null; try{ document.querySelector('.rtab[data-tab="finance"]')?.click(); await wait(100); fin = document.body.innerText.length; }catch(e){ note('onglet Finance : '+e.message); }
    try{ document.querySelector('.rtab[data-tab="log"]')?.click(); await wait(100); }catch(e){ note('onglet Journal : '+e.message); }
    // mois suivants : production, coûts, pannes
    const m0 = G.month, b0 = G.budget; for(let i=0;i<36;i++){ try{ if(G.guideWaiting) G.guideWaiting = false; monthTick(); flush(); }catch(e){ note('monthTick 36 mois : '+e.message); break; } }
    const logBad = (G.log||[]).filter(l=>/NaN|undefined|Infinity|\[object/.test(JSON.stringify(l))).length; if(logBad) note('journal : '+logBad+' lignes avec NaN/undefined');
    const hud = document.getElementById('hudBudget')?.textContent;
    return { mode, q0, coreBefore, lm, dev, rig:!!rig, cardTxt, sat, cardAfter, budgetDelta36:Math.round((G.budget-b0)/1e3)+' k$', hud, notes };
  }, [MODE, SEED]);
  console.log(JSON.stringify(R, null, 1)); console.log('erreurs JS :', errs.length, errs.slice(0,5)); await br.close(); })();
