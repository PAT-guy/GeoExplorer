// V5.243 : usage rapide et brouillon : clics aléatoires sur les boutons visibles, Escape, vitesses x4, fenêtres ouvertes pendant un forage. Cherche erreurs JS et blocages.
const { chromium } = require('playwright'); const path = require('path');
const MODES = (process.argv[2]||'junior,expert,decouverte').split(','); const N = +(process.argv[3]||250);
(async()=>{ const br = await chromium.launch(); let bad = 0;
 for(const mode of MODES){ const pg = await (await br.newContext({ viewport:{ width:390, height:844 }, hasTouch:true })).newPage(); const errs = [];
  pg.on('pageerror', e=>errs.push(e.message)); await pg.addInitScript(()=>{ try{ localStorage.setItem('geoexplorer_tutorialSeen','1'); localStorage.setItem('geoexplorer_played','1'); }catch(e){} });
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(400);
  await pg.evaluate(async m=>{ const wait=ms=>new Promise(r=>setTimeout(r,ms)); document.getElementById('geoSeed').value='7'; menuConfig.daily=null; menuConfig.mode=m; labOptLaunch(); await wait(900); G.budget=2e7; try{ G.guideWaiting=false; setSpeed(4); }catch(e){} }, mode);
  let seed = 12345; const rnd = ()=>(seed = (seed*1664525+1013904223)>>>0)/4294967296;
  for(let i=0;i<N;i++){ const r = rnd();
    try{
      if(r<0.12) await pg.keyboard.press('Escape');
      else if(r<0.2) await pg.evaluate(()=>{ try{ setSpeed([1,2,4][Math.floor(Math.random()*3)]); G.guideWaiting=false; }catch(e){} });
      else { const pts = await pg.evaluate(()=>{ const bs=[...document.querySelectorAll('button,[onclick],.q-mode,canvas')].filter(b=>{ const r=b.getBoundingClientRect(); const cs=getComputedStyle(b); return r.width>4&&r.height>4&&r.bottom>0&&r.top<innerHeight&&cs.visibility!=='hidden'&&cs.pointerEvents!=='none'; }); return bs.map(b=>{ const r=b.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]; }); });
        if(pts.length){ const p = pts[Math.floor(rnd()*pts.length)]; await pg.mouse.click(p[0],p[1],{ clickCount: rnd()<0.2?2:1 }); } }
    }catch(e){} if(i%3===0) await pg.evaluate(()=>{ try{ G.guideWaiting=false; monthTick(); }catch(e){ throw e; } }).catch(e=>errs.push('monthTick: '+e.message)); if(i%60===0) await pg.waitForTimeout(150); }
  await pg.evaluate(()=>{ try{ setSpeed(0); }catch(e){} }); await pg.waitForTimeout(300);
  const st = await pg.evaluate(()=>({ month:G.month, vw:document.documentElement.scrollWidth, wells:G.wells.length, ok:typeof G.budget==='number'&&isFinite(G.budget), nan:JSON.stringify(G).includes('null,null')}));
  const uniq=[...new Set(errs)]; console.log(mode+' (vit '+(await pg.evaluate(()=>G.speed+"/"+G.paused))+') : mois '+st.month+', puits '+st.wells+', budget fini '+st.ok+', largeur '+st.vw+', erreurs JS '+errs.length); uniq.slice(0,5).forEach(e=>console.log('   '+e.slice(0,160))); if(errs.length||!st.ok||st.vw>392) bad++; await pg.context().close(); }
 console.log(bad?'ECHEC':'TOUT OK'); await br.close(); process.exit(bad?1:0); })();
