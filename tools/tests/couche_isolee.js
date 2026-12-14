// V5.267 : volume par couches de la zone 3D. Choisir Réservoir, Roche-mère ou Couverture n'affiche que cette famille de couches, en volume (surface du toit ombrée, flancs), dans une fenêtre de profondeur ajustée sur elle (marge de 35 % de son épaisseur totale) ; « Toutes les couches » rend la vue complète.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); }; const errs=[];
  const pg=await br.newPage({viewport:{width:1280,height:900}}); pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(400);
  for(const bt of ['paris','gulf_coast','north_sea']){
    const R = await pg.evaluate(async(bt)=>{ document.getElementById('geoSeed').value='77'; menuConfig.mode='expert'; menuConfig.basinType=bt; menuConfig.gridSize=14; menuConfig.offshore=false; labOptLaunch(); await new Promise(r=>setTimeout(r,800)); setSpeed(0); G.budget=1e9;
      const Z=window.__z3d, by=(x,y)=>blocks.find(b=>b.x===x&&b.y===y), cx=Math.floor(Math.max(...blocks.map(b=>b.x))/2), rect=Z.rectFrom(by(cx-2,cx-1).id, by(cx+3,cx+2).id); Z.launch(rect); Z.openModel(rect);
      const M=Z.Z.model, V=Z.volModel(M); document.getElementById('z3dTabVol').click(); await new Promise(r=>setTimeout(r,200));
      const o={}, faces=()=>M._vol && M._vol.faces, leg=()=>document.getElementById('z3dLeg').textContent;
      o.allFaces=faces(); o.allLeg=/Face supérieure/.test(leg());
      for(const role of ['reservoir','source','seal']){ document.querySelector('[data-hl="'+role+'"]').click(); const W=Z.volWindow(M,V,role); o[role]={ faces:faces(), legIso:/Seule la couche choisie/.test(leg()), covers:(()=>{ let lo=1e9, hi=-1e9; (W.iso||[]).forEach(k=>{ for(let j=0;j<M.rect.h;j++) for(let i=0;i<M.rect.w;i++){ const t=V.T[k][j][i], b=k+1<V.nL?V.T[k+1][j][i]:t+V.last; if(b-t<0.5) continue; lo=Math.min(lo,t); hi=Math.max(hi,b); } }); return W.dTop<=lo && W.dBot>=hi; })(), n:W.iso?W.iso.size:0 }; }
      document.querySelector('[data-hl=""]').click(); o.backFaces=faces(); o.backLeg=/Face supérieure/.test(leg());
      return o; }, bt);
    console.log(bt, JSON.stringify(R));
    ok(R.allLeg && R.backLeg, bt+' : « Toutes les couches » garde la légende de la tranche horizontale');
    ok(R.backFaces===R.allFaces, bt+' : retour à toutes les couches : même image');
    for(const role of ['reservoir','source','seal']){ const q=R[role]; ok(q.n>0 && q.legIso, bt+' '+role+' : la légende annonce une seule couche isolée'); ok(q.covers, bt+' '+role+' : la fenêtre de profondeur contient toute la couche isolée'); ok(q.faces>0 && q.faces!==R.allFaces, bt+' '+role+' : image différente de la vue complète'); }
  }
  ok(errs.length===0, 'aucune erreur JS '+errs.slice(0,2).join(' | ')); await br.close(); console.log(ko ? 'ECHECS: '+ko : 'TOUT OK'); })();
