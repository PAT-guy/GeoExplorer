// V5.252 : bloc basculé. Sur les cartes à discordance tronquée, un flanc de monoclinal incline localement les couches du dessous (jusqu'à près de 45° entre deux blocs de 1 km) ; le plan d'érosion reste presque horizontal. Contrôles : pente locale, aucune profondeur négative, part de blocs sans réservoir bornée, aucune erreur JS.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await br.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(400);
  const r = await pg.evaluate(()=>{ const BT=['permian','rift','north_sea','aquitaine','passive','foreland','random','fluvial','reef']; const o={ maps:0, steep:0, maxStep:0, minTop:1e9, deadMax:0, nonTrunc:0, nonTruncFlat:0 };
    for(const bt of BT) for(let s=0;s<10;s++){ generateGeology(12,bt,false,'t'+s); const by=(x,y)=>blocks.find(b=>b.x===x&&b.y===y); const tr=blocks.some(b=>b.unconf&&b.unconf.trunc);
      let ms=0, dead=0; blocks.forEach(b=>{ b.horizons.forEach(h=>{ o.minTop=Math.min(o.minTop,h.top); }); const R=b.horizons.find(h=>h.role==='reservoir'); if(R && R.thicknessLocal<1) dead++;
        for(const [dx,dy] of [[1,0],[0,1]]){ const c=by(b.x+dx,b.y+dy); if(c && !b.inSalt && !c.inSalt && !b.faultRole && !c.faultRole) ms=Math.max(ms, Math.abs(b.topOfReservoir-c.topOfReservoir)); } });
      if(tr){ o.maps++; o.maxStep=Math.max(o.maxStep,ms); if(ms>=700) o.steep++; o.deadMax=Math.max(o.deadMax, dead/blocks.length); } }
    return o; });
  console.log(JSON.stringify(r));
  ok(r.maps>=6,'des cartes tronquées existent ('+r.maps+')'); ok(r.steep>=3,'au moins trois cartes ont un flanc de 700 m par km ou plus, soit près de 35° et plus entre deux blocs ('+r.steep+', maximum '+Math.round(r.maxStep)+' m)');
  ok(r.minTop>-1,'aucune profondeur négative (minimum '+Math.round(r.minTop)+' m)'); ok(r.deadMax<=0.2,'au plus 20 % de blocs sans réservoir sur une carte tronquée ('+(r.deadMax*100).toFixed(0)+' %)');
  ok(errs.length===0,'aucune erreur JS '+errs.slice(0,2).join('|')); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
