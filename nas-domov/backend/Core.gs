/* Shared calculation and data validation. Also copied into Apps Script. */
const collections = ['expenses','savings','finance','suppliers','invoices','categories','profiles'];
const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
const cash = value => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
const total = (rows, key = 'amount') => cash(rows.reduce((sum,row) => sum + Number(row[key] || 0), 0));
const live = (state, key) => state[key].filter(row => !row.deleted);
const activeExpenses = state => live(state,'expenses').filter(row => row.status !== 'Zrušené');
const external = row => ['Tatuš','Javorek'].includes(row.payer);

function nextMonth(month, offset) {
  const [year, part] = month.split('-').map(Number);
  const number = year * 12 + part - 1 + offset;
  return String(Math.floor(number / 12)).padStart(4,'0') + '-' + String(number % 12 + 1).padStart(2,'0');
}

function savingAmounts(state) {
  // Keep the preceding-row links from the source sheet live.
  const source = new Map(state.savings.map(row => [row.id,row]));
  const result = new Map();
  function resolve(row, key, seen) {
    const next = source.get(row[key+'From']);
    if (!next || next.deleted || seen.has(next.id)) return Number(row[key] || 0);
    const visited = new Set(seen);
    visited.add(next.id);
    return cash(resolve(next,key,visited) + Number(row[key+'Delta'] || 0));
  }
  for (const row of live(state,'savings')) result.set(row.id,{...row,stevo:resolve(row,'stevo',new Set([row.id])),betka:resolve(row,'betka',new Set([row.id]))});
  return result;
}

function monthly(row, month) {
  if (!row.deduct || !monthPattern.test(row.first || '') || month < row.first) return 0;
  if (row.term > 0 && month >= nextMonth(row.first,row.term)) return 0;
  if (Number(row.payment) > 0) return Number(row.payment);
  const rate = Number(row.rate) / 1200;
  if (!(row.term > 0)) return 0;
  return cash(rate ? row.amount * rate / (1 - (1 + rate) ** -row.term) : row.amount / row.term);
}

function cashFlow(state, from, count = 24, scenario = {}) {
  const estimates = [...savingAmounts(state).values()];
  const dated = estimates.filter(row => monthPattern.test(row.month)).sort((a,b) => a.month.localeCompare(b.month));
  const baselineMonths = [...dated.map(row=>row.month), ...activeExpenses(state).map(row=>row.month)].filter(m=>monthPattern.test(m || '')).sort();
  const start = baselineMonths[0] && baselineMonths[0] < from ? baselineMonths[0] : from;
  const opening = estimates.filter(row=>row.month==='Prvotné');
  const expenses = activeExpenses(state);
  const funding = live(state,'finance').filter(row=>row.status!=='Zrušené');
  let savings = cash(total(opening,'stevo') + total(opening,'betka'));
  let plannedBalance = savings;
  let actualBalance = savings;
  const result = [];
  let previous;
  for (let month=start; month<nextMonth(from,count); month=nextMonth(month,1)) {
    const source = dated.find(row=>row.month===month);
    if (source) previous = source;
    const projected = source || (previous === dated[dated.length-1] ? previous : null);
    const stevo = Number(projected?.stevo || 0);
    const betka = Number(projected?.betka || 0);
    const adjusted = month >= from;
    const extra = adjusted ? Number(scenario.extra || 0) : 0;
    const items = expenses.filter(row=>row.month===month);
    const household = items.filter(row=>!external(row));
    const paid = total(items.filter(row=>row.status==='Zaplatené' && row.payer==='My'));
    const third = total(items.filter(external));
    const planned = cash(household.reduce((n,row)=>n+Number(row.amount)*(adjusted && row.status!=='Zaplatené' ? 1 + Number(scenario.cost || 0)/100 : 1),0));
    const inflow = total(funding.filter(row=>row.include && row.month===month));
    const repayments = cash(funding.reduce((n,row)=>n+monthly(row,month),0));
    const contribution = cash(stevo + betka + extra);
    savings = cash(savings + contribution);
    plannedBalance = cash(plannedBalance + contribution - planned + inflow - repayments);
    actualBalance = cash(actualBalance + contribution - paid);
    if (adjusted) result.push({month,stevo,betka,contribution,savings,planned,third,paid,inflow,repayments,plannedBalance,actualBalance,categories:[...new Set(items.map(row=>row.category).filter(Boolean))].join('; '),note:source?.note || ''});
  }
  return result;
}

