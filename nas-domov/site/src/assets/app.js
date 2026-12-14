'use strict';
const cfg=window.NAS_DOMOV_CONFIG;
const root=document.querySelector('#app');
const dialog=document.querySelector('#dialog');
const toast=document.querySelector('#toast');
const euros=new Intl.NumberFormat('sk-SK',{style:'currency',currency:'EUR',maximumFractionDigits:2});
const whole=new Intl.NumberFormat('sk-SK',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const money=n=>euros.format(n || 0);
const amount=n=>whole.format(n || 0);
const monthNow=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Bratislava',year:'numeric',month:'2-digit'}).format(new Date());
const monthName=m=>monthPattern.test(m || '')?new Intl.DateTimeFormat('sk-SK',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(m+'-01T12:00Z')).replace('. ',' '):m || '—';
const shortMonth=m=>new Intl.DateTimeFormat('sk-SK',{month:'short',timeZone:'UTC'}).format(new Date(m+'-01T12:00Z')).replace('.','');
const e=value=>String(value??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=url=>/^https?:\/\/[^\s]+$/i.test(url||'')?e(url):'';
const id=()=>crypto.randomUUID();
const demoKey='nas-domov-demo-v1';
const pages=[
 ['dashboard','Prehľad','grid','Stavba'],
 ['budget','Rozpočet','layers','Stavba'],
 ['expenses','Výdavky','receipt','Stavba'],
 ['suppliers','Doklady a dodávatelia','folder','Stavba'],
 ['savings','Sporenie','wallet','Financie'],
 ['flow','Cash flow','trend','Financie'],
 ['finance','Financovanie','bank','Financie'],
 ['simulator','Simulátor','sliders','Financie'],
 ['settings','Nastavenia','settings','Správa'],
 ['backups','Zálohy a história','archive','Správa']
];
const icons={
 home:'<path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
 receipt:'<path d="M5 3l2 2 3-2 2 2 2-2 3 2 2-2v18l-2-2-3 2-2-2-2 2-3-2-2 2zM9 9h6m-6 4h6"/>',
 folder:'<path d="M3 7V5h7l2 2h9v12H3z"/>',
 wallet:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M21 10h-6a2 2 0 0 0 0 4h6m-6-2h.01"/>',
 trend:'<path d="m3 17 6-6 4 4 8-8m-6 0h6v6"/>',
 bank:'<path d="m3 9 9-5 9 5zM5 20h14M7 11v6m5-6v6m5-6v6"/>',
 sliders:'<path d="M5 4v5m0 4v7m7-16v9m0 4v3m7-16v2m0 4v10M2 9h6m1 8h6m1-11h6"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="m9 3-.5 3-2 1.2-2.8-1-2 3.5L4 12l-.1 2-2.2 2.3 2 3.5 3-1 2 1.2.5 3h4l.5-3 2-1.2 3 1 2-3.5-2.2-2.3v-2l2.2-2.3-2-3.5-3 1-2-1.2-.5-3z" transform="translate(1 0) scale(.92)"/>',
 archive:'<path d="M4 8h16v12H4zM3 4h18v4H3zm6 8h6"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 diagonal:'<path d="M6 18 18 6M8 6h10v10"/>',
 chev:'<path d="m9 18 6-6-6-6"/>',
 moon:'<path d="M20 15.2A8.3 8.3 0 0 1 8.8 4 8.5 8.5 0 1 0 20 15.2Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1m0-14-1 1M6 18l-1 1"/>',
 sync:'<path d="M20 8a8 8 0 0 0-14-2L3 9m0-5v5h5m-4 7a8 8 0 0 0 14 2l3-3m0 5v-5h-5"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 clock:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
 pin:'<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 0 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 edit:'<path d="m4 20 4-.8L20 7l-4-4L4 15zM13 6l4 4"/>',
 down:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
 exit:'<path d="M10 4H4v16h6m0-8h11m-4-4 4 4-4 4"/>',
 shield:'<path d="M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6z"/>'
};
const icon=(name,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.grid}</svg>`;
let state, version=-1, token='', admin=false, profileId='P1', busy=false, menu=false, lastSync=0;
let route='dashboard', navHistory='', shortcutStage='', currentPage=1, tab='suppliers', backupTab='backups';
const planPrefs=planningSettings(loadLocal('nas-domov-planning',{}));
const defaultScenario={principal:0,rate:4,term:30,draw:'',mode:'single',tranches:3,extra:0,reserve:planPrefs.reserve,cost:0,shift:0};
const savedScenarios=loadLocal('nas-domov-scenarios',{});
const scenarios={A:{...defaultScenario,...savedScenarios?.A},B:{...defaultScenario,...savedScenarios?.B}};
let period=6, forecastMonth=monthNow(), savingsRange='all';
let filters={q:'',stage:'',status:'',month:'',payer:'',category:'',order:'date-asc'};
let appInstall, syncError='', gisPromise, authGeneration=0;
const theme=()=>localStorage.getItem('nas-domov-theme') || 'light';
document.documentElement.dataset.theme=theme();
const nameFor=(profile,fallback)=>state?.profiles.find(p=>p.id===profile)?.name || fallback;
const headingFor=key=>pages.find(p=>p[0]===key)?.[1];
const option=(value,label,selected)=>`<option value="${e(value)}"${value===selected?' selected':''}>${e(label)}</option>`;
const navLink=(key,label,glyph)=>`<a href="#${key}" class="nav-link${route===key?' selected':''}" ${route===key?'aria-current="page"':''}>${icon(glyph,19)}<span>${label}</span></a>`;
const btn=(label,action,glyph='',kind='secondary',data='')=>`<button class="btn ${kind}" type="button" data-action="${action}" ${data}>${glyph?icon(glyph,17):''}<span>${label}</span></button>`;
const iconBtn=(label,action,glyph,data='')=>`<button class="icon-btn" type="button" title="${e(label)}" aria-label="${e(label)}" data-action="${action}" ${data}>${icon(glyph,19)}</button>`;
const empty=text=>`<div class="empty">${icon('folder',26)}<p>${text}</p></div>`;
const stageName=stage=>String(stage||'Bez etapy').replace(/^\d+\s+/,'');
const phaseIcon=i=>['pin','layers','home','sliders','edit','folder','trend','check'][i%8];
const retiredExpenseStatus='Ušetrené';
const visibleCategory=category=>category.group!=='status' || category.name!==retiredExpenseStatus;
function categoryList(group) {
  return live(state,'categories').filter(c=>c.group===group && visibleCategory(c)).map(c=>c.name);
}
function optionsFor(group,values=[]) {return [...new Set([...categoryList(group),...values.filter(Boolean)])];}
function statusTag(status) {
  const name=status||'Bez stavu';
  return `<span class="tag ${name==='Zaplatené'||name==='Aktívne'?'positive':name==='Zrušené'?'muted':name==='Objednané'?'alert':''}"><i></i>${e(name)}</span>`;
}
function notify(text,bad=false) {
  clearTimeout(notify.timer);
  toast.textContent=text;
  toast.className=bad?'show error':'show';
  notify.timer=setTimeout(()=>toast.className='',5000);
}
function setSync() {
  const node=document.querySelector('#sync-state');
  if(node) {
    node.dataset.error=String(Boolean(syncError));
    node.innerHTML=`<i></i><span>${syncError?'Synchronizácia čaká':cfg.demo?'Lokálny náhľad':'Synchronizované'}</span>`;
    node.title=syncError || (lastSync?new Date(lastSync).toLocaleTimeString('sk-SK'):'');
  }
}
function go(next) {
  menu=false;
  if(location.hash!=='#'+next) location.hash=next;
  else render();
}
function parseRoute() {
  const next=location.hash.slice(1);
  route=pages.some(p=>p[0]===next)?next:'dashboard';
  if(route!==navHistory) {
    currentPage=1;
    if(route==='expenses') {
      filters={q:'',stage:shortcutStage,status:'',month:'',payer:'',category:'',order:'date-asc'}; shortcutStage='';
    }
    navHistory=route;
    window.scrollTo(0,0);
  }
  menu=false;
  render();
}
const intro=(title,desc,actions='')=>`<div class="page-intro"><div><h1>${e(title)}</h1><p>${e(desc)}</p></div>${actions?'<div class="intro-actions">'+actions+'</div>':''}</div>`;
const section=(title,desc='',actions='')=>`<header class="section-head"><div><h2>${title}</h2>${desc?'<p>'+desc+'</p>':''}</div>${actions}</header>`;
const table=(heads,rows,emptyText,wrapClass="")=>rows.length?`<div class="table-wrap ${wrapClass}"><table><thead><tr>${heads.map(x=>'<th scope="col">'+x+'</th>').join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`:empty(emptyText);
const cell=(text,cls='')=>`<td class="${cls}">${text}</td>`;
const row=cells=>'<tr>'+cells.join('')+'</tr>';
const titleCell=(main,sub='')=>`<strong>${e(main||'—')}</strong>${sub?'<small>'+e(sub)+'</small>':''}`;
const edit=(key,row)=>iconBtn('Upraviť '+(row.name||row.month),'edit','edit',`data-key="${key}" data-id="${e(row.id)}"`);
const linkOut=(url,label='Otvoriť')=>safeUrl(url)?`<a class="out-link" href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer">${label} ${icon('diagonal',13)}</a>`:'—';
function render() {
  if(!state) {renderLogin(); return;}
  const nav=['Stavba','Financie','Správa'].map(group=>`<div class="nav-group"><p>${group}</p>${pages.filter(p=>p[3]===group).map(p=>navLink(...p)).join('')}</div>`).join('');
  const user=nameFor(profileId,'Náš domov');
  root.innerHTML=`<div class="layout"><aside class="sidebar ${menu?'open':''}" aria-label="Hlavná navigácia">
    <a class="brand" href="#dashboard"><span class="brand-mark">${icon('home',23)}</span><span>Náš domov<small>Rozpočet stavby</small></span></a>
    <nav>${nav}</nav>
    <div class="sidebar-bottom"><span class="avatar">${e(user.charAt(0))}</span><div><strong>${e(user)}</strong><small>${cfg.demo?'Lokálny účet':admin?'Správca domácnosti':'Člen domácnosti'}</small></div>${cfg.demo?'':iconBtn('Odhlásiť sa','logout','exit')}</div>
  </aside>${menu?'<button class="backdrop" data-action="menu" aria-label="Zavrieť navigáciu"></button>':''}
  <div class="workspace"><header class="topbar"><div class="breadcrumb">${iconBtn('Otvoriť navigáciu','menu','menu')}<span>Projekt stavby</span>${icon('chev',13)}<strong>${headingFor(route)}</strong></div><div class="header-actions"><span class="sync-state" id="sync-state"></span>${iconBtn('Synchronizovať','sync','sync')}${iconBtn(theme()==='dark'?'Zapnúť svetlý režim':'Zapnúť tmavý režim','theme',theme()==='dark'?'sun':'moon')}</div></header>
  <main id="main">${views[route]()}</main>
  <nav class="mobile-nav" aria-label="Rýchla navigácia">${[pages[0],pages[1],pages[2],pages[4]].map(p=>navLink(...p)).join('')}${iconBtn('Ďalšie moduly','menu','menu')}</nav></div></div>`;
  setSync();
  drawCharts();
}
function totals() {
  const rows=activeExpenses(state).filter(row=>row.category!=='Pozemok mimo rozpočtu');
  const paid=rows.filter(r=>r.status==='Zaplatené');
  const budget=total(rows), spent=total(paid);
  return {rows,paid,budget,spent,remaining:cash(budget-spent)};
}
function stageTotals(rows) {
  return optionsFor('stage',rows.map(r=>r.stage)).map(stage=>{
    const own=rows.filter(r=>r.stage===stage);
    return {stage,budget:total(own),spent:total(own.filter(r=>r.status==='Zaplatené')),count:own.length};
  });
}
function kpi(label,value,detail,glyph,tone='') {
  return `<article class="kpi"><div class="kpi-top"><span>${label}</span><span class="kpi-icon ${tone}">${icon(glyph,18)}</span></div><strong>${value}</strong><p>${detail}</p></article>`;
}
function drawPanel(rows,kind='forecast') {
  return `<div class="chart" data-chart="${kind}" data-series="${e(JSON.stringify(rows))}"><canvas role="img" aria-label="Graf mesačných zostatkov. Presné údaje sú v tabuľke Cash flow."></canvas></div>`;
}
function dashboard() {
  const {rows,paid,budget,spent,remaining}=totals();
  const phases=stageTotals(rows);
  const from=monthNow(), plan=financePlan(state,from,planPrefs);
  const forecast=plan.rows.slice(0,period).map(row=>({...row,reserve:plan.reserve}));
  const flow=plan.rows[0];
  const paidCount=paid.length;
  const percent=budget?Math.round(spent/budget*100):0;
  const partner1=nameFor('P1','Števo'), partner2=nameFor('P2','Alžbetka');
  return intro('Finančný prehľad','Sledujte rozpočet, spoločné sporenie a financovanie vášho domu.',btn('Pridať výdavok','new','plus','primary','data-key="expenses"'))+
   `<section class="project-banner"><div class="project-copy"><div class="project-place">${icon('pin',16)} Chorvátsky Grob</div><h2>Stavba rodinného domu</h2><p>${paidCount} uhradených položiek z ${rows.length}</p><div class="project-progress"><span>Čerpanie rozpočtu</span><strong>${percent} %</strong><span class="meter"><i style="width:${Math.min(100,percent)}%"></i></span></div></div><div class="house-art" aria-hidden="true"><div class="house-outline" style="--house-progress:${Math.max(0,Math.min(100,percent))}%"></div></div></section>
   <div class="kpis">${kpi('Celkový rozpočet',amount(budget),'Všetky aktívne položky','layers')}${kpi('Uhradené výdavky',amount(spent),percent+' % z rozpočtu','check','green')}${kpi('Zostáva uhradiť',amount(remaining),rows.length-paidCount+' otvorených položiek','clock','amber')}${kpi('Vlastné prostriedky',amount(plan.ownOpening),flow.savingsInOpening?'Vrátane už vloženého sporenia za tento mesiac':'Po uhradených výdavkoch, pred vkladom za tento mesiac','wallet','blue')}</div>
   <section class="panel">${section('Financovanie stavby','Odhad podľa vášho rozpočtu, sporenia a plánovaných úverov.',`<a class="text-link" href="#simulator">Vyskúšať scenár ${icon('arrow',15)}</a>`)}
   <dl class="plan-summary">
    <div><dt>Mesačné sporenie spolu</dt><dd>${money(flow.stevo+flow.betka)}</dd><small>${e(partner1)} ${money(flow.stevo)} · ${e(partner2)} ${money(flow.betka)}</small></div>
    <div><dt>Vyčerpanie vlastných prostriedkov</dt><dd>${plan.firstOwn?e(monthName(plan.firstOwn)):'V období postačujú'}</dd></div>
    <div><dt>Potrebný dodatočný úver</dt><dd>${money(plan.minimum)}</dd><small>Pri rezerve ${money(plan.reserve)}</small></div>
    <div><dt>Začať vybavovať hypotéku</dt><dd>${plan.applyMonth?e(plan.applyMonth<from?'Čo najskôr':monthName(plan.applyMonth)):'Dodatočný úver netreba'}</dd><small>Predstih ${plan.lead} mes.</small></div>
    <div><dt>Rezerva po dokončení</dt><dd class="${plan.completionBalance<0?'negative':''}">${money(plan.completionBalance)}</dd><small>${e(monthName(plan.completion))}</small></div>
   </dl></section>
   <div class="dashboard-grid"><section class="panel forecast-panel">${section('Výhľad cash flow','Zostatok s plánovaným financovaním a z vlastných zdrojov',`<select aria-label="Obdobie grafu" data-change="period">${[6,12,24,36].map(n=>option(String(n),n+' mesiacov',String(period))).join('')}</select>`)}
   <div class="chart-legend"><span><i></i>Plánovaný zostatok</span><span><i></i>Z vlastných prostriedkov</span><span class="reserve-legend"><i></i>Rezerva</span></div>${drawPanel(forecast)}<a class="text-link" href="#flow">Otvoriť cash flow ${icon('arrow',15)}</a></section>
   <section class="panel phases-panel">${section('Rozpočet podľa etáp','Čerpanie plánovaných nákladov')}
    <div class="phase-list">${phases.slice(0,5).map((p,i)=>`<button type="button" class="phase-row" data-action="stage" data-stage="${e(p.stage)}"><span class="phase-icon p${i}">${icon(phaseIcon(i),18)}</span><span class="phase-info"><strong>${e(stageName(p.stage))}</strong><span class="meter"><i style="width:${p.budget?Math.min(100,p.spent/p.budget*100):0}%"></i></span></span><strong>${amount(p.budget)}</strong></button>`).join('')}</div><a class="text-link" href="#budget">Všetky etapy ${icon('arrow',15)}</a></section></div>
   <div class="dashboard-grid bottom-grid"><section class="panel">${section('Posledné uhradené výdavky','',`<a class="text-link" href="#expenses">Všetky výdavky ${icon('arrow',15)}</a>`)}
   <div class="recent">${[...paid].sort((a,b)=>dateSort(b.date).localeCompare(dateSort(a.date))).slice(0,4).map(r=>`<button class="recent-row" data-action="edit" data-key="expenses" data-id="${e(r.id)}"><span class="phase-icon">${icon('receipt',18)}</span><span>${titleCell(r.name,r.date||r.month)}</span><strong>${money(r.amount)}</strong></button>`).join('')||empty('Zatiaľ nemáte uhradené výdavky.')}</div></section>
   <section class="panel">${section('Mesačné sporenie',e(new Intl.DateTimeFormat('sk-SK',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(monthNow()+'-01T12:00Z'))))}<div class="saving-mini"><div><span class="avatar">${e(partner1[0])}</span><strong>${e(partner1)}</strong><b>${money(flow.stevo)}</b></div><div><span class="avatar alt">${e(partner2[0])}</span><strong>${e(partner2)}</strong><b>${money(flow.betka)}</b></div></div><a class="text-link" href="#savings">Otvoriť sporenie ${icon('arrow',15)}</a></section></div>`;
}
function budget() {
  const data=totals();
  const phases=stageTotals(data.rows);
  return intro('Rozpočet stavby','Náklady, zaplatené položky a zostávajúci rozpočet podľa etáp.',btn('Pridať výdavok','new','plus','primary','data-key="expenses"'))+
   `<div class="kpis three">${kpi('Celkový rozpočet',money(data.budget),'Plánované náklady projektu','layers')}${kpi('Uhradené',money(data.spent),'Všetci platcovia','check','green')}${kpi('Zostáva uhradiť',money(data.remaining),'Otvorené náklady projektu','clock','amber')}</div><section class="panel">${section('Etapy stavby')}${table(['Etapa','Položky','Rozpočet','Uhradené','Zostáva','Čerpanie',''],phases.map((p,i)=>row([cell(`<span class="phase-title"><span class="phase-icon p${i}">${icon(phaseIcon(i),17)}</span>${e(stageName(p.stage))}</span>`),cell(p.count),cell(money(p.budget),'numeric'),cell(money(p.spent),'numeric'),cell(money(p.budget-p.spent),'numeric'),cell(`<span class="meter inline"><i style="width:${p.budget?Math.min(100,p.spent/p.budget*100):0}%"></i></span>`),cell(iconBtn('Zobraziť výdavky','stage','chev',`data-stage="${e(p.stage)}"`))])),'Pridajte prvú etapu v nastaveniach.','pinned-table budget-scroll')}</section>`;
}
function dateSort(value) {return /^\d{4}-\d{2}-\d{2}$/.test(value || '')?value:'';}
const expensePayerKey=row=>row.payer?'name:'+row.payer:'unassigned';
function paidByPayer() {
  const groups=new Map();
  for(const item of activeExpenses(state).filter(row=>row.status==='Zaplatené')) {
    const key=expensePayerKey(item);
    const group=groups.get(key)||{label:item.payer||'Platca neuvedený',sum:0,count:0};
    group.sum=cash(group.sum+Number(item.amount||0));
    group.count++;
    groups.set(key,group);
  }
  const paid=[...groups.values()].sort((a,b)=>b.sum-a.sum || a.label.localeCompare(b.label,'sk'));
  if(!paid.length) return '';
  return `<section class="panel">${section('Uhradené podľa platcu','Súčet všetkých zaplatených výdavkov podľa evidovaného platcu.')}
    <dl class="plan-summary">${paid.map(group=>`<div><dt>${e(group.label)}</dt><dd>${money(group.sum)}</dd><small>Počet platieb ${group.count}</small></div>`).join('')}</dl></section>`;
}
const expenseSortOptions=[
  ['date-asc','Dátum od najstarších'],
  ['date-desc','Dátum od najnovších'],
  ['name','Názov A – Z'],
  ['amount-asc','Suma od najnižšej'],
  ['amount-desc','Suma od najvyššej']
];
const expenseSortDate=row=>dateSort(row.date) || (isMonth(row.month)?row.month+'-01':'');
function compareExpenses(order) {
  return (a,b)=>{
    if(order==='name') return a.name.localeCompare(b.name,'sk');
    if(order==='amount-asc') return Number(a.amount)-Number(b.amount);
    if(order==='amount-desc') return Number(b.amount)-Number(a.amount);
    const first=expenseSortDate(a), second=expenseSortDate(b);
    if(!first || !second) return Number(Boolean(second))-Number(Boolean(first));
    return (order==='date-desc'?-1:1)*first.localeCompare(second);
  };
}
function expenseRows() {
  const all=live(state,'expenses');
  const q=filters.q.trim().toLocaleLowerCase('sk');
  const rows=all.filter(r=>(!q||[r.name,r.category,r.supplier,r.note,r.payer].some(s=>String(s||'').toLocaleLowerCase('sk').includes(q)))&&(!filters.category||r.category===filters.category)&&(!filters.stage||r.stage===filters.stage)&&(!filters.status||r.status===filters.status)&&(!filters.month||r.month===filters.month)&&(!filters.payer||expensePayerKey(r)===filters.payer));
  return rows.sort(compareExpenses(filters.order));
}
function expenseTable() {
  const found=expenseRows(), size=18, pages=Math.max(1,Math.ceil(found.length/size));
  currentPage=Math.min(currentPage,pages);
  const visible=found.slice((currentPage-1)*size,currentPage*size);
  return table(['Položka','Kategória','Etapa','Mesiac','Stav','Platca','Suma',''],visible.map(r=>row([cell(titleCell(r.name)),cell(e(r.category||'—')),cell(e(stageName(r.stage))),cell(titleCell(monthName(r.month),dateSort(r.date)?'Nákup '+r.date.split('-').reverse().join('. '):'')),cell(statusTag(r.status)),cell(e(r.payer||(r.status==='Zaplatené'?'Neuvedený':'—'))),cell(money(r.amount),'numeric strong'),cell(edit('expenses',r))])),'Žiadne výdavky nezodpovedajú filtrom.','pinned-table expenses-scroll')+
   `<footer class="table-foot"><span>${found.length} položiek · ${money(total(found))}</span><div>${btn('Späť','prev','','secondary',currentPage<=1?'disabled':'')}<span>${currentPage} / ${pages}</span>${btn('Ďalej','next','','secondary',currentPage>=pages?'disabled':'')}</div></footer>`;
}
function expenses() {
  const rows=live(state,'expenses');
  const select=(key,label,values)=>`<select aria-label="${label}" data-filter="${key}">${option('',label,filters[key])}${values.map(v=>option(v,key==='stage'?stageName(v):key==='month'?monthName(v):v,filters[key])).join('')}</select>`;
  const payers=[...new Map(rows.map(r=>[expensePayerKey(r),r.payer||'Platca neuvedený']))].sort((a,b)=>a[1].localeCompare(b[1],'sk'));
  const payerFilter=`<select aria-label="Platca" data-filter="payer">${option('','Všetci platcovia',filters.payer)}${payers.map(([key,label])=>option(key,label,filters.payer)).join('')}</select>`;
  return intro('Výdavky','Evidujte plánované nákupy, objednávky a zaplatené položky.',btn('Pridať výdavok','new','plus','primary','data-key="expenses"'))+paidByPayer()+
   `<section class="panel table-panel"><div class="filter-bar"><label class="search">${icon('search',18)}<input type="search" data-filter="q" aria-label="Hľadať výdavky" placeholder="Hľadať výdavky…" value="${e(filters.q)}"></label>${select('category','Všetky kategórie',optionsFor('category',rows.map(r=>r.category)).sort((a,b)=>a.localeCompare(b,'sk')))}${select('stage','Všetky etapy',optionsFor('stage',rows.map(r=>r.stage)))}${select('status','Všetky stavy',optionsFor('status',rows.map(r=>r.status).filter(status=>status!==retiredExpenseStatus)))}${select('month','Všetky mesiace',[...new Set(rows.map(r=>r.month).filter(Boolean))].sort())}${payerFilter}<select aria-label="Zoradiť výdavky" data-filter="order">${expenseSortOptions.map(([value,label])=>option(value,label,filters.order)).join('')}</select></div><div id="expense-results">${expenseTable()}</div></section>`;
}
function savings() {
  const p1=nameFor('P1','Števo'),p2=nameFor('P2','Alžbetka');
  const values=[...savingAmounts(state).values()];
  const toDate=values.filter(r=>r.month==='Prvotné'||r.month<=monthNow());
  const shown=values.filter(r=>savingsRange==='all'||r.month.startsWith(savingsRange));
  const select=`<select aria-label="Rok sporenia" data-change="savingsRange">${option('all','Všetky roky',savingsRange)}${[...new Set(values.filter(r=>monthPattern.test(r.month)).map(r=>r.month.slice(0,4)))].sort().map(y=>option(y,y,savingsRange)).join('')}</select>`;
  return intro('Spoločné sporenie','Mesačné príspevky oboch partnerov a ich vývoj.',btn('Pridať mesiac','new','plus','primary','data-key="savings"'))+
  `<div class="kpis three">${kpi(e(p1),money(total(toDate,'stevo')),'Vklady do aktuálneho mesiaca','wallet','green')}${kpi(e(p2),money(total(toDate,'betka')),'Vklady do aktuálneho mesiaca','wallet','blue')}${kpi('Spolu',money(total(toDate,'stevo')+total(toDate,'betka')),'Vklady vrátane prvotných úspor','layers')}</div>
  <section class="panel">${section('Mesačné príspevky','',select)}${table(['Mesiac',e(p1),e(p2),'Spolu','Poznámka',''],shown.map(r=>row([cell(titleCell(monthName(r.month))),cell(money(r.stevo),'numeric'),cell(money(r.betka),'numeric'),cell(money(r.stevo+r.betka),'numeric strong'),cell(e(r.note||'—'),'note-cell'),cell(edit('savings',r))])),'Pre tento rok nie sú dostupné záznamy.','pinned-table savings-scroll')}</section>`;
}
function planAlerts(plan,from) {
  const relative=month=>{
    const distance=monthDistance(from,month);
    return distance===0?'už v prvom mesiaci':'o '+distance+' mes.';
  };
  const fundingStatus=plan.firstNegative && plan.firstNegative<=plan.completion
    ? 'Plánované výdavky prekračujú dostupné zdroje.'
    : 'Zdroje podľa plánu pokrývajú dokončenie stavby.';
  const entries=[
    [plan.firstOwn?'warning':'success','Vlastné prostriedky',plan.firstOwn?monthName(plan.firstOwn)+' · '+relative(plan.firstOwn):'Postačujú počas sledovaného obdobia.'],
    [plan.firstNegative?'warning':'success','Zostatok pod nulou',plan.firstNegative?monthName(plan.firstNegative)+' · '+relative(plan.firstNegative):'V predikcii neklesá pod nulu.'],
    [plan.firstReserve?'warning':'success','Rezerva '+money(plan.reserve),plan.firstReserve?monthName(plan.firstReserve)+' · prvý pokles pod rezervu':'Rezerva zostáva pokrytá.'],
    [plan.minimum>0?'warning':'success','Financovanie stavby',fundingStatus+(plan.minimum>0?' Do cieľovej rezervy chýba najmenej '+money(plan.minimum)+'.':'')],
    ...(plan.applyMonth?[['warning','Začať vybavovať dodatočný úver',(plan.applyMonth<from?'Čo najskôr · plánovaný termín ':'')+monthName(plan.applyMonth)+' · predstih '+plan.lead+' mes.']]:[])
  ];
  return `<ul class="plan-alerts">${entries.map(([tone,label,detail])=>`<li class="${tone}">${icon(tone==='success'?'check':'clock',17)}<div><strong>${e(label)}</strong><span>${e(detail)}</span></div></li>`).join('')}</ul>`;
}

function planInputs() {
  return `<form class="plan-fields" id="planning-settings">
    <label>Minimálna rezerva (EUR)<input type="number" name="reserve" min="0" max="1000000000" step="0.01" value="${planPrefs.reserve}" required></label>
    <label>Predstih vybavovania úveru (mesiace)<input type="number" name="lead" min="0" max="24" step="1" value="${planPrefs.lead}" required></label>
  </form>`;
}

function planMonthTable(plan,includeScenario='') {
  return `<section class="panel">${section('Mesačné hodnoty'+includeScenario,'Počiatočný zostatok, pohyby a konečný zostatok v EUR')}
  ${table(['Mesiac','Počiatočný zostatok','Príjmy a sporenie','Výdavky na stavbu','Čerpanie úverov','Splátky úverov','Konečný zostatok'],
  plan.rows.map(r=>row([cell(titleCell(monthName(r.month),[r.plannedBalance<0?'Pod nulou':r.plannedBalance<plan.reserve?'Pod rezervou':'',r.savingsInOpening?'Sporenie už v počiatočnom zostatku':''].filter(Boolean).join(' · '))),...['opening','contribution','planned','inflow','repayments','plannedBalance'].map(key=>{
    const value=key==='planned'?r.planned+r.paidInMonth:r[key];
    return cell(money(value),'numeric '+(key==='plannedBalance'?'strong ':'')+(value<0?'negative':''));
  })])),'Nie sú dostupné údaje.')}
  <p class="panel-note">Otvorené výdavky po termíne a bez termínu sa pri aktuálnej predikcii plánujú do prvého dostupného mesiaca. Odpočítajú sa iba splátky zapnuté vo financovaní a splátky simulovaného úveru.</p></section>`;
}
const planChart=(plan,other,first,second)=>`<section class="panel wide-chart">${section('Vývoj zostatku')}
  <div class="chart-legend"><span><i></i>${first}</span><span><i></i>${second}</span><span class="reserve-legend"><i></i>Rezerva ${money(plan.reserve)}</span></div>
  ${drawPanel(plan.rows.map((r,i)=>({...r,actualBalance:other?.rows[i].plannedBalance??r.actualBalance,reserve:plan.reserve})))}</section>`;

function planKPIs(plan) {
  return `<div class="kpis three">${kpi('Zostatok po dokončení',money(plan.completionBalance),monthName(plan.completion),'wallet',plan.completionBalance<plan.reserve?'amber':'green')}
    ${kpi('Potrebný dodatočný úver',money(plan.minimum),'Najväčší schodok voči rezerve do dokončenia','bank',plan.minimum?'amber':'green')}
    ${kpi('Zostatok po 36 mesiacoch',money(plan.rows.at(-1).plannedBalance),monthName(plan.rows.at(-1).month),'trend','blue')}</div>`;
}

function simulationForm(which,model) {
  const date=isMonth(model.draw)&&model.draw>=forecastMonth?model.draw:forecastMonth;
  const number=(field,label,min,max,step='1')=>`<label>${label}<input name="${field}" type="number" value="${e(model[field])}" min="${min}" max="${max}" step="${step}" required></label>`;
  return `<section class="panel">${section('Scenár '+which,'Zmeny zostávajú v tomto prehliadači.')}
    <form class="plan-fields" data-plan-scenario="${which}">
      ${number('principal','Dodatočná hypotéka (EUR)',0,1e9,'0.01')}
      ${number('rate','Ročná úroková sadzba (%)',0,30,'0.01')}
      ${number('term','Splatnosť (roky)',1,50)}
      <label>Mesiac prvého čerpania<input name="draw" type="month" value="${e(date)}" min="${forecastMonth}" max="2199-12" required></label>
      <label>Spôsob čerpania<select name="mode">${option('single','Jednorazové',model.mode)}${option('staged','Postupné mesačné',model.mode)}</select></label>
      <div data-tranches ${model.mode==='staged'?'':'hidden'}>${number('tranches','Počet mesačných čerpaní',2,24)}</div>
      ${number('extra','Úprava mesačného sporenia (EUR)',-1e6,1e6,'0.01')}
      ${number('reserve','Minimálna rezerva (EUR)',0,1e9,'0.01')}
      <label>Zvýšenie otvorených nákladov<select name="cost">${[0,5,10,15].map(n=>option(String(n),n+' %',String(model.cost))).join('')}</select></label>
      ${number('shift','Posun otvorených výdavkov (mesiace)',-36,36)}
    </form></section>`;
}
function simulationResults() {
  const base=financePlan(state,forecastMonth,planPrefs,{},monthNow());
  const a=financePlan(state,forecastMonth,{...planPrefs,reserve:scenarios.A.reserve},scenarios.A,monthNow());
  const b=financePlan(state,forecastMonth,{...planPrefs,reserve:scenarios.B.reserve},scenarios.B,monthNow());
  const compared=[['Základný plán',base],['Scenár A',a],['Scenár B',b]];
  return `<section class="panel">${section('Porovnanie financovania')}
    ${table(['Variant','Mesačná splátka nového úveru','Zostatok v mesiaci čerpania¹','Prvý mesiac pod rezervou','Dodatočne chýba do rezervy','Zostatok po dokončení'],compared.map(([label,plan])=>{
      const firstDraw=plan.mortgage.draws.keys().next().value;
      const drawRow=plan.rows.find(r=>r.month===firstDraw);
      return row([cell(titleCell(label)),cell(money(plan.mortgage.monthlyPayment),'numeric'),cell(drawRow?money(drawRow.plannedBalance):'—','numeric'),cell(e(monthName(plan.firstReserve))),cell(money(plan.minimum),'numeric'),cell(money(plan.completionBalance),'numeric strong')]);
    }),'Nie sú dostupné údaje.')}<p class="panel-note">¹ Vrátane sporenia, výdavkov a splátok v danom mesiaci. Pri postupnom čerpaní sa do plného čerpania použije úrok z čerpanej sumy. Anuitná splátka začína ďalší mesiac po poslednom čerpaní.</p></section>
    ${planChart(a,b,'Scenár A','Scenár B')}
    ${planMonthTable(a,' · scenár A')}${planMonthTable(b,' · scenár B')}`;
}
function flowView(simulated=false) {
  const monthInput=`<label class="compact-field">Prvý mesiac<input type="month" min="1900-01" max="2196-12" value="${e(forecastMonth)}" data-change="forecastMonth"></label>`;
  if(simulated) return intro('Simulátor hypotéky','Porovnajte dva varianty čerpania, sporenia a nákladov so základným plánom.',monthInput)+
    `<div class="dashboard-grid settings-grid">${simulationForm('A',scenarios.A)}${simulationForm('B',scenarios.B)}</div><div id="simulation-results">${simulationResults()}</div>`;
  const plan=financePlan(state,forecastMonth,planPrefs,{},monthNow());
  return intro('Mesačný cash flow','Predikcia financovania stavby na 36 mesiacov.',monthInput)+planKPIs(plan)+
    `<section class="panel">${section('Finančné upozornenia','Rezerva a predstih sa ukladajú v tomto prehliadači.')}${planInputs()}${planAlerts(plan,forecastMonth)}</section>`+
    planChart(plan,null,'Plánovaný zostatok','Z vlastných prostriedkov')+planMonthTable(plan);
}
function finance() {
  const rows=live(state,'finance');
  const relevant=rows.filter(r=>r.status!=='Zrušené');
  const monthlyAmount=r=>r.payment || monthly({...r,deduct:true},r.first);
  return intro('Hypotéky a financovanie','Sledujte zdroje, termíny čerpania a splátky.',btn('Pridať financovanie','new','plus','primary','data-key="finance"'))+
   `<div class="kpis three">${kpi('Evidované financovanie',money(total(relevant)),'Úvery a rodinné pôžičky','bank')}${kpi('Čerpanie v predikcii',money(total(relevant.filter(r=>r.include))),'Zdroje s aktívnym započítaním','wallet','green')}${kpi('Mesačné splátky',money(relevant.reduce((n,r)=>n+monthlyAmount(r),0)),'Súčet evidovaných splátok','clock','blue')}</div><section class="panel">${section('Zdroje financovania')}${table(['Zdroj','Stav','Suma','Čerpanie','Splátka','Prvá splátka','Vplyv na predikciu',''],rows.map(r=>row([cell(titleCell(r.name,r.note)),cell(statusTag(r.status)),cell(money(r.amount),'numeric strong'),cell(e(monthName(r.month))),cell(money(monthlyAmount(r)),'numeric'),cell(e(monthName(r.first))),cell([r.include?'Čerpanie':'',r.deduct?'Splátky':''].filter(Boolean).join(' + ')||'—'),cell(edit('finance',r))])),'Pridajte prvý zdroj financovania.','finance-scroll')}<p class="panel-note">V predikcii sa samostatne odpočítajú iba splátky so zapnutým odpočtom. Pri každom zdroji skontrolujte, či je splátka už zahrnutá v mesačnom sporení.</p></section>`;
}
const tabs=(kind,items,selected)=>`<div class="tabs">${items.map(([value,label])=>`<button type="button" class="${selected===value?'selected':''}" aria-pressed="${selected===value}" data-action="${kind}" data-value="${value}">${label}</button>`).join('')}</div>`;
function suppliers() {
  const labels=[['suppliers','Dodávatelia'],['invoices','Faktúry'],['warranty','Záruky']];
  const supplierRows=live(state,'suppliers');
  const invoices=live(state,'invoices');
  const warranties=[...live(state,'expenses').filter(r=>r.warranty&&r.warranty!=='NA').map(r=>({...r,key:'expenses'})),...invoices.filter(r=>r.warranty).map(r=>({...r,key:'invoices'}))].sort((a,b)=>a.warranty.localeCompare(b.warranty));
  let content;
  if(tab==='suppliers') content=table(['Dodávateľ','Kontakt','Výdavky','Poznámka',''],supplierRows.map(r=>row([cell(titleCell(r.name)),cell(titleCell(r.email||r.phone,r.email?r.phone:'')),cell(live(state,'expenses').filter(x=>x.supplier===r.name).length),cell(e(r.note||'—')),cell(edit('suppliers',r))])),'Pridajte prvého dodávateľa.');
  if(tab==='invoices') content=table(['Doklad','Dodávateľ','Dátum','Suma','Stav','Odkaz',''],invoices.map(r=>row([cell(titleCell(r.name,state.expenses.find(x=>x.id===r.expense)?.name)),cell(e(r.supplier||'—')),cell(e(r.date||'—')),cell(money(r.amount),'numeric'),cell(statusTag(r.status)),cell(linkOut(r.link)),cell(edit('invoices',r))])),'Pridajte faktúru a prepojte ju s výdavkom.');
  if(tab==='warranty') content=table(['Položka','Dodávateľ','Platí do',''],warranties.map(r=>row([cell(titleCell(r.name)),cell(e(r.supplier||'—')),cell(e(r.warranty)),cell(edit(r.key,r))])),'Zadajte dátum záruky pri výdavku alebo faktúre.');
  return intro('Doklady a dodávatelia','Kontakty, faktúry a platnosť záruk na jednom mieste.',tab==='warranty'?'':btn(tab==='suppliers'?'Pridať dodávateľa':'Pridať faktúru','new','plus','primary',`data-key="${tab}"`))+`<section class="panel">${tabs('supplier-tab',labels,tab)}${content}</section>`;
}
const groupNames={stage:'Etapa',status:'Stav',room:'Miestnosť',priority:'Priorita',category:'Kategória výdavku'};
function settings() {
  const profileRows=live(state,'profiles');
  const cats=live(state,'categories').filter(visibleCategory);
  return intro('Nastavenia','Spravujte profily, kategórie a vzhľad aplikácie.')+
   `<div class="dashboard-grid settings-grid"><section class="panel">${section('Používatelia','Zobrazené mená partnerov')}${table(['Meno','Rola',''],profileRows.map(r=>row([cell(titleCell(r.name)),cell(r.id==='P1'?'Správca':'Partner'),cell(edit('profiles',r))])),'Profily sú prázdne.')}${!cfg.demo&&admin?btn('Zmeniť účet partnera','partner','settings'):''}</section>
   <section class="panel">${section('Aplikácia','Vzhľad a inštalácia') }<div class="setting-actions">${btn(theme()==='dark'?'Svetlý režim':'Tmavý režim','theme',theme()==='dark'?'sun':'moon')}${btn('Nainštalovať aplikáciu','install','down')}</div></section></div>
   <section class="panel">${section('Kategórie','Číselníky rozpočtu a výdavkov',btn('Pridať kategóriu','new','plus','primary','data-key="categories"'))}${table(['Názov','Typ',''],cats.map(r=>row([cell(titleCell(r.name)),cell(e(groupNames[r.group])),cell(edit('categories',r))])),'Pridajte prvú kategóriu.')}</section>`;
}
let backupList=[], historyList=[], backupLoading=false;
const demoBackupsKey='nas-domov-local-backups';
function loadLocal(key,fallback) {try{return JSON.parse(localStorage.getItem(key)) ?? fallback;}catch{return fallback;}}
function backupView() {
  const garbage=collections.flatMap(key=>state[key].filter(r=>r.deleted).map(r=>({...r,key})));
  let content='';
  if(backupLoading) content='<p class="panel-note">Načítavam údaje…</p>';
  else if(backupTab==='backups') content=table(['Záloha','Vytvorená',''],backupList.map(r=>row([cell(titleCell(r.name)),cell(e(new Date(r.time).toLocaleString('sk-SK'))),cell(admin?btn('Obnoviť','restore','','secondary',`data-id="${e(r.id)}"`):'')])),'Zatiaľ nemáte zálohy. Vytvorte prvú zálohu.');
  else if(backupTab==='history') content=table(['Verzia','Dátum','Používateľ','Zmena'],historyList.map(r=>row([cell(r.version),cell(e(new Date(r.time).toLocaleString('sk-SK'))),cell(e(r.actor)),cell(e(r.operation))])),'História je zatiaľ prázdna.');
  else content=table(['Záznam','Modul',''],garbage.map(r=>row([cell(titleCell(r.name||r.month)),cell(e(collectionNames[r.key])),cell(btn('Obnoviť','undelete','','secondary',`data-id="${e(r.id)}" data-key="${r.key}"`))])),'Kôš je prázdny.');
  return intro('Zálohy a história','Zálohujte údaje, sledujte zmeny a obnovujte záznamy.',btn('Vytvoriť zálohu','backup','archive','primary'))+
   `<section class="panel transfer">${section('Prenos údajov','Excelový export a import položiek bez prepisu existujúcich záznamov.') }<div class="setting-actions">${btn('Exportovať Excel','export','down')}${btn('Importovať Excel','import','folder')}<input id="file-import" type="file" accept=".xlsx" hidden></div></section>
   <section class="panel">${tabs('backup-tab',[['backups','Zálohy'],['history','História zmien'],['trash','Kôš']],backupTab)}${cfg.demo&&backupTab==='backups'?'<p class="panel-note">V náhľade sa ručné zálohy ukladajú v tomto prehliadači.</p>':''}${content}</section>`;
}
const views={dashboard,budget,expenses,savings,flow:()=>flowView(),finance,suppliers,simulator:()=>flowView(true),settings,backups:backupView};
const collectionNames={expenses:'Výdavky',savings:'Sporenie',finance:'Financovanie',suppliers:'Dodávatelia',invoices:'Faktúry',categories:'Kategórie',profiles:'Používatelia'};

function fieldsFor(key,row={}) {
  const inp=(k,label,type='text',extra='')=>`<label>${label}<input type="${type}" name="${k}" value="${e(row[k]??'')}" ${extra}></label>`;
  const sel=(k,label,options,placeholder='—')=>`<label>${label}<select name="${k}">${placeholder?option('',placeholder,row[k]||''):''}${options.map(v=>Array.isArray(v)?option(v[0],v[1],row[k]):option(v,v,row[k])).join('')}</select></label>`;
  const list=(k,label,values,extra='')=>`<label>${label}<input name="${k}" list="list-${k}" value="${e(row[k]||'')}" ${extra}><datalist id="list-${k}">${values.map(v=>option(v,v,'')).join('')}</datalist></label>`;
  const num=(k,label,min='0')=>inp(k,label,'number',`step="0.01" min="${min}" max="1000000000"`);
  const note=`<label class="full">Poznámka<textarea name="note" rows="3" maxlength="3000">${e(row.note||'')}</textarea></label>`;
  const check=(k,label)=>`<label class="check full"><input type="checkbox" name="${k}" ${row[k]?'checked':''}>${label}</label>`;
  const suppliers=optionsFor('supplier',live(state,'suppliers').map(r=>r.name));
  const month=(k,label)=>inp(k,label,'month','min="1900-01" max="2199-12"');
  const date=(k,label)=>row[k]==='NA'?inp(k,label,'text','placeholder="RRRR-MM-DD alebo NA"'):inp(k,label,'date');
  const link=inp('link','Odkaz na doklad alebo položku','url')+(safeUrl(row.link)?`<div class="field-link">${linkOut(row.link,'Otvoriť uložený odkaz')}</div>`:'');
  if(key==='expenses') return inp('name','Názov položky','text','required maxlength="200"')+list('category','Kategória',categoryList('category'))+
    sel('stage','Etapa',optionsFor('stage',[row.stage]).map(v=>[v,stageName(v)]),'')+list('room','Miestnosť',categoryList('room'))+
    num('amount','Suma (EUR)')+sel('status','Stav',optionsFor('status',[row.status]),'')+(row.month==='NA'?inp('month','Plánovaný mesiac','text','placeholder="RRRR-MM alebo NA"'):month('month','Plánovaný mesiac'))+
    date('date','Dátum nákupu')+list('payer',`<span data-payer-label>${row.status==='Zaplatené'?'Kto zaplatil':'Plánovaný platca'}</span>`,[...new Set(['My',nameFor('P1','Števo'),nameFor('P2','Alžbetka'),'Tatuš','Javorek',...live(state,'expenses').map(r=>r.payer).filter(Boolean)])])+list('supplier','Dodávateľ',suppliers)+date('warranty','Záruka do')+link+note;
  if(key==='savings') {
    const current=savingAmounts(state).get(row.id)||row;
    const values={...row,stevo:current.stevo,betka:current.betka};
    const display=(field,label)=>`<label>${label}<input type="number" step="0.01" max="1000000000" min="-1000000000" required name="${field}" value="${e(values[field]??0)}"></label>`;
    return inp('month','Mesiac','text','required placeholder="RRRR-MM alebo Prvotné"')+
      display('stevo',e(nameFor('P1','Števo'))+' (EUR)')+display('betka',e(nameFor('P2','Alžbetka'))+' (EUR)')+
      (row.stevoFrom||row.betkaFrom?'<p class="form-help full">Zmenený príspevok nahradí odkaz na predchádzajúci mesiac. Nasledujúce prepojené mesiace sa prepočítajú.</p>':'')+note;
  }
  if(key==='finance') return inp('name','Názov zdroja','text','required')+sel('status','Stav',['Plánované','Aktívne','Splatené','Zrušené'],'')+
    num('amount','Istina (EUR)')+month('month','Mesiac čerpania')+num('payment','Mesačná splátka (EUR)')+month('first','Prvá splátka')+
    inp('term','Splatnosť (mesiace)','number','min="0" max="1200" step="1"')+num('rate','Ročná sadzba (%)')+
    check('include','Započítať čerpanie do predikcie')+check('deduct','Odpočítavať splátky v predikcii')+
    '<p class="form-help full">Pri nulovej alebo prázdnej splátke aplikácia vypočíta anuitu zo sadzby, splatnosti a istiny.</p>'+note;
  if(key==='suppliers') return inp('name','Názov dodávateľa','text','required')+inp('email','E-mail','email')+inp('phone','Telefón','tel')+note;
  if(key==='invoices') return inp('name','Číslo faktúry','text','required')+list('supplier','Dodávateľ',suppliers)+sel('expense','Súvisiaci výdavok',live(state,'expenses').map(r=>[r.id,r.name]))+num('amount','Suma (EUR)')+date('date','Dátum dokladu')+date('warranty','Záruka do')+sel('status','Stav',['Na úhradu','Zaplatené','Zrušené'],'')+link+note;
  if(key==='categories') return inp('name','Názov','text','required')+sel('group','Typ',Object.entries(groupNames),'');
  return inp('name','Zobrazované meno','text','required');
}
const singular={expenses:'výdavok',savings:'záznam sporenia',finance:'zdroj financovania',suppliers:'dodávateľa',invoices:'faktúru',categories:'kategóriu',profiles:'profil'};
function openDialog(title,body) {
  dialog.innerHTML=`<header class="dialog-head"><h2>${title}</h2>${iconBtn('Zavrieť','close','close')}</header>${body}`;
  if(!dialog.open) dialog.showModal();
}
let editOriginal, editorVersion;
function openEditor(key,recordId) {
  const existing=state[key].find(r=>r.id===recordId);
  if(recordId&&!existing) throw Error('Záznam sa nenašiel.');
  const defaults={expenses:{status:'Na zozname',month:monthNow(),stage:filters.stage||categoryList('stage')[0]},savings:{month:monthNow()},finance:{status:'Plánované'},invoices:{status:'Na úhradu'}};
  const item=existing || {...defaults[key],id:id()};
  editOriginal=existing;
  editorVersion=version;
  openDialog((existing?'Upraviť ':'Pridať ')+singular[key],`<form id="edit-form" data-key="${key}" data-id="${e(item.id)}"><div class="form-grid">${fieldsFor(key,item)}</div><p class="form-error" role="alert"></p><footer class="dialog-foot">${existing&&key!=='profiles'?btn('Presunúť do koša','delete','','danger',`data-key="${key}" data-id="${e(item.id)}"`):''}<div>${btn('Zrušiť','close')}<button class="btn primary" type="submit">${icon('check',17)} Uložiť</button></div></footer></form>`);
}
async function rpc(op, fields={}) {
  if(cfg.demo) return localRpc(op,fields);
  const retryableRead=op==='get';
  const body=JSON.stringify({op,token,...fields});
  for(let attempt=0;;attempt++) {
    try {
      const response=await fetch(cfg.endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'text/plain;charset=UTF-8'},body,signal:AbortSignal.timeout(retryableRead?28000:30000)});
      if(cfg.siteIdentity && [401,403].includes(response.status)) throw Error('Relácia prihlásenia nie je dostupná. Prihláste sa znova účtom s prístupom.');
      if(retryableRead && attempt===0 && [502,503,504].includes(response.status)) continue;
      if(!response.ok) throw Error('Úložisko neodpovedalo. Skúste synchronizovať znova.');
      const result=await response.json();
      if(retryableRead && attempt===0 && result.retryable===true) continue;
      if(!result.ok) throw Error(result.error||'Požiadavka zlyhala.');
      return result;
    } catch(error) {
      const connectionError=error.name==='TimeoutError'||error.name==='AbortError'||error.name==='TypeError';
      if(retryableRead && attempt===0 && connectionError) continue;
      if(connectionError) {
        throw Error(retryableRead
          ?'Načítanie rozpočtu trvalo príliš dlho. Skontrolujte pripojenie a skúste sa prihlásiť znova.'
          :'Odpoveď úložiska sa nepodarilo overiť. Pred ďalším pokusom obnovte údaje a skontrolujte zmenu.');
      }
      throw error;
    }
  }
}
async function localRpc(op,args) {
  function run() {
    const source=loadLocal(demoKey,null);
    if(!source) throw Error('Lokálne úložisko nie je dostupné.');
    const backups=loadLocal(demoBackupsKey,[]);
    const current={version:source.version,state:source.state,admin:true,profileId:'P1'};
    if(op==='get') return current;
    if(op==='history') return {history:source.history};
    if(op==='backups') return {backups:backups.map(({state,...r})=>r)};
    if(op==='backup') {
      const time=new Date().toISOString();
      const backup={id:id(),name:'Lokálna záloha · '+new Date(time).toLocaleString('sk-SK'),time,state:current.state};
      localStorage.setItem(demoBackupsKey,JSON.stringify([backup,...backups].slice(0,12)));
      return {backup:backup.name};
    }
    if(source.history.some(entry=>entry.request===args.request)) return current;
    if(args.version!==current.version) throw Error('Údaje sa zmenili v inej karte. Obnovte ich a skúste znova.');
    let operation;
    if(op==='change') {
      mutate(current.state,args.action);
      operation=({save:'Uloženie',delete:'Presun do koša',undelete:'Obnova z koša'})[args.action.type]+' · '+collectionNames[args.action.key]+' · '+args.action.id;
    } else if(op==='import') {
      operation='Import Excelu · '+mergeImport(current.state,args.actions)+' nových záznamov';
    } else if(op==='restore' && args.confirm==='OBNOVIŤ') {
      const backup=backups.find(item=>item.id===args.file);
      if(!backup) throw Error('Záloha sa nenašla.');
      runBackupBeforeRestore(current,backups);
      current.state=backup.state;
      operation='Obnova zálohy';
    } else throw Error('Operácia nie je dostupná.');
    current.version++;
    const history=[{version:current.version,time:new Date().toISOString(),actor:nameFor('P1','Števo'),operation,request:args.request},...source.history].slice(0,200);
    localStorage.setItem(demoKey,JSON.stringify({state:current.state,version:current.version,history}));
    return current;
  }
  return navigator.locks?navigator.locks.request(demoKey,run):run();
}
function runBackupBeforeRestore(current,backups) {
  const safety={id:id(),name:'Pred obnovou',time:new Date().toISOString(),state:current.state};
  localStorage.setItem(demoBackupsKey,JSON.stringify([safety,...backups].slice(0,12)));
}
function accept(response) {
  admin=response.admin??admin;
  profileId=response.profileId??profileId;
  if(response.state && response.version>=version) {
    version=response.version;
    state=response.state;
  }
  syncError='';
  lastSync=Date.now();
}
async function refresh(manual=false) {
  if(!state || busy || (!token&&!cfg.demo)) return;
  const before=version, generation=authGeneration;
  try {
    const response=await rpc('get',{version});
    if(generation!==authGeneration) return;
    accept(response);
    if(manual && route==='backups') await loadBackupTab();
    if(manual || (before!==version && !dialog.open)) render();
    else setSync();
    if(manual) notify('Údaje sú aktuálne.');
  } catch(error) {
    syncError=error.message;
    setSync();
    if(manual) notify(syncError,true);
    if(!cfg.demo && /vypršalo|dvojica schválených/.test(syncError)) logout(syncError);
  }
}
async function saveOperation(op,args,base=version) {
  if(busy) return false;
  busy=true;
  const generation=authGeneration;
  const buttons=[...dialog.querySelectorAll('button')];
  for(const button of buttons) button.disabled=true;
  // A retry after a transient network failure keeps the same request ID.
  const signature=JSON.stringify([op,args,base]);
  if(saveOperation.signature!==signature) {
    saveOperation.signature=signature;
    saveOperation.request=id();
  }
  try {
    const response=await rpc(op,{...args,version:base,request:saveOperation.request});
    if(generation!==authGeneration) return false;
    accept(response);
    saveOperation.signature='';
    if(dialog.open) dialog.close();
    if(route==='backups') await loadBackupTab();
    render();
    notify('Zmena bola uložená.');
    return true;
  } catch(error) {
    const node=dialog.querySelector('.form-error');
    if(node) node.textContent=error.message;
    else notify(error.message,true);
    return false;
  } finally {
    busy=false;
    for(const button of buttons) button.disabled=false;
  }
}
async function loadBackupTab() {
  const requested=backupTab;
  if(requested==='trash') return;
  backupLoading=true;
  if(route==='backups') render();
  try {
    const response=await rpc(requested);
    if(requested==='backups') backupList=response.backups;
    else historyList=response.history;
  } catch(error) {notify(error.message,true);}
  finally {
    backupLoading=false;
    if(route==='backups') render();
  }
}
function logout(message='') {
  if(cfg.siteIdentity && !message) { location.assign('/signout-with-chatgpt?returnTo=%2F'); return; }
  authGeneration++;
  token=''; state=null; admin=false; profileId='P1'; version=-1;
  backupList=[]; historyList=[];
  if(dialog.open) dialog.close();
  window.google?.accounts.id.disableAutoSelect();
  renderLogin(message);
}
function renderLogin(message='') {
  root.innerHTML=`<main class="login"><div class="login-card"><span class="brand-mark">${icon('home',26)}</span><h1>Náš domov</h1><p>Spoločný rozpočet stavby a sporenie.</p><div id="google-button"></div><p class="form-error" id="login-error" role="alert">${e(message)}</p></div></main>`;
  if(cfg.demo) return;
  if(!cfg.endpoint || !cfg.googleClientId) {
    document.querySelector('#login-error').textContent='Chýba konfigurácia nasadenia.';
    return;
  }
  gisPromise ||= new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src='https://accounts.google.com/gsi/client';
    script.async=true;
    script.onload=resolve;
    script.onerror=()=>reject(Error('Prihlásenie Google sa nepodarilo načítať.'));
    document.head.append(script);
  });
  gisPromise.then(()=>{
    google.accounts.id.initialize({client_id:cfg.googleClientId,callback:async ({credential})=>{
      if(token) return;
      token=credential;
      const button=document.querySelector('#google-button');
      if(button) button.inert=true;
      const message=document.querySelector('#login-error');
      if(message) message.textContent='Načítavam rozpočet…';
      try {
        accept(await rpc('get'));
        parseRoute();
        if(route==='backups') await loadBackupTab();
      } catch(error) {logout(error.message);}
    }});
    google.accounts.id.renderButton(document.querySelector('#google-button'),{theme:'outline',size:'large',locale:'sk'});
  }).catch(error=>{document.querySelector('#login-error').textContent=error.message;});
}
function confirmDialog(title,message,action,data='',text='Potvrdiť') {
  openDialog(title,`<div class="confirm-body"><p>${message}</p><p class="form-error" role="alert"></p></div><footer class="dialog-foot"><div>${btn('Zrušiť','close')}${btn(text,action,'','primary',data)}</div></footer>`);
}
function exportExcel() {
  const url=URL.createObjectURL(writeExcel(state));
  const link=document.createElement('a');
  link.href=url; link.download='Nas-domov-'+monthNow()+'.xlsx'; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),500);
  notify('Excel bol pripravený na stiahnutie.');
}
let pendingImport;
async function selectImport(file) {
  if(!file) return;
  try {
    const {actions}=await parseExcel(file);
    const copy=structuredClone(state);
    const count=mergeImport(copy,actions);
    if(!count) {notify('Zošit neobsahuje nové záznamy.'); return;}
    pendingImport={actions,version};
    confirmDialog('Importovať Excel?',`Pridá sa ${count} záznamov. Existujúce záznamy a kôš budú chránené.`,'import-confirm','','Importovať');
  } catch(error) {notify(error instanceof RangeError?'Súbor XLSX je poškodený.':error.message,true);}
}
root.addEventListener('click',dispatch);
dialog.addEventListener('click',dispatch);
async function dispatch(event) {
  const target=event.target.closest('button[data-action]');
  if(!target) return;
  const {action,key,id:recordId,stage,value}=target.dataset;
  try {
    switch(action) {
      case 'menu': menu=!menu; render(); break;
      case 'theme': {
        const next=theme()==='dark'?'light':'dark';
        localStorage.setItem('nas-domov-theme',next); document.documentElement.dataset.theme=next;
        document.querySelector('meta[name=theme-color]').content=next==='dark'?'#161c20':'#f5f7f9';
        render(); break;
      }
      case 'sync': await refresh(true); break;
      case 'logout': logout(); break;
      case 'close': dialog.close(); break;
      case 'new': openEditor(key); break;
      case 'edit': openEditor(key,recordId); break;
      case 'delete': confirmDialog('Presunúť záznam do koša?','Záznam môžete neskôr obnoviť v časti Zálohy a história.','delete-confirm',`data-key="${key}" data-id="${e(recordId)}"`,'Presunúť do koša'); break;
      case 'delete-confirm': await saveOperation('change',{action:{type:'delete',key,id:recordId}},editorVersion); break;
      case 'undelete': await saveOperation('change',{action:{type:'undelete',key,id:recordId}}); break;
      case 'next': case 'prev': currentPage+=action==='next'?1:-1; document.querySelector('#expense-results').innerHTML=expenseTable(); break;
      case 'stage': if(route==='expenses'){filters.stage=stage;render();} else {shortcutStage=stage;go('expenses');} break;
      case 'supplier-tab': tab=value; render(); break;
      case 'backup-tab': backupTab=value; render(); await loadBackupTab(); break;
      case 'backup': {
        target.disabled=true;
        try {await rpc('backup'); await loadBackupTab(); notify('Záloha bola vytvorená.');}
        finally {target.disabled=false;}
        break;
      }
      case 'restore': confirmDialog('Obnoviť túto zálohu?','Aktuálne údaje sa najprv uložia do samostatnej zálohy.','restore-confirm',`data-id="${e(recordId)}" data-version="${version}"`,'Obnoviť zálohu'); break;
      case 'restore-confirm': await saveOperation('restore',{file:recordId,confirm:'OBNOVIŤ'},Number(target.dataset.version)); break;
      case 'export': exportExcel(); break;
      case 'import': document.querySelector('#file-import').click(); break;
      case 'import-confirm': await saveOperation('import',{actions:pendingImport.actions},pendingImport.version); break;
      case 'partner': openDialog('Prístup partnera',`<form id="partner-form"><div class="form-grid"><label class="full">Overený e-mail účtu Google<input name="email" type="email" required value="${e(state.partnerEmail||'')}"></label><p class="full form-help">Uložením sa zruší prístup pôvodného účtu partnera.</p></div><p class="form-error" role="alert"></p><footer class="dialog-foot"><div>${btn('Zrušiť','close')}<button class="btn primary" type="submit">Uložiť</button></div></footer></form>`); break;
      case 'install': {
        if(appInstall) {await appInstall.prompt(); appInstall=null;}
        else openDialog('Inštalácia aplikácie','<div class="confirm-body"><p>V Chrome alebo Edge vyberte v ponuke možnosť Inštalovať aplikáciu. Na iPhone v Safari použite Zdieľať → Pridať na plochu.</p></div>');
        break;
      }
    }
  } catch(error) {notify(error.message,true);}
}
dialog.addEventListener('change',event=>{
  if(event.target.name!=='status' || event.target.form?.dataset.key!=='expenses') return;
  event.target.form.querySelector('[data-payer-label]').textContent=event.target.value==='Zaplatené'?'Kto zaplatil':'Plánovaný platca';
});
dialog.addEventListener('submit',async event=>{
  const form=event.target;
  event.preventDefault();
  const values=Object.fromEntries(new FormData(form));
  if(form.id==='partner-form') {await saveOperation('partner',{email:values.email}); return;}
  if(form.id!=='edit-form') return;
  const {key,id:recordId}=form.dataset;
  if(key==='finance') for(const f of ['include','deduct']) values[f]=values[f]==='on';
  if(key==='savings' && editOriginal) {
    const original=savingAmounts(state).get(recordId);
    for(const field of ['stevo','betka']) {
      if(Number(values[field])===original?.[field] && editOriginal[field+'From']) {
        values[field+'From']=editOriginal[field+'From'];
        values[field+'Delta']=editOriginal[field+'Delta'];
        values[field]=editOriginal[field];
      }
    }
  }
  await saveOperation('change',{action:{type:'save',key,id:recordId,row:values}},editorVersion);
});
root.addEventListener('submit',event=>{
  if(event.target.id==='planning-settings' || event.target.dataset.planScenario) event.preventDefault();
});
root.addEventListener('input',event=>{
  const form=event.target.form;
  if(form?.dataset.planScenario) {
    const fields=Object.fromEntries(new FormData(form));
    form.querySelector('[data-tranches]').hidden=fields.mode!=='staged';
    if(!form.checkValidity()) return;
    for(const key of ['principal','rate','term','tranches','extra','reserve','cost','shift']) fields[key]=Number(fields[key]);
    scenarios[form.dataset.planScenario]=fields;
    localStorage.setItem('nas-domov-scenarios',JSON.stringify(scenarios));
    document.querySelector('#simulation-results').innerHTML=simulationResults();
    drawCharts();
    return;
  }
  if(event.target.dataset.filter!=='q') return;
  filters.q=event.target.value; currentPage=1; document.querySelector('#expense-results').innerHTML=expenseTable();
});
root.addEventListener('change',event=>{
  const el=event.target, key=el.dataset.change, filter=el.dataset.filter;
  if(el.form?.id==='planning-settings' && el.form.checkValidity()) {
    Object.assign(planPrefs,planningSettings(Object.fromEntries(new FormData(el.form))));
    localStorage.setItem('nas-domov-planning',JSON.stringify(planPrefs));
    const focused=el.name;
    render();
    document.querySelector(`#planning-settings [name="${focused}"]`)?.focus();
    return;
  }
  if(el.id==='file-import') {void selectImport(el.files[0]);el.value='';return;}
  if(filter && filter!=='q') {
    filters[filter]=el.value; currentPage=1; document.querySelector('#expense-results').innerHTML=expenseTable();
  }
  if(key==='period') period=Number(el.value);
  if(key==='forecastMonth' && monthPattern.test(el.value) && el.value>='1900-01' && el.value<='2196-12') forecastMonth=el.value;
  if(key==='savingsRange') savingsRange=el.value;
  if(key) render();
});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();appInstall=event;});
window.addEventListener('hashchange',()=>{parseRoute();if(state&&route==='backups')void loadBackupTab();});
window.addEventListener('storage',event=>{if(cfg.demo&&event.key===demoKey)void refresh();});
window.addEventListener('online',()=>void refresh());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});

