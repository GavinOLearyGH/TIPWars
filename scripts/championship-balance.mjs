// Matched seed / golfer comparisons, not a human play optimiser.
import * as rules from '../src/rules.js';
import {simulateDistinctChampionship as next,simulateChampionship as old,championshipIntelligence as intel} from '../src/championship.js';
import {play,POLICIES} from './balance.mjs';
const count=Number(process.argv[2])||40;
const result=[];
for(const policy of POLICIES){
 let a=0,b=0;
 for(let i=0;i<count;i++){
  const s=play({...rules,newCampaign:(seed,profile)=>rules.newCampaign(seed,profile,rules.LAYOUT_VERSION)},'policy-'+i,rules.STARTING_PROFILES[i%4].id,policy);
  a+=old(s).relative;b+=s.tournament.relative;
 }
 result.push({policy,v17:+(a/count).toFixed(1),v18:+(b/count).toFixed(1)});
}
console.table(result);
const stats={stretch:75,strength:75,swing:75,skill:75},groups={};
for(let i=0;i<2000;i++){
 const seed='isolate-'+i,id=intel(seed).id,g=groups[id]??={n:0};
 const state={...rules.newCampaign(seed),day:30,stats,energy:100,fatigue:0,trainingLoad:0,confidence:75,form:70};
 const baseline=next(state);g.n++;g.score=(g.score||0)+baseline.relative;
 for(const key of Object.keys(stats)){
  const t=next({...state,stats:{...stats,[key]:stats[key]+10}});
  g[key]=(g[key]||0)+baseline.score-t.score;
 }
}
for(const g of Object.values(groups))for(const k of ['score',...Object.keys(stats)])g[k]=+(g[k]/g.n).toFixed(2);
console.log('Mean strokes saved by adding 10 points to one attribute, holding all else fixed:');
console.table(groups);
