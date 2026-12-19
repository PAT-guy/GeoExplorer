const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path');
const {run,classify}=require('./run_tests');
test('verdicts, délais et filtres', t=>{
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'geo-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const json=path.join(dir,'report.json');
  for(const [name,code] of Object.entries({ok:'console.log("TOUT OK")',obs:'',slow:'setInterval(()=>{},1000)',sim_lab:'process.exit(1)',bad:'console.log("ECHEC test\\nTOUT OK")'}))
    fs.writeFileSync(path.join(dir,name+'.js'),code);
  const check=(...args)=>run(['--json',json,...args],dir,1000);
  const statuses=()=>JSON.parse(fs.readFileSync(json)).map(r=>r.status);
  assert.equal(check(),1);
  assert.deepEqual(statuses(),['échec','observation','réussi','échec','timeout']);
  assert.equal(check('--liste','--only','o','--skip','slow'),0);
  assert.deepEqual(statuses(),['ignoré','non exécuté','non exécuté','ignoré','ignoré']);
  assert.equal(check('--only','absent'),2);
  assert.equal(check('--only','ok'),0);
  assert.equal(classify('sim_lab',{status:0}),'mesure');
  assert.equal(classify('a',{status:0,stdout:'{"erreurs":["oops"]}'}),'échec');
});
