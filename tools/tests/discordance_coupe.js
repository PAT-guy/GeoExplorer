// V5.246 : la coupe trace la discordance (tirets bleus) seulement si un log ou une carotte la révèle.
const INDEX = 'file://' + require('path').resolve(__dirname, '../../index.html');
const { chromium } = require('playwright'); let ok = true; const chk=(c,m)=>{ console.log((c?'ok  ':'ECHEC ')+m); if(!c) ok=false; };
(async()=>{ const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1400,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_menu','full')}catch(e){}});
await pg.goto(INDEX); await pg.waitForTimeout(300);
await pg.click('.menu-tab[data-tab="world"]'); await pg.click('#basinPicker button[data-val="foreland"]'); await pg.fill('#geoSeed','5'); await pg.click('#startBtn'); await pg.click('#labOptGo'); await pg.waitForTimeout(500);
const R = await pg.evaluate(()=>{ setSpeed(0); G.budget=30e6; performStudy(null,'gravity'); const land=blocks.filter(b=>!b.isOffshore); const rows={}; land.forEach(b=>(rows[b.y]=rows[b.y]||[]).push(b)); const r=Object.values(rows).sort((a,z)=>z.length-a.length)[0].sort((a,z)=>a.x-z.x); G.sectionA=r[0].id; G.sectionB=r[r.length-1].id; performStudy(null,'seismic2d'); switchTab('section'); renderSection();
  const n=()=>[...document.querySelectorAll('#sectionSvg path')].filter(p=>p.getAttribute('stroke')==='#3a6ea5' && p.getAttribute('stroke-dasharray')==='7 4').length; const o={ avant:n() };
  const b=r.find(x=>x.unconf && x.unconf.removed>5); o.hasB=!!b; if(b){ b.estimate=b.estimate||{}; b.estimate.horizons=b.horizons.map(h=>({...h})); renderSection(); o.apres=n(); o.dbg=r.filter(x=>x.unconf).slice(0,3).map(x=>[x.unconf.iu, x.horizons.map(h=>Math.round(h.thicknessLocal)).join(',')]); G.simple=true; renderSection(); o.simple=n(); G.simple=false; } return o; });
chk(R.hasB,'un bloc de la coupe porte une discordance'); chk(R.avant===0,'aucun trait avant d\'avoir un log'); console.log(JSON.stringify(R.dbg)); chk(R.apres>0,'trait de discordance après un log ('+R.apres+')'); chk(R.simple===0,'absent en Découverte');
chk(errs.length===0,'aucune erreur JS '+errs.slice(0,2).join('|')); console.log(ok?'TOUT OK':'ECHEC'); await br.close(); process.exit(ok?0:1); })();
