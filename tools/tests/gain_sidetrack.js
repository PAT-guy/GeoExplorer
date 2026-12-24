// Gain d'un side-track annoncé avant l'achat (V5.306) : comparé à ce que le réservoir rapporte vraiment en dix ans, sans jamais lire la surface réelle du bloc.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); }; const errs=[], jobs=['rift','aquitaine','north_sea','paris','permian','gulf_coast','foreland','fluvial'], R=[], ui=[];
  await Promise.all([0,1].map(async()=>{ let bs; while((bs=jobs.shift())){ const pg=await br.newPage({viewport:{width:1300,height:900}}); pg.on('pageerror',e=>errs.push(e.message)); await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}}); await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(300);
    const r=await pg.evaluate(async bs=>{ Object.assign(menuConfig,{mode:'expert',basinType:bs,seed:'18',gridSize:14,offshore:false}); document.getElementById('geoSeed').value='18'; LABOPT.advfluids=true; labOptLaunch(); await new Promise(r=>setTimeout(r,300)); setSpeed(0); G.budget=1e9; const out=[]; let ui=null, hid=true;
      const good=q=>q.hc && q.thick>=3, est=(b,q,price)=>{ G.price=price; return sidetrackEstimate(b,q); };
      blocks.forEach(b=>{ if(b.inSalt||b.isOffshore||b.well) return; (b.systems||[]).filter(good).forEach(q=>{ const low=est(b,q,40), e=est(b,q,80);
        const w={blockId:b.id,production:0,comps:[],monthsActive:0,status:'producing',offshore:false,isGas:false}; b.horizonProduction={}; addCompletion(w,q.ri,q.gas,e.q0); equipCompletion(b,w.comps[0]); let cum=0;
        for(let m=0;m<120;m++){ w.monthsActive=m; const a=addedCompletions(w); if(a.rows[0].rate<5) break; cum+=a.net; debitHorizon(b,q.ri,a.rows[0].rate); } b.horizonProduction={};
        out.push({gas:q.gas,est:e.net,real:cum-e.cost,cost:e.cost,even:e.even,low:low.net}); }); });
      G.price=80; const b=blocks.find(b=>!b.inSalt&&!b.isOffshore&&!b.well&&(b.systems||[]).some(good));
      if(b){ const q=b.systems.find(good);
        // la surface réelle du bloc n'est pas utilisée
        const SR0=SR, a=sidetrackEstimate(b,q).net; SR=(k,...x)=>{ if(/^vip/.test(k)) hid=false; return SR0(k,...x); }; const a2=sidetrackEstimate(b,q).net; SR=SR0; hid=hid&&a===a2;
        // fiche d'un puits : une estimation sous chaque bouton
        const w={blockId:b.id,method:'vertical',equip:'standard',cost:5e6,offshore:false,production:2000,comps:[{q0:2000,t0:0}],monthsActive:3,status:'producing',isGas:false,wp:null,fp:null,factors:{},month:0,studyLevelAtDrill:1,limitingFactor:'piège',cum:0}; b.well=w; b.td=99999; G.wells.push(w); selectedBlock=b.id; renderStudiesPanel(b); renderGeoPanel(b);
        const btn=[...document.querySelectorAll('button[onclick^="launchSidetrack"]')]; ui={ n:btn.length, k:btn.filter(x=>/^(Gain attendu|Perte probable) : /.test(x.nextElementSibling?.textContent||'')).length, bad:btn.some(x=>/NaN|Infinity|undefined/.test(x.nextElementSibling?.textContent||'')) }; }
      return { out, ui, hid }; },bs); R.push(...r.out.map(x=>({...x,hid:r.hid}))); if(r.ui) ui.push(r.ui); await pg.close(); } }));
  const oil=R.filter(r=>!r.gas), sign=R.filter(r=>(r.est>0)===(r.real>0)).length, near=oil.filter(r=>{ const k=(r.est+r.cost)/(r.real+r.cost); return k>0.8&&k<1.2; }).length;
  ok(R.length>=40 && oil.length>=25,`${R.length} réservoirs, dont ${oil.length} à l'huile`); ok(sign/R.length>=0.96,`gain ou perte bien annoncé : ${sign} sur ${R.length}`); ok(near/oil.length>=0.85,`huile : montant à 20 % près dans ${near} cas sur ${oil.length}`);
  ok(oil.every(r=>Math.abs(r.even-40)<3 || (r.even<40)===(r.low>0)),'cours d\'équilibre cohérent avec l\'estimation à 40 $'); ok(R.every(r=>r.hid),'la surface réelle du bloc n\'est jamais lue');
  ok(ui.length>0 && ui.every(u=>u.n>0 && u.k===u.n && !u.bad),'fiche : une estimation sous chaque bouton de side-track '+JSON.stringify(ui)); ok(errs.length===0,'aucune erreur JS '+errs.join('|')); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
