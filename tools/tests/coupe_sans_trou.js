// Coupe : aucune zone vide dans le cadre (couche sortant du cadre, pincement, dôme de sel à côté d'une faille), chaque roche s'arrête au plan de faille, et une faille amortie dans le sel ne traverse pas les couches du dessous.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br = await chromium.launch(); let ko = 0; const ok = (c,m)=>{ if(!c){ ko++; console.log('ECHEC', m); } else console.log('ok', m); }; const errs = [];
  const fichier = process.env.INDEX || path.resolve(__dirname,'../../index.html');
  for(const [seed, basin, x, y, cas] of [[6,'rift',17,9,'couche hors cadre'],[4,'random',2,1,'faille'],[11,'random',25,4,'sel et failles'],[6,'gulf_coast',25,8,'base du sel']]){
    const pg = await br.newPage({ viewport:{ width:960, height:680 } }); pg.on('pageerror', e=>errs.push(e.message));
    await pg.addInitScript(()=>{ try{ localStorage.setItem('geoexplorer_tutorialSeen','1'); localStorage.setItem('geoexplorer_played','1'); }catch(e){} });
    await pg.goto('file://'+fichier); await pg.waitForTimeout(300);
    const r = await pg.evaluate(async([seed,basin,x,y])=>{ document.getElementById('geoSeed').value = ''+seed; Object.assign(menuConfig, { mode:'expert', basinType:basin, gridSize:30, seed:''+seed }); labOptLaunch(); await new Promise(r=>setTimeout(r,500)); setSpeed(0); G.budget = 1e12; performStudy(null,'gravity'); LABOPT.pick = false; LABOPT.rigprog = false;
      const at = (x,y)=>blocks[y*G.gridSize+x], A = at(x,y), B = at(x+4,y);
      for(const q of [at(x+1,y), at(x+2,y)]){ drillBlock(q.id,'strati',Object.keys(EQUIPMENT).pop()); for(let i=0;i<40&&G.drilling.length;i++) monthTick(); drillRevealQueue.length = 0; drillRevealPlaying = false; performStudy(q.id,'welllog'); }
      secRemember(A.id,B.id); secReopen(A.id,B.id); await new Promise(r=>setTimeout(r,80)); document.getElementById('btnSeismic2d')?.click(); for(let i=0;i<8;i++) monthTick(); renderSection();
      document.querySelectorAll('dialog[open]').forEach(d=>d.close());
      const c = document.getElementById('sectionSvg').cloneNode(true); c.removeAttribute('id'); c.removeAttribute('class'); c.setAttribute('style','position:fixed;left:0;top:0;width:920px;height:640px;z-index:2147483647;display:block'); document.body.appendChild(c);
      const li = (px,py) => document.elementsFromPoint(px*2,py*2).filter(e=>e.classList?.contains('sec-layer-poly')), stem = SEC_STEMS.map(s=>[s.cx-s.hw-16, s.cx+s.hw+16]); let vides = 0, n = 0;
      for(let i=0;i<60;i++) for(let j=0;j<44;j++){ const px = 52+378*(i+.5)/60, py = 38+248*(j+.5)/44; if(stem.some(s=>px>s[0]&&px<s[1])) continue; n++; if(!li(px,py).length) vides++; }
      // une roche d'un compartiment ne doit pas être peinte des deux côtés du plan : les bandes découpées portent la bonne découpe
      const failles = [...new Map(SEC_FAULT_SPANS.map(s=>[s[5],s])).values()], double = failles.reduce((t,sp)=>{ for(let j=0;j<44;j++){ const py = 38+248*(j+.5)/44, fx = secFaultPlaneX(sp,py), a = li(fx-6,py).map(e=>e.dataset.li); if(new Set(a).size < a.length) t++; } return t; }, 0);
      return { vides, n, failles:failles.length, double, racine:failles.map(s=>s[6]) }; }, [seed,basin,x,y]);
    ok(r.n > 1500 && r.vides <= 6, cas+' : pas de zone vide ('+r.vides+' points sur '+r.n+')');
    if(cas!=='couche hors cadre'){ ok(r.failles >= 1 && r.double === 0, cas+' : une seule roche par limite de chaque côté du plan ('+r.double+')'); }
    if(cas==='sel et failles') ok(r.racine.every(v=>v > 38 && v < 286), 'les failles amorties dans le sel s\'arrêtent à sa base ('+r.racine.map(v=>Math.round(v)).join(', ')+')');
    await pg.close(); }
  ok(errs.length===0, 'aucune erreur JS '+errs.join('|')); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
