import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const ctx=vm.createContext({});
const scripts=['core.js','planning.js'].map(name=>readFileSync(new URL('../src/assets/'+name,import.meta.url),'utf8'));
vm.runInContext(scripts.join('\n')+'\nObject.assign(globalThis,{financePlan,mortgageSchedule});',ctx);
const from='2026-12', cash=(x)=>Math.round(x*100)/100;
const s={
  savings:[{id:'a',month:'Prvotné',stevo:12000,betka:5000},{id:'b',month:'2026-11',stevo:900,betka:100},{id:'c',month:from,stevo:1200,betka:800}],
  expenses:[
    {id:'p',status:'Zaplatené',payer:'My',amount:5000,month:from,date:'2026-12-02'},
    {id:'q',status:'Zaplatené',payer:'',amount:1000,month:'2027-01'},
    {id:'r',status:'Na zozname',payer:'My',amount:17000,month:'2027-01'},
    {id:'t',status:'Na zozname',payer:'Tatuš',amount:80000,month:'2027-01'},
    {id:'u',status:'Objednané',amount:500,month:'NA'},
    {id:'v',status:'Objednané',amount:700,month:'2026-10'},
    {id:'w',status:'Zrušené',amount:999999,month:from}
  ],
  finance:[
    {status:'Aktívne',include:true,deduct:false,amount:2000,month:'2026-11',payment:500},
    {status:'Plánované',include:true,deduct:true,amount:1000,month:'2027-01',first:'2027-02',term:2,payment:100}
  ]
};
const snapshot=JSON.stringify(s);
const plan=ctx.financePlan(s,from,{reserve:5000,lead:3});
assert.equal(plan.ownOpening,14000);
assert.equal(plan.rows.length,36);
assert.equal(plan.rows.at(-1).month,'2029-11');
assert.equal(plan.rows[0].opening,16000);
assert.equal(plan.rows[0].planned,1200);
assert.equal(plan.rows[0].contribution,0);
assert.equal(plan.rows[0].savingsInOpening,true);
assert.equal(plan.rows[0].plannedBalance,14800);
assert.equal(ctx.financePlan(s,'2027-01').rows[0].contribution,2000);
assert.equal(plan.rows[1].planned,17000);
assert.equal(plan.rows[1].inflow,1000);
assert.equal(plan.rows[1].plannedBalance,800);
assert.equal(plan.rows[2].repayments,100);
assert.equal(plan.rows[4].repayments,0);
assert.equal(plan.firstOwn,'2027-01');
assert.equal(plan.firstNegative,undefined);
assert.equal(plan.firstReserve,'2027-01');
assert.equal(plan.minimum,4200);
assert.equal(plan.applyMonth,'2026-10');
assert.equal(plan.completionBalance,800);
assert.equal(plan.undated,500);
for(const [i,row] of plan.rows.entries()) {
  if(i)assert.equal(row.opening,plan.rows[i-1].plannedBalance);
  assert.equal(row.plannedBalance,cash(row.opening+row.contribution+row.inflow-row.planned-row.paidInMonth-row.repayments));
}
const staged=ctx.mortgageSchedule({principal:100000,rate:4,term:30,draw:from,mode:'staged',tranches:3},from);
assert.deepEqual([...staged.draws.values()],[33333.34,33333.33,33333.33]);
assert.deepEqual([...staged.payments.values()].slice(0,3),[111.11,222.22,477.42]);
assert.equal(staged.firstPayment,'2027-03');
const zero=ctx.mortgageSchedule({principal:1200,rate:0,term:1,draw:from},from);
assert.equal(zero.monthlyPayment,100);
assert.equal(zero.payments.size,12);
const simulated=ctx.financePlan(s,from,{reserve:0},{cost:15,shift:2,extra:-100,principal:10000,rate:5,term:30,draw:'2027-01'});
assert.equal(simulated.rows[1].inflow,11000);
assert.equal(simulated.rows[1].planned,0);
assert.equal(simulated.rows[1].contribution,1900);
assert.equal(simulated.rows[3].planned,19550);
assert.equal(JSON.stringify(s),snapshot);
const empty=ctx.financePlan({expenses:[],savings:[],finance:[]},from);
assert.equal(empty.rows.length,36);
assert.equal(empty.minimum,5000);
assert.equal(empty.completionBalance,0);
const extended=ctx.financePlan({...s,expenses:[{status:'Na zozname',month:'2030-01',amount:1}]},from);
assert.equal(extended.completion,'2030-01');
assert.equal(extended.rows.at(-1).month,'2029-11');
console.log('Planning calculations: 36 months, openings, carry-forward, exclusions, reserve, dates, additional mortgage and staged payments.');
