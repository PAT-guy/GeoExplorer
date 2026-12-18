// Mesure Chromium. Usage : node tools/benchmark-volume.js [index.html]
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch();
  try{
    const url=pathToFileURL(path.resolve(process.argv[2]||'index.html')).href;
    for(const [width,height] of [[390,844],[768,1024],[1366,768]]){
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:width<1000?2:1,hasTouch:width<1000});
      await page.goto(url);
      await page.evaluate(()=>{
        menuConfig.mode='sandbox'; menuConfig.gridSize=12; menuConfig.seed='5151';
        document.getElementById('geoSeed').value='5151';
        labOptLaunch();
      });
      await page.waitForFunction(()=>blocks.length && blocks[0].el);
      for(const size of [12,20,30]){
        const rows=await page.evaluate(async size=>{
          setSpeed(0);
          generateGeology(size,'paris',false,5151);
          const z=window.__z3d;
          const by=(x,y)=>blocks.find(b=>b.x===x && b.y===y);
          const corner=Math.floor(size/2)-1;
          const percentile=(xs,p)=>[...xs].sort((a,b)=>a-b)[Math.ceil(xs.length*p)-1];
          const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
          const result=[];
          for(const span of [1,4,6]){
            const rect=z.rectFrom(by(corner,corner).id,by(corner+span-1,corner+span-1).id);
            z.Z.model=null;
            z.launch(rect);
            if(!z.Z.model) throw new Error('Modèle indisponible pour '+size+' / '+span);
            document.getElementById('z3dTabVol').click();
            const render=[], interval=[];
            let previous=await frame();
            for(let i=0;i<35;i++){
              const timestamp=await frame();
              z.Z.az=(z.Z.az+12)%360;
              const start=performance.now();
              z.drawVol(z.Z.model);
              if(i>=5){ render.push(performance.now()-start); interval.push(timestamp-previous); }
              previous=timestamp;
            }
            result.push({span,faces:z.Z.model._vol.faces,domNodes:document.querySelectorAll('*').length,
              heapBytes:performance.memory?.usedJSHeapSize??null,
              renderMedianMs:percentile(render,0.5),renderP95Ms:percentile(render,0.95),
              frameMedianMs:percentile(interval,0.5),frameP95Ms:percentile(interval,0.95)});
          }
          return result;
        },size);
        console.log(JSON.stringify({width,height,size,chromium:browser.version(),rows}));
      }
      await page.close();
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
