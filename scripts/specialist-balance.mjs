// Matched-seed heuristic campaigns, not optimizers. Only the optional focus
// choice changes; the ordinary balanced policy chooses the parent activity.
import * as rules from '../src/rules.js';
import {play} from './balance.mjs';
import {specialtyLevels} from '../src/specialists.js';
const count=Number(process.argv[2])||60;
const strategies=['general','course-focused','putting-only','diversified','every-session'];
const targets={long:['distance'],precision:['flight'],short:['scramble','pace'],links:['lies','flight'],balanced:['distance','flight','scramble','pace','lies']};
const results={};
for(let i=0;i<count;i++){
 const seed='specialist-policy-'+i,profile=rules.STARTING_PROFILES[i%rules.STARTING_PROFILES.length].id;
 const course=rules.championshipIntelligence(seed,1,rules.SPECIALIST_VERSION).id;
 let base;
 for(const strategy of strategies){
  const e={...rules,newCampaign:(seed,profile)=>rules.newCampaign(seed,profile,rules.SPECIALIST_VERSION),performActivity(s,id){
   if(strategy==='general'||s.day>=27)return rules.performActivity(s,id);
   const levels=specialtyLevels(s),options=rules.focusOptions(s,id);
   const eligible=options.filter(f=>rules.specialtyGain(s,id,f.id)>0&&(strategy==='every-session'||levels[f.id]<8)&&(
      strategy==='putting-only'?f.id==='pace':strategy==='course-focused'?targets[course].includes(f.id):true));
   const f=eligible.sort((a,b)=>levels[a.id]-levels[b.id])[0];
   return rules.performActivity(s,id,f?.id);
  }};
  const s=play(e,seed,profile,'balanced',{activityBonus:(s,a)=>['range','short','nine'].includes(a.id)&&s.day<27&&s.actions.filter(x=>x.id===a.id).length<7?2.5:0});if(strategy==='general')base=s;
  for(const key of ['all',course]){
   const r=(results[key]??={})[strategy]??= {n:0,score:0,delta:0,rating:0,focused:0,cash:0};
   r.n++;r.score+=s.tournament.relative;r.delta+=s.tournament.score-base.tournament.score;r.rating+=rules.performanceRating(s);r.focused+=s.actions.filter(a=>a.focus).length;r.cash+=s.money;
  }
 }
}
for(const [course,rows] of Object.entries(results)){
 console.log(course);console.table(Object.fromEntries(Object.entries(rows).map(([k,r])=>[k,Object.fromEntries(Object.entries(r).map(([k,v])=>[k,k==='n'?v:+(v/r.n).toFixed(2)]))])));
}
