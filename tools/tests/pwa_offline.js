const assert = require('node:assert/strict');
const fs = require('node:fs');
const listeners = {};
const origin = 'https://example.org';
const page = new Response('jeu');
const removed = [];
require('node:vm').runInNewContext(fs.readFileSync(require.resolve('../../sw.js'),'utf8'),{
  location:{origin}, URL, Response, fetch:async()=>{throw Error('offline')},
  self:{addEventListener:(k,f)=>listeners[k]=f,clients:{claim(){}}},
  caches:{open:async()=>({match:async r=>r==='./index.html'?page:undefined}),
    keys:async()=>['autre','geoexplorer-v1','geoexplorer-v2'],delete:k=>removed.push(k)}
});
(async()=>{
  let result;
  listeners.activate({waitUntil:p=>result=p});
  await result;
  assert.deepEqual(removed,['geoexplorer-v1']);
  for(const mode of ['navigate','cors','no-cors']){
    listeners.fetch({request:{mode,method:'GET',url:origin+'/absent'},respondWith:p=>result=p});
    if(mode==='navigate') assert.equal(await result,page);
    else assert.equal((await result).status,503);
  }
  console.log('TOUT OK');
})();
