// Five seeded disruptions/opportunities; no changes to regular training gains.
import {ACTIVITY_CATALOG,LOCATIONS,dailyMarket,hashSeed,randomNext} from './engine.js?v=0.25';
import {scheduledNews} from './opportunities.js?v=0.25';
const roll=(seed,key)=>randomNext(hashSeed(seed+'|external-v19|'+key)).value;
const pick=(seed,key,a)=>a[Math.floor(roll(seed,key)*a.length)];
const windows=[[3,6],[9,12],[15,18],[21,24],[26,29]];
const names={range:'Range maintenance',short:'Short game area maintenance',course:'Course access restricted',academy:'Academy unavailable'};
const catalog=id=>ACTIVITY_CATALOG.find(a=>a.id===id);
export function externalSchedule(seed){
 const booked=new Set(scheduledNews(seed).map(n=>n.day));
 const kinds=['closure','closure','offer','offer','work'].map((kind,i)=>({kind,n:roll(seed,'order'+i)})).sort((a,b)=>a.n-b.n);
 return windows.flatMap(([a,b],i)=>{
  const days=Array.from({length:b-a+1},(_,j)=>a+j).filter(d=>!booked.has(d));
  if(!days.length)return [];
  const day=pick(seed,'day'+i,days),kind=kinds[i].kind,m=dailyMarket(seed,day);
  if(kind==='closure'){
   const loc=pick(seed,'loc'+i,['range','short','course','academy'].filter(l=>ACTIVITY_CATALOG.some(a=>a.location===l&&m.stock[a.id]>0)&&catalog(m.event.discount)?.location!==l));
   return [{day,kind,location:loc,title:names[loc],text:LOCATIONS[loc]+' is unavailable for regular bookings today.'}];
  }
  const id=kind==='work'?'job':pick(seed,'offer'+i,['range','short','nine','lesson','clinic']);
  const item=catalog(id),cost=kind==='work'?-Math.max(135,-m.rates[id]):Math.min(m.rates[id],Math.round(item.cost*.60));
  return [{day,kind,id,cost,title:kind==='work'?'Extra paid shift':'Last-minute opening',text:item.name+' · '+(cost<0?'Earn $'+(-cost):'$'+cost)+' · Extra place available today.'}];
 });
}
export function applyExternalMarket(s){
 if(!['0.19.0','0.20.0','0.21.0','0.23.0','0.24.0','0.25.0'].includes(s.version)||s.phase!=='playing'||s.market.external)return s;
 const e=externalSchedule(s.seed).find(e=>e.day===s.day);
 if(!e)return s;
 const market={...s.market,rates:{...s.market.rates},stock:{...s.market.stock}};
 let affected=[],protectedIds=[];
 if(e.kind==='closure'){
  const reserved=[...(s.invitations||[]),s.referral].filter(n=>n?.day===s.day).map(n=>n.id);
  for(const a of ACTIVITY_CATALOG.filter(a=>a.location===e.location&&Object.hasOwn(market.stock,a.id))){
   if(reserved.includes(a.id)){protectedIds.push(a.id);continue}
   market.stock[a.id]=0;affected.push(a.id);
  }
 }else{
  market.rates[e.id]=e.cost;market.stock[e.id]=(market.stock[e.id]||0)+1;affected=[e.id];
 }
 market.external={...e,affected,protectedIds};
 return {...s,market};
}
export const externalSummary=s=>['0.19.0','0.20.0','0.21.0','0.23.0','0.24.0','0.25.0'].includes(s.version)?s.history.flatMap(d=>d.market.external?[{...d.market.external,used:d.actions.filter(id=>id===d.market.external.id).length}]:[]):[];
