// Chargement lent (V5.302) : tant que les scripts du bas ne sont pas lus, l'accueil dit « Chargement » et aucun bouton n'est proposé ; ensuite tout répond.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
(async()=>{ let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const root = path.resolve(__dirname,'../..'), html = fs.readFileSync(path.join(root,'index.html')), cut = html.indexOf('<script src="./engine/mud-window.js">');
  let finish; const srv = http.createServer((q,r)=>{ const u = q.url.split('?')[0];
    if(u==='/'){ r.writeHead(200,{'content-type':'text/html; charset=utf-8'}); r.write(html.subarray(0,cut)); finish = ()=>r.end(html.subarray(cut)); return; }
    const f = path.join(root,decodeURIComponent(u)); if(!f.startsWith(root) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); }
    r.writeHead(200,{'content-type':{'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'}[path.extname(f)]||'application/octet-stream'}); fs.createReadStream(f).pipe(r); });
  await new Promise(done=>srv.listen(0,done)); const url = 'http://localhost:'+srv.address().port+'/'; const br = await chromium.launch();
  const vis = ()=>[...document.querySelectorAll('#menu button')].filter(b=>b.getClientRects().length && getComputedStyle(b).visibility==='visible').map(b=>b.id||b.textContent.trim());
  for(const lang of ['fr','en']){
    const pg = await (await br.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})).newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); await pg.clock.install();
    await pg.addInitScript(l=>{ localStorage.setItem('geoexplorer_lang',l); localStorage.setItem('geoexplorer_tutorialSeen','1'); },lang);
    await pg.goto(url,{waitUntil:'commit'}); await pg.waitForSelector('#menuLoading:visible');
    ok((lang==='fr'?/Chargement du jeu/:/Loading the game/).test(await pg.textContent('#menuLoading')),lang+' : le chargement est annoncé');
    ok((await pg.evaluate(vis)).length===0,lang+' : aucun bouton inactif proposé '+await pg.evaluate(vis));
    await pg.clock.runFor(21000);
    ok((lang==='fr'?/Recharger/:/Reload/).test(await pg.textContent('#menuLoading button')),lang+' : au bout de 20 s, on peut recharger');
    finish(); await pg.waitForFunction(()=>document.readyState==='complete');
    ok(await pg.evaluate(()=>getComputedStyle(document.getElementById('menuLoading')).display==='none'),lang+' : le message disparaît');
    ok((await pg.evaluate(vis)).includes('startBtn'),lang+' : « Démarrer » est proposé');
    await pg.click('#startBtn'); await pg.clock.runFor(1000);
    ok(await pg.evaluate(()=>{ const r=document.getElementById('startBtn').getBoundingClientRect(); const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2); return !e || e.closest('button')?.id!=='startBtn'; }),lang+' : « Démarrer » répond');
    ok(errs.length===0,lang+' : aucune erreur JS '+errs.join('|'));
  }
  await br.close(); srv.closeAllConnections(); srv.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
