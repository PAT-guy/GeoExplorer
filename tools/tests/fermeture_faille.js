// Fermetures et failles (V5.295) : le remplissage suit la surface décalée. Contre une faille étanche, le compartiment abaissé se ferme ; si elle fuit, le pétrole gagne le compartiment relevé ; aucune fermeture ne traverse une faille étanche.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await br.newPage({viewport:{width:1300,height:950}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(400);
  const r = await pg.evaluate(async()=>{ const o={}, Z=window.__z3d, wait=ms=>new Promise(r=>setTimeout(r,ms));
    document.getElementById('geoSeed').value='7000'; Object.assign(menuConfig,{mode:'expert',basinType:'permian',gridSize:24,seed:'7000'}); labOptLaunch(); await wait(600); setSpeed(0);
    const by=(x,y)=>blocks.find(b=>b.x===x&&b.y===y), cx=10, cy=10, ids=[]; for(let y=cy-2;y<=cy+2;y++) for(let x=cx-2;x<=cx+2;x++) ids.push(by(x,y).id);
    const rect={ x0:cx-2,x1:cx+2,y0:cy-2,y1:cy+2,w:5,h:5,ids }, put=f=>ids.forEach(i=>{ const b=blocks[i]; b.estimate={ ...(b.estimate||{}), depth:f(b.x-cx,b.y-cy), depthErr:35 }; if(!b.studies.some(s=>s.type==='seismic3d')) b.studies.push({type:'seismic3d',cost:0,result:{},month:1}); });
    const F=(col,sealed)=>{ const m=v=>Array.from({length:5},()=>Array.from({length:5},(_,i)=>v&&i===col)); return { fr:m(true), fb:m(false), sr:m(sealed), sb:m(false), poss:[], n:5 }; };
    const cut=(M)=>{ let n=0; for(let j=0;j<M.NY-1;j++){ const a=M.cid[j*M.NX+11], b=M.cid[j*M.NX+12]; if(a&&a===b) n++; } return n; }, sum=M=>M.closures.map(c=>({ crest:+c.crest.depth.toFixed(0), h:+c.height.toFixed(0), on:c.onFault, x:c.crest.x-cx }));
    // faille entre cx et cx+1 : à l'est, compartiment abaissé de 300 m, plongeant vers l'est, le nord et le sud ; à l'ouest, le toit remonte jusqu'au bord de la zone
    put((i,j)=>i>0 ? 2300+60*(i-1)+50*j*j : 2000+30*i+5*Math.abs(j));
    const S=Z.buildModel(rect,F(2,true)), U=Z.buildModel(rect,F(2,false)); o.sealed=sum(S); o.leak=sum(U); o.cut=cut(S); o.low=Z.closureAt(S,cx+1,cy)>0; o.lowLeak=Z.closureAt(U,cx+1,cy)>0;
    // dôme coupé en deux par la faille : côté relevé fermé par ses propres pentes, avec ou sans étanchéité
    put((i,j)=>2000+60*(i*i+j*j)+(i>0?250:0)); const H=Z.buildModel(rect,F(2,false)); o.horst=sum(H); o.horstCut=cut(H);
    // sans faille : le dôme se comporte comme avant
    put((i,j)=>1500+40*(i*i+j*j)); o.dome=sum(Z.buildModel(rect));
    // affichage d'une fermeture appuyée sur une faille détectée par le joueur
    put((i,j)=>i>0 ? 2300+60*(i-1)+50*j*j : 2000+30*i+5*Math.abs(j)); blocks[ids[0]].studies.push({type:'gravity',cost:0,result:{},month:1});   /* le cache des failles se recalcule au nombre d'études */ Z.openModel(rect); await wait(100); const M=Z.Z.model; o.shown={ n:M.closures.length, on:M.closures.some(c=>c.onFault), nf:M.flt.n, ns:M.flt.sr.flat().filter(Boolean).length }; o.leg=/appuyée sur une faille/.test(document.getElementById('z3dLeg').textContent); o.dash=!!document.querySelector('#z3dMap path[stroke="#1f7a46"][stroke-dasharray]');
    const b=by(cx+1,cy); document.querySelector('#z3dMap .z3d-blk[data-id="'+b.id+'"]').dispatchEvent(new MouseEvent('click',{bubbles:true})); o.card=/faille voisine existe et soit étanche/.test(document.getElementById('z3dInfo').textContent);
    return o; });
  ok(r.sealed.length===1 && r.sealed[0].on && r.sealed[0].x>=0.5 && r.low,'faille étanche : le compartiment abaissé se ferme contre elle '+JSON.stringify(r.sealed)); ok(r.cut===0,'la fermeture ne traverse pas la faille étanche');
  ok(r.leak.length===0 && !r.lowLeak,'même structure, faille non étanche : aucune fermeture');
  ok(r.horst.length===1 && !r.horst[0].on && r.horstCut===0,'dôme relevé contre la faille : fermé par ses propres pentes, sans dépendre d\'elle '+JSON.stringify(r.horst));
  ok(r.dome.length===1 && r.dome[0].crest===1500 && r.dome[0].h>=140 && r.dome[0].h<=175 && !r.dome[0].on,'dôme sans faille inchangé '+JSON.stringify(r.dome));
  ok(r.shown.nf>0 && r.shown.ns>0 && r.shown.on && r.leg && r.dash && r.card,'fermeture appuyée sur une faille : trait tireté, légende et fiche du bloc '+JSON.stringify(r.shown));
  ok(errs.length===0,'aucune erreur JS '+errs.join('|'));
  await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
