// V5.253 : la coupe annonce son échelle réelle (axe horizontal à l'échelle, 1 bloc = 1 km) et l'exagération verticale ; l'étiquette « 0m » n'apparaît que si la surface est dans la fenêtre.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await br.newPage({viewport:{width:1300,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(400);
  const r = await pg.evaluate(async()=>{ const wait=ms=>new Promise(r=>setTimeout(r,ms)); document.getElementById('geoSeed').value='5'; menuConfig.mode='expert'; menuConfig.basinType='passive'; menuConfig.seed='5'; labOptLaunch(); await wait(700); setSpeed(0); G.budget=30e6; performStudy(null,'gravity');
    const land=blocks.filter(b=>!b.isOffshore); const rows={}; land.forEach(b=>(rows[b.y]=rows[b.y]||[]).push(b)); const row=Object.values(rows).sort((a,z)=>z.length-a.length)[0].sort((a,z)=>a.x-z.x);
    G.sectionA=row[0].id; G.sectionB=row[row.length-1].id; performStudy(null,'seismic2d'); switchTab('section'); renderSection();
    const txt=[...document.querySelectorAll('#sectionSvg text')].map(t=>t.textContent); const note=txt.find(t=>/horizontale réelle|horizontal scale/.test(t)); const m=note&&note.match(/×(\d+[,.]?\d*)/);
    const km=Math.hypot(row[row.length-1].x-row[0].x,row[row.length-1].y-row[0].y);
    return { note, ve: m?parseFloat(m[1].replace(',','.')):null, km, hasKm: note && note.includes(String(Math.round(km*10)/10)), zero: txt.includes('0m'), old: txt.some(t=>/Distance non à l'échelle/.test(t)) }; });
  console.log(JSON.stringify(r));
  ok(!!r.note && r.hasKm,'la légende donne la longueur réelle de la coupe ('+r.km+' km)'); ok(r.ve>0.5 && r.ve<40,'exagération verticale chiffrée (×'+r.ve+')'); ok(!r.old,'plus de mention « distance non à l\'échelle »'); 
  ok(errs.length===0,'aucune erreur JS '+errs.slice(0,2).join('|')); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
