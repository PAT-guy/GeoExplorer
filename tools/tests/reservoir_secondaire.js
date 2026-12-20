const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    await page.goto('file://'+require('node:path').resolve(__dirname,'../../index.html'));
    const result=await page.evaluate(()=>{
      G.advOn=true; G.seedNum=5151;
      const b=blocks[0]={id:0,topOfReservoir:500,tempAtRes:29,gradient:30,horizons:[{},{}],systems:[]};
      const q={ri:1,top:3000,quality:70,thick:30,gas:false,hcFrac:0.6};
      b.systems.push(q);
      const w=buildSystemWell(b,q,'standard',0);
      w.fp.api=30; w.co2={since:0};
      const result=[w.rd.pi,pvtOf(w).Tf,co2State(w).mmp,co2Eligible(w)];
      q.top=700;b.topOfReservoir=3000;
      result.push(!!co2Eligible(buildSystemWell(b,q,'standard',0)));
      return result;
    });
    assert.ok(Math.abs(result[1]-219.2)<0.01);
    assert.deepEqual(result.slice(2),[163.8,null,true]);
    assert.equal(result[0],294);
    console.log('TOUT OK');
  }finally{await browser.close()}
})();
