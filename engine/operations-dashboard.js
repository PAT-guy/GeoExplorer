function createOperationsDashboard(panel, {translate,format,readHistory,selectWell}){
  const controls = panel.querySelector('#operationsPeriod');
  const completionPicker = panel.querySelector('#operationsCompletion');
  const completionControl = panel.querySelector('[data-ops-completion-picker]');
  const completionLabel = c => {
    const phase = c.phase==='oil' ? translate('Huile','Oil') : translate('Gaz','Gas');
    return Number.isInteger(c.horizon) ? `${phase} · H${c.horizon+1}` : phase;
  };
  const charts = panel.querySelector('.operations-charts');
  const alertList = panel.querySelector('.operations-alerts');
  const period = panel.querySelector('[data-ops-period]');
  const summary = panel.querySelector('[data-ops-production-scope]');
  const compare = panel.querySelector('[data-ops-compare]');
  const comparisonTable = panel.querySelector('[data-ops-comparison-table]');
  const breakdown = panel.querySelector('[data-ops-finance-breakdown]');
  const data = panel.querySelector('[data-ops-history-table]');
  const numberM = new Intl.NumberFormat(translate('fr-FR','en-US'),{maximumFractionDigits:2});
  const metrics = [
    {key:'oil',title:translate('Huile enregistrée','Recorded oil'),unit:'bbl',color:'#ca923b'},
    {key:'gas',title:translate('Gaz enregistré','Recorded gas'),unit:'Mcf',color:'#459a84'},
    {key:'budget',title:translate('Trésorerie en fin de mois','End-of-month cash'),unit:'M$',color:'#357ca0'},
    {key:'net',title:translate('Flux mensuel net','Monthly net cash flow'),unit:'M$',color:'#ad6452'},
  ];
  let current = null, signature = '', completionSignature = '';
  const make = (tag,text)=>{
    const el = document.createElement(tag);
    if(text!=null) el.textContent = text;
    return el;
  };
  const display = (value,m)=>{
    if(m.unit==='M$' && Math.abs(value)<1e6) return `${format(value)} $`;
    const number = m.unit==='M$' ? numberM.format(value/1e6) : format(value);
    return `${number} ${m.unit}`;
  };
  const valuesFor = m => (m.key==='oil'||m.key==='gas' ? current.production : current.finance);
  const plots = metrics.map(m=>{
    const card = make('section'), heading = make('h4',m.title);
    const latest = make('p'), canvas = make('canvas');
    card.className = 'operations-chart';
    latest.className = 'operations-chart-latest';
    canvas.setAttribute('aria-hidden','true');
    card.append(heading,latest,canvas);
    charts.append(card);
    return {m,latest,canvas};
  });
  const from = ()=>Math.max(0,current.month-Number(controls.value)+1);
  function paint({m,canvas,latest}){
    const records = valuesFor(m).filter(row=>Number.isFinite(row[m.key]));
    const newest = records.at(-1);
    const reporting = newest?.wells==null ? '' :
      ` · ${translate(`${newest.wells} puits relevés`,`${newest.wells} wells reporting`)}`;
    latest.textContent = newest ? `${display(newest[m.key],m)} · ${translate('mois','month')} ${newest.month}${reporting}` :
      translate('Aucune donnée pour cette période','No data for this period');
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h) return;
    const dpr=window.devicePixelRatio || 1;
    canvas.width=Math.round(w*dpr);
    canvas.height=Math.round(h*dpr);
    const ctx=canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if(!records.length) return;
    const min=Math.min(0,...records.map(row=>row[m.key]));
    const max=Math.max(0,...records.map(row=>row[m.key]));
    const left=64,right=w-12,top=13,bottom=h-23;
    const x = month=>left+(right-left)*(month-from())/Math.max(1,current.month-from());
    const y = value=>bottom-(bottom-top)*(value-min)/Math.max(1,max-min);
    const theme=getComputedStyle(panel);
    ctx.font='11px '+(theme.getPropertyValue('--sans') || 'sans-serif');
    ctx.fillStyle=theme.getPropertyValue('--muted');
    ctx.strokeStyle=theme.getPropertyValue('--line');
    for(const value of [...new Set([min,0,max])]){
      ctx.beginPath(); ctx.moveTo(left,y(value)); ctx.lineTo(right,y(value)); ctx.stroke();
      ctx.fillText(display(value,m),2,y(value)+4);
    }
    ctx.fillText(String(from()),left,h-6);
    ctx.textAlign='right';
    ctx.fillText(String(current.month),right,h-6);
    ctx.strokeStyle=m.color;
    ctx.fillStyle=m.color;
    ctx.lineWidth=2;
    ctx.beginPath();
    for(let i=0;i<records.length;i++){
      const point=records[i], previous=records[i-1];
      if(previous && point.month===previous.month+1) ctx.lineTo(x(point.month),y(point[m.key]));
      else ctx.moveTo(x(point.month),y(point[m.key]));
    }
    ctx.stroke();
    for(const point of records){
      ctx.beginPath();
      ctx.arc(x(point.month),y(point[m.key]),2.2,0,Math.PI*2);
      ctx.fill();
    }
  }
  function draw(){
    if(!panel.hidden && current) plots.forEach(paint);
  }
  new ResizeObserver(draw).observe(charts);

  function renderTable(){
    const table=make('table'), head=make('tr');
    const headers=[translate('Mois','Month'),...metrics.map(m=>m.title)];
    for(const label of headers){
      const th=make('th',label);
      th.scope='col';
      head.append(th);
    }
    const thead=make('thead');
    thead.append(head);
    const body=make('tbody');
    const byProd=new Map(current.production.map(row=>[row.month,row]));
    const byCash=new Map(current.finance.map(row=>[row.month,row]));
    for(let month=current.month;month>=from();month--){
      const row=make('tr');
      const th=make('th',String(month));
      th.scope='row';
      row.append(th);
      for(const m of metrics){
        const source = m.key==='oil'||m.key==='gas' ? byProd : byCash;
        const value = source.get(month)?.[m.key];
        row.append(make('td',Number.isFinite(value) ? display(value,m) : '—'));
      }
      body.append(row);
    }
    table.append(thead,body);
    data.replaceChildren(table);
  }

  function renderComparison(wells){
    compare.hidden = wells.length<2;
    comparisonTable.replaceChildren();
    if(compare.hidden) return;
    const table = make('table'), head = table.createTHead().insertRow();
    const extra = [
      {key:'oilChange',title:translate('Variation huile','Oil change'),show:n=>`${format(n*100)} %`},
      {key:'gasChange',title:translate('Variation gaz','Gas change'),show:n=>`${format(n*100)} %`},
      {key:'water',title:translate('Eau produite','Produced water'),show:n=>`${format(n)} bbl`},
      {key:'cost',title:translate('Coût du forage','Drilling cost'),show:n=>display(n,metrics[3])},
      {key:'opex',title:translate('Charges attribuées','Attributed operating costs'),show:n=>display(n,metrics[3])},
    ].filter(metric=>wells.some(well=>Number.isFinite(well[metric.key])));
    for(const text of [translate('Puits','Well'),translate('État','Status'),metrics[0].title,metrics[1].title,...extra.map(metric=>metric.title)]){
      const cell = make('th',text);
      cell.scope = 'col';
      head.append(cell);
    }
    const body = table.createTBody();
    for(const well of wells){
      const row = body.insertRow(), label = make('th',well.label);
      label.scope = 'row';
      row.append(label,make('td',well.status));
      for(const metric of metrics.slice(0,2)){
        const value = well[metric.key];
        row.append(make('td',Number.isFinite(value) ? display(value,metric) : '—'));
      }
      for(const metric of extra){
        const value = well[metric.key];
        row.append(make('td',Number.isFinite(value) ? metric.show(value) : '—'));
      }
    }
    comparisonTable.append(table);
  }

  function renderAlerts(labelsById){
    const nodes=[];
    const months = n=>`${format(n)} ${translate('mois restants','months remaining')}`;
    const {strike,storm,wells} = current.alerts;
    if(strike>0) nodes.push(make('li',`${translate('Grève','Strike')} · ${months(strike)}`));
    if(storm>0) nodes.push(make('li',`${translate('Tempête en mer','Offshore storm')} · ${months(storm)}`));
    for(const well of wells){
      const item=make('li');
      const label=labelsById.get(well.id) ?? translate('Puits','Well');
      const button=make('button',`${translate('Éruption de puits','Well blowout')} · ${label} · ${months(well.months)}`);
      button.className='btn';
      button.type='button';
      button.onclick=()=>selectWell(well.id);
      item.append(button);
      nodes.push(item);
    }
    if(!nodes.length) nodes.push(make('li',translate('Aucun arrêt ou incident actif enregistré.','No active stoppage or incident recorded.')));
    alertList.replaceChildren(...nodes);
  }

  let labels = new Map(), comparison = [];
  function render(labelsById=labels,wells=comparison){
    labels = labelsById;
    comparison = wells;
    if(panel.hidden) return;
    const duration = Number(controls.value);
    const chosen = completionPicker.value;
    let state = readHistory(duration,chosen==='' ? null : Number(chosen));
    if(current && state.selectedId!==current.selectedId && chosen!==''){
      completionPicker.value='';
      state=readHistory(duration,null);
    }
    const keyOptions=JSON.stringify([state.selectedId,state.completions]);
    completionControl.hidden=!state.completions.length;
    if(keyOptions!==completionSignature){
      completionSignature=keyOptions;
      completionPicker.replaceChildren(new Option(translate('Puits entier','Entire well'),''));
      for(const c of state.completions) completionPicker.append(new Option(completionLabel(c),String(c.index)));
    }
    completionPicker.value=state.completion ? String(state.completion.index) : '';
    const relevantIds = [state.selectedId,...state.alerts.wells.map(well=>well.id)];
    const key=JSON.stringify([state,controls.value,relevantIds.map(id=>labels.get(id)),comparison]);
    if(key===signature) return;
    signature=key;
    current=state;
    period.textContent=`${translate('Mois','Months')} ${from()}–${current.month}`;
    summary.textContent=current.selectedId==null ? translate('Production documentée du champ','Documented field production') :
      [translate('Production documentée','Documented production'),labels.get(current.selectedId),
        current.completion ? completionLabel(current.completion) : null].filter(Boolean).join(' · ');
    const amounts = current.latestBreakdown;
    breakdown.hidden = !amounts;
    if(amounts){
      const cash = value=>display(value,metrics[3]);
      breakdown.textContent = [
        `${translate('Mois','Month')} ${current.month}`,
        `${translate('Revenus','Revenue')} ${cash(amounts.revenue)}`,
        `${translate('Charges','Operating costs')} ${cash(amounts.opex)}`,
        `${translate('Remboursements','Loan payments')} ${cash(amounts.loanPayments)}`,
        amounts.serviceCost>0 ? `${translate('Dont entretien dans les charges','Service included in costs')} ${cash(amounts.serviceCost)}` : null,
      ].filter(Boolean).join(' · ');
    }
    draw();
    renderTable();
    renderComparison(comparison);
    renderAlerts(labels);
  }
  controls.onchange=completionPicker.onchange=()=>render();
  return {render};
}
