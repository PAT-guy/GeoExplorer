const {chromium} = require('playwright');
const {pathToFileURL} = require('node:url');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const file of process.argv.slice(2)){
   const pg=await browser.newPage(); await pg.goto(pathToFileURL(path.resolve(file)).href);
   const result=await pg.evaluate(()=>{
    ROSE_V=3;
    const basins=['paris','permian','rift','north_sea','aquitaine','passive','gulf_coast','foreland','hydrogen','helium'];
    return [8100,900719].map(offset=>{
     const totals={};let parisHigh=0,parisN=0,maxResidual=0;
     const check=()=>{ for(const q of [generateGeology.lastBalance.oil,generateGeology.lastBalance.gas]){
       maxResidual=Math.max(maxResidual,Math.abs(q.available-q.accumulated-q.losses-q.remainder));
     } };
     for(const [i,bt] of basins.entries()) for(let s=0;s<6;s++){
      generateGeology(12,bt,false,offset+s*17+i*1009);check();
      for(const b of blocks){
       if(b.inSalt)continue;
       const t=totals[b.faultRole||'plain']??={n:0,pg:0,fed:0};
       t.n++;t.pg+=b.trueProbability;t.fed+=Number(b.srcFactor>0);
      }
     }
     for(let i=1;i<=5;i++){
      generateGeology(12,'paris',false,offset-8100+i);check();
      parisN+=blocks.length;parisHigh+=blocks.filter(b=>b.trueProbability>0.4).length;
     }
     const mean=t=>t.pg/t.n;
     return {offset,totals,trapRatio:mean(totals.piege)/mean(totals.plain),
      drainRatio:mean(totals.drain)/mean(totals.plain),paris:parisHigh/parisN,maxResidual};
    });
   });
   console.log(JSON.stringify({file,result}));await pg.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
