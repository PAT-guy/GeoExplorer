// Couche dure et pression locale (V5.278) : un réservoir secondaire AU-DESSUS du réservoir principal, de
// lithologie carbonatée (calcaire/dolomite), renchérit le forage sur son épaisseur traversée (toutes méthodes,
// surcoût affiché en ligne de journal dédiée car invisible sur la durée arrondie au mois). S'il est poreux
// (>22 %), il provoque localement des pertes de boue dans le profil de pression VRAI ; s'il est chargé et dans
// la zone de surpression du puits, il provoque localement une venue — ces deux derniers effets n'existent que
// dans le profil utilisé par « Dimensionner le forage » (jamais sur le profil prévu). Portée : voir
// tools/PROTOCOLE_reservoirs_secondaires_V0.1.md.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await br.newPage({viewport:{width:1300,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const R = await pg.evaluate(async()=>{
    const o = {};
    const flush=()=>{ [drillRevealCur, ...drillRevealQueue].forEach(it=>{ try{ drillRevealFlush(it); }catch(e){} }); drillRevealQueue.length=0; drillRevealPlaying=false; drillRevealBatch=[]; drillRevealRecapOpen=false; document.getElementById('drillRevealModal')?.classList.remove('open'); };
    const isHard = h => /calcaire|dolomi|limestone|carbonat/i.test(`${FRN(h.name)||''} ${FRN(h.lith)||''}`);
    const drillAndSpend = (blockId) => { const b = blocks[blockId]; b.studyLevel=3; if(!b.estimate) b.estimate={structPos:0};
      const bud=G.budget; drillBlock(blockId,'vertical','ultra',null); for(let i=0;i<40 && G.drilling.some(d=>d.blockId===blockId); i++) monthTick(); flush();
      return bud - G.budget; };
    // 1. recherche d'une carte et d'un bloc portant un réservoir secondaire carbonaté au-dessus du réservoir principal, assez épais
    LABOPT.secres = true; LABOPT.rigprog = false; LABOPT.pick = false; let found = null;
    outer: for(const bt of ['random','passive','rift','foreland']){
      for(let s=1; s<=250 && !found; s++){ generateGeology(12, bt, false, 'cd'+s);
        for(const b of blocks){ const h = (b.horizons||[]).find(h=>h.secRes && h.aboveMain && (h.thicknessLocal ?? h.thickness ?? 0)>=12 && isHard(h));
          if(h){ found = { bt, s, blockId:b.id }; break outer; } }
      }
    }
    o.found = !!found;
    if(found){
      // 2. surcoût de couche dure : avec réservoir secondaire (carte réelle) contre sans (secres désactivé, même graine)
      G.budget=1e9; G.price=80; G.month=0; G.wells=[]; G.drilling=[];
      const spentOn = drillAndSpend(found.blockId); const logOn = document.getElementById('logEntries')?.textContent || '';
      LABOPT.secres = false; generateGeology(12, found.bt, false, 'cd'+found.s);
      G.budget=1e9; G.price=80; G.month=0; G.wells=[]; G.drilling=[]; document.getElementById('logEntries') && (document.getElementById('logEntries').textContent='');
      const spentOff = drillAndSpend(found.blockId); const logOff = document.getElementById('logEntries')?.textContent || '';
      o.hardLogOn = /Couche dure/.test(logOn); o.hardLogOff = /Couche dure/.test(logOff);
      o.extra = spentOn - spentOff; o.spentOn = spentOn; o.spentOff = spentOff;
      // 3. jamais de surcoût sur un bloc sans réservoir secondaire carbonaté au-dessus, même carte, même option activée
      LABOPT.secres = true; generateGeology(12, found.bt, false, 'cd'+found.s);
      const plain = blocks.find(b=>b.id!==found.blockId && !(b.horizons||[]).some(h=>h.secRes && h.aboveMain && isHard(h)));
      if(plain){ G.budget=1e9; G.price=80; G.month=0; G.wells=[]; G.drilling=[]; document.getElementById('logEntries') && (document.getElementById('logEntries').textContent='');
        drillAndSpend(plain.id); o.plainHard = /Couche dure/.test(document.getElementById('logEntries')?.textContent || ''); }
      else o.plainHard = false;
    }
    // 4. pertes de boue / venue : effets locaux dans le profil VRAI seulement (jamais le prévu), magnitude exacte
    G.seedNum = 4242;   // SR('press', id) dépend de G.seedNum : le fixer pour des tirages déterministes et comparables
    const fakeB0 = { id: 950001, studies: [], horizons: [] };
    const fakeB1 = { id: 950001, studies: [], horizons: [
      { secRes:true, aboveMain:true, top:1000, thickness:20, porosity:30 },   // poreux : pertes de boue
      { secRes:true, aboveMain:true, top:1800, thickness:15, porosity:10 },   // chargé : venue (si au-dessus de zop)
    ], systems: [ { ri:1, hc:true, src:0.8 } ] };
    const W0 = progWorld(fakeB0, 3000), W1 = progWorld(fakeB1, 3000);
    o.sameOver = W0.zop===W1.zop && W0.Gmax===W1.Gmax && W0.delta===W1.delta;   // mêmes tirages (même id), donc même toit de surpression
    o.predUnchanged = Math.abs(W0.gpPred(2000)-W1.gpPred(2000))<1e-9 && Math.abs(W0.gfPred(2000)-W1.gfPred(2000))<1e-9;   // jamais sur le profil prévu
    const lossDelta = W1.lossLayers.find(l=>l.top===1000)?.delta || 0, kickDelta = W1.kickLayers.find(l=>l.top===1800)?.delta || 0;
    o.hasLoss = lossDelta>0; o.lossInRange = Math.abs((W1.gf(1010)-W0.gf(1010)) - (-lossDelta))<1e-9; o.lossOutRange = Math.abs(W1.gf(900)-W0.gf(900))<1e-9;
    o.kickDepends = kickDelta>=0;   // la venue dépend de zop (tiré au sort) : on vérifie seulement la cohérence interne ci-dessous
    o.kickWired = kickDelta>0 ? Math.abs((W1.gp(1810)-W0.gp(1810)) - kickDelta)<1e-9 : Math.abs(W1.gp(1810)-W0.gp(1810))<1e-9;
    o.kickOutRange = Math.abs(W1.gp(1700)-W0.gp(1700))<1e-9;
    // 5. progSecLayers isolé : filtre porosité et filtre charge+zop, magnitudes exactes
    const r1 = progSecLayers({ horizons:[ { secRes:true, aboveMain:true, top:100, thickness:10, porosity:30 } ] }, 1e9);
    o.lossMag = Math.abs(r1.loss[0]?.delta - (0.04 + 0.04*(30-22)/18)) < 1e-9 && r1.kick.length===0;
    const r2 = progSecLayers({ horizons:[ { secRes:true, aboveMain:true, top:100, thickness:10, porosity:10 } ], systems:[{ri:0,hc:true,src:0.5}] }, 50);
    o.kickMag = Math.abs(r2.kick[0]?.delta - (0.05 + 0.10*0.5)) < 1e-9 && r2.loss.length===0;
    const r3 = progSecLayers({ horizons:[ { secRes:true, aboveMain:true, top:40, thickness:10, porosity:10 } ], systems:[{ri:0,hc:true,src:0.5}] }, 50);
    o.kickBelowZop = r3.kick.length===0;   // top (40) <= zop (50) : pas de venue
    const r4 = progSecLayers({ horizons:[ { secRes:true, aboveMain:true, top:100, thickness:10, porosity:10 } ], systems:[{ri:0,hc:false,src:0}] }, 50);
    o.kickNotCharged = r4.kick.length===0;   // non chargé : pas de venue
    const r5 = progSecLayers({ horizons:[ { secRes:false, top:100, thickness:10, porosity:30 } ] }, 1e9);
    o.ignoreNonSec = r5.loss.length===0;   // pas un réservoir secondaire au-dessus : ignoré
    return o;
  });
  ok(R.found, 'une carte porte un réservoir secondaire carbonaté au-dessus du réservoir principal, assez épais pour le test');
  if(R.found){
    ok(R.hardLogOn && !R.hardLogOff, 'ligne de journal « couche dure » présente avec le réservoir secondaire carbonaté, absente sans lui');
    ok(R.extra > 1000 && R.extra < R.spentOn*0.9, 'le surcoût de couche dure s\'ajoute au coût du puits, sans le dominer ('+Math.round(R.extra)+' $ sur '+Math.round(R.spentOn)+' $)');
    ok(R.plainHard===false, 'aucun surcoût de couche dure sur un bloc sans réservoir secondaire carbonaté au-dessus');
  }
  ok(R.sameOver, 'le toit de la surpression générale ne dépend pas des réservoirs secondaires (même tirage, même bloc)');
  ok(R.predUnchanged, 'les réservoirs secondaires ne modifient jamais le profil de pression PRÉVU, seulement le vrai');
  ok(R.hasLoss && R.lossInRange && R.lossOutRange, 'pertes de boue : fracturation locale abaissée exactement sur l\'épaisseur du réservoir poreux, inchangée en dehors');
  ok(R.kickWired && R.kickOutRange, 'venue : pression des pores locale cohérente avec le réservoir chargé dans la zone de surpression, inchangée en dehors');
  ok(R.lossMag, 'pertes de boue : magnitude exacte selon la porosité (0,04 à 0,08 sg), jamais de venue pour ce réservoir poreux non chargé');
  ok(R.kickMag, 'venue : magnitude exacte selon la charge (0,05 à 0,15 sg), jamais de pertes pour ce réservoir chargé non poreux');
  ok(R.kickBelowZop, 'venue : aucun effet si le réservoir secondaire est sous le toit de la surpression du puits');
  ok(R.kickNotCharged, 'venue : aucun effet si le réservoir secondaire n\'est pas chargé');
  ok(R.ignoreNonSec, 'aucun effet pour une couche qui n\'est pas un réservoir secondaire au-dessus du réservoir principal');
  ok(errs.length===0, 'aucune erreur JS '+errs.join('|'));
  await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
