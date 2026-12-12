// V5.243 : audit générique de toutes les fenêtres plein écran (position fixe) : chacune doit rester utilisable quand son contenu dépasse l'écran
// (défilement possible sur la boîte ou sur le voile). Méthode : on force l'affichage, on ajoute un bloc de 3 000 px au contenu, on cherche un conteneur qui défile.
const { chromium } = require('playwright'); const path = require('path');
(async()=>{ const br = await chromium.launch(); const pg = await (await br.newContext({ viewport:{ width:390, height:560 }, hasTouch:true, isMobile:true })).newPage(); const errs = [];
  pg.on('pageerror', e=>errs.push(e.message)); await pg.addInitScript(()=>{ try{ localStorage.setItem('geoexplorer_tutorialSeen','1'); localStorage.setItem('geoexplorer_played','1'); }catch(e){} });
  await pg.goto('file://'+path.resolve(__dirname,'../../index.html')); await pg.waitForTimeout(600);
  const R = await pg.evaluate(()=>{ const out = [], vh = innerHeight; const cands = [...document.querySelectorAll('body *')].filter(el=>{ const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.position==='fixed' && (el.id || el.className) && (cs.inset==='0px' || (cs.top==='0px' && cs.left==='0px' && cs.right==='0px' && cs.bottom==='0px') || (parseFloat(cs.width) >= innerWidth-2 && parseFloat(cs.height) >= vh-2) || r.width>=innerWidth-2 && r.height>=vh-2) || (cs.display==='none' && cs.position==='fixed' && el.querySelector(':scope > *')); });
    const seen = new Set();
    cands.forEach(el=>{ const id = el.id || el.className; if(seen.has(id) || /^(coachTag|toast|calcFab|hdr|guideBar)/.test(id)) return; seen.add(id);
      const prev = { d:el.style.display, cls:el.className }; el.style.setProperty('display','flex','important'); el.classList.add('open');
      const box = el.firstElementChild || el, filler = document.createElement('div'); filler.style.cssText = 'height:3000px;flex:none;'; filler.setAttribute('data-filler','1'); box.appendChild(filler);
      const chain = []; for(let n = filler.parentElement; n; n = n.parentElement){ chain.push(n); if(n===el) break; }
      const scrolls = chain.some(n=>{ const cs = getComputedStyle(n); return /(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 4; });
      const innerScroll = [...el.querySelectorAll('*')].some(n=>n!==filler && /(auto|scroll)/.test(getComputedStyle(n).overflowY));
      const bottomReach = (()=>{ const sc = chain.find(n=>/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 4); return !!sc; })();
      out.push({ id, scrolls: scrolls || innerScroll, role:el.getAttribute('role')||'' });
      filler.remove(); el.style.display = prev.d; el.className = prev.cls; });
    return out; });
  const bad = R.filter(x=>!x.scrolls); console.log('fenêtres inspectées : '+R.length); console.log('SANS défilement quand le contenu dépasse l\'écran ('+bad.length+') :'); bad.forEach(b=>console.log('  - '+b.id)); console.log('erreurs JS :', errs.length); await br.close(); })();
