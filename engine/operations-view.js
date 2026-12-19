function createOperationsView(dialog, {read, select, translate, format}){
  const scene = dialog.querySelector('canvas');
  const ctx = scene.getContext('2d');
  const picker = dialog.querySelector('select');
  const heading = dialog.querySelector('[data-ops-heading]');
  const details = dialog.querySelector('[data-ops-details]');
  let rotation = 0, zoom = 1, hitAreas = [], markerHits = [];
  let pickerSignature = '';
  const statusText = status => ({
    producing:translate('En production','Producing'),
    drilling:translate('En forage','Drilling'),
    blowout:translate('Incident','Incident'),
    shut:translate('À l’arrêt','Shut in'),
    closed:translate('Fermé','Closed'),
    depleted:translate('Épuisé','Depleted'),
  })[status] ?? status;
  const labels = {
    heading:translate('Exploitation du champ','Field operations'),
    close:translate('Fermer','Close'),
    rotation:translate('Tourner de 90°','Rotate by 90°'),
    zoomIn:translate('Agrandir','Zoom in'),
    zoomOut:translate('Réduire','Zoom out'),
    picker:translate('Puits et forages','Wells and drilling'),
    producing:statusText('producing'),
    drilling:statusText('drilling'),
    inactive:translate('Autre état','Other status'),
  };
  for(const [key,value] of Object.entries(labels)){
    const el = dialog.querySelector(`[data-ops-label="${key}"]`);
    if(el) el.textContent = value;
  }

  function draw(state, sites){
    const w = scene.clientWidth, h = scene.clientHeight, dpr = window.devicePixelRatio || 1;
    if(!w || !h) return;
    scene.width = Math.round(w*dpr);
    scene.height = Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle = '#18292d';
    ctx.fillRect(0,0,w,h);
    hitAreas = [];
    markerHits = [];
    if(!state.cells.length) return;
    const maxX = Math.max(...state.cells.map(c=>c.x));
    const maxY = Math.max(...state.cells.map(c=>c.y));
    const extent = Math.max(maxX,maxY)+1;
    const a = Math.min((w-32)/(2*extent),(h-50)/extent)*zoom;
    const b = a*0.49;
    const rotate = (x,y) => {
      const pairs = [[x,y],[-y,x],[-x,-y],[y,-x]];
      return pairs[rotation];
    };
    const position = cell => {
      const [x,y] = rotate(cell.x-maxX/2,cell.y-maxY/2);
      return [a*(x-y),b*(x+y)];
    };
    const anchor = state.cells.find(cell=>cell.id===state.selectedBlockId);
    const [panX,panY] = zoom>1 && anchor ? position(anchor) : [0,0];
    const tiles = state.cells.map(cell=>{
      const [x,y] = position(cell);
      return {id:cell.id,x:x-panX+w/2,y:y-panY+h/2,a,b,offshore:cell.offshore};
    }).sort((u,v)=>u.y-v.y);
    for(const tile of tiles){
      const {x,y,id} = tile;
      ctx.beginPath();
      ctx.moveTo(x,y-b); ctx.lineTo(x+a,y); ctx.lineTo(x,y+b); ctx.lineTo(x-a,y); ctx.closePath();
      ctx.fillStyle = tile.offshore ? '#24434e' : '#506056';
      ctx.fill();
      ctx.strokeStyle = tile.offshore ? '#3d6170' : '#708175';
      ctx.lineWidth = 0.75;
      ctx.stroke();
      hitAreas.push(tile);
      if(id===state.selectedBlockId){
        ctx.strokeStyle = '#f3d09c';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    for(const tile of tiles){
      const site = sites.get(tile.id);
      if(!site) continue;
      const {x,y,id} = tile;
      const radius = Math.max(4,Math.min(10,a*.32));
      markerHits.push({id,x,y:y-10,radius:radius+3});
      const color = site.status==='producing' ? '#85dfb3' : site.status==='drilling' ? '#f6bc73' : '#c0c6c6';
      ctx.strokeStyle = '#15272c';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y-10); ctx.stroke();
      ctx.beginPath(); ctx.arc(x,y-10,radius,0,Math.PI*2);
      ctx.fillStyle = color; ctx.fill(); ctx.stroke();
      if(id===state.selectedBlockId){
        ctx.strokeStyle = '#ffe1a3';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x,y-10,radius+4,0,Math.PI*2); ctx.stroke();
      }
    }
  }

  function render(){
    if(!dialog.open) return;
    const state = read();
    const sites = new Map(state.wells.map(w=>[w.blockId,w]));
    for(const job of state.drilling){
      if(!sites.has(job.blockId)) sites.set(job.blockId,{...job,status:'drilling'});
    }
    draw(state,sites);
    const cell = state.cells.find(c=>c.id===state.selectedBlockId);
    const selected = sites.get(state.selectedBlockId);
    const name = c => translate(`Bloc (${c.x}, ${c.y})`,`Block (${c.x}, ${c.y})`);
    const labelsById = new Map(state.cells.map(c=>[c.id,name(c)]));
    const signature = JSON.stringify([...sites].map(([id,site])=>[id,labelsById.get(id),site.status]));
    if(signature!==pickerSignature){
      pickerSignature = signature;
      picker.replaceChildren(new Option(translate('Choisir un puits','Choose a well'),''));
      for(const [id,site] of sites){
        picker.append(new Option(`${labelsById.get(id)} · ${statusText(site.status)}`,String(id)));
      }
    }
    const selectedValue = selected ? String(selected.blockId) : '';
    if(picker.value!==selectedValue) picker.value=selectedValue;
    picker.disabled = !sites.size;
    heading.textContent = cell ? name(cell) : translate('Vue d’ensemble','Field overview');
    const data = selected ? [
      [translate('État','Status'),statusText(selected.status)],
      [translate('Production du mois · huile','Monthly oil'),selected.monthOilBbl==null ? '—' : `${format(selected.monthOilBbl)} bbl`],
      [translate('Production du mois · gaz','Monthly gas'),selected.monthGasMcf==null ? '—' : `${format(selected.monthGasMcf)} Mcf`],
      [translate('Huile cumulée','Cumulative oil'),selected.oilBbl==null ? '—' : `${format(selected.oilBbl)} bbl`],
      [translate('Gaz cumulé','Cumulative gas'),selected.gasMcf==null ? '—' : `${format(selected.gasMcf)} Mcf`],
    ] : [
      [translate('Mois','Month'),format(state.month)],
      [translate('Puits','Wells'),format(state.wells.length)],
      [translate('Forages en cours','Active drilling'),format(state.drilling.length)],
    ];
    details.replaceChildren();
    for(const [label,value] of data){
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = value;
      details.append(dt,dd);
    }
  }

  dialog.querySelector('[data-ops-label="close"]').onclick = () => dialog.close();
  dialog.querySelector('[data-ops-label="rotation"]').onclick = () => { rotation = (rotation+1)%4; render(); };
  dialog.querySelector('[data-ops-label="zoomIn"]').onclick = () => { zoom = Math.min(2.5,zoom*1.25); render(); };
  dialog.querySelector('[data-ops-label="zoomOut"]').onclick = () => { zoom = Math.max(1,zoom/1.25); render(); };
  picker.onchange = () => { select(picker.value==='' ? null : Number(picker.value)); render(); };
  scene.onclick = event => {
    const rect = scene.getBoundingClientRect();
    const x = event.clientX-rect.left, y = event.clientY-rect.top;
    const marker = markerHits.slice().reverse().find(m=>Math.hypot(x-m.x,y-m.y)<=m.radius);
    const tile = hitAreas.slice().reverse().find(t=>Math.abs(x-t.x)/t.a+Math.abs(y-t.y)/t.b<=1);
    const hit = marker ?? tile;
    if(hit){ select(hit.id); render(); }
  };
  new ResizeObserver(render).observe(scene);
  return {open:()=>{
    if(!dialog.open) dialog.showModal();
    render();
  },render};
}
