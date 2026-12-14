// V5.250 : avec une sismique 3D sur un bloc à faciès de chenal, la carte structurale dessine le corps de sable au quart de bloc (ruban), pas en case entière.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await br.newPage({viewport:{width:1300,height:950}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const r = await pg.evaluate(async()=>{ const wait=ms=>new Promise(r=>setTimeout(r,ms)); document.getElementById('geoSeed').value='12'; menuConfig.mode='expert'; menuConfig.basinType='fluvial'; menuConfig.seed='12'; labOptLaunch(); await wait(700); setSpeed(0); G.budget=60e6;
    const by=(x,y)=>blocks.find(b=>b.x===x&&b.y===y); setTool('zone'); onBlockClick(by(4,4).id); onBlockClick(by(9,9).id); document.getElementById('z3dGo').click(); await wait(2500);
    const rs=[...document.querySelectorAll('#z3dMap rect[fill="#d9902a"]')].map(e=>+e.getAttribute('width')); const full=rs.filter(w=>w>50).length, fine=rs.filter(w=>w<25).length;
    // le champ vrai et le bloc concordent au centre du bloc
    const b=by(6,6); const f=CHAN_FIELDS[b.chan.style]; return { full, fine, fld: typeof f==='function', centre: Math.abs(f(b.x,b.y)-b.chan.sand)<0.01 }; });
  ok(r.fine>20,'le ruban est dessiné au quart de bloc ('+r.fine+' sous-cases)'); ok(r.full===0,'plus de cases entières sur les blocs en 3D'); ok(r.fld && r.centre,'le champ exposé donne la teneur en sable du bloc à son centre');
  ok(errs.length===0,'aucune erreur JS '+errs.slice(0,2).join('|')); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
