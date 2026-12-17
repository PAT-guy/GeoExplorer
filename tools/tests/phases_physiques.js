const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(require.resolve('../../index.html'),'utf8');
const ctx={G:{price:80,month:12},gasIdxNow:()=>1,declineFactor:()=>1};
require('node:vm').runInNewContext(html.slice(html.indexOf('function addCompletion('),html.indexOf('function projectWell(')),ctx);
for(const price of [0,20,80]){
  ctx.G.price=price;
  const w={production:0,isGas:false,cum:71,monthsActive:0};
  ctx.addCompletion(w,2,true,1000);
  w.monthsActive++;
  const flow=ctx.recordFlows(w,{prodEffective:0,varOp:10});
  assert.equal(flow.gasMcf,1000);
  assert.equal(flow.oilBbl,0);
  assert.equal(ctx.wellRate(w),0);
  assert.ok(Math.abs(flow.extraRevenue-1000*price*0.18)<1e-8);
  assert.equal(w.material.priorUndivided,71);
  assert.equal(w.comps[1].cumulative,1000);
  const loaded=JSON.parse(JSON.stringify(w));
  ctx.addCompletion(loaded,3,false,40);
  ctx.recordFlows(loaded,{prodEffective:0,varOp:10});
  assert.equal(loaded.material.gasMcf,2000);
  assert.equal(loaded.material.oilBbl,40);
}
console.log('TOUT OK');
