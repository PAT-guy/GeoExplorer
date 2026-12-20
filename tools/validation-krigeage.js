// Validation hors apprentissage. Usage : node tools/validation-krigeage.js [index.html]
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href);
    for(const family of ['paris','aquitaine','rift','permian']){
      const rows=await page.evaluate(family=>{
        const rows=[];
        for(let i=0;i<30;i++){
          const seed=210001+13171*i;
          const rng=makeRng(seedToInt(String(seed)+'|validation'));
          generateGeology(12,family,false,seed);
          const land=blocks.filter(b=>!b.inSalt && !b.isOffshore);
          for(const layout of ['parallele','transverse','clairseme','dense','aberrant','doublon']){
            const observed=land.filter(b=>{
              if(layout==='parallele') return b.y===3 || b.y===8;
              if(layout==='transverse') return b.x===3 || b.x===8;
              if(layout==='dense') return b.id%3===0;
              return b.id%19===0;
            });
            if(observed.length<3) continue;
            const data=observed.map((b,j)=>({x:b.x,y:b.y,sd:30,v:b.topOfReservoir+30*gauss(rng)+(layout==='aberrant' && j===0 ? 90 : 0)}));
            if(layout==='doublon') data.push({...data[0]});
            const ids=new Set(observed.map(b=>b.id));
            const test=land.filter(b=>!ids.has(b.id));
            const prior=data.reduce((sum,d)=>sum+d.v,0)/data.length;
            const sd0=Math.max(80,Math.sqrt(data.reduce((sum,d)=>sum+(d.v-prior)**2,0)/data.length));
            const predictions=gsKrigeFit(data,test,sd0,{trend:true,lev:0.5});
            for(const side of ['bord','interieur']){
              const total={n:0,krigSquared:0,regionalSquared:0,idwSquared:0,zSquared:0,covered:0};
              test.forEach((b,j)=>{
                const edge=b.x===0 || b.y===0 || b.x===11 || b.y===11;
                if(edge!==(side==='bord')) return;
                let weighted=0,weights=0;
                for(const d of data){
                  const w=1/Math.max(1,(b.x-d.x)**2+(b.y-d.y)**2);
                  weights+=w; weighted+=w*d.v;
                }
                const actual=b.topOfReservoir, p=predictions[j], z=(p.m-actual)/p.sd;
                total.n++;
                total.krigSquared+=(p.m-actual)**2;
                total.regionalSquared+=(prior-actual)**2;
                total.idwSquared+=(weighted/weights-actual)**2;
                total.zSquared+=z*z;
                total.covered+=Math.abs(z)<=1.645?1:0;
              });
              if(total.n) rows.push({seed,layout,side,...total});
            }
          }
        }
        return rows;
      },family);
      console.log(JSON.stringify({family,rows}));
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
