const assert=require('node:assert/strict');
const fs=require('node:fs');
const {runInNewContext}=require('node:vm');
const html=fs.readFileSync(require.resolve('../../index.html'),'utf8');
const env={G:{sectionsHistory:[{a:0,b:2}]},guideFirstPick:()=>null,
  blocks:Array.from({length:6},(_,id)=>({id,x:id,y:0,estimate:{structPos:100-id},
    studies:id<=2?[{type:'seismic2d'}]:[]}))};
const start=html.indexOf('function guideSuggestedSection(');
runInNewContext(html.slice(start,html.indexOf('function guideDo(',start)),env);
assert.equal(env.guideSuggestedSection().A.id,3);
assert.notEqual(env.guideSuggestedSection().B.id,3);
env.blocks.forEach(b=>b.studies=[{type:'seismic2d'}]);
assert.equal(env.guideSuggestedSection(),null);
console.log('TOUT OK');
