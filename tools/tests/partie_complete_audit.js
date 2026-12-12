// V5.238 : audit d'une partie complète sur écran de téléphone (390×844). Joue une partie du début à l'écran de fin et signale :
// erreurs JS, débordement horizontal, fenêtres plus hautes que l'écran sans défilement possible, boutons de sortie hors de l'écran, cibles tactiles trop petites.
// Usage : node tools/tests/partie_complete_audit.js [mode] [seed]   (mode : decouverte, junior, expert ; défaut junior)
const { chromium } = require('playwright'); const path = require('path');
const MODE = process.argv[2] || 'junior', SEED = process.argv[3] || '11';
(async()=>{ const br = await chromium.launch(); const ctx = await br.newContext({ viewport:{ width:390, height:844 }, hasTouch:true, isMobile:true }); const pg = await ctx.newPage(); const errs = [], cons = [];
  pg.on('pageerror', e=>errs.push(e.message)); pg.on('console', m=>{ if(m.type()==='error') cons.push(m.text()); });
  await pg.addInitScript(()=>{ try{ localStorage.setItem('geoexplorer_tutorialSeen','1'); localStorage.setItem('geoexplorer_played','1'); }catch(e){} });
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const R = await pg.evaluate(async ([mode, seed])=>{
    const wait = ms=>new Promise(r=>setTimeout(r,ms)); const issues = new Map(); const add = (k,d)=>{ if(!issues.has(k)) issues.set(k, d); };
    const vh = innerHeight, vw = innerWidth;
    // inspecte tout ce qui est fixe et visible : défilement possible ? sortie atteignable ? débordement horizontal ?
    const audit = (where)=>{
      if(document.documentElement.scrollWidth > vw + 1) add('debordement-h@'+where, 'scrollWidth '+document.documentElement.scrollWidth+' > '+vw);
      document.querySelectorAll('body *').forEach(el=>{
        const cs = getComputedStyle(el); if(cs.display==='none' || cs.visibility==='hidden') return;
        if(cs.position==='fixed' && el.offsetParent===null && cs.position!=='fixed') return;
        const r = el.getBoundingClientRect(); if(!r.width || !r.height) return;
        if(cs.position==='fixed' && r.width > vw*0.6 && r.height > vh*0.3){ // fenêtre ou voile
          const box = el.firstElementChild && el.children.length===1 ? el.firstElementChild : el;
          [el, box].forEach(t=>{ const c = getComputedStyle(t), rr = t.getBoundingClientRect();
            if(t.scrollHeight > t.clientHeight + 4 && !/(auto|scroll)/.test(c.overflowY)) add('sans-defilement:'+(t.id||t.className||t.tagName)+'@'+where, 'contenu '+t.scrollHeight+' > '+t.clientHeight);
            if(rr.bottom > vh + 4 && !/(auto|scroll)/.test(c.overflowY) && !/(auto|scroll)/.test(getComputedStyle(el).overflowY)) add('hors-ecran:'+(t.id||t.className||t.tagName)+'@'+where, 'bas '+Math.round(rr.bottom)+' > '+vh); });
        }
      });
      document.querySelectorAll('button, [role=button], a[href], input, select').forEach(b=>{ const cs = getComputedStyle(b); if(cs.display==='none'||cs.visibility==='hidden') return; const r = b.getBoundingClientRect(); if(!r.width||!r.height||r.bottom<0||r.top>vh) return; if(b.closest('label') && (b.closest('label').getBoundingClientRect().height>=30)) return; if((r.height < 30 || r.width < 30) && !b.closest('svg,.map,#mapWrap,canvas')) add('cible-petite:'+(b.id||b.className||b.textContent.trim().slice(0,20)), Math.round(r.width)+'×'+Math.round(r.height)); });
    };
    menuConfig.mode = mode; menuConfig.seed = seed; menuConfig.daily = null; menuConfig.basinType = 'paris'; menuConfig.gridSize = mode==='decouverte' ? 8 : 12; menuConfig.offshore = false; menuConfig.financeMode = true;
    LABOPT = labNormOpt({ ...LAB_DEFAULT_OPT, ...(LAB_PRESETS && LAB_PRESETS[mode] || {}) }); LABOPT.pick = false; LABOPT.rigprog = false; document.getElementById('menu').classList.add('hidden'); startGame(); await wait(400); setSpeed(0); audit('depart');
    const m = MODES[G.mode], maxM = (m.maxYears||25)*12; let guard = 0, ended = false, drills = 0, reveals = 0; const log = [];
    const free = b=>!b.isOffshore && !b.well && !b.dryHole;
    while(!ended && G.month < maxM + 2 && guard++ < 4000){
      // études et forages comme un joueur raisonnable
      if(guard%3===1 && G.budget > 4e6){ try{ const c = blocks.filter(b=>free(b)).sort((u,w)=>(w.estimate?.structPos??-1)-(u.estimate?.structPos??-1))[0]; if(c && !G.drilling.some(d=>d.blockId===c.id)){ if((c.studyLevel||0)<1) c.studyLevel = 2; const n0 = G.drilling.length; drillBlock(c.id,'vertical','standard',null,null); if(G.drilling.length>n0) drills++; } }catch(e){ log.push('forage:'+e.message); } }
      if(G.guideWaiting) G.guideWaiting = false; monthTick(); await wait(5);
      // une fenêtre de résultat de forage ouverte : on l'inspecte vraiment avant de la fermer
      const dm = document.getElementById('drillRevealModal');
      if(dm && dm.classList.contains('open')){ reveals++; if(reveals<=6){ await wait(120); [...document.querySelectorAll('#drillRevealSkipBtn,#drillRevealCloseBtn')].forEach(b=>{}); try{ [drillRevealCur, ...drillRevealQueue].forEach(it=>{ try{ drillRevealFlush(it); }catch(e){} }); }catch(e){} await wait(60); audit('reveal'+reveals); } document.getElementById('drillRevealCloseBtn')?.click(); drillRevealQueue.length = 0; drillRevealPlaying = false; drillRevealBatch = []; dm.classList.remove('open'); }
      document.querySelectorAll('.modal.open, [id$="Modal"].open').forEach(x=>{ if(x.id!=='drillRevealModal' && guard%50===0) audit('modal:'+x.id); });
      if(guard%40===0) audit('mois'+G.month);
      if(document.getElementById('endScreen').style.display==='flex') ended = true;
    }
    await wait(300); audit('fin'); const es = document.getElementById('endScreen'); const esr = es ? es.getBoundingClientRect() : null;
    return { ended, month:G.month, maxM, drills, reveals, budget:G.budget, wells:blocks.filter(b=>b.well).length, dry:blocks.filter(b=>b.dryHole||b.dryHoleInfo).length, drilledBlocks:blocks.filter(b=>b.drilled||b.well||b.dryHoleInfo).length, log:log.slice(0,5), issues:[...issues.entries()].map(([k,v])=>k+' => '+v), endBox: esr ? [Math.round(esr.height), es.scrollHeight, getComputedStyle(es).overflowY] : null };
  }, [MODE, SEED]);
  console.log(JSON.stringify({ ...R, issues:undefined }));
  console.log('--- problèmes détectés ('+R.issues.length+') ---'); R.issues.forEach(i=>console.log(i));
  console.log('--- erreurs JS ('+errs.length+') ---'); errs.slice(0,8).forEach(e=>console.log(e)); console.log('--- erreurs console ('+cons.length+') ---'); cons.slice(0,5).forEach(e=>console.log(e));
  await br.close(); })();
