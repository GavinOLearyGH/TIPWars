import * as rules from '../src/rules.js';
import {play} from './balance.mjs';
import {specialtyLevels,SPECIALTIES} from '../src/specialists.js';
import {championshipConditions} from '../src/conditions.js';
const courses=['long','precision','short','links','balanced'];
const target={long:['distance'],precision:['flight'],short:['scramble','pace'],links:['lies','flight'],balanced:[]};
const quota=Number(process.argv[2])||8, profiles=rules.STARTING_PROFILES.map(x=>x.id);
const counts={},seeds=[];
for(let i=0;seeds.length<quota*20;i++){
 const seed=(process.argv[3]==='limited'?'v21-independent-':'v21-tradeoff-')+i,course=rules.championshipIntelligence(seed,1,rules.PREMIUM_VERSION).id;
 const p=profiles.find(p=>(counts[course+'|'+p]||0)<quota);if(!p)continue;
 counts[course+'|'+p]=(counts[course+'|'+p]||0)+1;seeds.push({seed,course,p});
}
function weights(s,course){
 const w=Object.fromEntries(SPECIALTIES.map(f=>[f.id,target[course].includes(f.id)?3:0]));
 const reports=rules.championshipIntelligence(s.seed,s.day,s.version).reports;
 const surface=reports.find(r=>r.day===8)?.text||'',forecast=reports.filter(r=>r.day>=16).at(-1)?.text||'';
 if(/rough/i.test(surface))w.scramble+=2;
 if(/soft/i.test(surface))w.distance+=2;
 if(/firm/i.test(surface))w.pace+=2;
 if(/Crosswinds/i.test(forecast))w.flight+=2;
 if(/Wet\./i.test(forecast))w.distance+=2;
 if(/Dry and fast/i.test(forecast))w.pace+=2;
 return w;
}
const plans=process.argv[3]==='limited'?['standard','adaptive6','wrong6','blind6']:['standard','adaptive','wrong','every','distance','pace','adaptive6','wrong6','blind6','natural-standard','natural-adaptive'];
for(const [i,{seed,course,p}] of seeds.entries()){
 const conditions=championshipConditions(seed), row={seed,course,p,surface:conditions.surface.name,weather:conditions.rounds.map(x=>x.name),result:{}};
 for(const plan of plans){
  const natural=plan.startsWith('natural'),kind=plan.replace('natural-','').replace('6',''),limit=plan.endsWith('6')?6:Infinity;
  const e={...rules,newCampaign:(seed,p)=>rules.newCampaign(seed,p,rules.PREMIUM_VERSION),performActivity(s,id){
   if(kind==='standard'||s.day>=27||s.actions.filter(a=>a.focus).length>=limit)return rules.performActivity(s,id);
   const levels=specialtyLevels(s),w=weights(s,course);
   const opts=rules.focusOptions(s,id).filter(f=>!rules.activityAvailability(s,id,f.id)&&(
    kind==='blind'||kind==='every'||kind==='adaptive'?(kind==='blind'||kind==='every'||w[f.id]>0&&levels[f.id]<9):
    kind==='wrong'?w[f.id]===0&&levels[f.id]<9:f.id===kind&&levels[f.id]<9));
   const f=opts.sort((a,b)=>(kind==='adaptive'?w[b.id]-w[a.id]:0)||levels[a.id]-levels[b.id])[0];
   return rules.performActivity(s,id,f?.id);
  }};
  const bonus=(s,a)=>['range','short','nine'].includes(a.id)&&s.day<27&&s.actions.filter(x=>x.id===a.id).length<7?2.5:0;
  const s=play(e,seed,p,'balanced',natural?{}:{activityBonus:bonus});
  row.result[plan]={score:s.tournament.score,focus:s.actions.filter(a=>a.focus).length,levels:specialtyLevels(s),money:s.money,rating:s.tournament.rating,energy:s.energy,load:s.trainingLoad};
 }
 console.log(JSON.stringify(row));if((i+1)%20===0)console.error('completed',i+1,'/',seeds.length);
}
