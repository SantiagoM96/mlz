const $=s=>document.querySelector(s);
const icon=n=>'<span class="material-symbols-outlined" aria-hidden="true">'+n+'</span>';
const dueIcon=kind=>icon(kind==='ddjj'?'description':'payments');
const titles={abl:'Tasa por Servicios Generales',auto:'Impuesto Automotores',moto:'Patente Motovehículos',higiene:'Tasa por Seguridad e Higiene',publicidad:'Publicidad y Propaganda',antenas:'Antenas'};
const nav=[['abl','Inmueble','home'],['auto','Automotor y Motovehículo','directions_car'],['higiene','Seguridad e Higiene','factory'],['publicidad','Publicidad y Propaganda','campaign'],['antenas','Antenas','cell_tower']];
const features=[['document_search','Consultar tus deudas','Revisá el estado de tus tasas municipales y automotores, y accedé a las boletas para realizar el pago.'],['task_alt','Regularizar deudas vencidas','Actualizá deudas pendientes y accedé a las opciones disponibles para poner tu cuenta al día.'],['calendar_month','Solicitar planes de pago','Financiá deudas de la Tasa por Servicios Generales y Automotor en cuotas.'],['upload_file','Presentar declaraciones juradas','Descargá y presentá las declaraciones juradas correspondientes a tu actividad comercial.'],['directions_car','Gestionar automotores y motos','Realizá altas impositivas, bajas y cambios de titularidad de vehículos.'],['folder_open','Consultar expedientes','Seguí el estado y avance de tus trámites y expedientes.'],['mark_email_read','Adherirse a la boleta electrónica','Recibí tus boletas por correo electrónico y simplificá la gestión de tus pagos.'],['bookmark_check','Solicitar certificado de exención','Tramitá el certificado de exención de la Tasa por Servicios Generales.']];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateFmt=s=>s?s.split('-').reverse().join('/'): '—';
const dateObj=s=>new Date(s+'T12:00:00Z');
const todayISO=()=>{const p=new Intl.DateTimeFormat('en',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-')};
const dayDiff=(a,b)=>Math.round((dateObj(a)-dateObj(b))/86400000);
const capitalize=s=>s.charAt(0).toUpperCase()+s.slice(1);
const humanDate=s=>{const d=s.split('-')[2];return d+' '+capitalize(new Intl.DateTimeFormat('es-AR',{month:'long',timeZone:'UTC'}).format(dateObj(s)))};
const period=r=>(r.month?months[r.month-1]:'Anual')+' - '+r.year;
let months=[],payments=[],current='home',activeTax=null,activeRegime=null,expanded=false,calendarYears={};
const visibleNav=()=>nav;
const periodStart='2026-11-01',periodEnd='2027-12-31';
const dueFields=['ddjj','firstDue','secondDue'];
const inCalendarWindow=date=>Boolean(date&&date>=periodStart&&date<=periodEnd);
function visibleRows(tax,regime=null){
 const source=[...(calendarYears[2027]?.rows||[]),...(calendarYears[2026]?.rows||[])];
 const seen=new Set();
 return source.filter(r=>r.tax===tax&&(!regime||r.regime===regime)).flatMap(r=>{
  const key=[r.tax,r.tax==='higiene'?r.regime:'',r.year,r.month,r.mode].join('|');
  if(seen.has(key))return [];
  const copy={...r};
  for(const field of dueFields)if(!inCalendarWindow(copy[field]))copy[field]=null;
  // Solo se publican fechas confirmadas dentro del rango. Los datos fuente se conservan.
  copy.ddjjPending=false;
  delete copy.firstDuePending;delete copy.secondDuePending;
  if(!dueFields.some(field=>copy[field]))return [];
  seen.add(key);return [copy];
 });
}
function nextControl(tax){
 const available=events(tax).some(e=>!e.pending&&e.date>=todayISO());
 return '<div class="calendar-year-picker"><button type="button" class="calendar-year-option'+(available?' is-active':'')+'" data-next-jump aria-pressed="'+available+'"'+(available?'':' disabled')+'>Próximo vencimiento</button></div>';
}
function chooseNextIndex(items,today=todayISO()){
 const next=items.findIndex(e=>!e.pending&&e.date>=today);
 return next<0?Math.max(0,items.length-1):next;
}

const dueText=r=>r.firstDuePending||dateFmt(r.firstDue);
const quotaText=r=>r.quota==='Anual'?'Pago anual':r.quota==='DJ Anual'?'Declaración jurada anual':'Cuota '+r.quota;
const groups=[['Web','Web','Disponible las 24 horas'],['Débito automático','Débito Automático','No te olvidás nunca de pagar'],['Red de cobranza','Red de cobranza','Pagá en puntos habilitados de todo el país'],['Banco','Bancos','Pago a través de entidades bancarias adheridas'],['Cámara','Cámaras de Comercio','Pago presencial en instituciones adheridas'],['Cajero automático','Cajeros Automáticos','Operaciones disponibles en terminales habilitadas']];
const paymentItem=p=>'<article class="payment-item"><h4>'+esc(p.entity)+'</h4>'+(p.address?'<p>'+esc(p.address)+'</p>':'')+(p.hours?'<p>'+esc(p.hours)+'</p>':'')+'<p>'+esc(p.methods.join(', '))+'</p></article>';
function renderPayments(){ $('#payment-groups').innerHTML=groups.map(([k,title,desc])=>'<section class="payment-group"><h3>'+title+'</h3><p>'+desc+'</p><div class="items">'+payments.filter(p=>p.channel===k).map(paymentItem).join('')+'</div></section>').join('');const cg=payments.filter(p=>p.channel==='CGM');$('#cgm').innerHTML=(expanded?cg:cg.slice(0,3)).map(paymentItem).join('');$('#expand-cgm').textContent=expanded?'Ver menos':'Ver todos los CGM';$('#expand-cgm').setAttribute('aria-expanded',String(expanded));}
function banner(compact=false){return compact?'<picture class="annual-banner compact-banner"><source media="(max-width:767px)" srcset="./assets/banner-home-mobile.jpg?v=20261124-banners-v1"><img src="./assets/banner-calendar-desktop.jpg?v=20261124-banners-v1" width="1200" height="145" alt="Pago anual 2027 · 2 meses de bonificación · Medios de pago"></picture>':'<div class="annual-banner home-banner"><img class="banner-desktop" src="./assets/banner-home-desktop.jpg?v=20261124-banners-v1" width="1200" height="269" alt="Pago anual 2027 · 2 meses de bonificación · Tasa por Servicios Generales ABL"><img class="banner-mobile" src="./assets/banner-home-mobile.jpg?v=20261124-banners-v1" width="400" height="153" alt="Pago anual 2027 · 2 meses de bonificación"></div>'}
function home(){return banner()+'<div class="actions">'+[['document_search','Consultar Deuda','Revisá tus deudas, vencimientos y pagos pendientes en un solo lugar.'],['paid','Pagar Tasas','Pagá tus tasas municipales online de forma rápida, simple y segura.']].map(([i,t,d])=>'<a class="action" href="https://sag.lomasdezamora.gov.ar/" target="_blank" rel="noopener noreferrer"><span class="icon">'+icon(i)+'</span><div><h3>'+t+'</h3><p class="muted">'+d+'</p></div></a>').join('')+'</div><section><div class="intro"><h2>Calendario de Pagos</h2><p class="muted">Encontrá el cronograma completo de vencimientos e información tributaria oficial</p></div><div class="tax-grid">'+visibleNav().map(([k,t,i])=>'<a class="tax-card" href="#'+k+'"><span class="icon">'+icon(i)+'</span><div><h3>'+t+'</h3><p class="muted">Ver más</p></div></a>').join('')+'</div></section><section><div class="intro"><h2>¿Qué podés hacer en el Portal de ARLO?</h2><p class="muted">Ahorrá tiempo y resolvé tus trámites de forma online. Consultá tu estado de deuda, pagá tus tasas y descargá tus comprobantes de forma rápida y segura.</p></div><div class="feature-grid">'+features.map(([i,t,d])=>'<article class="feature"><span class="icon">'+icon(i)+'</span><h3>'+t+'</h3><p class="muted">'+d+'</p></article>').join('')+'</div></section>'}
function events(tax){
 return visibleRows(tax).flatMap(r=>[
 ['ddjj','Entrega de DDJJ','ddjj'],['firstDue','Vencimiento de Pago','first'],['secondDue','2° Vencimiento de Pago','second']
 ].filter(([key])=>r[key]).map(([key,label,kind])=>({r,date:r[key],label,kind,fiscalYear:r.year,pending:false})))
 .sort((a,b)=>a.date.localeCompare(b.date)||a.fiscalYear-b.fiscalYear||String(a.r.quota).localeCompare(String(b.r.quota)));
}
function dateCard(e,highlight){let d=e.pending?null:dayDiff(e.date,todayISO());return '<article class="date-card" data-fiscal-year="'+e.fiscalYear+'"'+(highlight?' data-next-due':'')+'><div class="date-head"><strong>'+esc(e.pending?e.displayDate:humanDate(e.date))+'</strong>'+(highlight&&d!==null&&d>=0?'<span class="days">'+(d===0?'Vence hoy':'Faltan '+d+(d===1?' día':' días'))+'</span>':'')+'</div><span class="tag '+e.kind+'">'+dueIcon(e.kind)+'<span>'+esc(e.label)+'</span></span><p class="period">'+period(e.r)+' · '+quotaText(e.r)+'</p>'+ (e.r.tax==='higiene'?'<p class="regime">'+esc(e.r.regime==='Simplificado'?'Régimen Simplificado':e.r.regime)+'</p>':'')+(highlight&&d!==null&&d>=0&&e.kind!=='ddjj'?'<a class="pay-link" href="https://sag.lomasdezamora.gov.ar/" target="_blank" rel="noopener noreferrer">Pagar ahora</a>':'')+'</article>'}
function calendar(tax){
 const all=events(tax),next=chooseNextIndex(all),upcoming=all.find(e=>!e.pending&&e.date>=todayISO())?.date;
 return '<section class="calendar-section" data-tax="'+tax+'"><div class="heading-row"><div class="calendar-heading-main"><h1>'+titles[tax]+'</h1><p class="muted">Informate sobre todas las fechas de vencimiento y descargate el calendario completo.</p>'+nextControl(tax)+'</div><div class="arrows"><button data-dir="-1" aria-label="Vencimientos anteriores">'+icon('chevron_left')+'</button><button data-dir="1" aria-label="Vencimientos siguientes">'+icon('chevron_right')+'</button></div></div><div class="rail" tabindex="0" aria-label="Vencimientos de '+titles[tax]+' de noviembre de 2026 a diciembre de 2027" data-start="'+next+'">'+all.map(e=>dateCard(e,!e.pending&&e.date===upcoming)).join('')+'</div><div class="controls">'+(tax==='higiene'?'<button class="pill" data-open="higiene" data-regime="Régimen General">'+icon('visibility')+' Calendario de Régimen General</button><button class="pill" data-open="higiene" data-regime="Simplificado">'+icon('visibility')+' Calendario de Régimen Simplificado</button>':'<button class="pill" data-open="'+tax+'">'+icon('visibility')+' Ver calendario completo</button>')+(tax==='higiene'?'<button class="pill" data-pdf-both="higiene">'+icon('download')+' Descargar calendarios en PDF</button>':'<button class="pill" data-pdf="'+tax+'">'+icon('download')+' Descargar calendario en PDF</button>')+'</div></section>';
}

const taxDocuments=[
 {
  "title": "Ordenanza Impositiva 2026",
  "group": "ordinance",
  "year": 2026,
  "file": "ordenanza-impositiva-2026.pdf"
 },
 {
  "title": "Ordenanza Fiscal 2026",
  "group": "ordinance",
  "year": 2026,
  "file": "ordenanza-fiscal-2026.pdf"
 },
 {
  "title": "DDJJ Régimen General Mensual",
  "group": "form",
  "file": "formulario-dj-mensual-regimen-general.pdf"
 },
 {
  "title": "DDJJ Anual · Régimen General y Simplificado",
  "group": "form",
  "file": "formulario-dj-anual-2.pdf"
 },
 {
  "title": "Anexo Tasa Vial",
  "group": "form",
  "file": "anexo-tasa-vial.pdf"
 },
 {
  "title": "Valores del Régimen Simplificado · Desde enero 2026 (Cuota 1)",
  "group": "simplified",
  "year": 2026,
  "file": "valores-regimen-simplificado-enero-2026-cuota-1.pdf"
 },
 {
  "title": "Mínimos · Octubre 2026 (Cuota 10)",
  "group": "minimum",
  "year": 2026,
  "file": "minimos-octubre-2026.pdf",
  "shortTitle": "Oct 2026 Cuota 10"
 },
 {
  "title": "Mínimos · Septiembre 2026 (Cuota 9)",
  "group": "minimum",
  "year": 2026,
  "file": "minimos-septiembre-2026.pdf",
  "shortTitle": "Sep 2026 Cuota 9"
 },
 {
  "title": "Mínimos · Agosto 2026 (Cuota 8)",
  "group": "minimum",
  "year": 2026,
  "file": "minimos-agosto-2026.pdf",
  "shortTitle": "Ago 2026 Cuota 8"
 },
 {
  "title": "Mínimos · Julio 2026 (Cuota 7)",
  "group": "minimum",
  "year": 2026,
  "file": "minimos-julio-2026.pdf",
  "shortTitle": "Jul 2026 Cuota 7"
 },
 {
  "title": "Mínimos · Mayo 2026 (Cuota 5)",
  "group": "minimum",
  "year": 2026,
  "file": "minimos-mayo-2026.pdf",
  "shortTitle": "May 2026 Cuota 5"
 },
 {
  "title": "Mínimos · Abril 2026 (Cuota 4)",
  "group": "minimum",
  "year": 2026,
  "file": "minimos-abril-2026.pdf",
  "shortTitle": "Abr 2026 Cuota 4"
 },
 {
  "title": "Mínimos · Marzo 2026 (Cuota 3)",
  "group": "minimum",
  "year": 2026,
  "file": "minimos-marzo-2026.pdf",
  "shortTitle": "Mar 2026 Cuota 3"
 },
 {
  "title": "Mínimos · Febrero 2026 (Cuota 2)",
  "group": "minimum",
  "year": 2026,
  "file": "minimos-febrero-2026.pdf",
  "shortTitle": "Feb 2026 Cuota 2"
 },
 {
  "title": "Mínimos · Enero 2026 (Cuota 1)",
  "group": "minimum",
  "year": 2026,
  "file": "minimos-enero-2026.pdf",
  "shortTitle": "Ene 2026 Cuota 1"
 },
 {
  "title": "Mínimos · Noviembre 2025 (Cuota 11)",
  "group": "minimum",
  "year": 2025,
  "file": "minimos-noviembre-2025.pdf",
  "shortTitle": "Nov 2025 Cuota 11"
 },
 {
  "title": "Valores del Régimen Simplificado · Desde febrero 2025 (Cuota 2)",
  "group": "simplified",
  "year": 2025,
  "file": "valores-regimen-simplificado-febrero-2025-cuota-2.pdf"
 }
];
const documentYears={};
function documentCard(doc){
 if(!doc.file)return '<article class="doc doc-pending">'+icon('description')+'<div>'+esc(doc.title)+'<small>Próximamente disponible'+(doc.pendingOwner?' · <strong>Debe '+esc(doc.pendingOwner)+'</strong>':'')+'</small></div></article>';
 const view='./documents/'+encodeURIComponent(doc.file);
 return '<article class="doc doc-linked"><a class="doc-preview" href="'+view+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc('Ver '+doc.title+' en PDF (abre en una nueva pestaña)')+'">'+icon('description')+'<div>'+esc(doc.shortTitle||doc.title)+'<small>PDF · Vista previa en una nueva pestaña</small></div></a><a class="doc-download" href="'+view+'" download="'+esc(doc.file)+'" aria-label="'+esc('Descargar '+doc.title+' en PDF')+'" title="Descargar PDF">'+icon('download')+'<span class="doc-download-label">Descargar</span></a></article>';
}
function documentSection(title,description,items){
 return '<section class="documents"><h3>'+esc(title)+'</h3><p class="muted">'+esc(description)+'</p><div class="document-grid">'+items.map(documentCard).join('')+'</div></section>';
}
function yearDocumentSection(key,title,description,items){
 const years=[2027,2026];
 const selected=years.includes(documentYears[key])?documentYears[key]:years[0];
 const tabs=years.map(year=>'<button type="button" role="tab" id="doc-tab-'+key+'-'+year+'" aria-controls="doc-panel-'+key+'-'+year+'" aria-selected="'+(year===selected)+'" tabindex="'+(year===selected?'0':'-1')+'" data-document-year="'+year+'" data-document-group="'+key+'">'+year+'</button>').join('');
 const panels=years.map(year=>{
  const files=items.filter(d=>d.year===year);
  return '<div role="tabpanel" id="doc-panel-'+key+'-'+year+'" aria-labelledby="doc-tab-'+key+'-'+year+'" tabindex="0"'+(year===selected?'':' hidden')+'><div class="document-grid">'+(files.length?files:[{title:title+' · '+year}]).map(documentCard).join('')+'</div></div>';
 }).join('');
 return '<section class="documents document-year-section" data-document-section="'+key+'"><div class="document-heading"><h3>'+esc(title)+'</h3><div class="document-year-tabs" role="tablist" aria-label="Año de '+esc(title)+'">'+tabs+'</div></div><p class="muted">'+esc(description)+'</p>'+panels+'</section>';
}
function chooseDocumentYear(button){
 const section=button.closest('[data-document-section]'),year=Number(button.dataset.documentYear),key=button.dataset.documentGroup;
 documentYears[key]=year;
 section.querySelectorAll('[role="tab"]').forEach(tab=>{const selected=tab===button;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1});
 section.querySelectorAll('[role="tabpanel"]').forEach(panel=>{panel.hidden=panel.id!=='doc-panel-'+key+'-'+year});
}
document.addEventListener('click',event=>{const button=event.target.closest('[data-document-year]');if(button)chooseDocumentYear(button)});
document.addEventListener('keydown',event=>{
 const button=event.target.closest('[data-document-year]');if(!button||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
 const tabs=[...button.closest('[role="tablist"]').querySelectorAll('[role="tab"]')],index=tabs.indexOf(button);
 const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
 event.preventDefault();chooseDocumentYear(tabs[next]);tabs[next].focus();
});
function docs(tax){
 let sections='';
 if(tax==='higiene'){
  sections+=documentSection('Información útil','Consultá la constancia de categorización para Seguridad e Higiene.',[{title:'Constancia de Categorización',pendingOwner:'Rentas'}]);
  sections+=yearDocumentSection('simplified','Valores del Régimen Simplificado','Elegí el año para consultar los valores. Cada documento rige desde el período indicado hasta la publicación de nuevos valores.',taxDocuments.filter(d=>d.group==='simplified'));
  sections+=yearDocumentSection('minimum','Mínimos','Consultá los mínimos publicados del año seleccionado, del período más reciente al más antiguo.',taxDocuments.filter(d=>d.group==='minimum'));
  sections+=documentSection('Formularios de DDJJ','Formularios vigentes para todos los años, para completar y presentar.',taxDocuments.filter(d=>d.group==='form'));
 }else if(tax==='publicidad'){
  sections+=documentSection('Información útil','Consultá los códigos de Publicidad y Propaganda.',[{title:'Códigos de Publicidad y Propaganda',shortTitle:'Códigos de Publicidad',file:'codigos-publicidad-propaganda-2027.pdf'}]);
  sections+=documentSection('Formularios de DDJJ','Declaración jurada de Derechos de Publicidad y Propaganda y de ocupación o uso de espacios públicos.',[{title:'Declaración Jurada · Derechos de Publicidad y Propaganda, Ocupación y/o Uso de Espacios Públicos',shortTitle:'DDJJ Publicidad y Espacios Públicos',file:'ddjj-publicidad-espacios-publicos.pdf'}]);
 }
 return sections+documentSection('Ordenanzas 2027','Normativa fiscal e impositiva aplicable a las tasas municipales.',[{title:'Ordenanza Impositiva 2027',pendingOwner:'Rentas'},{title:'Ordenanza Fiscal 2027',pendingOwner:'Rentas'}]);
}
function nextDueInView(rail){
 const bounds=rail.getBoundingClientRect(),left=bounds.left+rail.clientLeft,right=left+rail.clientWidth;
 return [...rail.querySelectorAll('[data-next-due]')].some(card=>{
  const rect=card.getBoundingClientRect();
  return Math.min(rect.right,right)-Math.max(rect.left,left)>1;
 });
}
function syncNextControl(rail){
 const button=rail.closest('.calendar-section').querySelector('[data-next-jump]');
 const active=!button.disabled&&nextDueInView(rail);
 button.classList.toggle('is-active',active);
 button.setAttribute('aria-pressed',String(active));
}
function setArrowState(rail){
 const holder=rail.closest('.calendar-section');
 holder.querySelector('[data-dir="-1"]').disabled=rail.scrollLeft<=2;
 holder.querySelector('[data-dir="1"]').disabled=rail.scrollLeft>=rail.scrollWidth-rail.clientWidth-2;
 syncNextControl(rail);
}
const railCardPosition=(rail,card)=>rail.scrollLeft+card.getBoundingClientRect().left-rail.getBoundingClientRect().left-rail.clientLeft;
const railTarget=(rail,card)=>Math.max(0,Math.min(rail.scrollWidth-rail.clientWidth,railCardPosition(rail,card)));
function nearestRailCard(rail){
 return [...rail.querySelectorAll('.date-card')].reduce((best,card)=>{
  const distance=Math.abs(railTarget(rail,card)-rail.scrollLeft);
  return !best||distance<best.distance?{card,distance}:best;
 },null)?.card;
}
// Dar al último punto de encaje espacio suficiente sin dejar un gran hueco en desktop.
function syncRailEnd(rail){
 const cards=[...rail.querySelectorAll('.date-card')];
 if(cards.length<2)return;
 const first=railCardPosition(rail,cards[0]),step=railCardPosition(rail,cards[1])-first;
 const last=railCardPosition(rail,cards[cards.length-1]);
 const cardWidth=cards[cards.length-1].getBoundingClientRect().width;
 if(step<=0||rail.clientWidth<=0)return;
 const endMargin=16;
 const naturalEnd=Math.max(0,last+cardWidth+endMargin-rail.clientWidth);
 const index=Math.min(cards.length-1,Math.ceil(Math.max(0,naturalEnd-first-1)/step));
 const alignedEnd=first+index*step;
 const extra=Math.max(endMargin,rail.clientWidth+alignedEnd-last-cardWidth);
 rail.style.paddingInlineEnd=Math.ceil(extra)+'px';
}
window.addEventListener('resize',()=>document.querySelectorAll('.rail').forEach(rail=>{syncRailEnd(rail);setArrowState(rail)}),{passive:true});
function initRails(){document.querySelectorAll('.rail').forEach(rail=>{
  const cards=[...rail.querySelectorAll('.date-card')];
  syncRailEnd(rail);
  const initial=cards[Number(rail.dataset.start)];
  rail.classList.add('is-settling');
  if(initial)rail.scrollLeft=railTarget(rail,initial);
  rail.classList.remove('is-settling');
  setArrowState(rail);
  let pointerId=null,originX=0,originScroll=0,dragged=false,settleFrame=null,idleTimer=null,touching=false;
  const clearIdle=()=>{if(idleTimer!==null){clearTimeout(idleTimer);idleTimer=null}};
  const stopSettle=()=>{
    if(settleFrame!==null){cancelAnimationFrame(settleFrame);settleFrame=null}
    rail.classList.remove('is-settling');
  };
  const easeOutCubic=t=>1-Math.pow(1-t,3);
  const settleTo=target=>{
    clearIdle();
    if(settleFrame!==null){cancelAnimationFrame(settleFrame);settleFrame=null}
    // Mantener el snap desactivado durante el ajuste manual, incluido el traspaso desde drag.
    rail.classList.add('is-settling');
    rail.classList.remove('is-dragging');
    const from=rail.scrollLeft,delta=target-from;
    const finish=()=>{rail.scrollLeft=target;settleFrame=null;rail.classList.remove('is-settling');setArrowState(rail)};
    if(Math.abs(delta)<1||window.matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
    const duration=720;
    let started=null;
    const frame=now=>{
      if(!rail.isConnected){settleFrame=null;return}
      if(started===null)started=now;
      const progress=Math.min(1,(now-started)/duration);
      rail.scrollLeft=from+delta*easeOutCubic(progress);
      if(progress<1)settleFrame=requestAnimationFrame(frame);else finish();
    };
    settleFrame=requestAnimationFrame(frame);
  };
  const settleNearest=()=>{
    if(!rail.isConnected||pointerId!==null||touching||settleFrame!==null)return;
    const card=nearestRailCard(rail);
    if(card)settleTo(railTarget(rail,card));
  };
  // Respaldo para navegadores que no completan el snap nativo; esperar el fin de la inercia.
  const scheduleSettle=()=>{
    clearIdle();
    if(pointerId!==null||touching||settleFrame!==null)return;
    idleTimer=setTimeout(()=>{idleTimer=null;const card=nearestRailCard(rail);if(card&&Math.abs(railTarget(rail,card)-rail.scrollLeft)>1)settleNearest()},240);
  };
  rail.addEventListener('scroll',()=>{setArrowState(rail);scheduleSettle()},{passive:true});
  rail.addEventListener('touchstart',()=>{touching=true;clearIdle();stopSettle()},{passive:true});
  const finishTouch=e=>{touching=e.touches.length>0;if(!touching)scheduleSettle()};
  rail.addEventListener('touchend',finishTouch,{passive:true});
  rail.addEventListener('touchcancel',finishTouch,{passive:true});
  rail.addEventListener('wheel',e=>{if(e.deltaX||e.shiftKey){clearIdle();stopSettle()}},{passive:true});
  rail.closest('.calendar-section').querySelector('[data-next-jump]').addEventListener('click',()=>{
    const card=rail.querySelector('[data-next-due]');
    if(card)settleTo(railTarget(rail,card));
  });
  const moveByCard=dir=>{
    const nearest=nearestRailCard(rail);
    const index=cards.indexOf(nearest);
    const card=cards[Math.max(0,Math.min(cards.length-1,index+dir))];
    if(card)settleTo(railTarget(rail,card));
  };
  rail.closest('.calendar-section').querySelectorAll('[data-dir]').forEach(button=>button.addEventListener('click',()=>moveByCard(Number(button.dataset.dir))));
  rail.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button!==0||pointerId!==null||e.target.closest('a,button,input,select,textarea,[role="button"]'))return;
    clearIdle();stopSettle();
    pointerId=e.pointerId;originX=e.clientX;originScroll=rail.scrollLeft;dragged=false;
  });
  rail.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointerId)return;
    const dx=e.clientX-originX;
    if(!dragged&&Math.abs(dx)>5){dragged=true;rail.classList.add('is-dragging');rail.setPointerCapture(e.pointerId)}
    if(dragged){rail.scrollLeft=originScroll-dx;e.preventDefault()}
  });
  const endDrag=e=>{
    if(e.pointerId!==pointerId)return;
    pointerId=null;
    if(rail.hasPointerCapture(e.pointerId))rail.releasePointerCapture(e.pointerId);
    if(dragged){
      rail.dataset.suppressClick='true';
      window.setTimeout(()=>{delete rail.dataset.suppressClick},0);
      settleNearest();
    }else rail.classList.remove('is-dragging');
    dragged=false;
    setArrowState(rail);
  };
  rail.addEventListener('pointerup',endDrag);
  rail.addEventListener('pointercancel',endDrag);
  rail.addEventListener('lostpointercapture',endDrag);
  rail.addEventListener('pointerleave',e=>{if(e.pointerId===pointerId&&!dragged){pointerId=null;scheduleSettle()}});
  rail.addEventListener('click',e=>{
    if(rail.dataset.suppressClick==='true'&&!e.target.closest('a,button')){
      e.preventDefault();e.stopPropagation();delete rail.dataset.suppressClick;
    }
  },true);
  rail.addEventListener('keydown',e=>{
    if(e.target!==rail||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();moveByCard(e.key==='ArrowRight'?1:-1);
  });
})}
function route(){const hash=location.hash.slice(1);if(hash==='medios'){document.getElementById('medios').scrollIntoView();return}current=visibleNav().some(n=>n[0]===hash)?hash:'home';$('#app').innerHTML=current==='home'?home():'<a href="#home" class="pill back">'+icon('chevron_left')+' Atrás</a>'+calendar(current)+(current==='auto'?calendar('moto'):'')+banner(true)+docs(current);document.title=(current==='home'?'Calendario de pagos':titles[current])+' · ARLO';window.scrollTo({top:0,left:0,behavior:'instant'});initRails()}
function tableGroups(tax,regime=null){
 // Fuente compartida con tarjetas y PDF, filtrada por fecha de vencimiento.
 const subset=visibleRows(tax,regime);
 const monthLabel=r=>r.month?months[r.month-1]:'Anual';
 const dates=r=>[r.ddjj,r.firstDue,r.secondDue].filter(Boolean).sort();
 const today=todayISO();
 const nextDate=events(tax).filter(e=>!regime||e.r.regime===regime).find(e=>!e.pending&&e.date>=today)?.date;
 const rowStatus=r=>{
   if(nextDate&&dates(r).includes(nextDate))return 'next';
   const known=dates(r);
   const hasPending=Boolean(r.ddjjPending||r.firstDuePending||r.secondDuePending);
   if(known.length&&known.every(date=>date<today)&&!hasPending)return 'past';
   return 'future';
 };
 // Fecha del primer evento de cada registro, para presentar un calendario cronológico.
 const sortEntries=entries=>[...entries].sort((a,b)=>{
   const aDate=dates(a)[0]||'9999-12-31',bDate=dates(b)[0]||'9999-12-31';
   return aDate.localeCompare(bDate)||a.year-b.year||(a.month||0)-(b.month||0);
 });
 const groups=tax==='higiene'
   ?['Simplificado','Régimen General'].filter(reg=>subset.some(r=>r.regime===reg)).map(reg=>({
     title:reg==='Simplificado'?'Régimen Simplificado':'Régimen General',
     entries:sortEntries(subset.filter(r=>r.regime===reg))
   }))
   :[{title:titles[tax],entries:sortEntries(subset)}];
 return groups.map(({title,entries})=>{
  const fields=[
   {key:'month',label:'Mes',value:r=>monthLabel(r)},
   {key:'year',label:'Año',value:r=>r.year},
   {key:'mode',label:'Modalidad',value:r=>r.mode},
   {key:'quota',label:'Cuota',value:r=>quotaText(r)}
  ];
  if(entries.some(r=>r.ddjj||r.ddjjPending))
    fields.push({key:'ddjj',label:'Presentación de DDJJ',value:r=>r.ddjjPending?'Fecha a confirmar':dateFmt(r.ddjj)});
  if(entries.some(r=>r.firstDue||r.firstDuePending))
    fields.push({key:'firstDue',label:'1er vencimiento',value:r=>dueText(r)});
  if(entries.some(r=>r.secondDue||r.secondDuePending))
    fields.push({key:'secondDue',label:'2do vencimiento',value:r=>r.secondDuePending||dateFmt(r.secondDue)});
  return {title,headers:fields.map(f=>f.label),data:entries.map(r=>fields.map(f=>f.value(r))),keys:fields.map(f=>f.key),statuses:entries.map(rowStatus),nextDates:entries.map(r=>nextDate&&dates(r).includes(nextDate)?nextDate:null),entries};
 });
}
function openCalendar(tax,regime=null){
 activeTax=tax;activeRegime=tax==='higiene'?regime:null;
 $('#calendar-title').textContent=titles[tax]+(activeRegime?' · '+(activeRegime==='Simplificado'?'Régimen Simplificado':'Régimen General'):'');
 const sections=tableGroups(tax,activeRegime);
 // No repetir el título principal ni mostrar una leyenda: solo las tablas se desplazan.
 $('#calendar-tables').innerHTML=
 sections.map(g=>'<section class="calendar-table-group">'+(sections.length>1?'<h3 class="calendar-regime-heading">'+esc(g.title)+'</h3>':'')+'<div class="table-wrap" role="region" tabindex="0" aria-label="Tabla de vencimientos de '+esc(g.title)+'"><table><thead><tr>'+g.headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+
 g.data.map((r,i)=>{
   const status=g.statuses[i];
   return '<tr class="calendar-row-'+status+'"'+(status==='next'?' aria-label="Próximo vencimiento"':'')+'>'+
     r.map((v,j)=>{
       const field=g.keys[j],dueDate=g.entries[i][field];
       const isNextDue=g.nextDates[i]&&['ddjj','firstDue','secondDue'].includes(field)&&dueDate===g.nextDates[i];
       return '<td'+(isNextDue?' class="calendar-next-due"':'')+'>'+
         (isNextDue?'<span class="calendar-due-value"><span class="calendar-current-dot" aria-hidden="true"></span><strong>'+esc(v)+'</strong></span>':
           (j===0&&status==='next'?'<span class="calendar-current-dot" aria-hidden="true"></span>':'')+esc(v))+'</td>';
     }).join('')+'</tr>';
 }).join('')+'</tbody></table></div></section>').join('');
 resetCalendarDrawer();calendarDialog.showModal();syncCalendarScrollLock();
 $('#calendar-dialog .dialog-scroll').scrollTop=0;
 $('#calendar-dialog .calendar-scroll-content').scrollTop=0;
}
function pdfBlob(tax,regime=null){const sections=tableGroups(tax,regime), pages=[];let lines=[];const flush=()=>{if(lines.length)pages.push(lines);lines=[]};const add=(s,size=11,bold=false)=>{if(lines.length>=43)flush();lines.push({s,size,bold})};add('ARLO | Agencia de Recaudación de Lomas de Zamora',14,true);add(titles[tax]+(regime?' - '+regime:'')+' - Calendario nov. 2026-dic. 2027',18,true);add('Prototipo de desarrollo. Fechas según datos provistos.',10);for(const g of sections){if(lines.length>35)flush();add('',10);add(g.title.toUpperCase(),13,true);const widths=g.headers.map((_,i)=>Math.max(g.headers[i].length,...g.data.map(r=>String(r[i]).length))+2);const row=r=>r.map((v,i)=>String(v).padEnd(widths[i])).join('');const rowSize=9;add(row(g.headers),rowSize,true);for(const r of g.data)add(row(r),rowSize)}flush();const enc=s=>String(s).replace(/[–—]/g,'-').replace(/°/g,'º').replace(/[^\x20-\xFF]/g,'?').replace(/([\\()])/g,'\\$1');const objs=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>'];const ids=[];pages.forEach((p,i)=>{let id=objs.length+1;ids.push(id);const stream='BT\n'+p.map((l,j)=>'/F'+(l.bold?2:1)+' '+l.size+' Tf 1 0 0 1 32 '+(795-j*16)+' Tm ('+enc(l.s)+') Tj').join('\n')+'\nET';objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(id+1)+' 0 R >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream')});objs[1]='<< /Type /Pages /Count '+ids.length+' /Kids ['+ids.map(i=>i+' 0 R').join(' ')+'] >>';let out='%PDF-1.4\n',offsets=[0];objs.forEach((o,i)=>{offsets.push(out.length);out+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const xref=out.length;out+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';return Uint8Array.from(out,c=>c.charCodeAt(0))}
function downloadBlob(blob,filename){
 const url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function pdf(tax,regime=null){
 downloadBlob(new Blob([pdfBlob(tax,regime)],{type:'application/pdf'}),'ARLO-'+tax+(regime?'-'+(regime==='Simplificado'?'simplificado':'general'):'')+'-nov2026-dic2027.pdf');
}
// ZIP almacenado (sin compresión): evita que el navegador bloquee una segunda descarga automática.
function zipDocuments(files){
 const encoder=new TextEncoder(),chunks=[],central=[];
 const u16=n=>Uint8Array.of(n&255,(n>>>8)&255);
 const u32=n=>Uint8Array.of(n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255);
 let offset=0,centralLength=0;
 const crc32=data=>{
  let crc=0xffffffff;
  for(const byte of data){crc^=byte;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
  return (crc^0xffffffff)>>>0;
 };
 for(const file of files){
  const name=encoder.encode(file.name),data=file.data,crc=crc32(data);
  const local=[u32(0x04034b50),u16(20),u16(0x0800),u16(0),u16(0),u16(0),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0),name,data];
  chunks.push(...local);
  const record=[u32(0x02014b50),u16(20),u16(20),u16(0x0800),u16(0),u16(0),u16(0),u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(offset),name];
  central.push(...record);
  centralLength+=record.reduce((sum,part)=>sum+part.byteLength,0);
  offset+=local.reduce((sum,part)=>sum+part.byteLength,0);
 }
 return new Blob([...chunks,...central,u32(0x06054b50),u16(0),u16(0),u16(files.length),u16(files.length),u32(centralLength),u32(offset),u16(0)],{type:'application/zip'});
}
function downloadBothCalendars(tax){
 if(tax!=='higiene')return;
 const files=[
  {name:'ARLO-higiene-regimen-general-nov2026-dic2027.pdf',data:pdfBlob(tax,'Régimen General')},
  {name:'ARLO-higiene-regimen-simplificado-nov2026-dic2027.pdf',data:pdfBlob(tax,'Simplificado')}
 ];
 downloadBlob(zipDocuments(files),'ARLO-higiene-calendarios-completos-nov2026-dic2027.zip');
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-next-jump')||b.dataset.dir)return;if(b.dataset.open)openCalendar(b.dataset.open,b.dataset.regime||null);if(b.dataset.pdf)pdf(b.dataset.pdf);if(b.dataset.pdfBoth)downloadBothCalendars(b.dataset.pdfBoth);if(b.id==='close-dialog')closeCalendarDrawer();if(b.id==='print-calendar'&&activeTax)pdf(activeTax,activeRegime);if(b.id==='expand-cgm'){expanded=!expanded;renderPayments()}});
$('#calendar-dialog').addEventListener('click',e=>{if(e.target!==calendarDialog)return;const r=calendarDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeCalendarDrawer()});
window.addEventListener('hashchange',route);
async function start(){try{
 const [cal26,cal27,pay]=await Promise.all([
 fetch('./data/vencimientos.json').then(r=>{if(!r.ok)throw Error('No se pudo cargar calendario 2026');return r.json()}),
 fetch('./data/vencimientos-2027.json?v=20261203-source-v1').then(r=>{if(!r.ok)throw Error('No se pudo cargar calendario 2027');return r.json()}),
 fetch('./data/medios-pago.json').then(r=>{if(!r.ok)throw Error('No se pudo cargar medios de pago');return r.json()})
 ]);
 calendarYears={2026:cal26,2027:cal27};months=cal27.months;payments=pay.rows;
 renderPayments();route();
 if(location.hash==='#medios'&&!$('#app').querySelector('.hero')){$('#app').innerHTML=home();$('#medios').scrollIntoView()}
 }catch(e){$('#app').innerHTML='<h1>No se pudo cargar la información</h1><p>Intentá recargar la página.</p>';console.error(e)}
 finally{
  // Revelar header, contenido y footer juntos: evita que el footer aparezca solo durante la carga.
  document.documentElement.classList.remove('arlo-booting');
 }
}
// Drawer de calendario: adaptación del motion de Agenda/Deportes sin dependencias React.
const calendarDialog = $('#calendar-dialog');
const calendarGrabber = calendarDialog.querySelector('.calendar-grabber');
const drawerMobile = window.matchMedia('(max-width: 767px)');
const drawerReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let sheetStartY = null, sheetStartTime = 0, sheetBaseHeight = 0, sheetMoved = false;
let sheetResetTimer = null, sheetCloseTimer = null, previousBodyOverflow = null, sheetPointerId = null;
function clearSheetReset(){
  if(sheetResetTimer!==null) window.clearTimeout(sheetResetTimer);
  sheetResetTimer=null;
}
function clearSheetGesture(){
  calendarDialog.classList.remove('sheet-dragging','sheet-stretching','sheet-rebounding','sheet-stretch-rebounding');
  ['--sheet-drag-y','--sheet-stretch-y','--sheet-base-height','--sheet-backdrop-opacity'].forEach(p=>calendarDialog.style.removeProperty(p));
}
function resetCalendarDrawer(){
  clearSheetReset();
  if(sheetCloseTimer!==null)window.clearTimeout(sheetCloseTimer);
  sheetCloseTimer=null;sheetStartY=null;sheetMoved=false;sheetPointerId=null;
  clearSheetGesture();
  calendarDialog.classList.remove('sheet-settled','sheet-exit');
}
function syncCalendarScrollLock(){
  if(calendarDialog.open&&drawerMobile.matches){
    if(previousBodyOverflow===null){previousBodyOverflow=document.body.style.overflow;document.body.style.overflow='hidden'}
  }else if(previousBodyOverflow!==null){document.body.style.overflow=previousBodyOverflow;previousBodyOverflow=null}
}
function closeCalendarDrawer(){
  if(!calendarDialog.open||sheetCloseTimer!==null)return;
  clearSheetReset();sheetStartY=null;sheetPointerId=null;
  if(!drawerMobile.matches||drawerReduced.matches){calendarDialog.close();return}
  calendarDialog.classList.remove('sheet-dragging','sheet-stretching','sheet-rebounding','sheet-stretch-rebounding');
  calendarDialog.classList.add('sheet-settled','sheet-exit');
  sheetCloseTimer=window.setTimeout(()=>{sheetCloseTimer=null;calendarDialog.close()},220);
}
function sheetShouldDismiss(delta,elapsed,height){
  return delta>0&&(delta>=Math.min(168,Math.max(120,height*.24))||(delta>=55&&delta/Math.max(1,elapsed)>=.8));
}
calendarGrabber.addEventListener('pointerdown',e=>{
  if(!drawerMobile.matches||sheetCloseTimer!==null||sheetPointerId!==null||(e.pointerType==='mouse'&&e.button!==0))return;
  clearSheetReset();clearSheetGesture();
  sheetBaseHeight=calendarDialog.getBoundingClientRect().height;
  calendarDialog.style.setProperty('--sheet-base-height',sheetBaseHeight.toFixed(2)+'px');
  calendarDialog.classList.add('sheet-settled');
  sheetStartY=e.clientY;sheetStartTime=e.timeStamp;sheetMoved=false;sheetPointerId=e.pointerId;
  calendarGrabber.setPointerCapture(e.pointerId);
});
calendarGrabber.addEventListener('pointermove',e=>{
  if(sheetStartY===null||e.pointerId!==sheetPointerId)return;
  const delta=e.clientY-sheetStartY;
  if(Math.abs(delta)>8)sheetMoved=true;
  if(delta<0){
    calendarDialog.classList.remove('sheet-dragging');
    calendarDialog.style.setProperty('--sheet-drag-y','0px');
    calendarDialog.style.setProperty('--sheet-stretch-y',(34*(1-Math.exp(Math.abs(delta)/-76))).toFixed(2)+'px');
    calendarDialog.classList.add('sheet-stretching');
    calendarDialog.style.setProperty('--sheet-backdrop-opacity','1');
  }else{
    calendarDialog.classList.remove('sheet-stretching');
    calendarDialog.style.setProperty('--sheet-stretch-y','0px');
    calendarDialog.style.setProperty('--sheet-drag-y',Math.max(0,delta).toFixed(2)+'px');
    calendarDialog.classList.add('sheet-dragging');
    calendarDialog.style.setProperty('--sheet-backdrop-opacity',String(Math.max(.12,1-delta/Math.max(1,sheetBaseHeight))));
  }
});
function endCalendarGesture(e,cancelled){
  if(sheetStartY===null||e.pointerId!==sheetPointerId)return;
  const delta=e.clientY-sheetStartY,elapsed=Math.max(1,e.timeStamp-sheetStartTime);
  sheetStartY=null;sheetPointerId=null;
  if(Math.abs(delta)>8||cancelled)sheetMoved=true;
  if(!cancelled&&sheetShouldDismiss(delta,elapsed,sheetBaseHeight)){closeCalendarDrawer();return}
  const stretched=calendarDialog.classList.contains('sheet-stretching');
  if(drawerReduced.matches||Math.abs(delta)<2){clearSheetGesture();return}
  calendarDialog.classList.remove('sheet-dragging','sheet-stretching');
  calendarDialog.classList.add(stretched?'sheet-stretch-rebounding':'sheet-rebounding');
  calendarDialog.style.setProperty('--sheet-backdrop-opacity','1');
  clearSheetReset();
  sheetResetTimer=window.setTimeout(()=>{clearSheetGesture();sheetResetTimer=null},430);
}
calendarGrabber.addEventListener('pointerup',e=>endCalendarGesture(e,false));
calendarGrabber.addEventListener('pointercancel',e=>endCalendarGesture(e,true));
calendarGrabber.addEventListener('lostpointercapture',e=>endCalendarGesture(e,true));
calendarGrabber.addEventListener('click',()=>{if(!sheetMoved)closeCalendarDrawer();sheetMoved=false});
calendarDialog.addEventListener('cancel',e=>{if(drawerMobile.matches){e.preventDefault();closeCalendarDrawer()}});
calendarDialog.addEventListener('close',()=>{resetCalendarDrawer();syncCalendarScrollLock()});
drawerMobile.addEventListener('change',()=>{if(calendarDialog.open){if(sheetCloseTimer!==null)calendarDialog.close();else resetCalendarDrawer();syncCalendarScrollLock()}});

start();