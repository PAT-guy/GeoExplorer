// Projection en lecture seule de l'état de la partie pour la vue d'exploitation.
function operationsSnapshot(game, blocks, selectedId, pressureForCompletion, geologyForBlock){
  const finite = value => Number.isFinite(value) ? value : null;
  const month = game.month ?? 0;
  const cells = blocks.map(block=>({
    id:block.id, x:block.x, y:block.y, offshore:!!block.isOffshore,
    geology:geologyForBlock?.(block,block.id===selectedId) ?? null,
  }));
  const knownIds = new Set(cells.map(cell=>cell.id));
  const pending = new Set(blocks.filter(block=>block.revealPending).map(block=>block.id));
  const wells = (game.wells ?? []).filter(well=>knownIds.has(well.blockId) && !pending.has(well.blockId)).map(well=>{
    const ledger = well.material;
    const recorded = ledger?.series?.findLast(row=>row[0]===month);
    const flow = recorded ? {oilBbl:recorded[1],gasMcf:recorded[2]} :
      ledger?.last?.month===month ? ledger.last : null;
    const completions = (well.comps ?? []).filter(c=>c.phase==='oil'||c.phase==='gas').map(c=>{
      const pressure = pressureForCompletion?.(well.blockId,c);
      return {
        horizon:c.ri,
        phase:c.phase,
        cumulative:finite(c.cumulative),
        monthVolume:c.last?.month===month ? finite(c.last.volume) : null,
        pressureBar:finite(pressure?.currentBar),
        depth:finite(pressure?.depth),
      };
    });
    const detail = ledger?.last?.month===month ? ledger.last : null;
    const prior = ledger?.series?.findLast(row=>row[0]===month-1);
    const oilChange = prior?.[1]>0 && Number.isFinite(flow?.oilBbl) ? flow.oilBbl/prior[1]-1 : null;
    const gasChange = prior?.[2]>0 && Number.isFinite(flow?.gasMcf) ? flow.gasMcf/prior[2]-1 : null;
    return {
      blockId:well.blockId,
      drain:well.drain && Number.isFinite(well.drain.depth) ? {
        depth:well.drain.depth,azimuth:finite(well.drain.azimuth),length:finite(well.drain.length),
      } : null,
      flow:detail ? {
        waterBbl:finite(detail.waterBbl),previousWaterShare:finite(detail.previousWaterShare),
        associatedGasMcf:finite(detail.associatedGasMcf),
        handledBbl:finite(detail.crudeHandledBbl),deferredBbl:finite(detail.crudeDeferredBbl),
        attributedOpex:finite(detail.attributedOpex),
      } : null,
      oilChange,gasChange,
      status:well.status,
      method:well.method,
      isGas:!!well.isGas,
      reinjectsGas:!!well.gasInj,
      equipmentOffline:!!game.equipmentWear && !!game.financeMode && well.equipmentOfflineMonth===month,
      moving:well.status==='producing' && (well.production>0 || flow?.oilBbl>0 || flow?.gasMcf>0) &&
        !(game.strikeMonthsLeft>0 || (well.offshore && game.stormMonthsLeft>0) ||
          (game.equipmentWear && game.financeMode && well.equipmentOfflineMonth===month)),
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
  const drilling = (game.drilling ?? []).filter(job=>knownIds.has(job.blockId)).map(job=>{
    const startsMonth = finite(job.startMonth);
    const endsMonth = finite(job.endMonth);
    const readyMonth = startsMonth==null ? null : startsMonth+Math.max(0,finite(job.rigWait) ?? 0);
    const waiting = readyMonth!=null && month<readyMonth;
    return {
      blockId:job.blockId, method:job.method, endsMonth, readyMonth, waiting,
      rigId:job.rig?.id ?? null,
      progress:readyMonth!=null && endsMonth>readyMonth ?
        Math.max(0,Math.min(1,(month-readyMonth)/(endsMonth-readyMonth))) : null,
    };
  });
  const pads = (game.pads ?? []).filter(pad=>knownIds.has(pad.blockId)).map(pad=>({
    id:pad.id, blockId:pad.blockId, readyMonth:finite(pad.ready), offshore:!!pad.offshore,
  }));
  return {
    month, basin:game.basinType, running:game.speed>0 && !game.paused, cells, wells, drilling, pads, budget:finite(game.budget),
    selectedBlockId:knownIds.has(selectedId) ? selectedId : null,
  };
}

function operationsSectionCells(cells, selectedId, axis){
  if(!cells.length || (axis!=='x' && axis!=='y')) return [];
  const fixed = axis==='x' ? 'y' : 'x';
  const low = Math.min(...cells.map(cell=>cell[fixed]));
  const high = Math.max(...cells.map(cell=>cell[fixed]));
  const center = (low+high)/2;
  const anchor = cells.find(cell=>cell.id===selectedId) ??
    cells.reduce((best,cell)=>Math.abs(cell[fixed]-center)<Math.abs(best[fixed]-center) ? cell : best);
  return cells.filter(cell=>cell[fixed]===anchor[fixed]).sort((a,b)=>a[axis]-b[axis]);
}

function operationsHistory(game, selectedId, duration, completionIndex=null){
  const month = game.month ?? 0;
  const validMonth = m=>Number.isInteger(m) && m>=Math.max(0,month-duration+1) && m<=month;
  const wells = game.wells ?? [];
  const selected = wells.find(w=>w.blockId===selectedId);
  const completions = (selected?.comps ?? []).flatMap((c,index)=>
    c.phase==='oil'||c.phase==='gas' ? [{index,phase:c.phase,horizon:c.ri}] : []);
  const completion = completions.find(c=>c.index===completionIndex) ?? null;
  const production = new Map();
  if(completion){
    const c = selected.comps[completion.index];
    const record = (m,volume)=>{
      if(validMonth(m) && Number.isFinite(volume)){
        production.set(m,{
          month:m, oil:c.phase==='oil' ? volume : 0, gas:c.phase==='gas' ? volume : 0,wells:1,
        });
      }
    };
    for(const [m,volume] of c.series??[]) record(m,volume);
    if(c.last && !production.has(c.last.month)) record(c.last.month,c.last.volume);
  }
  for(const well of completion ? [] : selected ? [selected] : wells){
    const ledger = well.material;
    const rows = new Map();
    for(const [m,oil,gas] of ledger?.series ?? []){
      if(validMonth(m) && Number.isFinite(oil) && Number.isFinite(gas)) rows.set(m,[oil,gas]);
    }
    const last = ledger?.last;
    if(last && validMonth(last.month) && !rows.has(last.month) &&
      Number.isFinite(last.oilBbl) && Number.isFinite(last.gasMcf) &&
      (!ledger.mixedLegacyRate || last.oilBbl>0 || last.gasMcf>0)){
      rows.set(last.month,[last.oilBbl,last.gasMcf]);
    }
    for(const [m,[oil,gas]] of rows){
      const aggregate = production.get(m) ?? {month:m,oil:0,gas:0,wells:0};
      aggregate.oil+=oil;
      aggregate.gas+=gas;
      aggregate.wells++;
      production.set(m,aggregate);
    }
  }
  const finance = new Map();
  const finite = value=>Number.isFinite(value) ? value : null;
  for(const row of game.history ?? []){
    if(validMonth(row.month)){
      finance.set(row.month,{month:row.month,budget:finite(row.budget),net:finite(row.cf)});
    }
  }
  return {
    month, selectedId:selected?.blockId ?? null, completions, completion,
    production:[...production.values()].sort((a,b)=>a.month-b.month),
    latestBreakdown:(game.history ?? []).filter(row=>row.month===month &&
      [row.revenue,row.opex,row.loanPayments].every(Number.isFinite))
      .map(row=>({revenue:row.revenue,opex:row.opex,loanPayments:row.loanPayments,serviceCost:finite(row.serviceCost)})).at(-1) ?? null,
    finance:[...finance.values()].sort((a,b)=>a.month-b.month),
    alerts:{
      strike: Math.max(0,game.strikeMonthsLeft ?? 0),
      storm: Math.max(0,game.stormMonthsLeft ?? 0),
      wells:wells.filter(w=>w.status==='blowout' && w.blowoutMonthsLeft>0)
        .map(w=>({id:w.blockId,months:w.blowoutMonthsLeft})),
    },
  };
}

// Projection conditionnelle d'une demande de traitement. Les réserves réelles
// et les événements de la partie ne sont pas des entrées de ce calcul.
function operationsCapacityForecast(load, scenario, assumptions, capacityFactor){
  const {months,annualDecline,price,annualDiscount} = assumptions;
  const {procCap,routeCap,routeCost,capex} = scenario;
  if(![load.oil,load.liquid,procCap,routeCap,routeCost,capex,price].every(n=>Number.isFinite(n) && n>=0) ||
    load.liquid<load.oil || !Number.isInteger(months) || months<1 || months>120 ||
    !(annualDecline>=0 && annualDecline<1) || !(annualDiscount>=0 && annualDiscount<=1)) return null;
  let handled=0, deferred=0, transport=0, value=-capex;
  const years=[];
  for(let month=1;month<=months;month++){
    const scale=(1-annualDecline)**((month-1)/12);
    const oil=load.oil*scale;
    const liquid=load.liquid*scale;
    const throughput=oil*capacityFactor({oil,liquid,procCap,routeCap});
    handled+=throughput;
    deferred+=oil-throughput;
    transport+=throughput*routeCost;
    value+=throughput*(price-routeCost)/(1+annualDiscount)**(month/12);
    if(month%12===0 || month===months){
      years.push({month,handled,deferred,transport,value,gross:handled*price-transport-capex});
    }
  }
  return {years,...years.at(-1)};
}

if(typeof module!=='undefined') module.exports={operationsSnapshot,operationsHistory,operationsSectionCells,operationsCapacityForecast};
