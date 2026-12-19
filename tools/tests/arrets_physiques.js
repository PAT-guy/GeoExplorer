const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    await page.goto('file://'+require('node:path').resolve(__dirname,'../../index.html'));
    await page.evaluate(()=>{menuConfig.mode='expert';menuConfig.seed='5151';labOptLaunch()});
    await page.waitForFunction(()=>blocks.length && blocks[0].el);
    const results=await page.evaluate(()=>{
      setSpeed(0); G.budget=8e6; G.marketEvents=[]; G.drilling=[]; G.advOn=true;
      G.wells=[0,1].map(id=>blocks[id].well={blockId:id,offshore:!!id,production:1000,comps:[{q0:1000,t0:0}],
        monthsActive:0,status:'producing',isGas:false,rd:{mech:'solgas',pi:200},cum:0,
        fp:{kind:'oil',api:30,sulfur:0.5,gor:500},method:'frac',cost:5e6});
      G.strikeMonthsLeft=1; G.stormMonthsLeft=2;
      return [1,2,3].map(()=>{
        monthTick();
        return [G.wells.map(w=>w.monthsActive),G.wells.map(w=>w.cum),gasState().flaredMcf,G.lastRevenue];
      });
    });
    assert.deepEqual(results[0],[[0,0],[0,0],0,0]);
    assert.deepEqual(results[1][0],[1,0]);
    assert.deepEqual(results[1][1],[1000,0]);
    assert.ok(results[1][2]>0 && results[1][3]>0);
    assert.deepEqual(results[2][0],[2,1]);
    assert.equal(results[2][1][1],1000);
    console.log('TOUT OK');
  }finally{await browser.close()}
})();
