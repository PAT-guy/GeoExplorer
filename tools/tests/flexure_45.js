// V5.259 : panneau incliné étalé sur 6 à 7 blocs (12° en moyenne, plis doux) sous la discordance, sur une part des cartes tronquées profondes.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br = await chromium.launch(), pg = await (await br.newContext()).newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); let fails=0; const ok=(c,m)=>{ console.log((c?'ok ':'ECHEC ')+m); if(!c) fails++; };
  await pg.addInitScript(()=>{ try{ localStorage.setItem('geoexplorer_tutorialSeen','1'); localStorage.setItem('geoexplorer_played','1'); }catch(e){} });
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(400);
  const r = await pg.evaluate(()=>{ const o={ flex:0, trunc:0, bad:0, maxA:0, ge45:0, wrongBasin:0, neg:0 };
    for(const bt of ['north_sea','permian','rift','passive','paris','foreland']) for(let s=1;s<=60;s++){ generateGeology(12, bt, false, String(s)); const L = blocks.filter(b=>b.unconf && b.unconf.trunc && !b.inSalt); if(L.length) o.trunc++;
      blocks.forEach(b=>b.horizons.forEach(h=>{ if(!(h.thicknessLocal>=-0.01)) o.neg++; }));
      if(!LAST_FLEX) continue; if(!L.length) o.wrongBasin++;
      o.flex++; if(!(LAST_FLEX.deg>=12 && LAST_FLEX.deg<=19 && LAST_FLEX.w>=6)) o.bad++;
      const m = new Map(blocks.map(b=>[b.x+','+b.y,b])); let mx=0;
      L.forEach(b=>[[1,0],[0,1]].forEach(([dx,dy])=>{ const c=m.get((b.x+dx)+','+(b.y+dy)); if(!c) return; const k=b.horizons.length-1; mx=Math.max(mx, Math.atan(Math.abs(c.horizons[k].top-b.horizons[k].top)/1000)*180/Math.PI); }));
      o.maxA=Math.max(o.maxA,mx); if(mx>=8) o.ge45++; }
    return o; });
  console.log(JSON.stringify(r));
  ok(r.flex>=3, 'cartes à flexure trouvées : '+r.flex+' sur '+r.trunc+' cartes tronquées');
  ok(r.flex<=0.45*r.trunc, 'la flexure reste un cas minoritaire');
  ok(r.bad===0 && r.wrongBasin===0, 'panneau de 6 blocs ou plus, pendage maximal de 12 à 19°, uniquement sur cartes tronquées');
  ok(r.maxA>=10 && r.maxA<50 && r.ge45>=0.5*r.flex, 'pendage mesuré entre blocs voisins de 8° ou plus, sans marche de faille : '+r.ge45+' / '+r.flex+' cartes, maximum '+r.maxA.toFixed(0)+'°');
  ok(r.neg===0, 'aucune épaisseur négative');
  ok(errs.length===0, 'aucune erreur JS '+errs.slice(0,2).join(' | ')); await br.close(); console.log(fails?'ECHECS: '+fails:'TOUT OK'); process.exit(fails?1:0); })();
