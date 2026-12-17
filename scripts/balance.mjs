// Reproducible offline playtest: no UI, no player data. These policies are
// deliberately simple heuristics, not optimizers or proof of perfect balance.
import * as engine from '../src/engine.js';
const profiles=engine.STARTING_PROFILES.map(p=>p.id);
export const POLICIES=['balanced','ball-striker','short-game','course-first','coach-first','work-first','overtrain','rest-only'];
export function play(e,seed,profile,policy,options={}){
 let s=e.newCampaign(seed,profile);
 while(s.phase==='playing'){
  const d=e.currentDecision(s);
  if(d){let option=d.id==='competition'?(policy==='course-first'||(policy!=='work-first'&&policy!=='rest-only'&&s.money>=100&&s.fatigue<25&&s.day>=18)?'enter':'decline'):d.id==='sponsor'?(s.money<180||policy==='work-first'?'help':'practice'):d.id==='recovery'?(policy==='overtrain'?'push':s.fatigue>15||s.trainingLoad>25?'recover':'decline'):d.id==='mentor'?(s.money>160&&policy!=='work-first'?'meet':'independent'):'decline';if(!e.decisionAvailability(s,option))s=e.resolveDecision(s,option)}
  for(let i=0;i<4;i++){
   const available=e.ACTIVITY_CATALOG.map(a=>e.getActivity(s,a.id)).filter(a=>a&&!e.activityAvailability(s,a.id));
   if(!available.length)break;
   const last=s.day===30,weights=policy==='ball-striker'?{stretch:0.7,strength:1.3,swing:2.7,skill:.7}:policy==='short-game'?{stretch:.7,strength:.7,swing:.8,skill:2.8}:{stretch:1.0,strength:1.15,swing:1.55,skill:1.65};
   function value(a){
    if(policy==='rest-only')return a.id==='rest'?1:-100;
    if(a.id==='rest')return policy==='overtrain'&&!last?-10:(s.fatigue*.065+s.trainingLoad*.04+(100-s.energy)*.025)*(last?2:1)-.8;
    if(a.cost<0)return last?-100:policy==='work-first'?(s.money<550?5:.6):s.money<45?6:s.money<105?3.5:s.money<180?1.8:.2;
    let v=Object.entries(a.gains).reduce((sum,[k,g])=>sum+g*weights[k]*(102-s.stats[k])/60,0)/a.time;
    if(policy==='balanced')v+=Object.keys(a.gains).reduce((sum,k)=>sum+Math.max(0,Math.max(...Object.values(s.stats))-s.stats[k])*.025,0);
    if(['nine','twilight'].includes(a.id))v+=policy==='course-first'?2.8:.55;
    if(a.id==='fitting')v+=s.money>200?1.5:.25;
    if(policy==='coach-first'&&a.location==='academy')v+=1.4;
    v+=(a.deal?.30:0)-Math.max(a.cost,0)/(Math.max(s.money,70))*1.1-a.fatigue*.035;
    if(policy==='overtrain')v+=a.fatigue*.12;
    if(last)v-=a.fatigue*.12;
    if(policy==='work-first')v*=.75;
    return v+(options.activityBonus?.(s,a)||0);
   }
   available.sort((a,b)=>value(b)-value(a)||a.id.localeCompare(b.id));const a=available[0];if(value(a)<0)break;s=e.performActivity(s,a.id)
  }
  s=e.endDay(s);
 }
 return s;
}
export function report(e,count=40){
 const all={};for(const policy of POLICIES){let sums={score:0,money:0,load:0,setbacks:0,rounds:0,actions:0,underPar:0,stretch:0,strength:0,swing:0,skill:0};for(let i=0;i<count;i++){const s=play(e,'policy-'+i,profiles[i%profiles.length],policy);sums.score+=s.tournament.relative;sums.money+=s.money;sums.load+=s.trainingLoad;sums.setbacks+=s.consequences.length;sums.rounds+=s.actions.filter(a=>['nine','twilight'].includes(a.id)).length+s.decisions.filter(d=>d.result).length;sums.actions+=s.actions.length;sums.underPar+=Number(s.tournament.relative<0);for(const k of e.DIMENSIONS)sums[k]+=s.stats[k]}all[policy]=Object.fromEntries(Object.entries(sums).map(([k,v])=>[k,Math.round(v/count*10)/10]));}return all;
}
if(process.argv[1]?.split('/').at(-1)==='balance.mjs')console.table(report(engine,Number(process.argv[2])||40));
