// Projection en lecture seule de l'état de la partie pour la vue d'exploitation.
function operationsSnapshot(game, blocks, selectedId, pressureForCompletion){
  const finite = value => Number.isFinite(value) ? value : null;
  const month = game.month ?? 0;
  const cells = blocks.map(({id,x,y,isOffshore})=>({id,x,y,offshore:!!isOffshore}));
  const knownIds = new Set(cells.map(cell=>cell.id));
  const wells = (game.wells ?? []).filter(well=>knownIds.has(well.blockId)).map(well=>{
    const ledger = well.material;
    const flow = ledger?.last?.month===month ? ledger.last : null;
    const completions = (well.comps ?? []).filter(c=>c.phase==='oil'||c.phase==='gas').map(c=>{
      const pressure = pressureForCompletion?.(well.blockId,c);
      return {
        horizon:c.ri,
        phase:c.phase,
        cumulative:finite(c.cumulative),
        monthVolume:c.last?.month===month ? finite(c.last.volume) : null,
        pressureBar:finite(pressure?.currentBar),
      };
    });
    return {
      blockId:well.blockId,
      status:well.status,
      method:well.method,
      horizon:well.deepSystem ?? null,
      oilBbl:finite(ledger?.oilBbl),
      gasMcf:finite(ledger?.gasMcf),
      monthOilBbl:finite(flow?.oilBbl),
      monthGasMcf:finite(flow?.gasMcf),
      legacyVolume:finite(ledger?.priorUndivided ?? (ledger ? null : well.cum)),
      legacyEquivalent:finite(ledger?.legacyEquivalent),
      cost:finite(well.cost),
      completions,
    };
  });
  const drilling = (game.drilling ?? []).filter(job=>knownIds.has(job.blockId)).map(job=>({
    blockId:job.blockId, method:job.method, endsMonth:finite(job.endMonth),
  }));
  return {
    month, cells, wells, drilling, budget:finite(game.budget),
    selectedBlockId:knownIds.has(selectedId) ? selectedId : null,
  };
}

if(typeof module!=='undefined') module.exports={operationsSnapshot};
