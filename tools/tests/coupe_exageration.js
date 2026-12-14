// V5.259 : exagération verticale de la coupe choisie par le joueur (Auto, ×1, ×2, ×3, ×5).
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br = await chromium.launch(), pg = await (await br.newContext({ viewport:{ width:1400, height:900 } })).newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); let fails=0; const ok=(c,m)=>{ console.log((c?'ok ':'ECHEC ')+m); if(!c) fails++; };
  await pg.addInitScript(()=>{ try{ localStorage.setItem('geoexplorer_tutorialSeen','1'); localStorage.setItem('geoexplorer_menu','full'); }catch(e){} });
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(300);
  await pg.click('.menu-tab[data-tab="world"]'); await pg.click('#basinPicker button[data-val="north_sea"]'); await pg.fill('#geoSeed','9'); await pg.click('#startBtn'); await pg.click('#labOptGo'); await pg.waitForTimeout(500);
  const r = await pg.evaluate(()=>{ setSpeed(0); G.budget = 30e6; const L = blocks.filter(b=>b.x===5).sort((a,z)=>a.y-z.y); L.forEach(b=>{ b.estimate = b.estimate || {}; b.estimate.horizons = b.horizons.map(h=>({...h})); });
    G.sectionA = L[0].id; G.sectionB = L[L.length-1].id; performStudy(null,'seismic2d'); switchTab('section'); const out = {};
    const sel = document.getElementById('secVeSel'); out.sel = !!sel && sel.options.length === 5;
    [0,1,2,3,5].forEach(v=>{ sel.value = String(v); sel.dispatchEvent(new Event('change')); const t = [...document.querySelectorAll('#sectionSvg text')].map(e=>e.textContent).find(x=>/exag/.test(x)) || ''; const m = t.match(/×([\d,.]+)/); out[v] = m ? parseFloat(m[1].replace(',','.')) : null; });
    sel.value = '0'; sel.dispatchEvent(new Event('change')); return out; });
  console.log(JSON.stringify(r));
  ok(r.sel, 'sélecteur Auto, ×1, ×2, ×3, ×5 dans les outils de la coupe');
  ok([1,2,3,5].every(v=>r[v]!==null && Math.abs(r[v]-v) < 0.15), 'la légende annonce l\'exagération choisie (×1 '+r[1]+', ×2 '+r[2]+', ×3 '+r[3]+', ×5 '+r[5]+')');
  ok(r[0] > 0, 'automatique : exagération calculée ('+r[0]+')');
  ok(errs.length===0, 'aucune erreur JS '+errs.slice(0,2).join(' | ')); await br.close(); console.log(fails?'ECHECS: '+fails:'TOUT OK'); process.exit(fails?1:0); })();
