// V5.231 : la liste des mini-jeux montre les questions à revoir par quiz et « Pour vous » les propose.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br=await chromium.launch(); let ko=0; const ok=(c,m)=>{ if(!c){ko++; console.log('ECHEC',m);} else console.log('ok',m); }; const errs=[];
  for(const lang of ['fr','en']){
    const ctx=await br.newContext({viewport:{width:1100,height:900}}); const pg=await ctx.newPage(); pg.on('pageerror',e=>errs.push(e.message));
    await pg.addInitScript(l=>{try{localStorage.setItem('geoexplorer_tutorialSeen','1'); if(l==='en') localStorage.setItem('geoexplorer_lang','en');}catch(e){}},lang);
    await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(400);
    const r = await pg.evaluate(()=>{ const o={}; localStorage.removeItem('geoexplorer_quiz_miss'); quickRefresh(); o.noneBefore = document.querySelectorAll('.mg-due').length;
      localStorage.setItem('geoexplorer_quiz_miss', JSON.stringify({ lames:{ a:{n:1,ts:1}, b:{n:2,ts:2}, c:{n:1,ts:3} }, faille:{ d:{n:1,ts:4} } })); quickRefresh();
      o.chips = [...document.querySelectorAll('.mg-due')].map(e=>e.closest('button').dataset.quiz+':'+e.textContent);
      o.next = document.getElementById('mgNext').textContent; o.nextVisible = document.getElementById('mgNext').style.display!=='none';
      localStorage.setItem('geoexplorer_quiz_miss', '{}'); quickRefresh(); o.after = document.querySelectorAll('.mg-due').length; return o; });
    ok(r.noneBefore===0, lang+' : aucune pastille sans erreur mémorisée');
    ok(r.chips.length===2 && r.chips.some(c=>/^lames:/.test(c) && /3/.test(c)) && r.chips.some(c=>/^faille:/.test(c) && /1/.test(c)), lang+' : pastilles 3 pour lames, 1 pour faille ('+r.chips.join(' | ')+')');
    ok(r.nextVisible && /3/.test(r.next) && (lang==='fr' ? /à revoir/.test(r.next) : /to review/.test(r.next)), lang+' : « Pour vous » désigne le quiz le plus en retard ('+r.next.slice(0,80)+')');
    ok(r.after===0, lang+' : les pastilles disparaissent quand il n\'y a plus d\'erreur');
    await ctx.close(); }
  ok(errs.length===0,'aucune erreur JS '+JSON.stringify(errs)); await br.close(); console.log(ko?'ECHECS: '+ko:'TOUT OK'); process.exit(ko?1:0); })();
