// Série appariée de géologie. Usage : node tools/comparer_bassins.js ancien/index.html nouveau/index.html
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');

(async()=>{
  assert.equal(process.argv.length,4,'Deux chemins index.html sont requis');
  const browser=await chromium.launch();
  try{
    for(const input of process.argv.slice(2)){
      const page=await browser.newPage();
      await page.goto(pathToFileURL(path.resolve(input)).href);
      const cases=await page.evaluate(()=>{
        const rows=[];
        for(const family of ['paris','aquitaine','north_sea','gulf_coast','rift','foreland','fluvial','reef','passive','permian','random']){
          for(const size of [12,20,30]){
            const samples=[];
            for(let i=0;i<30;i++){
              generateGeology(size,family,false,100003+7919*i);
              const mean=key=>blocks.reduce((sum,b)=>sum+b[key],0)/blocks.length;
              samples.push({seed:100003+7919*i,pg:mean('trueProbability'),charge:mean('srcFactor'),
                productive:blocks.filter(b=>b.trueProbability>=0.5).length,
                gas:blocks.filter(b=>b.isGas).length,balance:generateGeology.lastBalance??null});
            }
            rows.push({family,size,samples});
          }
        }
        return rows;
      });
      console.log(JSON.stringify({input,cases}));
      await page.close();
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
