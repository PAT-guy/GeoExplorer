const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    await page.goto('file://'+require('node:path').resolve(__dirname,'../../index.html'));
    await page.evaluate(()=>{menuConfig.mode='expert';menuConfig.seed='5151';labOptLaunch()});
    await page.waitForFunction(()=>blocks.length && blocks[0].el && !_autoBusy);
    const results=await page.evaluate(async()=>{
      setSpeed(0);
      const old=blocks, budget=G.budget, before=localStorage.getItem(AUTO_KEY);
      const key='studyCostMult', oldMult=ADV[key];
      const input=document.createElement('input');
      input.id='adv_'+key;
      document.getElementById(input.id)?.remove();
      document.body.append(input);
      input.value=oldMult;
      const p=buildPayload(); p.G.budget=42; p.ADV[key]=1.7;
      const txt=JSON.stringify(p), save=Storage.prototype.setItem;
      const errors=[]; window.alert=m=>errors.push(m);
      Storage.prototype.setItem=function(key,value){
        if(key===AUTO_KEY) throw new DOMException('quota','QuotaExceededError');
        return save.call(this,key,value);
      };
      const rejected=await importGameText(txt);
      const state=[rejected,old===blocks,G.budget===budget,localStorage.getItem(AUTO_KEY)===before,errors[0]?.includes('quota'),ADV[key]===oldMult,Number(input.value)===oldMult];
      Storage.prototype.setItem=save;
      return [...state,await importGameText(txt),G.budget];
    });
    assert.deepEqual(results,[false,true,true,true,true,true,true,true,42]);
    console.log('TOUT OK');
  }finally{await browser.close()}
})();
