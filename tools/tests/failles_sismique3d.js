// Détection des failles avec la sismique 3D (V5.296) : l'azimut lu sur les blocs confirme ou écarte un saut de profondeur. Précision et rappel mesurés contre le tracé vrai des failles (rejet de 40 m et plus), et règles vérifiées sur des cas construits.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); }; const errs=[], tot=[0,0,0]; let rules=null;
  const jobs=[]; for(const s of ['301','302']) for(const b of ['permian','paris','aquitaine','rift','north_sea','gulf_coast']) jobs.push([s,b]);
  await Promise.all([0,1,2].map(async()=>{ let j; while((j=jobs.shift())){ const pg=await br.newPage(); pg.on('pageerror',e=>errs.push(e.message)); await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
    await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(300);
    const r=await pg.evaluate(async([seed,basin])=>{ const Z=window.__z3d, N=24, by=(x,y)=>blocks[y*N+x]; Object.assign(menuConfig,{mode:'expert',gridSize:N,seed,basinType:basin}); document.getElementById('geoSeed').value=seed; labOptLaunch(); await new Promise(r=>setTimeout(r,300)); setSpeed(0); G.budget=1e9;
      for(let x=0;x<N;x+=6) for(let y=0;y<N;y+=6) Z.launch(Z.rectFrom(by(x,y).id,by(x+5,y+5).id));
      const real=(a,c)=>LAST_FAULTS.some(f=>((a.x-f.px)*f.nx+(a.y-f.py)*f.ny)*((c.x-f.px)*f.nx+(c.y-f.py)*f.ny)<0 && faultThrowAt(f,(a.x+c.x)/2,(a.y+c.y)/2)>=40);
      const P=new Set(gsFaultEdges().list.filter(e=>e.level==='probable').map(e=>e.a+e.axis)); let hit=0, all=0; blocks.forEach(b=>[[1,0,'r'],[0,1,'b']].forEach(([dx,dy,ax])=>{ if(b.x+dx>=N||b.y+dy>=N) return; const c=by(b.x+dx,b.y+dy); if(b.inSalt||c.inSalt) return; if(real(b,c)){ all++; if(P.has(b.id+ax)) hit++; } }));
      // règles sur un saut construit de 200 m entre deux blocs voisins est-ouest
      const mk=(x,d,az)=>({ id:x, x, y:0, estimate:{depth:d,depthErr:35}, studies:[{type:'seismic3d',result:az===undefined?{}:{faultAz:az}}] }), t=(a1,a2,j=200)=>gsFaultTest(mk(1,2000,a1),mk(2,2000+j,a2),mk(0,2000,null),mk(3,2000+j,null)).level;
      return { sel:P.size, hit, all, rules:{ both:t(0,0), none:t(null,null), one:t(0,null), along:t(Math.PI/2,Math.PI/2), small:t(0,0,70), old:t(undefined,undefined) } }; },j); tot[0]+=r.sel; tot[1]+=r.hit; tot[2]+=r.all; rules=r.rules; await pg.close(); } }));
  const p=tot[1]/tot[0], q=tot[1]/tot[2]; ok(p>=0.72,`failles probables justes : ${(p*100).toFixed(0)} % de ${tot[0]} (42 % avant sur les mêmes mondes)`); ok(q>=0.54,`vraies failles trouvées : ${(q*100).toFixed(0)} % de ${tot[2]} (43 % avant sur les mêmes mondes)`);
  ok(rules.both==='probable' && rules.small==='probable','faille nord-sud lue des deux côtés : saut confirmé, même de 70 m'); ok(rules.none===null && rules.one===null,'un bloc couvert en 3D sans faille lue écarte la faille');
  ok(rules.along===null,'faille parallèle à la ligne : elle n\'explique pas le saut'); ok(rules.old==='probable','anciennes parties sans azimut enregistré : règle d\'avant conservée');
  ok(errs.length===0,'aucune erreur JS '+errs.join('|')); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
