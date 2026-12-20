#!/usr/bin/env node
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const measures = new Set(['sim_equilibrage','mesure_gisements','sim_lab','rendement_puits','diag_guide']);

function classify(name, result) {
  const out = (result.stdout || '') + '\n' + (result.stderr || '');
  if (result.error?.code === 'ETIMEDOUT') return 'timeout';
  if (result.error || result.status !== 0 ||
      /\bECHEC\b(?!\s*:\s*0\b)|\bECHECS?\s*:\s*[1-9]|erreurs[^\[\n]*\[\s*[^\s\]]/.test(out)) return 'échec';
  if (measures.has(name)) return 'mesure';
  return /(?:^|\n)\s*TOUT OK\s*$/.test(out) ? 'réussi' : 'observation';
}

function run(args, dir = path.join(__dirname,'tests'), timeout = 420000) {
  const {values} = require('node:util').parseArgs({args, options:{
    only:{type:'string'}, skip:{type:'string'}, liste:{type:'boolean'}, json:{type:'string'}
  }});
  const rows = fs.readdirSync(dir).filter(f=>f.endsWith('.js') && !f.startsWith('_')).sort()
    .map(file=>({file,status:(values.only && !file.includes(values.only)) ||
      (values.skip && file.includes(values.skip)) ? 'ignoré' : 'non exécuté'}));
  const selected = rows.filter(r=>r.status==='non exécuté');
  const save = ()=>{ if(values.json) fs.writeFileSync(values.json,JSON.stringify(rows,null,2)); };
  save();
  if(!selected.length) { console.error('Sélection vide'); return 2; }
  if(values.liste) { selected.forEach(r=>console.log(r.file)); return 0; }
  let failed = false;
  for(const row of selected) {
    const start = Date.now();
    const result = spawnSync(process.execPath,[path.join(dir,row.file)],{
      cwd:path.dirname(__dirname),encoding:'utf8',timeout,killSignal:'SIGKILL',maxBuffer:64*1024*1024
    });
    row.ms = Date.now()-start;
    row.status = classify(path.basename(row.file,'.js'), result);
    row.exit = result.status;
    if(['échec','timeout'].includes(row.status)) {
      failed = true;
      row.detail = [result.error?.message,result.stderr,result.stdout].filter(Boolean)
        .map(s=>s.slice(-1500)).join('\n');
    }
    console.log(row.file,row.ms+' ms',row.status,row.detail || '');
    save();
  }
  const counts = {};
  for(const row of rows) counts[row.status]=(counts[row.status]||0)+1;
  console.log(counts);
  return failed ? 1 : 0;
}
module.exports={run,classify};
if(require.main===module) process.exitCode=run(process.argv.slice(2));