function excelRows(state) {
  const expenses = live(state,'expenses');
  const finance = live(state,'finance');
  let cumulative=0, balance=0, actual=0;
  return [...savingAmounts(state).values()].map(row=>{
    const same=expenses.filter(e=>e.month===row.month);
    const contribution=cash(row.stevo+row.betka);
    const planned=total(same.filter(e=>!external(e)));
    const third=total(same.filter(external));
    const paid=total(same.filter(e=>e.status==='Zaplatené' && e.payer==='My'));
    const inflow=total(finance.filter(e=>e.month===row.month && e.include && e.status!=='Zrušené'));
    cumulative=cash(cumulative+contribution);
    balance=cash(balance+contribution-planned+inflow);
    actual=cash(actual+contribution-paid);
    return [contribution,cumulative,balance,planned,third,[...new Set(same.map(e=>e.category).filter(Boolean))].join('; '),paid,actual];
  });
}

const schemas = {
 expenses:{name:'text!',category:'text',stage:'text!',room:'text',amount:'money',status:'text!',month:'monthOrNA',date:'dateOrNA',payer:'text',supplier:'text',warranty:'dateOrNA',note:'text',link:'url'},
 savings:{month:'savingMonth',stevo:'moneySigned',betka:'moneySigned',stevoFrom:'text',stevoDelta:'moneySigned',betkaFrom:'text',betkaDelta:'moneySigned',note:'text'},
 finance:{name:'text!',amount:'money',payment:'money',month:'month',first:'month',term:'term',rate:'money',status:'text!',include:'bool',deduct:'bool',note:'text'},
 suppliers:{name:'text!',email:'text',phone:'text',note:'text'},
 invoices:{name:'text!',supplier:'text',expense:'text',amount:'money',date:'date',warranty:'date',status:'text!',link:'url',note:'text'},
 categories:{name:'text!',group:'group'},
 profiles:{name:'text!'}
};
const stableStatus = ['Zaplatené','Na zozname','Ušetrené','Objednané','Zrušené'];
function sanitizeRow(key, input) {
  const id = String(input.id || '');
  if (!/^[\w-]{1,90}$/.test(id)) throw Error('Neplatný identifikátor.');
  const result = {id};
  for (const [field,type] of Object.entries(schemas[key])) {
    const value = input[field];
    const label = {name:'názov',month:'mesiac',stage:'etapa',status:'stav',date:'dátum',warranty:'záruka',first:'prvá splátka',link:'odkaz'}[field] || field;
    if (['money','moneySigned','term'].includes(type)) {
      if (value === undefined && (type==='moneySigned' && field.endsWith('Delta'))) continue;
      const n = Number(value || 0);
      if (!Number.isFinite(n) || Math.abs(n)>1e9 || (type!=='moneySigned' && n<0) || (type==='term' && (!Number.isInteger(n) || n>1200))) throw Error('Neplatné číslo ('+label+').');
      result[field]=cash(n);
      continue;
    }
    if (type==='bool') {result[field]=value===true; continue;}
    const v=String(value ?? '').trim();
    if (v.length>3000) throw Error('Text je príliš dlhý ('+label+').');
    if ((type==='text!' || type==='savingMonth') && !v) throw Error('Vyplňte pole '+label+'.');
    if (['month','monthOrNA','savingMonth'].includes(type) && v && !monthPattern.test(v) && !(type==='monthOrNA' && v==='NA') && !(type==='savingMonth' && v==='Prvotné')) throw Error('Použite formát RRRR-MM.');
    if (monthPattern.test(v) && (v<'1900-01' || v>'2199-12')) throw Error('Mesiac musí byť v rokoch 1900 až 2199.');
    if (['date','dateOrNA'].includes(type) && v && !(type==='dateOrNA' && v==='NA')) {
      const d=new Date(v+'T00:00:00Z');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || !Number.isFinite(+d) || d.toISOString().slice(0,10)!==v) throw Error('Neplatný dátum ('+label+').');
    }
    if (type==='url' && v && !/^https?:\/\/[^\s]+$/i.test(v)) throw Error('Použite odkaz http:// alebo https://.');
    if (type==='group' && !['stage','status','room','priority','category'].includes(v)) throw Error('Neplatný typ kategórie.');
    result[field]=v;
  }
  if (input.deleted===true) result.deleted=true;
  return result;
}

