const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(require.resolve('../../index.html'),'utf8');
const ctx={STRAT:[],byXY:x=>x===2?null:{id:x,studies:[]},isMainRes:()=>false,
  getBlockLayerData:b=>[0,50].map(d=>({top:100*b.id+d,thickness:50,confidence:1}))};
require('node:vm').runInNewContext(html.slice(html.indexOf('function volModel('),html.indexOf('function volIso(')),ctx);
for(const w of [1,2,3]){
  const v=ctx.volModel({rect:{x0:0,x1:w-1,y0:0,y1:0,w,h:1}});
  for(let i=0;i<w;i++){
    assert.equal(v.T[0][0][i],[0,100,50][i]);
    assert.equal(v.T[1][0][i]-v.T[0][0][i],50);
    assert.equal(v.C[0][0][i],i===2?0.1:1);
  }
}
ctx.$=()=>({getBoundingClientRect:()=>({left:10,top:20,width:200,height:200})});
require('node:vm').runInNewContext(html.slice(html.indexOf('function pickVol('),html.indexOf('function volLegend(')),ctx);
const q=[{sx:0,sy:0},{sx:10,sy:0},{sx:10,sy:10},{sx:0,sy:10}];
const m={_W:100,_H:100,_vol:{painted:[{q,x:0,y:0},{q,x:1,y:0}]}};
assert.equal(ctx.pickVol(m,{clientX:21,clientY:31}),1);
assert.equal(ctx.pickVol(m,{clientX:35,clientY:45}),null);
console.log('TOUT OK');
