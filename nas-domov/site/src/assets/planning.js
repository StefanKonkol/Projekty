/* Construction cash flow. The source spreadsheet calculation in core.js stays intact. */
const planningHorizon=36;
const confirmedSavingsMonth='2026-12';
const defaultPlanning={reserve:5000,lead:3};
const monthDistance=(from,to)=>{
  const [a,b]=from.split('-').map(Number), [c,d]=to.split('-').map(Number);
  return (c-a)*12+d-b;
};
const bounded=(value,min,max,fallback=0)=>{
  const number=Number(value);
  return Number.isFinite(number)?Math.max(min,Math.min(max,number)):fallback;
};
const planningSettings=input=>({
  reserve:cash(bounded(input?.reserve??defaultPlanning.reserve,0,1e9)),
  lead:Math.round(bounded(input?.lead??defaultPlanning.lead,0,24))
});
const isMonth=value=>typeof value==='string' && monthPattern.test(value) && value>='1900-01' && value<='2199-12';

function mortgageSchedule(input,start) {
  const principal=cash(bounded(input?.principal,0,1e9));
  const rate=bounded(input?.rate??4,0,30)/1200;
  const term=Math.round(bounded(input?.term??30,1,50))*12;
  const requestedMonth=isMonth(input?.draw)?input.draw:start;
  const draw=requestedMonth<start?start:requestedMonth;
  const installments=input?.mode==='staged'?Math.round(bounded(input?.tranches??3,2,24)):1;
  const cents=Math.round(principal*100);
  const numberOfDraws=cents===0?0:Math.min(installments,cents);
  const monthlyPayment=cash(rate?principal*rate/-Math.expm1(-term*Math.log1p(rate)):principal/term);
  const draws=new Map(), payments=new Map();
  let debt=0;
  for(let n=0;n<numberOfDraws;n++) {
    const share=Math.floor(cents/numberOfDraws)+(n<cents%numberOfDraws?1:0);
    const month=nextMonth(draw,n);
    draws.set(month,share/100);
    debt=cash(debt+share/100);
    if(n<numberOfDraws-1) payments.set(month,cash(debt*rate));
  }
  for(let n=0;debt>0 && n<term;n++) {
    const month=nextMonth(draw,numberOfDraws+n);
    const interest=cash(debt*rate);
    const payment=n===term-1?cash(debt+interest):Math.min(cash(debt+interest),monthlyPayment);
    payments.set(month,payment);
    debt=cash(debt+interest-payment);
  }
  return {draws,payments,monthlyPayment,firstPayment:numberOfDraws?nextMonth(draw,numberOfDraws):''};
}

