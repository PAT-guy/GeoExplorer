// Cartes « ce que vous savez » après un sondage stratigraphique : le réservoir est confirmé par la carotte, couverture et roche-mère passent de Inconnu à Indice, la Rock-Eval confirme la roche-mère, et le log ne fait pas oublier la gravimétrie au piège.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await br.newPage({viewport:{width:1100,height:1000}, reducedMotion:'reduce'}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const R=await pg.evaluate(async()=>{ document.getElementById('geoSeed').value='1001'; menuConfig.mode='junior'; menuConfig.basinType='paris'; labOptLaunch(); await new Promise(r=>setTimeout(r,900)); setSpeed(0); G.budget=60e6; performStudy(null,'gravity');
    const st = b=>{ selectedBlock=b.id; renderGeoPanel(b); const o={}; document.querySelectorAll('#geoContent .kcard').forEach(c=>{ o[c.querySelector('.k-name').textContent.replace(/(Indices HC|Traces UV)$/,'')]=c.querySelector('.kst').textContent.replace(/^[✓≈?]\s*/,''); }); return o; };
    const s=blocks.filter(x=>!x.inSalt&&!x.isOffshore&&x.topOfReservoir<2200)[3]; s.studyLevel=1; launchStrati(s.id); for(let i=0;i<30&&G.drilling.some(x=>x.blockId===s.id);i++) monthTick();
    const a=st(s); performStudy(s.id,'core'); const c=st(s); stratiLog(s.id); const l=st(s); let re=null; try{ performStudy(s.id,'rockeval'); re=st(s); }catch(e){}
    return { a, c, l, re }; });
  ok(R.a['Réservoir']!=='Mesuré ici', 'foré sans carotte : le réservoir n\'est pas confirmé ('+R.a['Réservoir']+')');
  ok(R.c['Réservoir']==='Mesuré ici' && R.c['Couverture']==='Estimé' && R.c['Roche-mère']==='Estimé', 'après la carotte : réservoir confirmé, couverture et roche-mère en indice '+JSON.stringify(R.c));
  ok(R.l['Piège']===R.c['Piège'] && R.l['Piège']!=='Inconnu', 'le log ne fait pas oublier la gravimétrie : piège '+R.l['Piège']);
  ok(R.re && R.re['Roche-mère']==='Mesuré ici', 'Rock-Eval du sondage : roche-mère confirmée');
  ok(errs.length===0,'aucune erreur JS '+errs.join('|'));
  await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
