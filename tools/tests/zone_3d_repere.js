// Repère et failles de la vue Zone 3D (V5.294) : la 3D n'est pas l'image miroir de la carte, la flèche nord pointe vers les y décroissants, la tranche enlevée est tournée vers le spectateur,
// et un rejet connu est rendu par une marche à la limite des blocs, pas par une rampe d'un bloc de large (constat SPA-002).
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await br.newPage({viewport:{width:1300,height:950}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(process.env.JEU||path.join(__dirname,'../../index.html'))); await pg.waitForTimeout(500);
  const r = await pg.evaluate(async()=>{ const o={}, Z=window.__z3d, wait=ms=>new Promise(r=>setTimeout(r,ms));
    document.getElementById('geoSeed').value='7000'; Object.assign(menuConfig,{mode:'expert',basinType:'permian',seed:'7000'}); labOptLaunch(); await wait(700); setSpeed(0);
    const by=(x,y)=>blocks.find(b=>b.x===x&&b.y===y), N=G.gridSize; let cx=0, cy=0;
    for(let y=3;y<N-3&&!cx;y++) for(let x=3;x<N-3;x++){ let good=true; for(let j=-3;j<=3;j++) for(let i=-3;i<=3;i++){ const b=by(x+i,y+j); if(!b||b.inSalt||b.isOffshore) good=false; } if(good){ cx=x; cy=y; break; } }
    // surface synthétique : faille nord-sud de 230 m entre cx et cx+1, sur une pente faible
    const ids=[]; const put=(f)=>{ ids.length=0; for(let y=cy-2;y<=cy+2;y++) for(let x=cx-2;x<=cx+2;x++){ const b=by(x,y); ids.push(b.id); b.estimate={ ...(b.estimate||{}), depth:f(x-cx,y-cy), depthErr:35 }; b.studies.push({type:'seismic3d',cost:0,result:{},month:1}); } };
    put((i,j)=>2000+5*j+(i>0?230:0)); const rect={ x0:cx-2,x1:cx+2,y0:cy-2,y1:cy+2,w:5,h:5,ids };
    Z.openModel(rect); await wait(100); document.getElementById('z3dTab3d').click(); await wait(100); const M=Z.Z.model;
    // sens : est à droite du nord, comme sur la carte, pour toutes les rotations ; flèche nord comparée à la projection réelle
    let arrow=null; const ft=CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText=function(t,x,y){ if(t==='N') arrow=[x,y]; return ft.apply(this,arguments); };
    o.dir=[]; o.arrow=[]; for(const az of [0,35,90,120,180,215,300]){ Z.Z.az=az; const p=(x,y)=>Z.project(M,x,y,0,800,600), c=p(cx,cy), e=p(cx+1,cy), n=p(cx,cy-1), ex=e.sx-c.sx, ey=e.sy-c.sy, nx=n.sx-c.sx, ny=n.sy-c.sy; o.dir.push(ex*ny-ey*nx<0); Z.draw3d(M); const W=document.getElementById('z3dCv').clientWidth, ax=arrow[0]-(W-40), ay=arrow[1]-44; o.arrow.push((ax*nx+ay*ny)/Math.hypot(ax,ay)/Math.hypot(nx,ny)); }
    CanvasRenderingContext2D.prototype.fillText=ft;
    document.getElementById('z3dTop').click(); { const p=(x,y)=>Z.project(M,x,y,0,800,600), c=p(cx,cy); o.top=[p(cx,cy-1).sy<c.sy, Math.abs(p(cx,cy-1).sx-c.sx)<1, p(cx+1,cy).sx>c.sx]; }
    { const lo=Z.project(M,cx,cy,-1,800,600), hi=Z.project(M,cx,cy,1,800,600); Z.Z.el=48; o.down=lo.sy>hi.sy; } document.getElementById('z3dReset').click();
    // marche : les deux mailles de part et d'autre de la limite cx+0,5 (indice 12)
    const row=M.Q[8], span=q=>Math.max(...q)-Math.min(...q); o.step=Math.round(row[12][0]-row[11][1]); o.inside=Math.max(...M.Q.flat().map(span));
    document.getElementById('z3dTabMap').click(); await wait(50); o.trace=document.querySelectorAll('#z3dMap .z3d-fault').length; o.leg=/faille probable/i.test(document.getElementById('z3dLeg').textContent);
    // volume : la même marche sur une couche, puis coupe selon Y
    document.getElementById('z3dTabVol').click(); await wait(100); Z.Z.hl='reservoir'; Z.drawVol(M); o.volFault=(M._vol?.painted||[]).filter(f=>f.col==='#7a221c').length; Z.Z.hl=null;
    Z.Z.cutAxis='y'; Z.Z.cut=0.4; Z.drawVol(M); const ys=(M._vol?.painted||[]).map(f=>f.y); o.cutY=[Math.min(...ys)-cy, Math.max(...ys)-cy]; o.south=(M._vol?.painted||[]).some(f=>f.wall && Math.abs(f.y-(cy+0.5))<0.01); Z.Z.cut=0; Z.Z.cutAxis='x';
    // la couche du haut remplit le volume jusqu'à la face supérieure : pas de vide au-dessus des couches
    { const V=Z.volModel(M); o.gap=Math.max(...V.T[0].flatMap(a=>[...a]))-V.dTop; const ri=V.names.findIndex(n=>n.role==='reservoir'); o.tie=Math.abs(V.T[ri][2][2]-M.d[2][2]); }
    // compartiment en angle (faille en escalier) : aucune pointe entre les blocs
    put((i,j)=>i>0&&j<0?2230:2000); Z.openModel(rect); await wait(50); document.getElementById('z3dTab3d').click(); await wait(50); o.corner=Math.max(...Z.Z.model.Q.flat().map(span)); o.nf=Z.Z.model.flt.n;
    // pente régulière de même amplitude : aucune marche
    put((i,j)=>2000+100*i); Z.openModel(rect); await wait(50); document.getElementById('z3dTab3d').click(); await wait(50); const M2=Z.Z.model; let mx=0; M2.Q.forEach(q=>{ for(let i=0;i<q.length-1;i++) mx=Math.max(mx,Math.abs(q[i][1]-q[i+1][0])); }); o.ramp=mx;
    return o; });
  ok(r.dir.every(Boolean),'la vue 3D a le même sens que la carte à toutes les rotations : '+r.dir);
  ok(r.arrow.every(v=>v>0.99),'la flèche nord suit la direction réelle du nord : '+r.arrow.map(v=>v.toFixed(2)));
  ok(r.top.every(Boolean),'vue de dessus : nord en haut, est à droite, comme la carte'); ok(r.down,'la profondeur va vers le bas');
  ok(Math.abs(r.step-230)<2 && r.inside<10,'rejet de 230 m rendu en une marche de '+r.step+' m, au plus '+r.inside.toFixed(1)+' m dans une maille');
  ok(r.trace===5 && r.leg,'la trace de la faille est sur la carte structurale ('+r.trace+' segments) et dans la légende');
  ok(r.volFault>0,'le plan de faille apparaît dans la couche isolée ('+r.volFault+' facettes)');
  ok(r.south && r.cutY[1]<=0.51 && r.cutY[0]<-2,'coupe selon Y : le côté sud, face au spectateur, est enlevé et la paroi coupée est visible ('+r.cutY.map(v=>v.toFixed(2))+')');
  ok(r.gap<=0 && r.tie<1,'volume sans vide sous la face supérieure (toit de la première couche à '+Math.round(r.gap)+' m du haut), réservoir toujours calé à '+r.tie.toFixed(1)+' m près');
  ok(r.corner<1 && r.nf>=4,'faille en angle : '+r.nf+' segments, aucune pointe ('+r.corner.toFixed(1)+' m au plus dans une maille)');
  ok(r.ramp<1,'une pente régulière reste continue ('+r.ramp.toFixed(2)+' m d\'écart au plus)');
  ok(errs.length===0,'aucune erreur JS '+errs.join('|'));
  await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
