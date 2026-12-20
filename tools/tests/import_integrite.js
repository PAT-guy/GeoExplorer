const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    await page.goto('file://'+require('node:path').resolve(__dirname,'../../index.html'));
    await page.evaluate(()=>{menuConfig.mode='expert';menuConfig.seed='5151';labOptLaunch()});
    await page.waitForFunction(()=>blocks.length && blocks[0].el);
    const count=await page.evaluate(()=>{
      setSpeed(0);
      const old=blocks, budget=G.budget;
      const data=JSON.stringify(buildPayload());
      let rejected=0;
      for(const mutate of [p=>p.G.wells.push({blockId:-1}),p=>p.G.month=NaN,p=>p.version=99,
          p=>p.blocks[0]._hz[0].k=-1,p=>p.GS++,p=>p.selectedBlock=p.blocks.length,
          p=>p.blocks[0].horizonProduction=[],
          p=>p.blocks[0].horizonProduction={'01':10},
          p=>p.G.wells.push({blockId:0,comps:{}}),
          p=>p.G.wells.push({blockId:0,comps:[null]}),
          p=>p.G.wells.push({blockId:0,comps:[{phase:'oil',ri:0,q0:10,t0:0,cumulative:0,series:[[0,-1]]}]}),
          p=>p.G.wells.push({blockId:0,material:{version:1,since:0,priorUndivided:0,oilBbl:'0',gasMcf:0}}),
          p=>p.G.wells.push({blockId:0,material:{version:1,since:0,priorUndivided:0,oilBbl:5,gasMcf:0,series:[[0,2,0],[0,3,0]]}})]){
        const p=JSON.parse(data); mutate(p); p.G.budget=42;
        try{applyPayload(p)}catch{if(old===blocks && G.budget===budget) rejected++}
      }
      applyPayload(JSON.parse(data)); applyPayload(JSON.parse(data));
      return G.budget===budget ? rejected : -1;
    });
    assert.equal(count,13);
    console.log('TOUT OK');
  }finally{await browser.close()}
})();
