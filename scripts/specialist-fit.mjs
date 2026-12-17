// Controlled late-campaign experiment: same golfer, same parent bookings, same seed.
// Extra money/time are charged but deliberately no replacement activity is added.
import * as rules from '../src/rules.js';
import {championshipConditions} from '../src/conditions.js';
const count=Number(process.argv[2])||200;
const cohorts={fast:[],long:[]};
for(let i=0;Object.values(cohorts).some(a=>a.length<count);i++){
 const seed='v21-fit-'+i,c=championshipConditions(seed),course=rules.championshipIntelligence(seed,1,rules.PREMIUM_VERSION).id;
 if(course==='short'&&c.surface.name==='Firm greens'&&!c.rounds.some(w=>w.name==='Wet')&&cohorts.fast.length<count)cohorts.fast.push(seed);
 if(course==='long'&&c.surface.name==='Soft fairways'&&cohorts.long.length<count)cohorts.long.push(seed);
}
for(const [cohort,seeds] of Object.entries(cohorts))for(const version of [rules.SPECIALIST_VERSION,rules.PREMIUM_VERSION]){
 const result={distance:[],pace:[]};
 for(const seed of seeds){
  let s=rules.newCampaign(seed,'balanced',version);
  while(s.day<24)s=rules.endDay(s);
  Object.assign(s,{money:500,energy:100,fatigue:0,trainingLoad:0,stats:{stretch:69,strength:70,swing:71,skill:72},form:75,confidence:75});
  for(const [focus,id] of [['distance','range'],['pace','short']]){
   let a=structuredClone(s),b=structuredClone(s),sessions=0;
   while(a.phase==='playing'){
    if(sessions<4&&!rules.activityAvailability(a,id)&&!rules.activityAvailability(b,id,focus)){
     a=rules.performActivity(a,id);b=rules.performActivity(b,id,focus);sessions++;
    }
    a=rules.endDay(a);b=rules.endDay(b);
   }
   result[focus].push({delta:b.tournament.score-a.tournament.score,sessions});
  }
 }
 console.log(JSON.stringify({cohort,version,result}));
}
