const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(require.resolve('../../index.html'),'utf8');
const ctx={G:{price:80,month:12},gasIdxNow:()=>1,declineFactor:()=>1,horizonRemaining:(b,ri)=>b.capacity[ri]-(b.used[ri]||0),debitHorizon:(b,ri,n)=>b.used[ri]=(b.used[ri]||0)+n};
require('node:vm').runInNewContext(html.slice(html.indexOf('function addCompletion('),html.indexOf('function projectWell(')),ctx);
for(const price of [0,20,80]){
  ctx.G.price=price;
  const b={capacity:{2:1500,3:40},used:{}};
  const w={production:0,isGas:false,cum:71,monthsActive:0};
  ctx.addCompletion(w,2,true,1000);
  w.monthsActive++;
  const flow=ctx.recordFlows(w,{prodEffective:0,varOp:10},b);
  assert.equal(flow.gasMcf,1000);
  assert.equal(flow.oilBbl,0);
  assert.equal(ctx.wellRate(w),0);
  assert.ok(Math.abs(flow.extraRevenue-1000*price*0.18)<1e-8);
  assert.equal(w.material.priorUndivided,71);
  assert.equal(w.comps[1].cumulative,1000);
  const loaded=JSON.parse(JSON.stringify(w));
  ctx.addCompletion(loaded,3,false,40);
  ctx.recordFlows(loaded,{prodEffective:0,varOp:10},b);
  assert.equal(loaded.material.gasMcf,1500);
  assert.equal(loaded.material.oilBbl,40);
  assert.deepEqual(JSON.parse(JSON.stringify(loaded.comps[1].series)),[[12,1000],[12,500]]);
  assert.deepEqual(JSON.parse(JSON.stringify(loaded.material.series)),[[12,0,1000],[12,40,500]]);
}
const geology={
  G:{simple:false}, isRes:()=>false, vipReservesGame:()=>500, reservesUplift:()=>1,
  VIP_BLOCK_KM2:1, VIP_FILL_MED:0.15, VIP_FILL_SD:0.9,
  VIP_RF_GAS:{med:0.65,sd:0.12},VIP_RF_OIL:{med:0.27,sd:0.17},
  clamp:(v,lo,hi)=>Math.max(lo,Math.min(v,hi)),gauss:()=>0,SR:()=>()=>0.5,
  hcSaturationOf:()=>0.6,
  vipVolume:(v,b,gas)=>gas?v.A*v.H*(v.P/100)*v.S/0.0045*35.3147/1000:v.A*v.H*(v.P/100)*v.S/1.2*6.2898
};
require('node:vm').runInNewContext(html.slice(html.indexOf('function horizonReserves('),html.indexOf('// V5.67 : le maintien')),geology);
const block={id:1,cumProd:500,horizons:[{}, {thicknessLocal:20,porosity:15,vshale:20}, {thicknessLocal:40,porosity:15,vshale:20}]};
const first=geology.horizonRemaining(block,1,false);
const second=geology.horizonRemaining(block,2,false);
assert.ok(first>0);
assert.equal(second,2*first);
geology.debitHorizon(block,1,first);
assert.equal(geology.horizonRemaining(block,1,false),0);
assert.equal(geology.horizonRemaining(block,2,false),second);
assert.equal(geology.horizonRemaining(block,null,false),0);
const old={month:19,wells:[{cum:710,production:1000,sidetrackDone:true,comps:[{q0:800},{q0:200}]}]};
ctx.migrateProductionLedger(old);
const firstMigration=JSON.stringify(old);
ctx.migrateProductionLedger(old);
assert.equal(JSON.stringify(old),firstMigration);
const historical=ctx.recordFlows(old.wells[0],{prodEffective:1000,varOp:10},{});
assert.equal(historical.oilBbl,0);
assert.equal(historical.gasMcf,0);
assert.equal(old.wells[0].material.priorUndivided,710);
assert.equal(old.wells[0].material.legacyEquivalent,1000);
Object.assign(ctx.G,{stock:30,stockMax:100,stockPf:0.8});
assert.equal(ctx.stockOil(90,1),20);
assert.equal(ctx.G.stock,100);
assert.equal(ctx.G.stockPf,0.94);
const hybrid={isGas:true,production:1000,monthsActive:1,comps:[]};
ctx.addCompletion(hybrid,3,false,40);
const mixedBlock={capacity:{3:40},used:{}};
const limited=ctx.recordFlows(hybrid,{prodEffective:1000,varOp:10},mixedBlock,{factor:0.25,cost:2});
assert.equal(limited.oilBbl,40);
assert.equal(limited.gasMcf,1000);
assert.equal(limited.processedOilBbl,10);
assert.equal(limited.deferredOilBbl,30);
assert.equal(limited.secondaryTransport,20);
assert.equal(limited.extraOpex,120);
assert.equal(mixedBlock.used[3],40);
Object.assign(ctx,{
  pressureBar: mpa=>Math.round(mpa*100)/10,
  clamp:(n,min,max)=>Math.min(max,Math.max(min,n)),
  DRIVE:{gasdep:{k:1},solgas:{k:0.5}},
  MAINT:{equivMonths:10}
});
const layered={horizons:[{top:2000},{top:3000}],horizonProduction:{0:2000}};
const oil={ri:0,phase:'oil',q0:1000};
const gas={ri:1,phase:'gas',q0:1000};
assert.equal(ctx.completionPressure(layered,oil).currentBar,176.4);
assert.equal(ctx.completionPressure(layered,gas).currentBar,294);
layered.horizonProduction[1]=100000;
assert.ok(Math.abs(ctx.completionPressure(layered,gas).currentBar-35.28)<1e-8);
assert.equal(ctx.completionPressure(layered,oil).currentBar,176.4);
console.log('TOUT OK');
