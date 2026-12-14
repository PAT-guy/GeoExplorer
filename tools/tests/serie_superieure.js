// Série supérieure (V5.262) : sur une carte à discordance, une série plus jeune drape la surface d'érosion. À sa base une couverture étanche ferme le réservoir tronqué ; parfois un second système (roche-mère, réservoir, couverture) au-dessus.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await br.newPage({viewport:{width:1300,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const r = await pg.evaluate(()=>{
    const o={ unc:0, up:0, sys:0, adj:0, adjBad:0, drapeBad:0, chron:0, chronN:0, prim:0, primBad:0, disc:0, discSealed:0, discUp:0, discNoSeal:0, sysUp:0, sysSrcBad:0, h2:0, mk:null };
    for(const bt of ['north_sea','paris','aquitaine','passive','permian','random','reef','fluvial','gulf_coast','hydrogen']) for(let s=1;s<=40;s++){
      generateGeology(12, bt, false, String(s)); const U=blocks.filter(b=>b.unconf); if(!U.length) continue; o.unc++;
      const col=STRAT_PROVINCES[0], k=col.filter(l=>l.upperSys).length; if(RESOURCE_BASINS[bt]){ if(k) o.h2++; continue; } if(!k) continue; o.up++; if(k>1) o.sys++;
      // la série est contiguë, juste au-dessus de la couche coupée par l'érosion, et sa base est une couverture
      blocks.forEach(b=>{ if(!b.unconf || b.inSalt) return; o.adj++; const H=b.horizons, iu=b.unconf.iu, up=H.map((h,i)=>h.upperSys?i:-1).filter(i=>i>=0);
        if(up.length!==k || up[up.length-1]!==iu-1 || up[0]!==iu-k || H[iu-1].role!=='seal' || H[iu].upperSys) o.adjBad++;
        // drapé : la couverture basale garde de l'épaisseur au-dessus de la surface, hauts compris, et repose sur elle
        const bs=H[iu-1]; if(!(bs.thicknessLocal>5) || Math.abs(bs.base - H[iu].top)>1) o.drapeBad++;
        // âges : chaque couche datée de la série est plus jeune que la couche érodée et plus vieille que ce qui la recouvre
        const age=l=>layerAge(l); up.forEach(i=>{ const a=age(H[i]); if(!a) return; o.chronN++; const lo=Math.min(a.from,a.to), hi=Math.max(a.from,a.to);
          const below=age(H[iu]); if(below && hi>Math.min(below.from,below.to)+0.01) o.chron++; H.slice(0, iu-k).forEach(l=>{ const b2=age(l); if(b2 && Math.max(b2.from,b2.to)>lo+0.01) o.chron++; }); });
        // le réservoir principal reste celui de la colonne d'origine (sous la discordance)
        o.prim++; const ri=H.findIndex(h=>h.role==='reservoir' && !h.upperSys); if(ri<=iu-1 || H[ri].upperSys) o.primBad++;
        if(b.trapKind==='discordance'){ o.disc++; if(!b.unconf.sealGone) o.discSealed++; const sh=H.slice(0, ri).reverse().find(h=>h.role==='seal' && !h.eroded); if(sh && sh.upperSys) o.discUp++; }
        (b.systems||[]).forEach(q=>{ if(!H[q.ri]?.upperSys) return; o.sysUp++; if(q.srcDir==='montante' && !(H[q.srcRi]?.upperSys)) o.sysSrcBad++; });
        if(!o.mk && b.trapKind==='discordance' && H[iu-1].upperSys) o.mk={ bt, s, id:b.id };
      });
    }
    return o; });
  console.log(JSON.stringify(r));
  ok(r.up>=40 && r.up/(r.unc)>=0.55 && r.up/(r.unc)<=0.95 && r.h2===0, 'fréquence : série supérieure sur '+r.up+' cartes à discordance (de '+r.unc+'), jamais en hydrogène');
  ok(r.sys>=10 && r.sys<r.up, 'second système (roche-mère, réservoir, couverture) sur '+r.sys+' de ces cartes, pas sur toutes');
  ok(r.adj>500 && r.adjBad===0, 'série contiguë juste au-dessus de la surface d\'érosion, couverture à sa base ('+r.adj+' blocs)');
  ok(r.drapeBad===0, 'la couverture basale drape la surface (plus de 5 m, posée sur elle) sur tous les blocs, hauts compris');
  ok(r.chronN>=0 && r.chron===0, 'âges : aucune couche datée de la série plus vieille que la couche érodée ou plus jeune que sa couverture ('+r.chronN+' couches datées)');
  ok(r.primBad===0, 'le réservoir principal reste celui d\'origine, sous la discordance ('+r.prim+' blocs)');
  ok(r.disc>=10 && r.discSealed===r.disc && r.discUp>=0.8*r.disc, 'pièges de discordance sous la série : tous scellés, '+r.discUp+' sur '+r.disc+' par la couverture basale de la série');
  ok(r.sysUp>100 && r.sysSrcBad===0, 'réservoirs de la série évalués comme systèmes secondaires, chargés par la roche-mère de la série ('+r.sysUp+')');
  // le log de puits le dit
  const t = await pg.evaluate(async(mk)=>{ if(!mk) return null; document.getElementById('geoSeed').value=String(mk.s); menuConfig.daily=null; menuConfig.mode='expert'; menuConfig.basinType=mk.bt; menuConfig.seed=String(mk.s); labOptLaunch(); await new Promise(r=>setTimeout(r,500));
    const b=blocks[mk.id]; return { fr: uncCapTxt(b,false), en: uncCapTxt(b,true), name: b.horizons[b.unconf.iu-1].name }; }, r.mk);
  ok(t && /couverture étanche .* drape la surface/.test(t.fr) && t.fr.includes(t.name) && /tight seal .* drapes the surface/.test(t.en), 'log : la couverture qui drape la discordance est nommée ('+(t&&t.fr)+')');
  ok(errs.length===0, 'aucune erreur JS '+errs.slice(0,2).join(' | '));
  console.log(ko ? 'ECHECS: '+ko : 'TOUT OK'); await br.close(); process.exit(ko?1:0); })();