function drawCharts() {
  const colors=getComputedStyle(document.documentElement);
  document.querySelectorAll('[data-chart]').forEach(node=>{
    const canvas=node.querySelector('canvas'), chart=canvas.getContext('2d');
    const ratio=window.devicePixelRatio || 1, W=node.clientWidth, H=node.clientHeight;
    if(W<1||H<1) return;
    canvas.width=W*ratio; canvas.height=H*ratio; chart.scale(ratio,ratio);
    const rows=JSON.parse(node.dataset.series);
    const x0=W<340?45:59, x1=W-13, y0=12, y1=H-24;
    const series=[rows.map(r=>r.plannedBalance),rows.map(r=>r.actualBalance)];
    const reserve=rows[0].reserve;
    const all=[...series.flat(),...(Number.isFinite(reserve)?[reserve]:[])], span=Math.max(...all)-Math.min(...all);
    const step=[50,100,250,500,1000,2500,5000,10000,25000,50000,100000,250000,500000,1000000,5000000,10000000,100000000].find(n=>n>=span/4)||Math.ceil(span/4);
    const low=Math.floor(Math.min(...all,0)/step)*step, high=Math.ceil(Math.max(...all,step)/step)*step;
    const x=i=>x0+(x1-x0)*i/Math.max(1,rows.length-1);
    const y=n=>y1-(y1-y0)*(n-low)/(high-low);
    const ink=colors.getPropertyValue('--muted').trim(), line=colors.getPropertyValue('--line').trim(), teal=colors.getPropertyValue('--chart').trim();
    chart.font='11px system-ui'; chart.fillStyle=ink; chart.textAlign='right'; chart.textBaseline='middle';
    for(let i=0;i<=4;i++) {
      const v=low+(high-low)*i/4, pos=y(v);
      chart.beginPath(); chart.strokeStyle=line; chart.moveTo(x0,pos); chart.lineTo(x1,pos);chart.stroke();
      chart.fillText((Math.abs(v)>=1000?new Intl.NumberFormat('sk-SK',{maximumFractionDigits:1}).format(v/1000)+'k':String(Math.round(v)))+' €',x0-8,pos);
    }
    const jump=Math.ceil(rows.length/Math.max(3,Math.floor((x1-x0)/56)));
    chart.textAlign='center';
    rows.forEach((r,i)=>{
      if(i%jump===0) chart.fillText(shortMonth(r.month)+' '+r.month.slice(2,4),x(i),H-8);
    });
    function trace(numbers) {
      chart.beginPath();
      numbers.forEach((n,i)=>i?chart.lineTo(x(i),y(n)):chart.moveTo(x(i),y(n)));
    }
    const fade=chart.createLinearGradient(0,y0,0,y1);
    fade.addColorStop(0,'rgba(22,164,141,.22)'); fade.addColorStop(1,'rgba(22,164,141,.025)');
    trace(series[0]);chart.lineTo(x(rows.length-1),y1);chart.lineTo(x0,y1);chart.closePath();chart.fillStyle=fade;chart.fill();
    if(Number.isFinite(reserve)) {
      chart.setLineDash([2,4]);chart.strokeStyle=colors.getPropertyValue('--amber').trim();chart.lineWidth=1;
      chart.beginPath();chart.moveTo(x0,y(reserve));chart.lineTo(x1,y(reserve));chart.stroke();
    }
    chart.setLineDash([5,5]);chart.strokeStyle=colors.getPropertyValue('--chart-secondary').trim();chart.lineWidth=1.5;trace(series[1]);chart.stroke();
    chart.setLineDash([]);chart.strokeStyle=teal;chart.lineWidth=2.8;chart.lineJoin='round';trace(series[0]);chart.stroke();
    rows.forEach((r,i)=>{
      if(rows.length>14 && i%jump!==0 && i!==rows.length-1) return;
      chart.beginPath();chart.arc(x(i),y(r.plannedBalance),3.2,0,Math.PI*2);chart.fillStyle=teal;chart.fill();
    });
    canvas.onpointermove=event=>{
      const i=Math.max(0,Math.min(rows.length-1,Math.round((event.offsetX-x0)/(x1-x0)*(rows.length-1))));
      let tip=node.querySelector('.chart-tip');
      if(!tip){tip=document.createElement('span');tip.className='chart-tip';node.append(tip);}
      tip.textContent=monthName(rows[i].month)+' · '+money(rows[i].plannedBalance);
      tip.style.left=Math.max(0,Math.min(W-tip.offsetWidth,x(i)-tip.offsetWidth/2))+'px';
      tip.style.top=Math.max(0,y(rows[i].plannedBalance)-35)+'px';
    };
    canvas.onpointerleave=()=>node.querySelector('.chart-tip')?.remove();
  });
}
let resizeTimer;
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(drawCharts,80);});
async function boot() {
  if(cfg.demo) {
    if(!loadLocal(demoKey,null)) {
      const response=await fetch('demo.json');
      if(!response.ok) throw Error('Náhľadové údaje sa nepodarilo načítať.');
      const seed=await response.json();
      localStorage.setItem(demoKey,JSON.stringify({state:seed,version:0,history:[{version:0,time:new Date().toISOString(),actor:'systém',operation:'Import pôvodného Excelu'}]}));
    }
    accept(await rpc('get'));
    parseRoute();
    if(route==='backups') await loadBackupTab();
  } else if(cfg.siteIdentity) {
    accept(await rpc('get'));
    token='sites-session';
    parseRoute();
    if(route==='backups') await loadBackupTab();
  } else renderLogin();
  setInterval(()=>{if(!document.hidden)void refresh();},25000);
  if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
boot().catch(error=>{
  root.innerHTML=`<main class="login"><div class="login-card"><h1>Náš domov</h1><p role="alert">${e(error.message)}</p><button class="btn primary" id="retry-boot">Skúsiť znova</button></div></main>`;
  document.querySelector('#retry-boot').addEventListener('click',()=>location.reload());
});
