// V5.237 : l'écran de résultat de forage défile quand il est plus haut que l'écran, le bouton Continuer reste atteignable.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const ctx=await br.newContext({viewport:{width:390,height:560}}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const r = await pg.evaluate(()=>{ const m=document.getElementById('drillRevealModal'), box=document.getElementById('drillRevealBox'), d=document.getElementById('drillRevealDetail');
    m.classList.add('open'); d.innerHTML=Array.from({length:40},(_,i)=>'<p>Ligne '+i+'</p>').join(''); document.getElementById('drillRevealCloseBtn').style.display='';
    const cs=getComputedStyle(box); return { oy:cs.overflowY, h:box.getBoundingClientRect().height, vh:innerHeight, sh:box.scrollHeight, ch:box.clientHeight }; });
  ok(r.oy==='auto' && r.h<=r.vh && r.sh>r.ch, 'la boîte défile : hauteur '+Math.round(r.h)+' ≤ écran '+r.vh+', contenu '+r.sh+' > '+r.ch);
  await pg.evaluate(()=>{ document.getElementById('drillRevealBox').scrollTop=99999; });
  ok(await pg.evaluate(()=>{ const b=document.getElementById('drillRevealCloseBtn').getBoundingClientRect(); return b.bottom<=innerHeight+1 && b.top>=0; }), 'le bouton Continuer est visible en bas de la boîte');
  ok(errs.length===0,'aucune erreur JS'); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
