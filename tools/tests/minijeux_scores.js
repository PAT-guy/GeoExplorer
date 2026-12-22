// V5.227 : scores communs (mgScore, mgBest, mgDone) et liste construite depuis le registre.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); }; const errs=[];
  const ctx=await br.newContext({viewport:{width:1280,height:800}}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(400);
  const r = await pg.evaluate(()=>{ const o={}; try{ Object.keys(localStorage).filter(k=>k.startsWith('geoexplorer_quiz_best_')).forEach(k=>localStorage.removeItem(k)); }catch(e){}
    o.n = MINIGAMES.length; o.uniq = new Set(MINIGAMES.map(g=>g.k)).size;
    o.ids = MINIGAMES.filter(g=>g.btn).every(g=>document.getElementById(g.btn)); o.quizCards = MINIGAMES.filter(g=>!g.btn).every(g=>document.querySelector('.mg-card[data-quiz="'+g.k+'"]'));
    let a = mgScore('lithofacies', 5, 8); o.first = a.record && a.best.s===5;
    a = mgScore('lithofacies', 4, 8); o.worse = !a.record && a.best.s===5;
    a = mgScore('lithofacies', 7, 8); o.better = a.record && mgBest('lithofacies').s===7;
    a = mgScore('lithofacies', 0, 8); o.zeroIgnored = !a.record;
    a = mgScore('sei', 0, 8, {zero:true}); o.zeroAllowed = a.record && mgBest('sei').s===0;
    mgDone('cards'); o.done = !!mgBest('cards').done; mgScore('cards', 3, 8); o.doneReplaced = mgBest('cards').s===3 && !mgBest('cards').done;
    mgDone('wsg'); mgDone('wsg'); o.doneOnce = mgBest('wsg').done===true;
    quickRefresh(); o.prog = document.getElementById('mgProg').textContent; o.btns = document.querySelectorAll('#quickTrain .mg-grid button').length;
    o.states = {}; document.querySelectorAll('#quickTrain .mg-grid button').forEach(b=>{ o.states[b.dataset.quiz||b.dataset.open] = b.dataset.state; });
    o.doneTxt = document.querySelector('#quickTrain button[data-open="wsg"] i')?.textContent;
    return o; });
  ok(r.n===21 && r.uniq===21 && r.btns===22,'21 jeux uniques dans le registre, 22 boutons avec Chef de forage (page à part, sans score) ('+r.n+'/'+r.uniq+'/'+r.btns+')');
  ok(r.ids && r.quizCards,'chaque jeu a son bouton ou sa carte');
  ok(r.first && r.worse && r.better,'meilleur score conservé, amélioré'); ok(r.zeroIgnored && r.zeroAllowed,'zéro ignoré sauf option');
  ok(r.done && r.doneReplaced && r.doneOnce,'jeu sans note : terminé, remplacé par un vrai score');
  ok(r.states.wsg==='done' && r.doneTxt==='terminé','géologue de sonde marqué terminé ('+r.states.wsg+', '+r.doneTxt+')');
  ok(!/sans score/.test(r.prog) && /sur 21/.test(r.prog),'progression : '+r.prog.slice(0,70));
  ok(errs.length===0,'aucune erreur JS '+JSON.stringify(errs)); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