function identity(key,row) {
  const fields = {expenses:['name','stage','category','amount','month','date','payer'],savings:['month'],finance:['name','month','amount'],invoices:['supplier','name'],categories:['group','name'],suppliers:['name']}[key];
  return fields?.map(field=>String(row[field] ?? '').trim().toLowerCase()).join('\u001f');
}
function applyRename(state,key,old,row) {
  if (!old || old.name===row.name) return;
  if (key==='suppliers') {
    for (const collection of ['expenses','invoices']) {
      for (const item of state[collection]) if (item.supplier===old.name) item.supplier=row.name;
    }
  }
  if (key==='categories' && old.group===row.group && old.group!=='priority') {
    for (const item of state.expenses) if (item[old.group]===old.name) item[old.group]=row.name;
  }
}
function mutate(state, action) {
  const key=action.key;
  if (!collections.includes(key)) throw Error('Neznámy typ záznamu.');
  const rows=state[key];
  const index=rows.findIndex(row=>row.id===action.id);
  if (action.type==='delete' || action.type==='undelete') {
    if (index<0 || key==='profiles') throw Error('Záznam sa nedá zmeniť.');
    const row=rows[index];
    if (key==='categories' && row.group==='status' && stableStatus.includes(row.name) && action.type==='delete') throw Error('Tento stav používa finančný výpočet.');
    if (action.type==='undelete' && rows.some(other=> !other.deleted && other.id!==row.id && identity(key,other)===identity(key,row))) throw Error('Záznam je duplicitný.');
    rows[index]={...row,deleted:action.type==='delete'};
    return;
  }
  if (action.type!=='save') throw Error('Neznáma operácia.');
  const row=sanitizeRow(key,{...action.row,id:action.id,deleted:false});
  if (key==='profiles' && !['P1','P2'].includes(row.id)) throw Error('Podporované sú dva profily.');
  if (index>=0 && rows[index].deleted) throw Error('Najprv obnovte záznam z koša.');
  if (key==='categories' && index>=0 && rows[index].group==='status' && stableStatus.includes(rows[index].name) && (row.name!==rows[index].name || row.group!==rows[index].group)) throw Error('Tento stav používa finančný výpočet.');
  if (key!=='profiles' && rows.some(other=>!other.deleted && other.id!==row.id && identity(key,other)===identity(key,row))) throw Error('Záznam je duplicitný.');
  if (key==='savings') for (const field of ['stevo','betka']) {
    const seen=new Set([row.id]);
    let ref=row[field+'From'];
    while(ref) {
      if (seen.has(ref)) throw Error('Odkazy sporenia tvoria cyklus.');
      seen.add(ref);
      const parent=rows.find(item=>item.id===ref);
      if (!parent || parent.deleted) throw Error('Nadradený záznam sporenia chýba.');
      ref=parent[field+'From'];
    }
  }
  if (index<0) rows.push(row);
  else {
    applyRename(state,key,rows[index],row);
    rows[index]=row;
  }
}

function mergeImport(state, actions) {
  if (!Array.isArray(actions) || actions.length>5000) throw Error('Import je príliš veľký.');
  let count=0;
  for (const entry of actions) {
    if (!collections.includes(entry.key) || entry.key==='profiles') throw Error('Neplatný hárok importu.');
    const candidate=sanitizeRow(entry.key,entry.row);
    const rows=state[entry.key];
    // Merge is additive. Existing rows and trash are protected, including native Excel row IDs.
    if (rows.some(row=>row.id===candidate.id || identity(entry.key,row)===identity(entry.key,candidate))) continue;
    mutate(state,{type:'save',key:entry.key,id:candidate.id,row:candidate});
    count++;
  }
  return count;
}
