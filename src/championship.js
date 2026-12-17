// V0.14: independent, seeded championship intelligence.
// All reports reveal pre-determined conditions; training choices never reroll them.
import * as base from './engine.js?v=0.25';
import * as campaign from './campaign.js?v=0.25';
import {CHAMPIONSHIP_LAYOUTS,COURSE_OBSERVATIONS} from './course-layouts.js?v=0.18';
import {championshipConditions,conditionsReports,conditionedLayout} from './conditions.js?v=0.25';
import {hasSpecialists,specialistLayout} from './specialists.js?v=0.25';
export const VERSION='0.14.0';
const courses=[
 {id:'long',name:'The Long Track',description:'Long approaches and demanding par 5s reward power.',focus:{drive:.75,accuracy:.25}},
 {id:'precision',name:'The Precision Championship',description:'Narrow landing areas reward controlled, accurate ball striking.',focus:{accuracy:.75,stability:.25}},
 {id:'short',name:'The Short Game Test',description:'Small greens and challenging surrounds reward touch.',focus:{touch:.75,accuracy:.25}},
 {id:'links',name:'The Links Championship',description:'Exposed holes and uneven lies reward stability and control.',focus:{stability:.75,accuracy:.25}},
 {id:'balanced',name:'The All-Round Test',description:'A varied course rewards balanced preparation.',focus:{drive:.25,accuracy:.25,touch:.25,stability:.25}}
];
const reports=[
 {day:8,label:'Course report',options:[
  {text:'Thick rough around the greens. Touch will help with recovery.',focus:{touch:.25}},
  {text:'Soft fairways limit roll. Extra power will be valuable.',focus:{drive:.25}},
  {text:'Tight landing areas are expected. Accuracy will be valuable.',focus:{accuracy:.25}}
 ]},
 {day:16,label:'Conditions outlook',options:[
  {text:'Firm greens are expected. Touch will matter more.',focus:{touch:.25}},
  {text:'Exposed fairways make stability especially useful.',focus:{stability:.25}},
  {text:'Long approaches are playing into the wind. Power will help.',focus:{drive:.25}}
 ]},
 {day:24,label:'Final forecast',options:[
  {text:'Crosswinds expected. Prioritize stability and accuracy.',focus:{stability:.15,accuracy:.15}},
  {text:'Fast putting surfaces expected. Touch will help.',focus:{touch:.30}},
  {text:'Calm conditions expected. No additional playing demands.',focus:{}}
 ]}
];
const keys=['drive','accuracy','touch','stability'];
export const STRENGTHS={drive:'Power',accuracy:'Accuracy',touch:'Touch',stability:'Stability'};
const dims={drive:'strength',accuracy:'swing',touch:'skill',stability:'stretch'};
const pick=(seed,scope,items)=>items[Math.floor(base.randomNext(base.hashSeed(seed+'|championship-v14|'+scope)).value*items.length)];
export function championshipIntelligence(seed,day=30,version=VERSION){
 const course=pick(seed,'course',courses);
 const visible=['0.19.0','0.20.0','0.21.0','0.23.0','0.24.0','0.25.0'].includes(version)?conditionsReports(seed,day):reports.filter(r=>day>=r.day).map(r=>({day:r.day,label:r.label,...pick(seed,'report-'+r.day,r.options)}));
 const focus=Object.fromEntries(keys.map(k=>[k,Math.min(1.25,(course.focus[k]||0)+visible.reduce((n,r)=>n+(r.focus[k]||0),0))]));
 const demands=keys.map(key=>({key,label:STRENGTHS[key],dimension:dims[key],weight:focus[key],level:focus[key]>=.75?'High':focus[key]>=.25?'Elevated':'Standard'}));
 return {id:course.id,name:course.name,description:course.description,...(['0.18.0','0.19.0','0.20.0','0.21.0','0.23.0','0.24.0','0.25.0'].includes(version)?{layout:CHAMPIONSHIP_LAYOUTS[course.id],observation:COURSE_OBSERVATIONS[course.id]}:{}),reports:visible,demands,next:reports.find(r=>r.day>day)?.day??null};
}
// Pressure increases the importance of a playing strength. At the reference
// strength (75) there is no adjustment. Stronger golfers gain a modest advantage;
// weaker ones are challenged. Apply only to the championship, not club competitions.
export function adjustedProfile(profile,intelligence,par){
 const p={...profile};
 for(const {key,weight} of intelligence.demands){
  const exposure=key==='drive'&&par===3?0:1;
  p[key]=Math.min(100,Math.max(0,p[key]+(p[key]-75)*weight*.65*exposure));
 }
 return p;
}
const asCampaign=s=>({...s,version:campaign.VERSION});
const asCurrent=s=>({...s,version:VERSION});
export const newCampaign=(seed,profile)=>asCurrent(campaign.newCampaign(seed,profile));
export const validateSave=s=>s?.version===VERSION&&campaign.validateSave(asCampaign(s));
export const performActivity=(s,id)=>asCurrent(campaign.performActivity(asCampaign(s),id));
export const resolveDecision=(s,id)=>asCurrent(campaign.resolveDecision(asCampaign(s),id));
export function simulateChampionship(s){
 const intel=championshipIntelligence(s.seed);
 return base.simulateTournament(s,(p,par)=>adjustedProfile(p,intel,par));
}
export function endDay(s){
 const next=campaign.endDay(asCampaign(s));
 if(next.phase==='complete')next.tournament=simulateChampionship(next);
 return asCurrent(next);
}

// V0.18 applies course-specific pressure where each hole actually demands it.
// Reports preserve their existing seeded identity; their additional demand is
// applied across the course. A high strength helps; a low one is exposed.
export function simulateDistinctChampionship(s){
 const intel=championshipIntelligence(s.seed,30,'0.18.0');
 return base.simulateTournament(s,(raw,par,hole)=>{
  const p={...raw};
  for(const key of keys){
   const reportWeight=intel.reports.reduce((n,r)=>n+(r.focus[key]||0),0);
   const weight=(hole.focus[key]||0)+reportWeight;
   const exposure=key==='drive'&&par===3?0:1;
   p[key]=Math.min(100,Math.max(0,p[key]+(p[key]-75)*weight*.85*exposure));
  }
  return p;
 },intel.layout);
}

export function simulateWeatherChampionship(s){
 const intel=championshipIntelligence(s.seed,30,'0.19.0');
 const weatherLayout=conditionedLayout(s.seed,intel.layout);
 const layout=hasSpecialists(s)?specialistLayout(s,weatherLayout):weatherLayout;
 const t=base.simulateTournament(s,(raw,par,hole)=>{
  const p={...raw};
  for(const key of keys){
   const exposure=key==='drive'&&par===3?0:1;
   p[key]=Math.min(100,Math.max(0,p[key]+(p[key]-75)*(hole.focus[key]||0)*.85*exposure));
  }
  return p;
 },layout);
 const c=championshipConditions(s.seed);
 return {...t,roundConditions:c.rounds.map(w=>w.name),surface:c.surface.name};
}
