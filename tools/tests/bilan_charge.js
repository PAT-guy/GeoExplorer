const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(require.resolve('../../index.html'),'utf8');
const context={clamp:(v,a,b)=>Math.max(a,Math.min(v,b))};
require('node:vm').runInNewContext(html.slice(html.indexOf('function thermalYield'),html.indexOf('function computeSystems')),context);
for(const t of [60,105,135,150,240]){
  for(const phase of ['oil','gas','total'])
    assert.ok(Math.abs(context.thermalYield(t-1e-6)[phase]-context.thermalYield(t+1e-6)[phase])<1e-5);
}
for(const n of [0,1,2,3]) for(const G of [0,1,1000]){
  const cap=Array(n).fill(1), pulls=new Map(cap.map((_,i)=>[i,1]));
  const {balance:b,fill}=context.allocateCharge([{k:{},pulls,G,gasShare:0.3}],cap,new Map(cap.map((_,i)=>[i,0.75])));
  assert.ok(Math.abs(b.available-b.accumulated-b.losses-b.remainder)<1e-9);
  for(const phase of [b.oil,b.gas]){
    assert.ok(Math.abs(phase.available-phase.accumulated-phase.losses-phase.remainder)<1e-9);
  }
  assert.ok(Math.abs(b.gas.accumulated-0.3*b.accumulated)<1e-9);
  assert.ok(fill.every(v=>v>=0 && v<=1));
  assert.ok(Math.abs(b.accumulated-Math.min(n,G*0.12))<1e-9);
}
const shared=context.allocateCharge([
  {k:{id:5},G:100,pulls:new Map([[0,1]]),gasShare:0},
  {k:{id:7},G:50,pulls:new Map([[0,1]]),gasShare:1}
],[1],new Map([[0,1]]));
for(const k of shared.kitchens){
  assert.ok(Math.abs(k.available-k.accumulated-k.losses-k.remainder)<1e-9);
}
assert.ok(Math.abs(shared.kitchens[0].accumulated-2/3)<1e-9);
assert.ok(Math.abs(shared.kitchens[1].accumulated-1/3)<1e-9);
console.log('TOUT OK');
