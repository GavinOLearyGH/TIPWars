// V0.9 planning layer. Existing V0.8 markets, events, activity accounting,
// development and scoring remain the source of truth.
import * as base from './engine.js?v=0.20';
export const VERSION='0.9.0';
const catalog=id=>base.ACTIVITY_CATALOG.find(a=>a.id===id);
const priceText=n=>n<0?'Earn $'+(-n):'$'+n;
const competitionDays=seed=>Array.from({length:base.DAYS},(_,i)=>i+1).filter(d=>base.decisionForDay(seed,d)?.id==='competition');

// Announce a few selected real offers from the existing seeded market.
// No disclosure of unannounced prices, setbacks or competition results.
export function scheduledNews(seed){
 const competitions=competitionDays(seed).map(day=>({key:'competition-'+day,kind:'competition',id:'competition',day,notice:day-3,name:'Nine-hole club competition',cost:45,time:5,energy:30}));
 const offers=[];
 for(const [start,end] of [[4,8],[12,16],[24,28]]){
  const candidates=[];
  for(let day=start;day<=end;day++){
   if(competitions.some(c=>Math.abs(c.day-day)<=1))continue;
   const m=base.dailyMarket(seed,day);
   for(const a of base.ACTIVITY_CATALOG){
    if(a.once||!Object.hasOwn(m.rates,a.id)||m.stock[a.id]===0||a.cost===0)continue;
    const cost=m.rates[a.id],value=a.cost>0?(a.cost-cost)/a.cost:(a.cost-cost)/(-a.cost);
    if(!a.special&&value<.25)continue;
    candidates.push({key:'market-'+day+'-'+a.id,kind:'market',id:a.id,day,notice:day-2,name:a.name,cost,time:a.time,energy:a.energy,value});
   }
  }
  // Seeded selection, not an exhaustive forecast or a guaranteed optimal buy.
  if(candidates.length){
   const r=base.randomNext(base.hashSeed(seed+'|news-v09|'+start)).value;
   offers.push(candidates[Math.floor(r*candidates.length)]);
  }
 }
 return [...competitions,...offers].sort((a,b)=>a.day-b.day);
}

const ROUTES=[
 {sources:['lesson','clinic'],id:'masterclass',cost:100,from:'Academy'},
 {sources:['range'],id:'launchmonitor',cost:48,from:'Range'},
 {sources:['short'],id:'puttinglab',cost:52,from:'Short Game Area'},
 {sources:['nine','twilight'],id:'twilight',cost:32,from:'Course'}
];
// A follow-up is earned only through two qualifying visits on separate days.
// At most two per campaign, one per route, with a minimum of two days to plan.
function earnInvite(state,activity){
 const earned=state.invitations;
 if(earned.length>=2||earned.some(n=>n.day>=state.day))return state;
 const route=ROUTES.find(r=>r.sources.includes(activity)&&!earned.some(n=>n.id===r.id)&&new Set(state.actions.filter(a=>r.sources.includes(a.id)).map(a=>a.day)).size>=2);
 if(!route)return state;
 const announced=scheduledNews(state.seed);
 for(let day=state.day+2;day<=Math.min(state.day+4,29);day++){
  if(announced.some(n=>n.day===day)||Object.hasOwn(base.dailyMarket(state.seed,day).rates,route.id))continue;
  const a=catalog(route.id);
  earned.push({key:'invite-'+route.id,kind:'invite',id:route.id,day,notice:state.day,name:a.name,cost:route.cost,time:a.time,energy:a.energy,from:route.from});
  break;
 }
 return state;
}
export function newCampaign(seed,profile){return {...base.newCampaign(seed,profile),version:VERSION,invitations:[]}}
export function validateSave(s){
 return !!(s?.version===VERSION&&Array.isArray(s.invitations)&&s.invitations.length<=2&&s.invitations.every(n=>ROUTES.some(r=>r.id===n.id&&r.cost===n.cost)&&Number.isInteger(n.day)&&n.day>=3&&n.day<=29&&Number.isInteger(n.notice)&&n.notice>=1&&n.notice<=n.day-2&&n.day-n.notice<=4)&&base.validateSave({...s,version:base.VERSION}));
}
export function performActivity(s,id){return earnInvite(base.performActivity(s,id),id)}
export function endDay(s){
 const next=base.endDay(s);
 if(next.phase==='playing'){
  for(const n of next.invitations.filter(n=>n.day===next.day)){
   // Never replace an original price, slot count or event.
   if(!Object.hasOwn(next.market.rates,n.id)){
    next.market.rates[n.id]=n.cost;
    next.market.stock[n.id]=1;
    next.market.specials.push(n.id);
   }
  }
 }
 return next;
}
export function opportunityNews(s){
 if(s?.version!==VERSION||s.phase!=='playing')return [];
 return [...scheduledNews(s.seed),...s.invitations].filter(n=>n.notice<=s.day&&n.day>=s.day).sort((a,b)=>a.day-b.day||a.kind.localeCompare(b.kind)).map(n=>({...n,status:n.day===s.day?'today':'upcoming',quote:priceText(n.cost)}));
}
export function opportunitySummary(s){
 if(s?.version!==VERSION)return null;
 const list=[...scheduledNews(s.seed),...s.invitations].sort((a,b)=>a.day-b.day).map(n=>{
  const used=n.kind==='competition'?s.decisions.some(d=>d.day===n.day&&d.id==='competition'&&d.option==='enter'):s.actions.some(a=>a.day===n.day&&a.id===n.id);
  return {...n,used};
 });
 return {planned:list.filter(n=>n.kind!=='invite').length,captured:list.filter(n=>n.kind!=='invite'&&n.used).length,earned:s.invitations.length,used:list.filter(n=>n.kind==='invite'&&n.used).length,list};
}
