const assert = require('node:assert/strict');
const fs = require('node:fs');
const listeners = {};
const origin = 'https://example.org';
const page = new Response('jeu');
const removed = [];
const worker=fs.readFileSync(require.resolve('../../sw.js'),'utf8');
const active=require('node:vm').runInNewContext(worker+'\nCACHE',{
  location:{origin}, URL, Response, fetch:async()=>{throw Error('offline')},
  self:{addEventListener:(k,f)=>listeners[k]=f,clients:{claim(){}}},
  caches:{open:async()=>({match:async r=>r==='./index.html'?page:undefined}),
    keys:async()=>['autre','geoexplorer-v0',active],delete:k=>removed.push(k)}
});
(async()=>{
  let result;
  listeners.activate({waitUntil:p=>result=p});
  await result;
  assert.match(active,/^geoexplorer-v[1-9]\d*$/);
  assert.deepEqual(removed,['geoexplorer-v0']);
  for(const mode of ['navigate','cors','no-cors']){
    listeners.fetch({request:{mode,method:'GET',url:origin+'/absent'},respondWith:p=>result=p});
    if(mode==='navigate') assert.equal(await result,page);
    else assert.equal((await result).status,503);
  }
  console.log('TOUT OK');
})();
