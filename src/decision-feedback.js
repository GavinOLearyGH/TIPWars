// Presentation-only, based on confirmed states. No game state or replay mutations.
import {courseExperience,performanceRating} from './rules.js?v=0.25';
import {competitionSharpness} from './readiness.js?v=0.25';
import {hasSpecialists,SPECIALTIES,specialtyLevels} from './specialists.js?v=0.25';
const labels={money:'Cash',time:'Time',energy:'Energy',stretch:'Stretch',strength:'Strength',swing:'Swing',skill:'Skill',fatigue:'Fatigue',confidence:'Confidence',form:'Form',trainingLoad:'Load',experience:'Course experience',sharpness:'Competitive sharpness',rating:'Rating',...Object.fromEntries(SPECIALTIES.map(f=>[f.id,f.name]))};
export const FEEDBACK_KEY='tipwars.ui.daily-feedback.v1';
export function snapshot(g){
 const s={money:g.money,time:g.time,energy:g.energy,...g.stats,fatigue:g.fatigue,confidence:g.confidence,form:g.form,trainingLoad:g.trainingLoad,experience:courseExperience(g),sharpness:competitionSharpness(g)?.value,rating:performanceRating(g),...(hasSpecialists(g)?specialtyLevels(g):{})};
 return Object.fromEntries(Object.entries(s).filter(([k,v])=>Object.hasOwn(labels,k)&&Number.isFinite(v)));
}
export function feedbackChanges(before,after){
 return Object.keys(after).flatMap(key=>{
  if(!Number.isFinite(before[key]))return [];
  const delta=Math.round((after[key]-before[key])*10)/10;
  return delta?[{key,label:labels[key],delta,tone:(['fatigue','trainingLoad'].includes(key)?-delta:delta)>0?'positive':'negative'}]:[];
 });
}
export function formatDelta(c){
 const n=Math.abs(c.delta);
 return (c.delta<0?'−':'+')+(c.key==='money'?'$':'')+n.toLocaleString('en-US')+(c.key==='time'?'h':'');
}
export const checkpoint=g=>JSON.stringify([g.seed,g.profile,g.version,g.day,g.phase,g.actions.length,g.decisions.length,snapshot(g)]);
export function openingRecord(g){
 return {day:g.day,checkpoint:checkpoint(g),baseline:snapshot(g),partial:g.actions.some(a=>a.day===g.day)||g.decisions.some(d=>d.day===g.day),latest:null,recovery:null};
}
export function recordFor(g,record){return record?.checkpoint===checkpoint(g)?record:openingRecord(g)}
export function transitionRecord(before,after,record,label,activityId=null){
 const previous=recordFor(before,record),changes=feedbackChanges(snapshot(before),snapshot(after));
 if(after.day!==before.day)return {...openingRecord(after),partial:false,recovery:{changes},latest:null};
 return {...previous,checkpoint:checkpoint(after),latest:{label,activityId,changes}};
}
export function dailyChanges(g,record){return feedbackChanges(record.baseline,snapshot(g))}
