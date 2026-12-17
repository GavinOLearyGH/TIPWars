// V0.10 campaign layer. V0.8 scoring and V0.9 opportunity logic remain intact.
import * as base from './engine.js?v=0.20';
import * as planning from './opportunities.js?v=0.20';
export const VERSION='0.10.0';
const scenarios=[
 {id:'standard',name:'Open schedule',description:'Standard starting resources.',cash:0,energy:0,fatigue:0,load:0,days:[]},
 {id:'budget',name:'Tight budget',description:'$110 less starting cash, but 20 extra energy.',cash:-110,energy:20,fatigue:0,load:0,days:[]},
 {id:'busy',name:'Busy schedule',description:'$150 extra starting cash; two fewer hours on days 5, 12, 19 and 26.',cash:150,energy:0,fatigue:0,load:0,days:[5,12,19,26]},
 {id:'comeback',name:'Heavy legs',description:'$80 extra starting cash; 12 extra fatigue and 30 starting training load.',cash:80,energy:0,fatigue:12,load:30,days:[]}
];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function circumstance(seed){return scenarios[Math.floor(base.randomNext(base.hashSeed(seed+'|circumstance-v10')).value*scenarios.length)]}
export function campaignContext(s){
 if(s?.version!==VERSION)return null;
 const c=circumstance(s.seed),next=c.days.find(d=>d>=s.day);
 return {...c,next,nextTime:next===undefined?null:6};
}
export function newCampaign(seed='classic',profile='balanced'){
 const s=planning.newCampaign(seed,profile),c=circumstance(s.seed);
 return {...s,version:VERSION,money:Math.max(0,s.money+c.cash),energy:clamp(s.energy+c.energy,0,100),fatigue:clamp(s.fatigue+c.fatigue,0,100),trainingLoad:c.load,referral:null};
}
const asPlanning=s=>({...s,version:planning.VERSION});
export function validateSave(s){
 return !!(s?.version===VERSION&&planning.validateSave(asPlanning(s))&&(s.referral===null||(
 s.referral?.id==='demo'&&s.referral.kind==='referral'&&s.referral.cost===-125&&s.referral.time===4&&s.referral.energy===20&&Number.isInteger(s.referral.notice)&&Number.isInteger(s.referral.day)&&s.referral.day<=29&&s.referral.notice>=1&&s.referral.day-s.referral.notice>=3&&s.referral.day-s.referral.notice<=5)));
}
// Sponsor request may lead to one optional paid shift, not a bonus simply for clicking.
// It is announced only after accepting the existing sponsor decision.
function referralFor(s){
 if(s.referral||s.day>26)return null;
 for(let day=s.day+3;day<=Math.min(s.day+5,29);day++){
  if(circumstance(s.seed).days.includes(day)||planning.scheduledNews(s.seed).some(n=>n.day===day)||s.invitations.some(n=>n.day===day)||Object.hasOwn(base.dailyMarket(s.seed,day).rates,'demo'))continue;
  return {key:'sponsor-referral',kind:'referral',id:'demo',day,notice:s.day,name:'Pro Shop Demo Shift',cost:-125,time:4,energy:20,from:'Sponsor'};
 }
 return null;
}
export function sponsorPreview(s){return s?.version===VERSION&&s.phase==='playing'&&base.currentDecision(s)?.id==='sponsor'&&referralFor(s)}
export function resolveDecision(s,id){
 const offer=sponsorPreview(s),next=base.resolveDecision(s,id);
 if(offer&&id==='help')next.referral=offer;
 return next;
}
export function performActivity(s,id){return planning.performActivity(s,id)}
export function endDay(s){
 const next=planning.endDay(s);
 if(next.phase==='playing'){
  if(circumstance(next.seed).days.includes(next.day))next.time=Math.max(0,next.time-2);
  if(next.referral?.day===next.day&&!Object.hasOwn(next.market.rates,'demo')){
   next.market.rates.demo=next.referral.cost;next.market.stock.demo=1;next.market.specials.push('demo');
  }
 }
 return next;
}
export function opportunityNews(s){
 const news=planning.opportunityNews(asPlanning(s));
 const r=s.referral;
 if(s.phase==='playing'&&r&&r.day>=s.day&&r.notice<=s.day)news.push({...r,status:r.day===s.day?'today':'upcoming',quote:'Earn $125'});
 return news.sort((a,b)=>a.day-b.day);
}
export function opportunitySummary(s){
 const a=planning.opportunitySummary(asPlanning(s)),r=s.referral;
 if(r){const used=s.actions.some(x=>x.day===r.day&&x.id===r.id);a.referral={...r,used};a.list.push(a.referral);a.list.sort((a,b)=>a.day-b.day)}
 return a;
}
// Descriptive allocation, not a bonus, quest or prescribed "correct" strategy.
export function strategySummary(s){
 if(s?.version!==VERSION)return null;
 const hours={Foundations:0,'Technical practice':0,'Course play':0,Work:0,Recovery:0,Equipment:0,'Other decisions':0};
 for(const a of s.actions){
  const item=base.ACTIVITY_CATALOG.find(x=>x.id===a.id);
  const type=a.cost<0?'Work':a.id==='rest'?'Recovery':['gym','mobility'].includes(a.id)?'Foundations':item?.location==='course'?'Course play':item?.location==='shop'?'Equipment':'Technical practice';
  hours[type]+=a.time;
 }
 for(const d of s.decisions){const type=d.result?'Course play':d.cost<0?'Work':d.option==='recover'?'Recovery':'Other decisions';hours[type]+=d.time}
 return Object.entries(hours).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
}
