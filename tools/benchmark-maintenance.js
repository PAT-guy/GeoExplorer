// Exécution manuelle. Compare des champs déjà en production à graines appariées.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const count = Number(process.argv[2] ?? 30);
const months = Number(process.argv[3] ?? 180);
if(!Number.isInteger(count) || count<1 || !Number.isInteger(months) || months<60 || months>360){
  throw new Error('Usage : node tools/benchmark-maintenance.js [nombre de graines] [60 à 360 mois]');
}

const policies = ['reference','sans-remplacement','entretien','remplacement','entretien-et-remplacement'];
const basins = ['paris','aquitaine','passive','north_sea','gulf_coast'];

(async()=>{
  const browser = await chromium.launch();
  try{
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>localStorage.setItem('geoexplorer_tutorialSeen','1'));
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    const runs = await page.evaluate(({count,months,policies,basins})=>{
      const results = [];
      const realUpdateHud=updateHud;
      const realRenderFinance=renderFinancePanel;
      const realEnd=checkEndConditions;
      const realAlert=showGameAlert;
      const realSparkline=drawSparkline;
      const realAccident=triggerAccident;
      for(let index=0;index<count;index++){
        const seed=(index+1)*97+5;
        const basin=basins[index%basins.length];
        Object.assign(menuConfig,{mode:'expert',basinType:basin,gridSize:8,
          offshore:index%2===0,financeMode:true,seed,daily:null});
        LABOPT=labNormOpt({...LAB_DEFAULT_OPT,advfluids:true,finance:true});
        startGame();
        setSpeed(0);
        G.budget=20e6;
        G.stormMonthsLeft=0;
        G.sellMode='sell';
        G.infraOn=true;
        G.advOn=true;

        // Portefeuille de départ contrôlé. Les coûts, fluides et réserves
        // du mois sont ensuite calculés par les fonctions normales du jeu.
        const ranked=blocks.filter(block=>!block.inSalt && !block.res)
          .sort((a,b)=>b.trueProbability-a.trueProbability);
        const land=ranked.filter(block=>!block.isOffshore).slice(0,3);
        const offshore=ranked.find(block=>block.isOffshore);
        const sites=offshore ? [...land,offshore] : land;
        for(const [slot,block] of sites.entries()){
          const q0=[2400,6500,14500,17000][slot]*(.75+.1*(index%5));
          const well={
            blockId:block.id,method:'vertical',equip:'standard',cost:2e6,wi:1,
            offshore:block.isOffshore,isGas:block.isGas,status:'producing',
            production:q0,comps:[{q0,t0:0}],monthsActive:0,cum:0,month:0,
            wp:waterParams(block,false),fp:fluidParams(block,false),
          };
          well.rd=driveParams(block,well.fp,false);
          block.well=well;
          G.wells.push(well);
        }
        if(G.wells.length<2) throw new Error(`Champ initial insuffisant pour la graine ${seed}`);
        const initial=JSON.stringify(buildPayload());

        for(const policy of policies){
          applyPayload(JSON.parse(initial),false);
          setSpeed(0);
          const plan=policy==='remplacement' || policy==='entretien-et-remplacement';
          const service=policy==='entretien' || policy==='entretien-et-remplacement';
          if(policy!=='reference') operationsEquipment('enable',G.wells[0].blockId);
          if(service) for(const well of G.wells) operationsService(well.blockId);
          const run={seed,basin,policy,initialWells:G.wells.length,blowouts:0,workMonths:0,serviceCost:0,
            replacements:0,overdraftMonths:0,maxStockError:0,maxOilError:0,maxGasError:0,
            maxReserveOverrun:0,oil:0,gas:0};
          updateHud=()=>{};
          renderFinancePanel=()=>{};
          checkEndConditions=()=>{};
          showGameAlert=()=>{};
          drawSparkline=()=>{};
          triggerAccident=(well,type)=>{
            if(type==='blowout') run.blowouts++;
            realAccident(well,type);
          };
          try{
            for(let turn=0;turn<months;turn++){
              if(plan){
                for(const well of G.wells){
                  if(well.status==='producing' && equipmentFactor(well)<=.9){
                    const wasScheduled=well.equipmentReplacementMonth!=null;
                    operationsEquipment('replace',well.blockId);
                    if(!wasScheduled && well.equipmentReplacementMonth!=null) run.replacements++;
                  }
                }
              }
              const previous=G.wells.map(well=>[well.material?.oilBbl ?? 0,well.material?.gasMcf ?? 0]);
              monthTick();
              const flows=G.lastOperationsFlows;
              const stock=flows?.deferredStock;
              if(stock) run.maxStockError=Math.max(run.maxStockError,Math.abs(
                stock.opening+flows.deferredBbl-stock.released-stock.lost-stock.closing));
              run.serviceCost+=G.history.at(-1)?.serviceCost ?? 0;
              if(G.budget<0) run.overdraftMonths++;
              for(const [i,well] of G.wells.entries()){
                if(equipmentWorkActive(well)) run.workMonths++;
                const ledger=well.material;
                const current=ledger?.last?.month===G.month ? ledger.last : null;
                run.maxOilError=Math.max(run.maxOilError,Math.abs(
                  (ledger?.oilBbl ?? 0)-previous[i][0]-(current?.oilBbl ?? 0)));
                run.maxGasError=Math.max(run.maxGasError,Math.abs(
                  (ledger?.gasMcf ?? 0)-previous[i][1]-(current?.gasMcf ?? 0)));
                const block=blocks[well.blockId];
                const ri=well.deepSystem;
                const produced=ri==null ? (block.cumProd ?? 0) : (block.horizonProduction?.[ri] ?? 0);
                const cap=horizonReserves(block,ri,well.isGas);
                if(Number.isFinite(cap)) run.maxReserveOverrun=Math.max(run.maxReserveOverrun,produced-cap);
              }
            }
          } finally {
            updateHud=realUpdateHud;
            renderFinancePanel=realRenderFinance;
            checkEndConditions=realEnd;
            showGameAlert=realAlert;
            drawSparkline=realSparkline;
            triggerAccident=realAccident;
          }
          run.cash=G.budget;
          run.oil=G.wells.reduce((sum,well)=>sum+(well.material?.oilBbl ?? 0),0);
          run.gas=G.wells.reduce((sum,well)=>sum+(well.material?.gasMcf ?? 0),0);
          run.replacementCost=G.wells.reduce((sum,well)=>sum+(well.equipmentSpend ?? 0),0);
          results.push(run);
        }
      }
      return results;
    },{count,months,policies,basins});
    assert.deepEqual(errors,[]);
    const numerics = ['cash','oil','gas','maxStockError','maxOilError','maxGasError','maxReserveOverrun'];
    for(const run of runs){
      assert.ok(numerics.every(key=>Number.isFinite(run[key])),JSON.stringify(run));
      assert.ok(Math.max(run.maxStockError,run.maxOilError,run.maxGasError,run.maxReserveOverrun)<1e-5,JSON.stringify(run));
    }
    const byPolicyAndSeed = new Map(runs.map(run=>[`${run.policy}:${run.seed}`,run]));
    const comparedWith = {
      reference:'reference', 'sans-remplacement':'reference', entretien:'sans-remplacement',
      remplacement:'sans-remplacement', 'entretien-et-remplacement':'entretien',
    };
    const average = values=>values.reduce((sum,value)=>sum+value,0)/values.length;
    const quantile = (values,p)=>{
      const sorted=values.slice().sort((a,b)=>a-b);
      const position=(sorted.length-1)*p;
      const low=Math.floor(position);
      return sorted[low]+(position-low)*(sorted[Math.ceil(position)]-sorted[low]);
    };
    const summary = policies.map(policy=>{
      const group=runs.filter(run=>run.policy===policy);
      const deltaAgainst = baseline=>group.map(run=>run.cash-byPolicyAndSeed.get(`${baseline}:${run.seed}`).cash);
      const delta=deltaAgainst('reference');
      const paired=deltaAgainst(comparedWith[policy]);
      return {
        policy,cashDeltaMedian:quantile(delta,.5),cashDeltaP10:quantile(delta,.1),cashDeltaP90:quantile(delta,.9),
        wins:delta.filter(value=>value>0).length,
        pairedBaseline:comparedWith[policy],pairedWins:paired.filter(value=>value>0).length,
        pairedDeltaMedian:quantile(paired,.5),
        blowouts:group.reduce((sum,run)=>sum+run.blowouts,0),
        replacements:group.reduce((sum,run)=>sum+run.replacements,0),
        workMonths:group.reduce((sum,run)=>sum+run.workMonths,0),
        averageServiceCost:average(group.map(run=>run.serviceCost)),
        averageReplacementCost:average(group.map(run=>run.replacementCost)),
      };
    });
    console.log(JSON.stringify({count,months,runs:runs.length,summary,detail:runs},null,2));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