function financePlan(state,from,settings={},scenario={},asOf=from) {
  const {reserve,lead}=planningSettings(settings);
  const estimates=[...savingAmounts(state).values()];
  const dated=new Map(estimates.filter(item=>isMonth(item.month)).map(item=>[item.month,item]));
  const last=[...dated.keys()].sort().at(-1);
  const savingsAt=month=>dated.get(month) || (last && month>last?dated.get(last):null);
  const household=activeExpenses(state).filter(item=>!external(item));
  const paid=household.filter(item=>item.status==='Zaplatené');
  const open=household.filter(item=>item.status!=='Zaplatené');
  const accountMonth=from<asOf?from:asOf;
  const paidMonth=item=>{
    const date=String(item.date||'');
    const month=/^\d{4}-\d{2}-\d{2}$/.test(date)?date.slice(0,7):item.month;
    return isMonth(month) && month<asOf?month:asOf;
  };
  const existing=live(state,'finance').filter(item=>item.status!=='Zrušené');
  const confirmedOpening=accountMonth===asOf && asOf===confirmedSavingsMonth && dated.has(asOf);
  const opened=estimates.filter(item=>item.month==='Prvotné'||(isMonth(item.month)&&(item.month<accountMonth || (confirmedOpening && item.month===accountMonth))));
  const own=cash(total(opened,'stevo')+total(opened,'betka')-total(paid.filter(item=>paidMonth(item)<accountMonth || (accountMonth===asOf && paidMonth(item)===asOf))));
  const historicDraw=total(existing.filter(item=>item.include && item.status!=='Plánované' && isMonth(item.month) && item.month<accountMonth));
  const firstRepayment=existing.map(item=>item.deduct && isMonth(item.first)?item.first:'').filter(Boolean).sort()[0];
  let historicPayments=0;
  if(firstRepayment) for(let m=firstRepayment;m<accountMonth;m=nextMonth(m,1)) historicPayments+=existing.reduce((sum,item)=>sum+monthly(item,m),0);
  const ownOpening=cash(own-historicPayments);
  let balance=cash(ownOpening+historicDraw), withoutDraws=ownOpening;
  const expenseByMonth=new Map(), actualByMonth=new Map(), drawByMonth=new Map();
  const add=(map,month,value)=>map.set(month,cash((map.get(month)||0)+value));
  const shift=Math.round(bounded(scenario.shift??0,-36,36));
  const costFactor=1+bounded(scenario.cost??0,-100,1000)/100;
  const extra=bounded(scenario.extra??0,-1e6,1e6);
  const undated=total(open.filter(item=>!isMonth(item.month)));
  const overdue=total(open.filter(item=>isMonth(item.month)&&item.month<asOf));
  for(const item of open) {
    // Outstanding undated or overdue commitments are funded in the earliest available month.
    // Historic reports retain dated expenses for months before today.
    let month=isMonth(item.month)?item.month:asOf;
    if(accountMonth===asOf && month<asOf) month=asOf;
    if(month<accountMonth) month=accountMonth;
    if(month>=from && shift) month=nextMonth(month,Math.max(shift,-monthDistance(from,month)));
    add(expenseByMonth,month,Number(item.amount||0)*(month>=from?costFactor:1));
  }
  if(accountMonth<asOf) for(const item of paid) {
    const month=paidMonth(item);
    if(month>=accountMonth)add(actualByMonth,month,Number(item.amount||0));
  }
  for(const item of existing) {
    if(!item.include || !isMonth(item.month)) continue;
    const month=item.status==='Plánované' && item.month<asOf?asOf:item.month;
    if(month>=accountMonth)add(drawByMonth,month,Number(item.amount||0));
  }
  const mortgage=mortgageSchedule(scenario,from);
  const completion=[...expenseByMonth.entries()].filter(([,n])=>n>0).map(([m])=>m).sort().at(-1)||from;
  const end=nextMonth(from,planningHorizon-1);
  const reportEnd=completion>end?completion:end;
  const result=[];
  let completionBalance=balance, firstNegative, firstReserve, firstOwn, constructionLow=Infinity;
  for(let month=accountMonth;month<=reportEnd;month=nextMonth(month,1)) {
    const source=savingsAt(month);
    const stevo=Number(source?.stevo||0);
    const betka=Number(source?.betka||0);
    const contribution=confirmedOpening && month===asOf?0:cash(stevo+betka+(month>=from?extra:0));
    const planned=expenseByMonth.get(month)||0;
    const paidInMonth=actualByMonth.get(month)||0;
    const inflow=cash((drawByMonth.get(month)||0)+(mortgage.draws.get(month)||0));
    const repayments=cash(existing.reduce((sum,item)=>sum+monthly(item,month),0)+(mortgage.payments.get(month)||0));
    const opening=balance;
    balance=cash(opening+contribution-planned-paidInMonth+inflow-repayments);
    withoutDraws=cash(withoutDraws+contribution-planned-paidInMonth-repayments);
    if(month===completion) completionBalance=balance;
    if(month<from) continue;
    if(month<=completion || month===from) constructionLow=Math.min(constructionLow,balance);
    if(balance<0) firstNegative ||=month;
    if(balance<reserve) firstReserve ||=month;
    if(withoutDraws<0) firstOwn ||=month;
    if(month<=end) result.push({month,opening,stevo,betka,savingsInOpening:confirmedOpening && month===asOf,contribution,planned,paidInMonth,inflow,repayments,plannedBalance:balance,actualBalance:withoutDraws});
  }
  const minimum=Math.max(0,cash(reserve-constructionLow));
  const needMonth=minimum>0?firstReserve:'';
  const applyMonth=needMonth?nextMonth(needMonth,-lead):'';
  return {rows:result,ownOpening,completion,completionBalance,minimum,firstNegative,firstReserve,firstOwn,applyMonth,reserve,lead,undated,overdue,mortgage};
}
