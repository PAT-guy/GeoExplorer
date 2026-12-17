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
          p=>p.blocks[0]._hz[0].k=-1,p=>p.GS++,p=>p.selectedBlock=p.blocks.length]){
        const p=JSON.parse(data); mutate(p); p.G.budget=42;
        try{applyPayload(p)}catch{if(old===blocks && G.budget===budget) rejected++}
      }
      applyPayload(JSON.parse(data)); applyPayload(JSON.parse(data));
      return G.budget===budget ? rejected : -1;
    });
    assert.equal(count,6);
    console.log('TOUT OK');
  }finally{await browser.close()}
})();
