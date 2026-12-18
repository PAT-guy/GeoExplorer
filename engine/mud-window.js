// Densités équivalentes en sg, profondeurs en mètres.
function mudWindow(W,z0,z1,eatonCoefficient){
  let lower=-Infinity, upper=Infinity;
  const sample=z=>{
    const uncertainty=z>W.zopP ? W.u : 0;
    lower=Math.max(lower,W.gpPred(z)+uncertainty);
    upper=Math.min(upper,W.gfPred(z)-(1-eatonCoefficient)*uncertainty);
  };
  if(z1>0){
    for(let z=Math.max(z0,Math.min(10,z1));z<z1;z+=10) sample(z);
    sample(z1);
  }
  const first=Math.ceil((lower-1e-10)*50);
  const last=Math.floor((upper+1e-10)*50);
  const possible=first<=last;
  const suggested=possible ? Math.min(last,Math.max(first,Math.ceil((lower+0.03)*50)))/50
    : Math.round((lower+upper)*25)/50;
  return {lower,upper,possible,suggested};
}

if(typeof module!=='undefined') module.exports={mudWindow};
