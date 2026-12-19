// Exécution manuelle, hors suite à verdict. Temps en millisecondes.
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch();
  try{
    const url=pathToFileURL(path.resolve(process.argv[2]||'index.html')).href;
    for(const [width,height] of [[390,844],[768,1024],[1366,768]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000});
      await page.goto(url);
      await page.evaluate(()=>{
        menuConfig.mode='expert';menuConfig.gridSize=15;menuConfig.seed='5151';
        document.getElementById('geoSeed').value='5151';
        labOptLaunch();
      });
      await page.waitForFunction(()=>blocks.length===225 && blocks[0].el);
      const samples=await page.evaluate(()=>{
        setSpeed(0);
        const times=[];
        for(let i=0;i<6;i++){
          const a=performance.now();
          generateGeology(15,'paris',false,5151);
          const b=performance.now();
          const json=JSON.stringify(buildPayload());
          const c=performance.now();
          applyPayload(JSON.parse(json));
          const d=performance.now();
          if(i) times.push({geology:b-a,serialize:c-b,restore:d-c,bytes:new Blob([json]).size});
        }
        return times;
      });
      const median=key=>samples.map(s=>s[key]).sort((a,b)=>a-b)[2];
      console.log(JSON.stringify({width,height,chromium:browser.version(),median:Object.fromEntries(Object.keys(samples[0]).map(k=>[k,median(k)])),samples}));
      await page.close();
    }
  }finally{await browser.close()}
})();
