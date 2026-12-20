function createOperationsView(dialog, {read, readHistory, select, translate, format, operate, manage, openWell, service, interventions, openVolume, equipment}){
  const scene = dialog.querySelector('canvas');
  const ctx = scene.getContext('2d');
  const terrain = document.createElement('canvas');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let animation = 0;
  const picker = dialog.querySelector('#operationsPicker');
  const mode = dialog.querySelector('#operationsMode');
  const depthLegend = dialog.querySelector('.operations-depth-legend');
  const volumeButton = depthLegend.querySelector('[data-ops-label="volume"]');
  const fieldLegend = dialog.querySelector('.operations-legend');
  const gridButton = fieldLegend.querySelector('[data-ops-label="grid"]');
  let showGrid = true;
  const sectionPanel = dialog.querySelector('.operations-section');
  const sectionAxis = sectionPanel.querySelector('#operationsSectionAxis');
  const sectionDepth = sectionPanel.querySelector('#operationsDepthWindow');
  const sectionUncertainty = sectionPanel.querySelector('#operationsUncertainty');
  const sectionRoofOnly = sectionPanel.querySelector('#operationsRoofOnly');
  const sectionCanvas = sectionPanel.querySelector('canvas');
  let sectionCells = [], sectionFaults = [], sectionTies = [];
  let sectionSignature = '';
  const facilityPanel = dialog.querySelector('.operations-facilities');
  const dashboardPanel = dialog.querySelector('.operations-dashboard');
  const dashboard = createOperationsDashboard(dashboardPanel,{
    readHistory,translate,format,
    selectWell:id=>{ select(id); render(); picker.focus(); },
  });
  const layersPanel = dialog.querySelector('[data-ops-layers]');
  const completionsPanel = dialog.querySelector('[data-ops-completions]');
  const diagnostic = dialog.querySelector('.operations-diagnostic');
  const wellButton = dialog.querySelector('[data-ops-label="openWell"]');
  const heading = dialog.querySelector('[data-ops-heading]');
  const details = dialog.querySelector('[data-ops-details]');
  let rotation = 0, zoom = 1, hitAreas = [], markerHits = [];
  let offsetX = 0, offsetY = 0, centerSelection = false;
  let activeBlock = null, redrawMap = ()=>{};
  let pickerSignature = '', facilitiesSignature = '', diagnosticSignature = '';
  const statusText = status => ({
    producing:translate('En production','Producing'),
    drilling:translate('En forage','Drilling'),
    awaiting:translate('En attente d’appareil','Waiting for rig'),
    blowout:translate('Incident','Incident'),
    shut:translate('À l’arrêt','Shut in'),
    maintenance:translate('En remplacement','Under replacement'),
    closed:translate('Fermé','Closed'),
    depleted:translate('Épuisé','Depleted'),
  })[status] ?? status;
  const symbols = {
    producing:['#85dfb3','pump'],
    drilling:['#f6bc73','derrick'],
    awaiting:['#f6bc73','…'],
    blowout:['#ffaca0','!'],
    shut:['#d4dcdc','Ⅱ'],
    maintenance:['#e8bf82','Ⅱ'],
    closed:['#d4dcdc','×'],
    depleted:['#d4dcdc','↓'],
  };
  const labels = {
    heading:translate('Exploitation du champ','Field operations'),
    close:translate('Fermer','Close'),
    rotation:translate('Tourner de 90°','Rotate by 90°'),
    zoomIn:translate('Agrandir','Zoom in'),
    zoomOut:translate('Réduire','Zoom out'),
    reset:translate('Vue générale','Fit field'),
    grid:translate('Grille','Grid'),
    camera:translate('Carte du champ. Flèches pour déplacer, plus et moins pour zoomer, 0 pour recadrer.',
      'Field map. Arrow keys pan, plus and minus zoom, 0 fits the field.'),
    blowout:statusText('blowout'),
    shut:statusText('shut'),
    maintenance:statusText('maintenance'),
    closed:statusText('closed'),
    depleted:statusText('depleted'),
    picker:translate('Puits et forages','Wells and drilling'),
    producing:statusText('producing'),
    drilling:statusText('drilling'),
    awaiting:statusText('awaiting'),
    mode:translate('Vue','View'),
    field:translate('Champ','Field'),
    structure:translate('Toit du réservoir','Reservoir top'),
    section:translate('Coupe des études acquises','Acquired survey section'),
    volume:translate('Ouvrir le volume sismique acquis','Open acquired seismic volume'),
    sectionAxis:translate('Orientation','Orientation'),
    sectionEW:translate('Ouest–est','West–east'),
    sectionNS:translate('Nord–sud','North–south'),
    sectionValues:translate('Voir les horizons par bloc','Show horizons by block'),
    sectionDepth:translate('Profondeur affichée','Displayed depth'),
    sectionUncertainty:translate('Bandes d’incertitude','Uncertainty bands'),
    sectionRoofOnly:translate('Toit et repères du puits','Roof and well markers'),
    facilities:translate('Installations','Facilities'),
    dashboard:translate('Tableau de bord','Dashboard'),
    dashboardTitle:translate('Production et trésorerie','Production and cash'),
    historyRange:translate('Période','Period'),
    range12:translate('12 mois','12 months'),
    range24:translate('24 mois','24 months'),
    range60:translate('60 mois','60 months'),
    range120:translate('120 mois','120 months'),
    historyValues:translate('Voir les valeurs par mois','Show monthly values'),
    completionScope:translate('Production affichée','Production scope'),
    historyNote:translate('Les volumes proviennent des registres disponibles. Une lacune indique une valeur non enregistrée. Les courbes financières concernent tout le champ.',
      'Volumes come from available ledgers. A gap indicates an unrecorded value. The financial charts cover the entire field.'),
    compare:translate('Comparer les puits du mois','Compare wells this month'),
    openWell:translate('Ouvrir la fiche de gestion','Open well management'),
    watch:translate('Arrêts et incidents constatés','Recorded active stoppages and incidents'),
    pad:translate('Appareil de forage','Drilling pad'),
    satellite:translate('Liaison de puits satellite','Satellite well link'),
    depthLegend:translate('Relief relatif amplifié · trait plein diagraphie · pointillés estimation · gris sans étude',
      'Exaggerated relative relief · solid outline well log · dashed estimate · grey unsurveyed'),
  };
  for(const [key,value] of Object.entries(labels)){
    const el = dialog.querySelector(`[data-ops-label="${key}"]`);
    if(el) el.textContent = value;
  }

  scene.setAttribute('aria-label',labels.camera);
  wellButton.onclick = ()=>{
    if(activeBlock==null) return;
    dialog.close();
    openWell(activeBlock);
  };

  function drawSymbol(x,y,size,status){
    const [color,glyph] = symbols[status] ?? ['#c0c6c6','·'];
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1,size*.17);
    if(glyph==='pump' || glyph==='derrick'){
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(size,size);
      ctx.lineWidth = .16;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      if(glyph==='pump'){
        ctx.moveTo(-.8,.58); ctx.lineTo(.8,.58);
        ctx.moveTo(-.32,.58); ctx.lineTo(.04,-.48); ctx.lineTo(.45,.58);
        ctx.moveTo(-.8,-.25); ctx.lineTo(.57,-.61); ctx.lineTo(.83,-.2); ctx.lineTo(.83,.58);
      } else {
        ctx.moveTo(-.65,.65); ctx.lineTo(-.15,-.72); ctx.lineTo(.15,-.72); ctx.lineTo(.65,.65);
        ctx.moveTo(-.65,.65); ctx.lineTo(.42,.65); ctx.lineTo(-.34,-.16); ctx.lineTo(.34,-.16);
      }
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.font = 'bold '+Math.round(size*1.65)+'px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph,x,y);
    }
  }

  function polygon(points,color){
    ctx.beginPath();
    points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function deck(offshore,ready){
    if(offshore){
      polygon([[-.8,-.25],[-.65,-.25],[-.65,.42],[-.8,.49]],'#74868d');
      polygon([[.58,-.2],[.73,-.28],[.73,.35],[.58,.44]],'#74868d');
      polygon([[-.08,.22],[.08,.22],[.08,.84],[-.08,.76]],'#a1aeb0');
    }
    const tone = ready ? '#ab8d62' : '#817c70';
    polygon([[-1,-.25],[0,.25],[0,.51],[-1,.01]],tone);
    polygon([[0,.25],[1,-.25],[1,.01],[0,.51]],'#625e52');
    polygon([[-1,-.25],[0,-.75],[1,-.25],[0,.25]],ready ? '#d9ac72' : '#aca497');
  }

  function drawEquipment(tile,site,pad,radius,time){
    const drilling = site?.status==='drilling';
    const ready = pad ? pad.ready : site && !['awaiting','closed','depleted'].includes(site.status);
    const offshore = tile.offshore;
    const activity = time && site?.moving ? Math.sin(time/240) : 0;
    ctx.save();
    ctx.translate(tile.x,tile.y);
    ctx.scale(radius,radius);
    deck(offshore,ready);
    if(drilling){
      ctx.strokeStyle = '#f6bc73';
      ctx.lineWidth = .13;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-.62,-.28); ctx.lineTo(-.16,-2.16); ctx.lineTo(.13,-2.16); ctx.lineTo(.62,-.28);
      ctx.moveTo(-.62,-.28); ctx.lineTo(.4,-1.11); ctx.lineTo(-.39,-1.11); ctx.lineTo(.62,-.28);
      ctx.stroke();
      ctx.strokeStyle = '#edf0df';
      ctx.beginPath();
      ctx.moveTo(0,-2.12); ctx.lineTo(0,-.42-.35*(time ? Math.sin(time/210)**2 : 0));
      ctx.stroke();
    } else if(site?.status==='producing' && !site.isGas && !offshore){
      polygon([[-.4,-.23],[-.05,-1.1],[.24,-1.1],[.52,-.23]],'#719e9c');
      ctx.translate(.11,-1.12);
      ctx.rotate(activity*.25);
      polygon([[-.92,-.13],[.58,-.18],[.81,-.03],[.72,.23],[-.9,.05]],'#99d7ba');
    } else if(site?.status==='producing' || site?.status==='shut' || site?.status==='maintenance'){
      polygon([[-.48,-.4],[-.34,-.88],[.48,-.57],[.45,-.22]],'#5b8b8b');
      polygon([[-.34,-.88],[.03,-1.08],[.64,-.77],[.48,-.57]],'#93c3bd');
      polygon([[.48,-.57],[.64,-.77],[.61,-.42],[.45,-.22]],'#476c77');
      if(site.reinjectsGas){
        ctx.strokeStyle = '#8ed6ff';
        ctx.lineWidth = .15;
        ctx.beginPath();
        ctx.moveTo(-.62,-.3); ctx.lineTo(-.62,-.87); ctx.lineTo(-.34,-1.02);
        ctx.stroke();
      }
      if(site.moving){
        ctx.fillStyle = '#b2ecbd';
        ctx.globalAlpha = .68+activity*.28;
        ctx.fillRect(.31,-.57,.14,.12);
      }
    }
    ctx.restore();
  }

  const temperate = {
    land:['#7a8965','#758462','#798763','#71825f','#768963'],
    sea:['#326170','#315e6e','#305d6b','#336372'],
    shore:'#ceba81', soil:'#50513d', detail:'#d5d7983b',
  };
  const landscapes = {
    paris:{...temperate, land:['#788664','#81895f','#87946b','#78855c','#929269']},
    permian:{...temperate, land:['#a68b66','#a18e66','#af946b','#a08861'],
      shore:'#ddbd8b',soil:'#6e5743',detail:'#d7b38466'},
    aquitaine:{...temperate, land:['#657d59','#72825d','#7a8b61','#6b7c55'],soil:'#454e3b'},
    north_sea:{...temperate, land:['#718477','#748679','#768475','#687e71'],
      sea:['#365663','#345767','#375b69','#335864'],shore:'#bab493',soil:'#45534b'},
    gulf_coast:{...temperate, land:['#7c9065','#81916b','#6d875e','#738863'],
      sea:['#33696e','#306571','#316571','#347075'],shore:'#d5c49b',soil:'#4b5541'},
  };
  const tileCorners = [[0,-1],[1,0],[0,1],[-1,0]];
  const edgeNeighbors = [[0,-1],[1,0],[0,1],[-1,0]];

  function surfaceCorners(tile){
    return tileCorners.map(([u,v])=>[tile.x+u*tile.a,tile.y+v*tile.b]);
  }

  function surfaceEdges(tile,grid){
    const points = surfaceCorners(tile);
    const neighbors = edgeNeighbors.map(([u,v])=>grid.get(`${tile.u+u},${tile.v+v}`));
    return {points,neighbors};
  }

  function drawSurface(tile,grid,landscape){
    const {x,y,a,b,offshore,id} = tile;
    const {points,neighbors} = surfaceEdges(tile,grid);
    const thickness = Math.min(13,a*.29);
    for(const i of [1,2]){
      if(neighbors[i]) continue;
      const p = points[i], q = points[i+1];
      polygon([p,q,[q[0],q[1]+thickness],[p[0],p[1]+thickness]],
        offshore ? (i===1 ? '#234552' : '#1f3a46') : landscape.soil);
      if(!offshore){
        const depth = thickness*.28;
        polygon([p,q,[q[0],q[1]+depth],[p[0],p[1]+depth]],i===1 ? '#697454' : '#59664d');
      }
    }
    const palette = offshore ? landscape.sea : landscape.land;
    polygon(points,palette[(id*37+Math.floor(id/3))%palette.length]);
    ctx.save();
    ctx.clip();
    for(let i=0;i<5;i++){
      const seed = Math.imul(id+1,0x45d9f3b)^Math.imul(i+1,0x27d4eb2d);
      const u = (seed&255)/255-.5;
      const v = ((seed>>>8)&255)/255-.5;
      const size = .07+((seed>>>16)&15)*.01;
      const px = x+a*(u+v), py = y+b*(u-v);
      if(offshore){
        ctx.strokeStyle = i%2 ? '#9adddc24' : '#163d4b28';
        ctx.lineWidth = Math.max(.65,a*.019);
        ctx.beginPath();
        ctx.ellipse(px,py,a*(.10+i*.019),b*.037,0,.2,2.8);
        ctx.stroke();
      } else {
        ctx.fillStyle = [landscape.detail,'#405b431f','#8d805732','#dde4ae16','#425f4226'][i];
        ctx.beginPath();
        ctx.ellipse(px,py,a*size,b*(.07+size*.36),-.18+u*.36,0,Math.PI*2);
        ctx.fill();
      }
    }
    ctx.restore();
    for(let i=0;i<4;i++){
      const coast = neighbors[i] && neighbors[i].offshore!==offshore;
      const [x0,y0] = points[i], [x1,y1] = points[(i+1)%4];
      if(coast){
        const inset = offshore ? .19 : .26;
        polygon([[x0,y0],[x1,y1],[x1+(x-x1)*inset,y1+(y-y1)*inset],
          [x0+(x-x0)*inset,y0+(y-y0)*inset]],offshore ? '#66aaaa7a' : landscape.shore);
      }
      if(!coast && neighbors[i] && !showGrid) continue;
      ctx.strokeStyle = coast ? '#d3c99e' : offshore ? '#9bdddb20' : '#e1e9be34';
      ctx.lineWidth = coast ? 1 : .65;
      ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke();
    }
  }

  function drawEquipmentShadow(tile,radius,tall){
    const {x,y} = tile;
    const length = radius*(tall ? 2 : 1.15);
    ctx.save();
    ctx.translate(x+length*.34,y+length*.24);
    ctx.rotate(.26);
    for(const scale of [1,.77]){
      ctx.beginPath();
      ctx.ellipse(0,0,length*.75*scale,radius*.36*scale,0,0,Math.PI*2);
      ctx.fillStyle = tile.offshore ? '#09293636' : '#1b2c243e';
      ctx.fill();
    }
    ctx.restore();
  }

  function draw(state, sites, depthRange, showFacilities){
    cancelAnimationFrame(animation);
    if(!dialog.open) return;
    const showDepth = !!depthRange;
    const w = scene.clientWidth, h = scene.clientHeight, dpr = window.devicePixelRatio || 1;
    if(!w || !h) return;
    scene.width = Math.round(w*dpr);
    scene.height = Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(showDepth) ctx.fillStyle = '#18292d';
    else {
      const backdrop = ctx.createLinearGradient(0,0,w*.45,h);
      backdrop.addColorStop(0,'#1b3037');
      backdrop.addColorStop(1,'#101d24');
      ctx.fillStyle = backdrop;
    }
    ctx.fillRect(0,0,w,h);
    hitAreas = [];
    markerHits = [];
    if(!state.cells.length) return;
    const maxX = Math.max(...state.cells.map(c=>c.x));
    const maxY = Math.max(...state.cells.map(c=>c.y));
    const extent = Math.max(maxX,maxY)+1;
    const relief = showDepth ? Math.min(h*0.18,68)*zoom : 0;
    const a = Math.max(1,Math.min((w-32)/(2*extent),(h-50-relief)/extent))*zoom;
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
    if(centerSelection && anchor){
      const [x,y] = position(anchor);
      offsetX = -x;
      offsetY = -y;
    }
    centerSelection = false;
    const tiles = state.cells.map(cell=>{
      const [u,v] = rotate(cell.x,cell.y);
      const [x,y] = position(cell);
      const roof = showDepth ? cell.geology?.roof : null;
      const t = roof && depthRange.max>depthRange.min ?
        (roof.depth-depthRange.min)/(depthRange.max-depthRange.min) : 0.5;
      const height = roof ? (1-t)*relief : 0;
      const base = y+offsetY+(h+relief)/2;
      return {id:cell.id,u,v,x:x+offsetX+w/2,y:base-height,a,b,base,roof,t,offshore:cell.offshore};
    }).sort((u,v)=>u.base-v.base);
    // Garde une marge pour l'ombre et les ouvrages qui dépassent leur tuile.
    const overhang = 54;
    const visibleTiles = tiles.filter(tile=>tile.x+a+overhang>=0 && tile.x-a-overhang<=w &&
      tile.base+b+overhang>=0 && tile.y-b-overhang<=h);
    const grid = new Map(tiles.map(tile=>[`${tile.u},${tile.v}`,tile]));
    const landscape = Object.hasOwn(landscapes,state.basin) ? landscapes[state.basin] : temperate;
    const sectionIds = new Set(sectionCells.map(cell=>cell.id));
    for(const tile of visibleTiles){
      const {x,y,id} = tile;
      if(!showDepth){
        drawSurface(tile,grid,landscape);
        if(id===state.selectedBlockId){
          polygon(surfaceCorners(tile),'#f3d09c26');
          ctx.strokeStyle = '#ffe0a6';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        hitAreas.push(tile);
        continue;
      }
      if(tile.base-y>1){
        const face = (points,color)=>{
          ctx.beginPath();
          points.forEach(([px,py],i)=>i ? ctx.lineTo(px,py) : ctx.moveTo(px,py));
          ctx.closePath();
          ctx.fillStyle = color;
          ctx.fill();
        };
        face([[x-a,y],[x,y+b],[x,tile.base+b],[x-a,tile.base]],'rgba(86,117,112,.38)');
        face([[x,y+b],[x+a,y],[x+a,tile.base],[x,tile.base+b]],'rgba(63,94,101,.44)');
      }
      ctx.beginPath();
      ctx.moveTo(x,y-b); ctx.lineTo(x+a,y); ctx.lineTo(x,y+b); ctx.lineTo(x-a,y); ctx.closePath();
      ctx.fillStyle = tile.roof ? `hsl(${39+175*tile.t} 48% ${68-23*tile.t}%)` : '#3d484b';
      ctx.fill();
      ctx.strokeStyle = tile.roof ? '#dce6e3' : '#667577';
      ctx.lineWidth = 0.75;
      if(tile.roof && tile.roof.source!=='welllog') ctx.setLineDash([3,3]);
      ctx.stroke();
      ctx.setLineDash([]);
      hitAreas.push(tile);
      if(sectionIds.has(id)){
        ctx.fillStyle = '#d7ecf743';
        ctx.fill();
      }
      if(id===state.selectedBlockId){
        ctx.strokeStyle = '#f3d09c';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    const padsByBlock = new Map(state.pads.map(pad=>[pad.blockId,{
      ready:pad.readyMonth!=null && pad.readyMonth<=state.month,
    }]));
    if(showFacilities){
      const locations = new Map(tiles.map(tile=>[tile.id,tile]));
      const pads = new Map(state.pads.map(pad=>[pad.id,pad]));
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#d9ac72';
      ctx.setLineDash([5,4]);
      for(const site of sites.values()){
        const pad = pads.get(site.rigId);
        const from = locations.get(pad?.blockId), to = locations.get(site.blockId);
        if(!from || !to || from===to) continue;
        ctx.beginPath();
        ctx.moveTo(from.x,from.y);
        ctx.lineTo(to.x,to.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    const assets = [];
    if(!showDepth){
      ctx.save();
      ctx.beginPath();
      for(const tile of visibleTiles){
        surfaceCorners(tile).forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
        ctx.closePath();
      }
      ctx.clip();
    }
    for(const tile of visibleTiles){
      const site = sites.get(tile.id);
      const pad = padsByBlock.get(tile.id);
      if(!site && (!pad || showDepth)) continue;
      const radius = showDepth ? Math.max(7,Math.min(18,tile.a*.39)) :
        Math.max(8,Math.min(23,tile.a*(w<500 ? .53 : .48)));
      if(!showDepth) drawEquipmentShadow(tile,radius,site?.status==='drilling');
      if(site){
        markerHits.push({id:tile.id,x:tile.x,y:tile.y-10,radius:radius+5});
        if(!showDepth){
          markerHits.push({id:tile.id,x:tile.x+radius*.85,
            y:tile.y-radius*(site.status==='blowout' ? 1 : .65),radius:9});
        }
        if(!showDepth && site.status==='drilling'){
          markerHits.push({id:tile.id,x:tile.x,y:tile.y-radius*1.65,radius});
        }
      }
      assets.push({tile,site,pad,radius});
    }
    if(!showDepth) ctx.restore();
    function paintAssets(time){
      for(const {tile,site,pad,radius} of assets){
        const {x,y,id} = tile;
        if(!showDepth) drawEquipment(tile,site,pad,radius,time);
        if(!site) continue;
        const badge = showDepth ? Math.min(13,radius) : 7;
        const alert = site.status==='blowout';
        const badgeX = showDepth ? x : x+radius*.85;
        const badgeY = showDepth ? y-10 : y-radius*(alert ? 1 : .65);
        ctx.lineWidth = 2;
        ctx.strokeStyle = alert ? '#ffaca0' : '#15272c';
        ctx.fillStyle = alert ? '#6d322e' : '#18292d';
        ctx.beginPath(); ctx.arc(badgeX,badgeY,badge,0,Math.PI*2); ctx.fill(); ctx.stroke();
        drawSymbol(badgeX,badgeY,badge,site.status);
        if(id===state.selectedBlockId){
          ctx.strokeStyle = '#ffe1a3';
          ctx.beginPath(); ctx.arc(badgeX,badgeY,badge+3,0,Math.PI*2); ctx.stroke();
        }
      }
    }
    const canAnimate = ()=>dialog.open && !scene.hidden && !reduceMotion.matches;
    const moving = assets.some(({site})=>site?.moving || site?.status==='drilling');
    if(!showDepth && state.running && moving && canAnimate()){
      terrain.width = scene.width;
      terrain.height = scene.height;
      terrain.getContext('2d').drawImage(scene,0,0);
      let lastPaint = 0;
      const animate = now=>{
        if(!canAnimate()) return;
        if(now-lastPaint>=90){
          ctx.drawImage(terrain,0,0,terrain.width,terrain.height,0,0,w,h);
          paintAssets(now);
          lastPaint = now;
        }
        animation = requestAnimationFrame(animate);
      };
      animation = requestAnimationFrame(animate);
    }
    paintAssets(0);
  }

  const sourceLabel = source=>({
    welllog:translate('Diagraphie','Well log'),
    seismic2d:translate('Sismique 2D','2D seismic'),
    seismic3d:translate('Sismique 3D','3D seismic'),
  })[source];
  const depthText = depth=>`${format(depth)} m`;
  const phaseLabel = phase=>phase==='oil' ? translate('Huile','Oil') : translate('Gaz','Gas');

  function sectionLayers(cell){
    const layers = cell.geology?.layers ?? [];
    const roof = cell.geology?.roof;
    return [
      ...layers.map(layer=>({...layer,isRoof:false})),
      ...(roof ? [{...roof,isRoof:true,name:labels.structure}] : []),
    ];
  }

  function sectionDepthLimit(){
    const markers = sectionCells.flatMap(cell=>[
      cell.bore?.depth,cell.bore?.drain?.depth,cell.bore?.contact?.depth,
      ...(cell.bore?.completions ?? []).map(completion=>completion.depth),
    ]).filter(Number.isFinite);
    const layers = sectionCells.flatMap(sectionLayers);
    const bottom = Math.max(100,...markers,...layers.map(layer=>
      layer.depth+Math.max(layer.error??0,layer.thickness??0)));
    const step = bottom<=400 ? 100 : bottom<=2000 ? 500 : 1000;
    return Math.ceil(bottom/step)*step;
  }

  function updateSectionDepth(){
    const full = sectionDepthLimit();
    const slices = [];
    // Les fenêtres se recouvrent de 500 m pour relire les transitions.
    for(let top=0;full>2000 && top<full;top+=1500){
      const bottom = Math.min(full,top+2000);
      if(bottom-top>=500) slices.push([top,bottom]);
      if(bottom===full) break;
    }
    const selected = sectionDepth.value;
    sectionDepth.replaceChildren(new Option(translate('Coupe entière','Full section'),''));
    for(const [top,bottom] of slices){
      sectionDepth.append(new Option(`${format(top)}–${depthText(bottom)}`,`${top},${bottom}`));
    }
    if(slices.some(slice=>slice.join(',')===selected)) sectionDepth.value=selected;
    sectionDepth.disabled = !slices.length;
  }

  function paintSection(){
    if(!sectionCells.length || !sectionCanvas.clientWidth) return;
    const w = sectionCanvas.clientWidth, h = sectionCanvas.clientHeight;
    const ratio = window.devicePixelRatio || 1;
    sectionCanvas.width = Math.round(w*ratio);
    sectionCanvas.height = Math.round(h*ratio);
    const chart = sectionCanvas.getContext('2d');
    chart.setTransform(ratio,0,0,ratio,0,0);
    const plotTop = 13, plotBottom = h-29, left = 64;
    const columns = sectionCells.map(sectionLayers);
    const [windowTop,windowBottom] = sectionDepth.value ? sectionDepth.value.split(',').map(Number) : [0,sectionDepthLimit()];
    const span = windowBottom-windowTop;
    const tick = span<=400 ? 100 : span<=2000 ? 500 : 1000;
    const y = depth=>plotTop+(plotBottom-plotTop)*(depth-windowTop)/span;
    const first = sectionCells[0][sectionAxis.value];
    const spacing = (w-left-12)/(sectionCells.at(-1)[sectionAxis.value]-first+1);
    chart.fillStyle = '#192c35';
    chart.fillRect(0,0,w,h);
    chart.font = '11px system-ui';
    chart.textBaseline = 'middle';
    chart.textAlign = 'right';
    for(let depth=windowTop;depth<=windowBottom;depth+=tick){
      chart.fillStyle = '#bbd1d8';
      chart.fillText(depthText(depth),left-6,y(depth));
      chart.fillStyle = '#38525b';
      chart.fillRect(left,y(depth),w-left-12,1);
    }
    const centerOf = cell=>left+(cell[sectionAxis.value]-first+.5)*spacing;
    const byId = new Map(sectionCells.map(cell=>[cell.id,cell]));
    chart.save();
    chart.beginPath();
    chart.rect(left,plotTop,w-left-12,plotBottom-plotTop);
    chart.clip();
    for(const [index,cell] of sectionCells.entries()){
      const x = left+(cell[sectionAxis.value]-first)*spacing;
      const layers = columns[index];
      const width = Math.max(1,spacing-4);
      chart.fillStyle = layers.length ? '#b5cddb0b' : '#090f1955';
      chart.fillRect(x+2,plotTop,width,plotBottom-plotTop);
      for(const layer of layers){
        if(sectionRoofOnly.checked && !layer.isRoof) continue;
        const measured = layer.source==='welllog';
        const low = measured ? layer.depth : Math.max(0,layer.depth-(layer.error??0));
        const high = layer.depth+(measured ? (layer.thickness??0) : (layer.error??0));
        chart.fillStyle = measured ? '#7dd6b038' : layer.isRoof ? '#f0ce8152' : '#93bad335';
        if(measured || sectionUncertainty.checked) chart.fillRect(x+2,y(low),width,y(high)-y(low));
        chart.strokeStyle = layer.isRoof ? '#f4cf85' : measured ? '#8dd8b8' : '#99bdd3';
        chart.lineWidth = layer.isRoof ? 2 : 1;
        chart.setLineDash(measured ? [] : [3,2]);
        chart.beginPath(); chart.moveTo(x+2,y(layer.depth)); chart.lineTo(x+width+2,y(layer.depth)); chart.stroke();
      }
      const bore = cell.bore;
      if(bore){
        const center = x+spacing/2;
        chart.strokeStyle = bore.status!=='completed' ? '#aec4cf' : '#f2f7fa';
        chart.lineWidth = 2;
        chart.setLineDash([]);
        chart.beginPath();
        chart.moveTo(center-3,y(0)+3); chart.lineTo(center+3,y(0)+3);
        if(bore.depth!=null){
          chart.moveTo(center,y(0)+3); chart.lineTo(center,y(bore.depth));
        }
        chart.stroke();
        const drain = bore.drain;
        if(drain?.length>0 && drain.azimuth!=null){
          const radians = drain.azimuth*Math.PI/180;
          const projection = sectionAxis.value==='x' ? Math.sin(radians) : -Math.cos(radians);
          const end = center+spacing*drain.length*projection/1000;
          chart.strokeStyle = '#b7ebfc';
          chart.setLineDash([5,2]);
          chart.beginPath();
          chart.moveTo(center,y(drain.depth)); chart.lineTo(end,y(drain.depth)); chart.stroke();
          chart.setLineDash([]);
        }
        if(bore.contact){
          chart.strokeStyle = '#b7acf5';
          chart.lineWidth = 2;
          chart.setLineDash([2,2]);
          chart.beginPath();
          chart.moveTo(x+2,y(bore.contact.depth)); chart.lineTo(x+width+2,y(bore.contact.depth)); chart.stroke();
          chart.setLineDash([]);
        }
        for(const completion of bore.completions ?? []){
          chart.fillStyle = completion.phase==='gas' ? '#95d5ff' : '#ddba73';
          chart.beginPath(); chart.arc(center,y(completion.depth),3,0,Math.PI*2); chart.fill();
        }
      }
    }
    for(const tie of sectionTies){
      chart.strokeStyle = '#f4cf858c';
      chart.lineWidth = 1;
      chart.setLineDash([2,4]);
      chart.beginPath();
      chart.moveTo(centerOf(byId.get(tie.from)),y(tie.firstDepth));
      chart.lineTo(centerOf(byId.get(tie.to)),y(tie.secondDepth));
      chart.stroke();
    }
    for(const fault of sectionFaults){
      const coordinate = byId.get(fault.to)[sectionAxis.value];
      const x = left+(coordinate-first)*spacing;
      const shallow = y(Math.min(fault.firstDepth,fault.secondDepth));
      const deep = y(Math.max(fault.firstDepth,fault.secondDepth));
      chart.strokeStyle = '#ffae91';
      chart.lineWidth = 2;
      chart.setLineDash(fault.level==='possible' ? [4,3] : []);
      chart.beginPath(); chart.moveTo(x,shallow); chart.lineTo(x,deep); chart.stroke();
      chart.setLineDash([]);
      chart.fillStyle = '#ffae91';
      chart.beginPath();
      chart.moveTo(x,shallow-5); chart.lineTo(x-3,shallow-1); chart.lineTo(x+3,shallow-1);
      chart.closePath(); chart.fill();
    }
    chart.setLineDash([]);
    chart.restore();
    for(const cell of sectionCells){
      if(spacing>=13 && (spacing>=27 || (cell[sectionAxis.value]-first)%2===0)){
        chart.textAlign = 'center';
        chart.fillStyle = '#bbd1d8';
        chart.fillText(String(cell[sectionAxis.value]),centerOf(cell),plotBottom+13);
      }
    }
  }

  function renderSection(){
    const signature = JSON.stringify([sectionAxis.value,sectionCells,sectionFaults,sectionTies]);
    if(signature===sectionSignature || !sectionCells.length) return;
    sectionSignature = signature;
    updateSectionDepth();
    const caption = sectionPanel.querySelector('[data-ops-section-caption]');
    const fixed = sectionAxis.value==='x' ? 'Y' : 'X';
    const coord = sectionCells[0][fixed.toLowerCase()];
    const count = sectionCells.filter(cell=>sectionLayers(cell).length).length;
    const measured = sectionCells.filter(cell=>sectionLayers(cell).some(layer=>layer.source==='welllog')).length;
    caption.textContent = translate(
      `Axe ${fixed} = ${coord} · ${count}/${sectionCells.length} blocs documentés, dont ${measured} par diagraphie. Or pour le toit du réservoir, trait plein pour une mesure, pointillés pour une estimation.`,
      `Axis ${fixed} = ${coord} · ${count}/${sectionCells.length} surveyed blocks, including ${measured} with well logs. Gold marks the reservoir top, solid lines mark measurements and dashed lines mark estimates.`);
    const features = sectionPanel.querySelector('[data-ops-section-features]');
    const hasBores = sectionCells.some(cell=>cell.bore);
    features.hidden = !sectionFaults.length && !hasBores && !sectionTies.length;
    features.textContent = [
      sectionCells.some(cell=>cell.bore?.contact)
        ? translate('Violet · contact avec l’eau estimé au log.', 'Purple · water contact estimated from the well log.') : '',
      sectionTies.length ? translate('Liaison dorée · corrélation locale du toit.','Gold connector · local roof correlation.') : '',
      sectionCells.some(cell=>cell.bore?.drain?.length>0 && cell.bore.drain.azimuth!=null)
        ? translate('Bleu pointillé · drain projeté sur l’axe.', 'Dashed blue · lateral projected onto the axis.') : '',

      sectionFaults.length ? translate(
        'Orange · faille probable en trait plein, possible en pointillés.',
        'Orange · probable faults are solid, possible faults are dashed.') : '',
      hasBores ? translate(
        'Blanc · profondeur finale du forage. Gris · forage sec ou échec technique.',
        'White · well final depth. Grey · dry hole or technical failure.') : '',
    ].filter(Boolean).join(' ');
    const faultsList = sectionPanel.querySelector('[data-ops-section-faults]');
    faultsList.hidden = !sectionFaults.length;
    const blocks = new Map(sectionCells.map(cell=>[cell.id,cell]));
    faultsList.replaceChildren(...sectionFaults.map(fault=>{
      const from = blocks.get(fault.from), to = blocks.get(fault.to);
      const item = document.createElement('li');
      const status = fault.level==='probable' ? translate('Faille probable','Probable fault') : translate('Faille possible','Possible fault');
      item.textContent = `${status} · (${from.x}, ${from.y}) → (${to.x}, ${to.y}) · `+
        `${translate('Saut','Offset')} ${depthText(fault.jump)} · ${translate('Écart-type','Standard deviation')} ${depthText(fault.sd)}`;
      return item;
    }));
    const table = document.createElement('table');
    const body = table.createTBody();
    for(const cell of sectionCells){
      const row = body.insertRow();
      const label = document.createElement('th');
      label.scope = 'row';
      label.textContent = `${translate('Bloc','Block')} (${cell.x}, ${cell.y})`;
      const result = row.insertCell();
      const entries = sectionLayers(cell).map(layer=>[
        layer.name,depthText(layer.depth)+(layer.error>0 ? ` ± ${depthText(layer.error)}` : ''),
        sourceLabel(layer.source),
      ].join(' · '));
      if(cell.bore){
        const kind = {
          completed:translate('Forage réalisé','Completed well'),
          dry:translate('Forage sec','Dry hole'),
          failed:translate('Échec technique','Technical failure'),
        }[cell.bore.status];
        const depth = cell.bore.depth==null ? translate('Profondeur finale indisponible','Final depth unavailable') : depthText(cell.bore.depth);
        if(!entries.length) entries.push(translate('Sans étude de profondeur','No depth survey'));
        entries.push(`${kind} · ${depth}`);
        const drain = cell.bore.drain;
        if(drain){
          entries.push([translate('Drain horizontal','Horizontal lateral'),depthText(drain.depth),
            drain.length==null ? null : depthText(drain.length),drain.azimuth==null ? null : `${format(drain.azimuth)}°`
          ].filter(Boolean).join(' · '));
        }
        if(cell.bore.contact){
          const contact = cell.bore.contact;
          entries.push(`${phaseLabel(contact.phase)} / ${translate('eau, estimation au log','water, log estimate')} · ${depthText(contact.depth)}`);
        }
        for(const completion of cell.bore.completions ?? []){
          entries.push([`${phaseLabel(completion.phase)} · H${completion.horizon+1}`,depthText(completion.depth),
            completion.pressureBar==null ? null : `${format(completion.pressureBar)} bar`
          ].filter(Boolean).join(' · '));
        }
      }
      if(entries.length){
        const list = document.createElement('ul');
        for(const entry of entries){
          const item = document.createElement('li');
          item.textContent = entry;
          list.append(item);
        }
        result.append(list);
      } else result.textContent = translate('Sans étude de profondeur','No depth survey');
      row.prepend(label);
    }
    sectionPanel.querySelector('[data-ops-section-table]').replaceChildren(table);
    const guidance=sectionPanel.querySelector('[data-ops-section-guidance]');
    guidance.replaceChildren(lesson('section',translate('Lire les preuves sur la coupe','Read the evidence on the section'),[
      [observation,translate('Les diagraphies documentent la colonne traversée. La sismique estime la profondeur des horizons.',
        'Well logs document the drilled column. Seismic surveys estimate horizon depths.')],
      [cause,translate('Un saut de profondeur peut signaler une faille. Le diagnostic utilise le saut et la précision des mesures voisines.',
        'A depth step can indicate a fault. Interpretation uses the size of the step and the precision of neighbouring measurements.')],
      [check,translate('Affiche les bandes d’incertitude, puis consulte la source de chaque pointé dans les valeurs par bloc.',
        'Show the uncertainty bands, then check the source of each pick in the block values.')],
    ]));
    paintSection();
  }

  function renderLayers(layers){
    layersPanel.replaceChildren();
    layersPanel.hidden = !layers.length;
    if(!layers.length) return;
    const title = document.createElement('h4');
    title.textContent = translate('Horizons étudiés','Surveyed horizons');
    const list = document.createElement('ul');
    const chart = document.createElement('div');
    chart.className = 'operations-depth-profile';
    chart.setAttribute('aria-hidden','true');
    const limit = Math.max(100,Math.ceil(Math.max(...layers.map(layer=>layer.depth+
      Math.max(layer.error??0,layer.thickness??0)))/100)*100);
    const scale = depth => `${100*depth/limit}%`;
    const surface = document.createElement('span'), bottom = document.createElement('span');
    surface.textContent = depthText(0);
    bottom.textContent = depthText(limit);
    chart.append(surface,bottom);
    for(const layer of layers){
      const row = document.createElement('li');
      const name = document.createElement('strong');
      const data = document.createElement('span');
      name.textContent = layer.name;
      const position = depthText(layer.depth)+(layer.error>0 ? ` ± ${depthText(layer.error)}` : '');
      data.textContent = [position,sourceLabel(layer.source),
        layer.thickness==null ? null : translate(`Ép. ${depthText(layer.thickness)}`,`Thickness ${depthText(layer.thickness)}`)]
        .filter(Boolean).join(' · ');
      row.append(name,data);
      list.append(row);

      const top = document.createElement('i');
      top.className = layer.source==='welllog' ? 'measured' : 'estimated';
      top.style.top = scale(layer.depth);
      const size = layer.thickness ?? layer.error ?? 0;
      if(size>0){
        const band = document.createElement('b');
        const uncertainty = layer.source!=='welllog';
        const start = uncertainty ? Math.max(0,layer.depth-size) : layer.depth;
        band.className = top.className;
        band.style.top = scale(start);
        band.style.height = scale(layer.depth+size-start);
        chart.append(band);
      }
      chart.append(top);
    }
    layersPanel.append(title,chart,list);
  }

  function renderCompletions(completions){
    completionsPanel.replaceChildren();
    completionsPanel.hidden = !completions.length;
    if(!completions.length) return;
    const title = document.createElement('h4');
    title.textContent = translate('Complétions','Completions');
    const list = document.createElement('ul');
    for(const c of completions){
      const row = document.createElement('li');
      const name = document.createElement('strong');
      const data = document.createElement('span');
      const unit = c.phase==='oil' ? 'bbl' : 'Mcf';
      name.textContent = `${phaseLabel(c.phase)} · H${c.horizon+1}`;
      data.textContent = [
        c.pressureBar==null ? null : `${format(c.pressureBar)} bar`,
        c.monthVolume==null ? null : `${format(c.monthVolume)} ${unit}${translate(' ce mois',' this month')}`,
        c.cumulative==null ? null : `${format(c.cumulative)} ${unit}${translate(' cumulés',' cumulative')}`,
      ].filter(Boolean).join(' · ') || '—';
      row.append(name,data);
      list.append(row);
    }
    completionsPanel.append(title,list);
  }

  const quantity = (n,unit)=>Number.isFinite(n) ? `${format(n)} ${unit}` : '—';
  const percent = n=>`${format(n*100)} %`;
  const volumeRate = translate('bbl/mois','bbl/month');
  const formatDecimal = new Intl.NumberFormat(translate('fr-FR','en-US'),{maximumFractionDigits:2}).format;

  const openLessons = new Set();

  function lesson(key,topic,rows,actions=[]){
    const panel=document.createElement('details');
    panel.className='operations-lesson';
    panel.dataset.opsLesson=key;
    panel.open=openLessons.has(key);
    panel.addEventListener('toggle',()=>{
      if(!panel.isConnected) return;
      if(panel.open) openLessons.add(key);
      else openLessons.delete(key);
    });
    const title=document.createElement('summary');
    title.textContent=translate(`Comprendre · ${topic}`,`Understand · ${topic}`);
    const explanations=document.createElement('dl');
    for(const [label,text] of rows){
      const term=document.createElement('dt'), definition=document.createElement('dd');
      term.textContent=label;
      definition.textContent=text;
      explanations.append(term,definition);
    }
    panel.append(title,explanations);
    for(const [label,run] of actions){
      const button=document.createElement('button');
      button.type='button';
      button.className='btn';
      button.textContent=label;
      button.onclick=run;
      panel.append(button);
    }
    return panel;
  }

  const observation = translate('Constat','Observation');
  const cause = translate('Cause ou interprétation','Cause or interpretation');
  const impact = translate('Conséquence','Effect');
  const check = translate('À vérifier','What to check');

  function showMode(value){
    mode.value=value;
    render();
    mode.focus({preventScroll:true});
  }

  function wellLesson(well){
    const detail=well.diagnostic;
    if(detail.incident>0 || detail.strike>0 || detail.storm>0 || well.equipment?.offline){
      const reason=detail.incident>0 ? translate('Une éruption met le puits à l’arrêt.',
        'A blowout has shut down the well.') : detail.strike>0 ? translate('Une grève interrompt la production du champ.',
        'A strike has stopped field production.') : detail.storm>0 ? translate('Une tempête interrompt le travail en mer.',
        'A storm has stopped offshore operations.') : translate('Un remplacement d’équipement est en cours.',
        'Equipment replacement is in progress.');
      return lesson('outage',translate('Arrêt de production','Production shutdown'),[
        [observation,reason],
        [impact,translate('Pendant l’arrêt, le débit du puits est nul et les charges fixes restent dues.',
          'During the shutdown the well has zero flow and fixed costs still apply.')],
        [check,translate('Le tableau de bord permet de rapprocher l’arrêt des volumes enregistrés.',
          'Use the dashboard to compare the interruption with recorded volumes.')],
      ],[[labels.dashboard,()=>showMode('dashboard')]]);
    }
    const flow=well.flow;
    const waterShare=flow?.waterBbl!=null && flow.handledBbl>0 ?
      flow.waterBbl/(flow.waterBbl+flow.handledBbl) : null;
    if(waterShare!=null && flow.previousWaterShare!=null && waterShare-flow.previousWaterShare>=.05){
      return lesson('water',translate('Part d’eau en hausse','Rising water share'),[
        [observation,translate(
          `La part d’eau du liquide traité passe de ${percent(flow.previousWaterShare)} à ${percent(waterShare)} sur deux mois consécutifs renseignés.`,
          `Water share in handled liquids rose from ${percent(flow.previousWaterShare)} to ${percent(waterShare)} over two consecutive recorded months.`)],
        [cause,translate('Une percée d’eau ou un recul du débit de brut peuvent augmenter cette part. Compare les volumes avant d’attribuer la hausse à un mécanisme.',
          'Water breakthrough or a drop in crude rate can raise this share. Compare volumes before attributing the rise to a mechanism.')],
        [impact,translate('À débit de brut égal, plus d’eau mobilise davantage de capacité de traitement.',
          'At the same crude rate, more water takes up more processing capacity.')],
        [check,translate('Vérifie la charge des installations et la filière facturée pour l’eau.',
          'Check facility load and the billed route for produced water.')],
      ],[[labels.facilities,()=>showMode('facilities')]]);
    }
    if(detail.curtailed>0){
      return lesson('capacity',translate('Débit bridé','Curtailment'),[
        [observation,translate(`${percent(detail.curtailed)} du débit primaire est différé par les limites à terre.`,
          `Onshore capacity limits defer ${percent(detail.curtailed)} of primary flow.`)],
        [cause,translate('Le traitement reçoit du brut et de l’eau. La capacité d’export porte sur le brut.',
          'Processing handles both crude and water. Export capacity applies to crude.')],
        [impact,translate('Le brut différé entre en stock. Une partie peut être reprise si de la capacité se libère.',
          'Deferred crude enters storage. Some can be released when capacity becomes available.')],
        [check,translate('Compare les deux plafonds et le coût d’un agrandissement dans Installations.',
          'Compare both limits and the cost of expansion in Facilities.')],
      ]);
    }
    if(well.equipment?.factor<1){
      return lesson('wear',translate('Usure de l’équipement','Equipment wear'),[
        [observation,translate('L’équipement réduit le débit primaire disponible.',
          'Equipment condition limits available primary flow.')],
        [cause,translate('Le facteur d’usure suit les mois de production. L’entretien ralentit son évolution.',
          'Wear follows producing months. Preventive service slows its progression.')],
        [impact,translate('Un remplacement rétablit le facteur de débit et immobilise le puits pendant un mois.',
          'Replacement restores the flow factor and takes the well offline for one month.')],
        [check,translate('Compare la perte de débit, le coût de remplacement et le mois d’arrêt avant de programmer le chantier.',
          'Compare lost throughput, replacement cost and downtime before scheduling the work.')],
      ]);
    }
    return null;
  }

  function renderDiagnostic(well){
    const signature = JSON.stringify([well?.blockId,well?.diagnostic,well?.service,well?.equipment,well?.flow]);
    diagnostic.hidden = !well?.diagnostic;
    if(signature===diagnosticSignature) return;
    diagnosticSignature=signature;
    diagnostic.replaceChildren();
    if(diagnostic.hidden) return;
    const detail = well.diagnostic;
    const append = (tag,text)=>{
      const node=document.createElement(tag);
      node.textContent=text;
      diagnostic.append(node);
      return node;
    };
    const action = (label,run)=>{
      const button=append('button',label);
      button.type='button';
      button.className='btn';
      button.onclick=run;
      return button;
    };
    const messages = [];
    if(detail.incident>0) messages.push(translate(`Éruption · ${detail.incident} mois restants`,`Blowout · ${detail.incident} months remaining`));
    if(detail.strike>0) messages.push(translate(`Grève · ${detail.strike} mois restants`,`Strike · ${detail.strike} months remaining`));
    if(detail.storm>0) messages.push(translate(`Tempête offshore · ${detail.storm} mois restants`,`Offshore storm · ${detail.storm} months remaining`));
    if(detail.curtailed>0) messages.push(translate(
      `Capacités à terre · ${percent(detail.curtailed)} du débit primaire différé`,
      `Onshore limits · ${percent(detail.curtailed)} of primary flow deferred`));
    if(messages.length || detail.pressureOptions || well.service){
      append('h4',translate('Diagnostic et interventions','Diagnostics and interventions'));
    }
    for(const text of messages) append('p',text);
    const explanation = wellLesson(well);
    if(explanation) diagnostic.append(explanation);
    if(detail.curtailed>0) action(labels.facilities,()=>showMode('facilities'));
    if(detail.pressureScenario){
      const scenario=detail.pressureScenario;
      append('p',translate(
        `Maintien de pression à charge constante · écart de débit ${quantity(scenario.delta,volumeRate)}. Coût ${quantity(scenario.capex,'$')}. Trésorerie après achat ${quantity(scenario.afterPurchase,'$')}.`,
        `Pressure support at current load · change in throughput ${quantity(scenario.delta,volumeRate)}. Cost ${quantity(scenario.capex,'$')}. Cash after purchase ${quantity(scenario.afterPurchase,'$')}.`));
    }
    if(detail.pressureOptions) action(translate('Options de récupération assistée','Enhanced recovery options'),()=>{
      dialog.close();
      interventions(well.blockId);
    });
    if(well.equipment){
      const condition=well.equipment;
      if(!condition.enabled){
        append('p',translate(
          'Suivi d’usure facultatif en mode Finance. L’activation concerne tous les puits à partir de ce mois.',
          'Optional equipment wear in Finance mode. Enabling it applies to all wells from this month onward.'));
        action(translate('Activer le suivi d’usure','Enable equipment wear'),()=>{ equipment('enable',well.blockId); render(); });
      } else {
        const conditionLabel=append('p',translate(
          `Équipement · ${percent(condition.factor)} du débit primaire potentiel · ${formatDecimal(condition.age)} mois d’usage équivalent.`,
          `Equipment · ${percent(condition.factor)} of potential primary flow · ${formatDecimal(condition.age)} equivalent months of use.`));
        conditionLabel.dataset.opsEquipmentCondition='';
        if(condition.offline) append('p',translate('Arrêt de production pour remplacement ce mois.','Production stopped for replacement this month.'));
        else if(condition.scheduled!=null) append('p',translate(
          `Remplacement réglé, arrêt prévu au mois ${format(condition.scheduled)}.`,
          `Replacement paid, shutdown scheduled for month ${format(condition.scheduled)}.`));
        else if(condition.factor<1){
          const button=action(translate(
            `Planifier le remplacement · ${quantity(condition.cost,'$')}`,
            `Schedule replacement · ${quantity(condition.cost,'$')}`),()=>{ equipment('replace',well.blockId); render(); });
          button.disabled=!condition.affordable;
          append('p',translate('Le remplacement remet l’équipement à neuf après un mois d’arrêt.',
            'Replacement resets equipment condition after one month of downtime.'));
        }
        if(condition.spent>0) append('p',translate(
          `Remplacements payés · ${quantity(condition.spent,'$')}.`,
          `Replacement spending · ${quantity(condition.spent,'$')}.`));
      }
    }
    if(well.service){
      append('p',translate(
        `Entretien préventif · ${quantity(well.service.cost,'$/mois actif')} · risque d’éruption divisé par deux. Avec le suivi d’usure, l’âge équivalent progresse deux fois moins vite.`,
        `Preventive service · ${quantity(well.service.cost,'$/active month')} · half the blowout risk. With equipment wear enabled, equivalent age progresses at half speed.`));
      action(well.service.enabled ? translate('Désactiver l’entretien','Turn off service') :
        translate('Activer l’entretien','Enable service'),()=>{
        service(well.blockId);
        render();
        diagnostic.querySelector('button:last-child')?.focus();
      });
    }
  }

  const forecastSettings = {open:false,months:36,decline:.15,priceFactor:1,investment:''};

  function renderCapacityForecast(facilities,budget){
    const oil = facilities.oil;
    const options = [];
    if(oil.nextProcessingCapacity!=null) options.push({
      key:'processing', label:translate('Agrandir le traitement','Expand processing'),
      procCap:oil.nextProcessingCapacity,routeCap:oil.routeCap,routeCost:oil.routeCost,capex:oil.upgradeProcessing,
    });
    if(oil.nextRouteCapacity!=null) options.push({
      key:'route', label:translate('Agrandir la capacité d’export','Expand export capacity'),
      procCap:oil.procCap,routeCap:oil.nextRouteCapacity,routeCost:oil.nextRouteCost,capex:oil.upgradeRoute,
    });
    if(!options.length || !(oil.oil>0) || !Number.isFinite(facilities.oilPrice)) return null;

    const panel = document.createElement('details');
    panel.className = 'operations-capacity-forecast';
    panel.open = forecastSettings.open;
    const summary = document.createElement('summary');
    summary.textContent = translate('Comparer la capacité sur plusieurs années','Compare capacity over several years');
    panel.append(summary);
    panel.addEventListener('toggle',()=>{ forecastSettings.open=panel.open; });

    const controls = document.createElement('div'), results = document.createElement('div');
    controls.className='operations-forecast-controls';
    function choice(label,key,values){
      const wrapper=document.createElement('label');
      const select=document.createElement('select');
      select.dataset.opsForecastKey=key;
      select.replaceChildren(...values.map(([value,name])=>new Option(name,String(value))));
      select.value=String(forecastSettings[key]);
      select.onchange=()=>{
        forecastSettings[key]=key==='investment' ? select.value : Number(select.value);
        compare();
      };
      wrapper.append(label,select);
      controls.append(wrapper);
      return select;
    }
    const investment = choice(translate('Investissement','Investment'),'investment',options.map(o=>[o.key,o.label]));
    if(!investment.value) forecastSettings.investment=investment.value=options[0].key;
    choice(translate('Horizon','Horizon'),'months',[12,36,60,120].map(months=>
      [months,translate(`${months/12} an${months>12 ? 's' : ''}`,`${months/12} year${months>12 ? 's' : ''}`)]));
    choice(translate('Déclin annuel supposé','Assumed annual decline'),'decline',[0,.05,.15,.30].map(n=>[n,percent(n)]));
    choice(translate('Prix du brut','Crude price'),'priceFactor',[
      [.8,translate('Prix actuel − 20 %','Current price − 20%')],
      [1,translate('Prix actuel','Current price')],
      [1.2,translate('Prix actuel + 20 %','Current price + 20%')],
    ]);
    const note = document.createElement('p');
    note.textContent=translate(
      'Projection de capacité à demande déclinante et à part d’eau constante. Elle mesure la valeur brute du débit après transport et investissement, actualisée à 7 % par an. Les réserves, les charges de production et le stock différé sont hors calcul.',
      'Capacity projection with declining demand and constant water share. It shows gross throughput value after transport and investment, discounted at 7% per year. Reserves, operating costs and deferred stock are outside the calculation.');
    panel.append(controls,note,results);
    function compare(){
      const scenario=options.find(option=>option.key===investment.value);
      const price=facilities.oilPrice*forecastSettings.priceFactor;
      const assumptions={months:forecastSettings.months,annualDecline:forecastSettings.decline,price,annualDiscount:.07};
      const current=operationsCapacityForecast(oil,{...oil,capex:0},assumptions,infraCapacityFactor);
      const variant=operationsCapacityForecast(oil,{...scenario,capex:facilities.freeBuild ? 0 : scenario.capex},assumptions,infraCapacityFactor);
      if(!current || !variant) return;
      const intro = document.createElement('p');
      const afterPurchase = Number.isFinite(budget) ? budget-(facilities.freeBuild ? 0 : scenario.capex) : null;
      intro.textContent=translate(
        `Prix retenu ${quantity(price,'$/bbl')} · écart de valeur brute actualisée ${quantity(variant.value-current.value,'$')} · trésorerie après achat ${quantity(afterPurchase,'$')}.`,
        `Assumed price ${quantity(price,'$/bbl')} · difference in discounted gross value ${quantity(variant.value-current.value,'$')} · cash after purchase ${quantity(afterPurchase,'$')}.`);
      const scroll=document.createElement('div');
      scroll.className='operations-forecast-table';
      scroll.tabIndex=0;
      const table=document.createElement('table');
      const head=table.createTHead().insertRow();
      for(const label of [
        translate('Mois','Month'),translate('Brut acheminable · actuel','Crude throughput · current'),
        translate('Brut acheminable · projet','Crude throughput · project'),
        translate('Brut hors capacité · projet','Crude above capacity · project'),
        translate('Écart de transport','Transport cost difference'),translate('Écart brut actualisé','Discounted gross difference'),
      ]){
        const header=document.createElement('th');
        header.scope='col';
        header.textContent=label;
        head.append(header);
      }
      const caption=table.createCaption();
      caption.textContent=translate('Cumuls à la fin de chaque année','Cumulative totals at the end of each year');
      const body=table.createTBody();
      for(const [index,year] of current.years.entries()){
        const projected=variant.years[index];
        const row=body.insertRow();
        for(const value of [format(year.month),quantity(year.handled,'bbl'),quantity(projected.handled,'bbl'),
          quantity(projected.deferred,'bbl'),quantity(projected.transport-year.transport,'$'),quantity(projected.value-year.value,'$')]) row.insertCell().textContent=value;
      }
      scroll.append(table);
      results.replaceChildren(intro,scroll);
    }
    compare();
    return panel;
  }

  function renderFacilities(state){
    const f = state.facilities;
    facilityPanel.hidden = !f;
    if(!f) return;
    const signature = JSON.stringify([f,state.budget]);
    if(facilitiesSignature===signature) return;
    facilitiesSignature = signature;
    const existing = document.activeElement?.dataset.opsAction;
    const activeForecastControl = document.activeElement?.dataset.opsForecastKey;
    facilityPanel.replaceChildren();
    facilityPanel.setAttribute('aria-label',labels.facilities);
    function element(tag,name,content){
      const el = document.createElement(tag);
      if(name) el.className = name;
      if(content) el.textContent = content;
      return el;
    }
    const grid = element('div','operations-facility-grid');
    const card = (title,readout,capacity)=>{
      const section = element('section','operations-facility-card');
      section.append(element('h4',null,title),element('p',null,readout));
      if(Number.isFinite(capacity)){
        const meter = element('meter');
        meter.max = 1;
        meter.value = Math.max(0,Math.min(1,capacity));
        meter.setAttribute('aria-label',`${title} · ${percent(capacity)}`);
        section.classList.toggle('overloaded',capacity>1);
        section.append(meter);
      }
      grid.append(section);
      return section;
    };
    const action = (node,key,label,cost)=>{
      if(cost==null) return;
      const btn = element('button','btn',`${label} · ${quantity(f.freeBuild ? 0 : cost,'$')}`);
      btn.type = 'button';
      btn.dataset.opsAction = key;
      btn.disabled = !f.freeBuild && (state.budget==null || state.budget<cost);
      if(btn.disabled) btn.title = translate('Budget insuffisant','Insufficient budget');
      btn.onclick = ()=>{ operate(key); render(); };
      node.append(btn);
    };
    const load = (title,demand,limit,unit)=>{
      if(!Number.isFinite(demand) || !(limit>0)) return card(title,'—');
      const ratio = demand/limit;
      return card(title,`${format(demand)} / ${quantity(limit,unit)} · ${percent(ratio)}`,ratio);
    };
    const oil = f.oil;
    if(oil){
      const route = oil.route==='pipeline' ? translate('Export par pipeline','Pipeline export') : translate('Export par camion','Truck export');
      const processing = oil.liquid/oil.procCap, transport = oil.oil/oil.routeCap;
      const stage = Math.abs(processing-transport)<1e-8 ?
        translate('traitement et export','processing and export') :
        processing>transport ? translate('traitement','processing') : translate('export','export');
      const status = oil.factor<1 ? translate(
        `Capacité limitante · ${stage}. Part acheminable : ${percent(oil.factor)} de la demande à terre.`,
        `Limiting capacity · ${stage}. Throughput: ${percent(oil.factor)} of onshore demand.`) :
        translate('Le traitement et l’export couvrent la demande à terre.','Processing and export cover onshore demand.');
      facilityPanel.append(element('p','operations-facility-status',status));
      if(oil.upgradeProcessing!=null || oil.upgradeRoute!=null){
        facilityPanel.append(element('p','operations-capacity-scenario',translate(
          'Scénario au prix et à la demande du mois. La marge brute inclut le transport. Le calcul du solde après achat porte sur le seul investissement.',
          'Scenario at current price and demand. Gross margin includes transport. The projected cash balance includes the investment only.')));
      }
      facilityPanel.append(element('p','operations-capacity-scenario',translate(
        `À la charge actuelle · ${quantity(oil.oil*oil.factor,volumeRate)} de brut acheminables · ${quantity(oil.oil*(1-oil.factor),volumeRate)} différés.`,
        `At current load · ${quantity(oil.oil*oil.factor,volumeRate)} crude through capacity · ${quantity(oil.oil*(1-oil.factor),volumeRate)} deferred.`)));

      const scenario = (node,next,cost,nextRouteCost)=>{
        if(next==null) return;
        const extra = Math.max(0,oil.oil*(next-oil.factor));
        node.append(element('p','operations-capacity-scenario',translate(
          `À demande égale · +${quantity(extra,volumeRate)} de brut acheminable`,
          `At current demand · +${quantity(extra,volumeRate)} crude throughput`)));
        if(Number.isFinite(f.oilPrice) && Number.isFinite(cost)){
          const grossAfterTransport = oil.oil*(next*(f.oilPrice-nextRouteCost)-oil.factor*(f.oilPrice-oil.routeCost));
          const afterPurchase = state.budget==null ? null : f.freeBuild ? state.budget : state.budget-cost;
          node.append(element('p','operations-capacity-scenario',translate(
            `Écart brut après transport · ${quantity(grossAfterTransport,'$/mois')}. Trésorerie après achat · ${quantity(afterPurchase,'$')}.`,
            `Gross change after transport · ${quantity(grossAfterTransport,'$/month')}. Cash after purchase · ${quantity(afterPurchase,'$')}.`)));
        }
      };
      if(oil.factor<1){
        facilityPanel.append(lesson('field-capacity',translate('Goulot d’étranglement','Bottleneck'),[
          [observation,status],
          [cause,translate('Le premier plafond atteint limite toute la chaîne de brut à terre.',
            'The first limit reached constrains the whole onshore crude chain.')],
          [check,translate('Compare le débit supplémentaire de chaque projet. Si les deux étapes saturent, une seule extension peut laisser l’autre saturée.',
            'Compare each project’s extra throughput. If both stages are saturated, expanding just one can leave the other saturated.')],
        ]));
      }
      const processingCard = load(translate('Séparation et traitement','Separation and processing'),oil.liquid,oil.procCap,
        translate('bbl de liquide/mois','bbl liquid/month'));
      scenario(processingCard,oil.nextProcessingFactor,oil.upgradeProcessing,oil.routeCost);
      action(processingCard,'processing',translate('Agrandir','Expand'),oil.upgradeProcessing);
      const routeCard = load(route,oil.oil,oil.routeCap,translate('bbl de brut/mois','bbl crude/month'));
      routeCard.append(element('p',null,`${formatDecimal(oil.routeCost)} $/bbl`));
      scenario(routeCard,oil.nextRouteFactor,oil.upgradeRoute,oil.nextRouteCost);
      action(routeCard,'route',oil.route==='pipeline' ? translate('Agrandir','Expand') : translate('Construire le pipeline','Build pipeline'),oil.upgradeRoute);
      const dehydration = card(translate('Déshydratation','Dehydration'),oil.dehydName);
      if(oil.liquid>0){
        dehydration.append(element('p',null,translate(
          `BSW résiduel estimé · ${formatDecimal(oil.resid)} %`,
          `Estimated residual BSW · ${formatDecimal(oil.resid)} %`)));
        if(oil.dp>0) dehydration.append(element('p',null,translate(
          `Décote · ${formatDecimal(oil.dp*100)} %`,`Discount · ${formatDecimal(oil.dp*100)} %`)));
      }
      action(dehydration,'dehyd',translate('Améliorer','Upgrade'),oil.upgradeDehyd);
      load(translate('File d’export différé','Deferred export queue'),oil.backlog,oil.backlogCap,'bbl');
    } else {
      facilityPanel.append(element('p','operations-facility-status',translate(
        'Les capacités de traitement et d’export sont désactivées dans cette partie.',
        'Processing and export capacity limits are disabled in this game.')));
    }
    if(f.stock) load(translate('Stock commercial','Commercial stock'),f.stock.volume,f.stock.capacity,'bbl');
    if(f.water){
      const waterMode = ({swd:translate('Injection des eaux usées','Disposal injection'),
        recycle:translate('Recyclage','Recycling')})[f.water.mode] ?? translate('Évacuation par camion','Trucking');
      const cardWater = card(translate('Eau produite','Produced water'),`${waterMode} · ${quantity(f.water.month,volumeRate)}`);
      if(f.water.mode==='recycle') cardWater.append(element('p',null,
        `${translate('Stock recyclé','Recycled stock')} · ${format(f.water.pool)} / ${quantity(f.water.poolCap,'bbl')}`));
    }
    if(f.gas){
      const route = f.gas.plant && f.gas.mode==='sell' ? translate('Vente après traitement','Sale after processing') :
        translate('Torchage','Flaring');
      const cardGas = card(translate('Gaz associé','Associated gas'),route);
      cardGas.append(element('p',null,translate(
        `Cumuls · ${quantity(f.gas.soldMcf,'Mcf')} vendus · ${quantity(f.gas.flaredMcf,'Mcf')} brûlés`,
        `Totals · ${quantity(f.gas.soldMcf,'Mcf')} sold · ${quantity(f.gas.flaredMcf,'Mcf')} flared`)));
    }
    if(f.lastFlows){
      const flow=f.lastFlows;
      const recorded=element('section','operations-flow-network');
      recorded.append(element('h4',null,translate(
        `Circulation au mois ${format(flow.month)}`,`Flow in month ${format(flow.month)}`)),
        element('p',null,translate('Schéma des flux enregistrés à l’échelle du champ.',
          'Schematic of recorded field-level flows.')));
      const fluids=element('div','operations-flow-lanes');
      function lane(theme,title,origin,unit,branches){
        const known=branches.filter(([,volume])=>Number.isFinite(volume));
        if(!known.length) return;
        const section=element('section','operations-flow-lane '+theme);
        section.append(element('h5',null,title),element('p','operations-flow-origin',origin));
        const values=element('dl','operations-flow-values');
        const total=known.reduce((sum,[,volume])=>sum+volume,0);
        for(const [name,volume] of known){
          const label=element('dt',null,name), amount=element('dd',null,quantity(volume,unit));
          label.style.setProperty('--flow-share',total>0 ? `${100*volume/total}%` : '0%');
          values.append(label,amount);
        }
        section.append(values);
        fluids.append(section);
        return section;
      }
      const crude=lane('crude',translate('Brut','Crude'),translate('Production à terre','Onshore production'),'bbl',[
        [translate('Vers le traitement','To processing'),flow.handledBbl],
        [translate('Vers le stock différé','To deferred stock'),flow.deferredBbl],
      ]);
      if(crude && flow.deferredStock){
        const {opening,released,lost,closing}=flow.deferredStock;
        const reconciliation=element('details','operations-flow-reconciliation');
        reconciliation.append(element('summary',null,translate('Bilan du stock différé','Deferred stock balance')));
        const values=element('dl','operations-flow-values');
        for(const [label,value] of [
          [translate('À l’ouverture','Opening stock'),opening],
          [translate('Nouvel apport','New inflow'),flow.deferredBbl],
          [translate('Repris et vendu','Released and sold'),released],
          [translate('Perdu au-delà de la capacité','Lost above capacity'),lost],
          [translate('En fin de mois','Closing stock'),closing],
        ]) values.append(element('dt',null,label),element('dd',null,quantity(value,'bbl')));
        reconciliation.append(values);
        crude.append(reconciliation);
      }
      const routes=flow.waterByRoute;
      const waterBranches=routes ? [
        [translate('Évacuation par camion','Truck disposal'),routes.truck],
        [translate('Injection des eaux usées','Disposal injection'),routes.swd],
        [translate('Recyclage','Recycling'),routes.recycle],
        [translate('Traitement en mer','Offshore treatment'),routes.offshore],
        [translate('Maintien de pression','Pressure support'),routes.pressure],
      ].filter(([,volume])=>volume>0) : [];
      lane('water',translate('Eau','Water'),waterBranches.length ?
        translate(`Filières facturées · ${quantity(flow.waterBbl,'bbl')}`,
          `Billed routes · ${quantity(flow.waterBbl,'bbl')}`) :
        translate('Puits producteurs','Producing wells'),'bbl',waterBranches.length ? waterBranches :
        [[translate('Eau produite','Produced water'),flow.waterBbl]]);
      lane('gas',translate('Gaz','Gas'),translate('Gaz associé','Associated gas'),'Mcf',[
        [translate('Vers la vente','To sales'),flow.gasSold],
        [translate('Vers la torchère','To flare'),flow.gasFlared],
        [translate('Vers la réinjection','To reinjection'),flow.gasReinjected],
      ]);
      recorded.append(fluids);
      facilityPanel.append(recorded);
    }
    facilityPanel.append(grid);
    const forecast = f.oil ? renderCapacityForecast(f,state.budget) : null;
    if(forecast){
      facilityPanel.append(forecast);
      if(activeForecastControl) forecast.querySelector(`[data-ops-forecast-key="${activeForecastControl}"]`)?.focus({preventScroll:true});
    }
    if(f.oil || f.water || f.gas){
      const btn = element('button','btn',translate('Ouvrir la gestion des gisements','Open field management'));
      btn.type = 'button';
      btn.dataset.opsAction = 'manage';
      btn.onclick = ()=>{ dialog.close(); manage(); };
      facilityPanel.append(btn);
    }
    if(existing){
      const target = facilityPanel.querySelector(`[data-ops-action="${existing}"]`);
      (target && !target.disabled ? target : mode).focus({preventScroll:true});
    }
  }

  function render(){
    if(!dialog.open) return;
    const installations = mode.value==='facilities';
    const showDashboard = mode.value==='dashboard';
    const structure = mode.value==='structure';
    sectionPanel.hidden = !structure;
    const axis = structure && sectionPanel.open ? sectionAxis.value : null;
    const state = read(installations,structure,axis);
    sectionCells = operationsSectionCells(state.cells,state.selectedBlockId,axis);
    sectionFaults = state.sectionFaults ?? [];
    sectionTies = state.sectionTies ?? [];
    renderSection();
    dialog.classList.toggle('operations-installations',installations);
    dashboardPanel.hidden = !showDashboard;
    scene.hidden = showDashboard;
    for(const action of ['rotation','zoomIn','zoomOut','reset']){
      dialog.querySelector(`[data-ops-label="${action}"]`).hidden = showDashboard;
    }
    fieldLegend.querySelector('[data-ops-label="pad"]').hidden = structure || !state.pads.length;
    fieldLegend.querySelector('[data-ops-label="satellite"]').hidden = !installations;
    renderFacilities(state);
    const sites = new Map(state.wells.map(w=>[w.blockId,w.equipmentOffline ? {...w,status:'maintenance'} : w]));
    const jobs = new Map(state.drilling.map(job=>[job.blockId,job]));
    for(const job of jobs.values()){
      const well = sites.get(job.blockId);
      const status = well?.status==='blowout' ? 'blowout' : job.waiting ? 'awaiting' : 'drilling';
      sites.set(job.blockId,{...well,...job,rigId:job.rigId ?? well?.rigId,status,moving:false});
    }
    const visibleStatuses = new Set([...sites.values()].map(site=>site.status));
    for(const item of fieldLegend.querySelectorAll('[data-ops-status]')){
      item.hidden = !visibleStatuses.has(item.dataset.opsStatus);
    }
    const depths = structure ? state.cells.flatMap(c=>c.geology?.roof ? [c.geology.roof.depth] : []) : [];
    const range = structure ? (depths.length ? {min:Math.min(...depths),max:Math.max(...depths)} : {}) : null;
    const ramp = depthLegend.querySelector('.operations-depth-ramp');
    depthLegend.hidden = !structure;
    volumeButton.hidden = !structure || state.volumeZone==null;
    volumeButton.onclick = structure && state.volumeZone!=null ? ()=>{
      dialog.close();
      openVolume(state.volumeZone);
    } : null;
    fieldLegend.hidden = showDashboard;
    gridButton.parentElement.hidden = structure;
    ramp.hidden = !depths.length;
    if(depths.length){
      ramp.querySelector('[data-ops-depth-min]').textContent = depthText(range.min);
      ramp.querySelector('[data-ops-depth-max]').textContent = depthText(range.max);
    }
    redrawMap = showDashboard ? ()=>{} : ()=>draw(state,sites,range,installations);
    redrawMap();
    const cell = state.cells.find(c=>c.id===state.selectedBlockId);
    const selected = sites.get(state.selectedBlockId);
    activeBlock = state.selectedBlockId;
    wellButton.hidden = !selected || jobs.has(selected.blockId);
    const name = c => translate(`Bloc (${c.x}, ${c.y})`,`Block (${c.x}, ${c.y})`);
    const labelsById = new Map(state.cells.map(c=>[c.id,name(c)]));
    if(showDashboard) dashboard.render(labelsById,state.wells.map(well=>({
      label:labelsById.get(well.blockId),status:statusText(well.equipmentOffline ? 'maintenance' : well.status),oil:well.monthOilBbl,gas:well.monthGasMcf,
      oilChange:well.oilChange,gasChange:well.gasChange,water:well.flow?.waterBbl,cost:well.cost,opex:well.flow?.attributedOpex,
    })));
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
    if(installations && state.budget!=null) data.push([translate('Trésorerie','Cash'),quantity(state.budget,'$')]);
    if(installations && cell){
      const pad = state.pads.find(p=>p.blockId===cell.id);
      if(pad){
        const availability = pad.readyMonth==null ? '—' :
          pad.readyMonth<=state.month ? translate('Prêt','Ready') :
          translate(`Disponible au mois ${format(pad.readyMonth)}`,`Ready in month ${format(pad.readyMonth)}`);
        data.unshift([labels.pad,availability]);
      }
    }
    const roof = cell?.geology?.roof;
    if(structure && cell){
      const value = roof ? [depthText(roof.depth),
        roof.error>0 ? `± ${depthText(roof.error)}` : null,sourceLabel(roof.source)].filter(Boolean).join(' · ') :
        translate('Sans étude de profondeur','No depth survey');
      data.unshift([translate('Toit du réservoir','Reservoir top'),value]);
    } else if(structure && !depths.length){
      data.unshift([translate('Toit du réservoir','Reservoir top'),translate('Aucune étude de profondeur','No depth surveys yet')]);
    }
    if(selected?.drilledMonth!=null) data.push([translate('Mois du forage','Drilling month'),format(selected.drilledMonth)]);
    if(selected?.waiting && selected.readyMonth!=null){
      data.push([translate('Appareil disponible au mois','Rig available in month'),format(selected.readyMonth)]);
    } else if(selected?.progress!=null){
      data.push([translate('Avancement selon le calendrier','Scheduled progress'),percent(selected.progress)]);
    }
    if(selected?.endsMonth!=null) data.push([translate('Fin du forage','Drilling ends'),format(selected.endsMonth)]);
    if(selected?.monthsActive!=null) data.push([translate('Mois actifs','Active months'),format(selected.monthsActive)]);
    if(selected?.cost!=null) data.push([translate('Coût du forage','Drilling cost'),`${format(selected.cost)} $`]);
    if(selected?.legacyVolume!=null) data.push([translate('Cumul historique, unité d’origine','Legacy total, original unit'),format(selected.legacyVolume)]);
    renderLayers(structure ? cell?.geology?.layers ?? [] : []);
    renderCompletions(selected?.completions ?? []);
    renderDiagnostic(selected);
    if(selected?.flow){
      const flow=selected.flow;
      for(const [label,value,unit] of [
        [translate('Eau produite','Produced water'),flow.waterBbl,'bbl'],
        [translate('Gaz associé','Associated gas'),flow.associatedGasMcf,'Mcf'],
        [translate('Brut traité','Crude handled'),flow.handledBbl,'bbl'],
        [translate('Brut différé','Crude deferred'),flow.deferredBbl,'bbl'],
        [translate('Charges attribuées','Attributed operating costs'),flow.attributedOpex,'$'],
      ]) if(value!=null) data.push([label,quantity(value,unit)]);
      if(flow.waterBbl!=null && flow.handledBbl>0){
        data.push([translate('Part d’eau produite','Produced water share'),
          percent(flow.waterBbl/(flow.waterBbl+flow.handledBbl))]);
      }
    }
    if(selected?.oilChange!=null) data.push([translate('Évolution mensuelle de l’huile','Monthly oil change'),percent(selected.oilChange)]);
    if(selected?.gasChange!=null) data.push([translate('Évolution mensuelle du gaz','Monthly gas change'),percent(selected.gasChange)]);

    details.replaceChildren();
    for(const [label,value] of data){
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = value;
      details.append(dt,dd);
    }
  }

  dialog.querySelector('[data-ops-label="close"]').onclick = () => dialog.close();
  function setZoom(value, x = 0, y = 0){
    const next = Math.max(1,Math.min(3,value));
    const scale = next/zoom;
    offsetX = x+(offsetX-x)*scale;
    offsetY = y+(offsetY-y)*scale;
    zoom = next;
  }
  function fit(){
    zoom = 1;
    offsetX = offsetY = 0;
    redrawMap();
  }
  dialog.querySelector('[data-ops-label="rotation"]').onclick = () => {
    rotation = (rotation+1)%4;
    if(activeBlock!=null && zoom>1) centerSelection = true;
    else offsetX = offsetY = 0;
    redrawMap();
  };
  dialog.querySelector('[data-ops-label="zoomIn"]').onclick = () => { setZoom(zoom*1.25); redrawMap(); };
  dialog.querySelector('[data-ops-label="zoomOut"]').onclick = () => { setZoom(zoom/1.25); redrawMap(); };
  dialog.querySelector('[data-ops-label="reset"]').onclick = fit;
  gridButton.onclick = ()=>{
    showGrid = !showGrid;
    gridButton.setAttribute('aria-pressed',String(showGrid));
    redrawMap();
  };
  mode.onchange = render;
  picker.onchange = () => {
    const id = picker.value==='' ? null : Number(picker.value);
    select(id);
    if(id==null){ fit(); render(); }
    else {
      centerSelection = mode.value!=='dashboard' && zoom>1;
      render();
    }
  };
  scene.addEventListener('wheel',event=>{
    event.preventDefault();
    const rect = scene.getBoundingClientRect();
    const delta = event.deltaMode ? Math.sign(event.deltaY)*60 : event.deltaY;
    setZoom(zoom*Math.exp(-delta*.002),event.clientX-rect.left-rect.width/2,event.clientY-rect.top-rect.height/2);
    redrawMap();
  },{passive:false});
  scene.addEventListener('keydown',event=>{
    switch(event.key){
      case 'ArrowLeft': offsetX += 30; break;
      case 'ArrowRight': offsetX -= 30; break;
      case 'ArrowUp': offsetY += 30; break;
      case 'ArrowDown': offsetY -= 30; break;
      case '+': case '=': setZoom(zoom*1.25); break;
      case '-': setZoom(zoom/1.25); break;
      case '0': event.preventDefault(); fit(); return;
      default: return;
    }
    event.preventDefault();
    redrawMap();
  });

  const pointers = new Map();
  let dragged = false;
  scene.addEventListener('pointerdown',event=>{
    if(event.button!==0) return;
    if(!pointers.size) dragged = false;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    scene.setPointerCapture(event.pointerId);
  });
  scene.addEventListener('pointermove',event=>{
    const from = pointers.get(event.pointerId);
    if(!from) return;
    const dx = event.clientX-from.x, dy = event.clientY-from.y;
    const other = [...pointers].find(([id])=>id!==event.pointerId)?.[1];
    if(!other && !dragged && Math.hypot(dx,dy)<5) return;
    if(other){
      const before = Math.hypot(from.x-other.x,from.y-other.y);
      const after = Math.hypot(event.clientX-other.x,event.clientY-other.y);
      const rect = scene.getBoundingClientRect();
      if(before>0) setZoom(zoom*after/before,(from.x+other.x-rect.width)/2-rect.left,
        (from.y+other.y-rect.height)/2-rect.top);
    }
    offsetX += other ? dx/2 : dx;
    offsetY += other ? dy/2 : dy;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    dragged = true;
    redrawMap();
  });
  scene.addEventListener('lostpointercapture',event=>pointers.delete(event.pointerId));
  scene.onclick = event => {
    if(dragged) return;
    const rect = scene.getBoundingClientRect();
    const x = event.clientX-rect.left, y = event.clientY-rect.top;
    const marker = markerHits.slice().reverse().find(m=>Math.hypot(x-m.x,y-m.y)<=m.radius);
    const tile = hitAreas.slice().reverse().find(t=>Math.abs(x-t.x)/t.a+Math.abs(y-t.y)/t.b<=1);
    const hit = marker ?? tile;
    if(hit){ select(hit.id); render(); }
  };
  dialog.addEventListener('close',()=>cancelAnimationFrame(animation));
  reduceMotion.addEventListener('change',()=>redrawMap());
  sectionAxis.onchange = render;
  sectionDepth.onchange = sectionUncertainty.onchange = sectionRoofOnly.onchange = paintSection;
  sectionPanel.addEventListener('toggle',render);
  new ResizeObserver(paintSection).observe(sectionCanvas);
  new ResizeObserver(render).observe(scene);
  return {open:()=>{
    if(!dialog.open) dialog.showModal();
    render();
  },render};
}
