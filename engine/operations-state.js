// Projection en lecture seule de l'état de la partie pour la vue d'exploitation.
function operationsSnapshot(game, blocks, selectedId, pressureForCompletion, geologyForBlock){
  const finite = value => Number.isFinite(value) ? value : null;
  const month = game.month ?? 0;
  const cells = blocks.map(block=>({
    id:block.id, x:block.x, y:block.y, offshore:!!block.isOffshore,
    geology:geologyForBlock?.(block,block.id===selectedId) ?? null,
  }));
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
      rigId:well.rigId ?? null,
      drilledMonth:finite(well.month),
      monthsActive:finite(well.monthsActive),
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
    blockId:job.blockId, method:job.method, endsMonth:finite(job.endMonth), rigId:job.rig?.id ?? null,
  }));
  const pads = (game.pads ?? []).filter(pad=>knownIds.has(pad.blockId)).map(pad=>({
    id:pad.id, blockId:pad.blockId, readyMonth:finite(pad.ready), offshore:!!pad.offshore,
  }));
  return {
    month, cells, wells, drilling, pads, budget:finite(game.budget),
    selectedBlockId:knownIds.has(selectedId) ? selectedId : null,
  };
}

if(typeof module!=='undefined') module.exports={operationsSnapshot};
