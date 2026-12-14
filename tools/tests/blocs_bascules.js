// V5.254 : blocs basculés en dominos sur les cartes tronquées de rift et de Mer du Nord ; aucun effet ailleurs.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br = await chromium.launch(), pg = await (await br.newContext()).newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); let fails=0; const ok=(c,m)=>{ console.log((c?'ok ':'ECHEC ')+m); if(!c) fails++; };
  await pg.addInitScript(()=>{ try{ localStorage.setItem('geoexplorer_tutorialSeen','1'); localStorage.setItem('geoexplorer_played','1'); }catch(e){} });
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(400);
  const r = await pg.evaluate(()=>{ const out={ maps:0, steep:0, bad:0, other:0, otherBad:0 };
    for(const bt of ['rift','north_sea']) for(let s=1;s<=60;s++){ generateGeology(12, bt, false, String(s)); const L = blocks.filter(b=>b.unconf && b.unconf.trunc && !b.inSalt); if(L.length<5) continue; out.maps++;
      if(LAST_TILT && LAST_TILT.deg>=6 && LAST_TILT.deg<=11.01 && LAST_TILT.rel>250) out.steep++; else out.noTilt=(out.noTilt||0)+1;
      blocks.forEach(b=>b.horizons.forEach(h=>{ if(!(h.thicknessLocal>=-0.01) || !(h.top<=h.base+0.01)) out.bad++; })); }
    let domeMaps=0, domeBad=0; for(const bt of ['paris','permian','foreland']) for(let s=1;s<=40;s++){ generateGeology(12, bt, false, String(s)); const T=blocks.some(b=>b.unconf&&b.unconf.trunc&&!b.inSalt); if(T){ domeMaps++; if(!(LAST_DOME&&LAST_DOME.deg>=1.5&&LAST_DOME.deg<=4.1&&!LAST_TILT)) domeBad++; }
 } for(const bt of ['rift','north_sea','aquitaine','passive']) for(let s=1;s<=20;s++){ generateGeology(12, bt, false, String(s)); if(LAST_DOME) domeBad++; }
    out.domeMaps=domeMaps; out.domeBad=domeBad;
    for(const bt of ['paris','permian','foreland']) for(let s=1;s<=6;s++){ generateGeology(12, bt, false, 'bb'+s); out.other++; if(LAST_TILT) out.otherTilt=(out.otherTilt||0)+1; blocks.forEach(b=>b.horizons.forEach(h=>{ if(!(h.thicknessLocal>=-0.01)) out.otherBad++; })); }
    return out; });
  console.log(JSON.stringify(r));
  ok(r.maps>=4, 'cartes tronquées de rift et Mer du Nord trouvées : '+r.maps);
    ok(!r.otherTilt, 'aucun basculement hors rift et Mer du Nord');
  ok(r.steep===r.maps, 'chaque carte tronquée de rift et Mer du Nord a des blocs basculés de 6 à 11° : '+r.steep+' / '+r.maps);
  ok(r.domeMaps>=5 && r.domeBad===0, 'dôme érodé (flancs de 1,5 à 4°) sur les cartes tronquées de Paris, Permien et avant-pays, jamais ailleurs : '+r.domeMaps+' cartes');
  ok(r.bad===0 && r.otherBad===0, 'aucune épaisseur négative ni toit sous la base');
  ok(errs.length===0, 'aucune erreur JS '+errs.slice(0,2).join(' | ')); await br.close(); console.log(fails?'ECHECS: '+fails:'TOUT OK'); process.exit(fails?1:0); })();
