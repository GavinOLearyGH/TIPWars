import test from 'node:test';
import assert from 'node:assert/strict';
import * as rules from '../src/rules.js';
import * as engine from '../src/engine.js';
import {championshipIntelligence,adjustedProfile,simulateChampionship,VERSION} from '../src/championship.js';
import {definitionFor,createWeeklyRun,applyWeeklyCommand,verifyReceipt,weeklyReceipt,officialEligible} from '../src/weekly.js';
test('five seeded courses and fixed staged reports; no future information in day-one view',()=>{
 const ids=new Set();
 for(let n=0;n<200;n++){
  const seed='course-'+n,early=championshipIntelligence(seed,1),final=championshipIntelligence(seed,30);
  ids.add(early.id);assert.equal(early.name,final.name);assert.deepEqual(early.reports,[]);assert.equal(early.next,8);
  for(const [day,count,next] of [[7,0,8],[8,1,16],[16,2,24],[24,3,null],[30,3,null]]){
   const i=championshipIntelligence(seed,day);
   assert.equal(i.reports.length,count);assert.equal(i.next,next);assert.deepEqual(i.reports,final.reports.slice(0,count));
   for(const d of i.demands)assert.ok(d.weight>=0&&d.weight<=1.25);
  }
  assert.deepEqual(final,championshipIntelligence(seed));
 }
 assert.equal(ids.size,5);
});
test('playing pressure differentiates strengths without mutating the golfer or strain',()=>{
 const profile={drive:90,accuracy:60,touch:75,stability:75,strain:10};
 const intel={demands:[{key:'drive',weight:1},{key:'accuracy',weight:1},{key:'touch',weight:1}]};
 const p=adjustedProfile(profile,intel,4);
 assert.ok(p.drive>90);assert.ok(p.accuracy<60);assert.equal(p.touch,75);assert.equal(p.strain,10);
 assert.equal(adjustedProfile(profile,intel,3).drive,90);assert.equal(profile.drive,90);
});
test('V0.14 preserves every pre-championship state, market and competition decision under identical choices',()=>{
 for(const seed of ['mxqz9cct-81050','scenario-3','scenario-11','scenario-23']){
  let a=rules.newCampaign(seed,'balanced',VERSION),b=rules.newCampaign(seed,'balanced','0.10.0');
  for(let day=1;day<=30;day++){
   assert.deepEqual({...a,version:b.version},b);
   const d=rules.currentDecision(a);
   for(const option of ['enter','help'])if(d?.options.some(o=>o.id===option)&&!rules.decisionAvailability(a,option)){a=rules.resolveDecision(a,option);b=rules.resolveDecision(b,option);break}
   for(const id of ['mobility','gym','short','nine','rest'])if(!rules.activityAvailability(a,id)){a=rules.performActivity(a,id);b=rules.performActivity(b,id)}
   assert.deepEqual({...a,version:b.version},b);
   a=rules.endDay(a);b=rules.endDay(b);
  }
  assert.deepEqual({...a,version:b.version,tournament:b.tournament},b);
  assert.deepEqual(a.tournament,simulateChampionship(a));assert.deepEqual(b.tournament,engine.simulateTournament(b));
  assert.equal(a.tournament.rating,b.tournament.rating);assert.equal(a.tournament.par,144);
  assert.equal(a.tournament.first+a.tournament.second,a.tournament.score);assert.ok(rules.validateSave(a));
 }
});
test('the same final golfer faces different course demands with measurable but bounded scoring effects',()=>{
 let changed=0,sum=0;
 for(let n=0;n<300;n++){
  const s={...rules.newCampaign('balance-'+n,'balanced',rules.CONSOLIDATION_VERSION),day:30,stats:{stretch:70,strength:68,swing:77,skill:75},energy:90,fatigue:0,trainingLoad:15,confidence:75,form:70};
  const a=simulateChampionship(s),b=engine.simulateTournament(s);changed+=Number(a.score!==b.score);sum+=a.score-b.score;
  assert.equal(a.holes.length,36);assert.equal(a.rating,b.rating);assert.equal(a.holes[35].strain,b.holes[35].strain);
  assert.ok(Math.abs(a.score-b.score)<=15);
 }
 assert.ok(changed>120);assert.ok(Math.abs(sum/300)<4);
});
test('weekly cutoff version is explicit and old rules cannot enter the new board',()=>{
 assert.equal(definitionFor('2026-12-07').version,'0.10.0');
 assert.equal(definitionFor('2026-12-14').version,rules.PRICING_VERSION);
 const now='2026-12-16T12:00:00Z';let r=createWeeklyRun('2026-12-14','official','test',now);
 for(let i=0;i<30;i++)r=applyWeeklyCommand(r,{type:'end'},now);
 assert.deepEqual(verifyReceipt(weeklyReceipt(r)),r.game.tournament);
 assert.ok(officialEligible(r));assert.equal(officialEligible({...r,game:{...r.game,version:'0.10.0'}}),false);
});
