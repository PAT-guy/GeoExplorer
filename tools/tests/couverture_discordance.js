// V5.252 : la couverture déposée après l'érosion ne porte que la déformation postérieure : sur les cartes à discordance tronquée, ses couches basses butent contre la surface (biseaux d'aggradation) et les colonnes restent contiguës.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await br.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(400);
  const r = await pg.evaluate(()=>{ const BT=['paris','permian','rift','north_sea','aquitaine','passive','foreland','random','fluvial','reef']; const o={ maps:0, cont:0, neg:0, wedgeMaps:0, blocks:0 };
    for(const bt of BT) for(let s=0;s<12;s++){ generateGeology(12,bt,false,'a'+s); const T=blocks.filter(b=>b.unconf&&b.unconf.trunc&&!b.inSalt); if(!T.length) continue; o.maps++; o.blocks+=T.length;
      let wedge=false; for(const b of blocks){ const H=b.horizons; for(let i=0;i<H.length;i++) if(H[i].thicknessLocal<-0.01) o.neg++; const R=H.findIndex(h=>h.role==='reservoir' && !h.upperSys); for(let i=0;i<Math.max(0,R);i++) if(Math.abs(H[i].top+H[i].thicknessLocal-H[i+1].top)>1) o.cont++; }
      for(let li=0; li<8 && !wedge; li++){ const C=T.filter(b=>b.unconf.iu>li && b.horizons[li]); if(C.some(b=>b.horizons[li].thicknessLocal<0.5 && (b.horizons[li].thickness||0)>20) && C.some(b=>b.horizons[li].thicknessLocal>20)) wedge=true; }
      if(wedge) o.wedgeMaps++; }
    return o; });
  console.log(JSON.stringify(r));
  ok(r.maps>=6,'des cartes tronquées existent ('+r.maps+')'); ok(r.cont===0,'colonnes contiguës au-dessus du réservoir ('+r.cont+' écarts)'); ok(r.neg===0,'aucune épaisseur négative');
  ok(r.wedgeMaps>=3,'des couches de couverture disparaissent d\'un côté et gardent plus de 20 m de l\'autre sur '+r.wedgeMaps+' cartes (biseaux d\'aggradation)');
  ok(errs.length===0,'aucune erreur JS '+errs.slice(0,2).join('|')); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
