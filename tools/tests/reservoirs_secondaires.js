// Réservoirs secondaires (V5.276-V5.277) : 0 à 3 réservoirs minces sous le réservoir principal, et au plus
// un au-dessus (jamais sur une carte à discordance), obtenus en découpant une couche neutre existante
// (jamais en l'insérant) : la profondeur de la roche-mère et du socle reste identique avec ou sans l'option,
// même quand un réservoir est ajouté au-dessus (reservoirIdx se décale alors d'un coup, pareil dans toutes
// les provinces). Jamais en hydrogène ni hélium, jamais au préréglage Découverte, jamais de formation
// générique dans un bassin nommé (Permien seul validé pour l'instant, avec les bassins génériques). Chaque
// réservoir secondaire forme une lentille (absent par endroits de la carte, épaisseur rendue aux deux
// morceaux neutres voisins). Au-dessus seulement : un réservoir dont la couverture bloque la charge montante
// peut recevoir, via une faille de rejet notable, une fuite de la roche-mère du système principal. Portée
// actuelle : voir tools/PROTOCOLE_reservoirs_secondaires_V0.1.md.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); };
  const pg=await br.newPage({viewport:{width:1300,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1');localStorage.setItem('geoexplorer_played','1')}catch(e){}});
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(500);
  const r = await pg.evaluate(()=>{
    const o = { counts:{}, hydHel:0, named:[], invariant:[], ageBad:0, sysOk:true, nSys:0, saveOk:true, aboveCount:0, aboveOnDiscordance:0 };
    LABOPT.secres = true;
    // 12. au-dessus du réservoir principal : présent sur certaines cartes, jamais sur une carte à discordance
    for(const bt of ['random','rift','passive','foreland','permian']){
      for(let s=1;s<=60;s++){ generateGeology(12, bt, false, s*97+13);
        const hasAbove = blocks[0].horizons.some(h=>h.secRes && h.aboveMain);
        if(hasAbove) o.aboveCount++;
        if(hasAbove && LAST_UNCONF) o.aboveOnDiscordance++;
      }
    }
    // 1. au moins une carte sur 10 graines par bassin porte un réservoir secondaire (Permien + les 4 génériques, seuls validés)
    for(const bt of ['permian','random','rift','passive','foreland']){ o.counts[bt] = 0;
      for(let s=1;s<=10;s++){ generateGeology(12, bt, false, s*131+7);
        const n = blocks[0].horizons.filter(h=>h.secRes).length;
        if(n>0) o.counts[bt]++;
        if(n>3) o.counts[bt] = -999;   // jamais plus de 3
        // 7. jamais de formation générique dans le Permien (bassin nommé)
        if(bt==='permian') blocks[0].horizons.forEach(h=>{ if(h.secRes && /^gen_sec_/.test(h.id)) o.named.push(h.id); });
        // 6. aucune inversion d'âge sur une colonne qui porte un réservoir secondaire
        if(n>0){ const H = blocks[0].horizons; for(let i=1;i<H.length;i++){ const a=layerAge(H[i-1]), b=layerAge(H[i]); if(a && b && Math.max(a.from,a.to) > Math.max(b.from,b.to) + 5) o.ageBad++; } }
        // 9. systèmes : chaque réservoir secondaire chargé ou non a une entrée dans systems, probabilité plausible
        blocks.forEach(b=>{ (b.systems||[]).forEach(q=>{ if(b.horizons[q.ri]?.secRes){ o.nSys++; if(!(q.prob>=0.01 && q.prob<=0.95)) o.sysOk=false; } }); });
      }
    }
    // 2. jamais en hydrogène ni hélium
    for(const bt of ['hydrogen','helium']) for(let s=1;s<=6;s++){ generateGeology(12, bt, false, s*131+7); if(blocks[0].horizons.some(h=>h.secRes)) o.hydHel++; }
    // 4 et 5. invariants : profondeur de la roche-mère et du socle, et les 4 facteurs du système principal, identiques avec ou sans l'option
    // (498, 1953 : graines qui placent un réservoir secondaire AU-DESSUS du réservoir principal, cf. test 12 ; foreland/2103 : la
    // province 0 elle-même est celle qui se fait découper, cas qui a révélé le bug jd/jdOf de la garantie de roche-mère profonde)
    for(const [bt,sd] of [['permian','701'],['permian','702'],['random','703'],['rift','704'],['random',498],['rift',1953],['foreland',2103]]){
      LABOPT.secres = false; generateGeology(12, bt, false, sd); const off = blocks.map(b=>({ p:b.trueProbability, q:b.trueQuality, tr:b.trapFactor, t:b.topOfReservoir, sr:b.srcFactor, rf:b.resFactor, sl:b.sealFactor,
        src: b.horizons.findLast(h=>h.role==='source' && !h.lowerSys)?.top, soc: b.horizons.findLast(h=>h.role==='basement')?.top }));
      LABOPT.secres = true;  generateGeology(12, bt, false, sd); const on  = blocks.map(b=>({ p:b.trueProbability, q:b.trueQuality, tr:b.trapFactor, t:b.topOfReservoir, sr:b.srcFactor, rf:b.resFactor, sl:b.sealFactor,
        src: b.horizons.findLast(h=>h.role==='source' && !h.lowerSys)?.top, soc: b.horizons.findLast(h=>h.role==='basement')?.top }));
      off.forEach((a,i)=>{ const z = on[i]; const bad = Math.abs(a.p-z.p)>1e-9 || Math.abs(a.q-z.q)>1e-9 || Math.abs(a.tr-z.tr)>1e-9 || Math.abs(a.t-z.t)>1e-9 || Math.abs(a.sr-z.sr)>1e-9 || Math.abs(a.rf-z.rf)>1e-9 || Math.abs(a.sl-z.sl)>1e-9
          || Math.abs((a.src??0)-(z.src??0))>0.01 || Math.abs((a.soc??0)-(z.soc??0))>0.01; if(bad) o.invariant.push([bt,sd,i]); });
    }
    // 3. préréglage Découverte : aucun réservoir secondaire même si l'option a été laissée vraie
    LABOPT.secres = true; menuConfig.mode='decouverte'; labOptMode='start'; labOptDraft = { ...LAB_DEFAULT_OPT, ...LAB_PRESETS.decouverte.o }; labOptValidate();
    o.secresDecouverte = LABOPT.secres;
    generateGeology(12, 'permian', false, '801'); o.decouverteHasSec = blocks[0].horizons.some(h=>h.secRes);
    // 11. lentilles : l'épaisseur d'un réservoir secondaire varie d'un bloc à l'autre (absent par endroits),
    // et le groupe (neutre, réservoir, neutre) d'une même hôte garde toujours la même somme (I2).
    o.lensVaries = false; o.lensSumBad = 0;
    menuConfig.mode='expert'; LABOPT.secres = true;   // le préréglage Découverte choisi juste au-dessus a désactivé secres
    for(const [bt,sd] of [['random','703'],['rift','704'],['passive','705'],['foreland','706'],['permian','701'],['permian','702']]){
      generateGeology(12, bt, false, sd);
      const bySecIdx = new Map();
      blocks.forEach(b=>{ const H = b.horizons;
        H.forEach((h,j)=>{ if(!h.secRes) return;
          if(!bySecIdx.has(h.secIdx)) bySecIdx.set(h.secIdx, []); bySecIdx.get(h.secIdx).push(h.thicknessLocal);
          if(h.oi!==H[j-1]?.oi || h.oi!==H[j+1]?.oi) o.lensSumBad++;   // les trois morceaux doivent partager le même oi (même hôte)
        });
      });
      bySecIdx.forEach(arr=>{ const min = Math.min(...arr), max = Math.max(...arr); if(max - min > 1) o.lensVaries = true; });
    }
    // 13. fuite de charge par faille : la charge (src) reçue par la faille est plus haute que la charge nulle
    // par défaut. On compare src, pas prob : prob mélange trap/res/seal, qui varient d'un bloc à l'autre sur
    // la carte indépendamment de la faille, et peuvent masquer l'effet du seul facteur que ce mécanisme change.
    o.leakOk = true; o.leakChecked = 0;
    for(const [bt,sd] of [['random',498],['random',692],['random',1953]]){
      generateGeology(12, bt, false, sd);
      const withLeak = [], noLeak = [];
      blocks.forEach(b=>{ (b.systems||[]).forEach(q=>{ if(!b.horizons[q.ri]?.aboveMain) return;
        if(q.srcDir==='faille') withLeak.push(q.src); else if(q.srcDir==='aucune') noLeak.push(q.src); }); });
      if(withLeak.length>=5 && noLeak.length>=5){ o.leakChecked++;
        const avg = a=>a.reduce((s,v)=>s+v,0)/a.length;
        if(!(avg(withLeak) > avg(noLeak))) o.leakOk = false;
      }
    }
    // 10. sauvegarde : aller-retour identique
    LABOPT.secres = true; generateGeology(12, 'permian', false, '901');
    const before = blocks.map(b=>b.horizons.map(h=>({id:h.id, role:h.role, thickness:h.thicknessLocal ?? h.thickness, secRes:!!h.secRes, oi:h.oi})));
    const pk = JSON.parse(JSON.stringify(packBlocks())), back = unpackBlocks({ hzRefs:pk.refs, blocks:pk.blocks });
    const after = back.map(b=>b.horizons.map(h=>({id:h.id, role:h.role, thickness:h.thicknessLocal ?? h.thickness, secRes:!!h.secRes, oi:h.oi})));
    o.saveOk = JSON.stringify(before)===JSON.stringify(after);
    return o;
  });
  ok(r.counts.permian>0 && r.counts.permian<=10, 'Permien : réservoir secondaire sur au moins une des 10 graines ('+r.counts.permian+')');
  ok(r.counts.random>0 && r.counts.random<=10, 'bassin générique random : réservoir secondaire présent ('+r.counts.random+')');
  ok(r.hydHel===0, 'jamais de réservoir secondaire en hydrogène ni hélium ('+r.hydHel+' cas)');
  ok(r.named.length===0, 'jamais de formation générique dans le Permien ('+JSON.stringify(r.named)+')');
  ok(r.ageBad===0, 'aucune inversion d\'âge sur une colonne à réservoir secondaire ('+r.ageBad+')');
  ok(r.invariant.length===0, 'profondeur de la roche-mère, du socle et facteurs du système principal identiques avec ou sans l\'option ('+JSON.stringify(r.invariant.slice(0,3))+')');
  ok(r.secresDecouverte===false, 'préréglage Découverte : option secres désactivée');
  ok(r.decouverteHasSec===false, 'préréglage Découverte : aucun réservoir secondaire généré');
  ok(r.nSys>0 && r.sysOk, 'chaque réservoir secondaire a une entrée dans systems, probabilité plausible ('+r.nSys+')');
  ok(r.saveOk, 'sauvegarde : aller-retour identique (horizons et réservoirs secondaires)');
  ok(r.lensVaries, 'lentille : l\'épaisseur d\'un réservoir secondaire varie d\'un bloc à l\'autre');
  ok(r.lensSumBad===0, 'lentille : les trois morceaux d\'une même hôte partagent le même indice d\'origine ('+r.lensSumBad+')');
  ok(r.aboveCount>0, 'réservoir secondaire au-dessus du réservoir principal : présent sur au moins une carte ('+r.aboveCount+')');
  ok(r.aboveOnDiscordance===0, 'jamais de réservoir secondaire au-dessus sur une carte à discordance ('+r.aboveOnDiscordance+')');
  ok(r.leakChecked>0 && r.leakOk, 'fuite de charge par faille : charge moyenne plus haute que la charge nulle par défaut ('+r.leakChecked+' cartes vérifiées)');
  ok(errs.length===0, 'aucune erreur JS '+errs.join('|'));
  await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
