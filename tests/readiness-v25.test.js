import test from 'node:test';
import assert from 'node:assert/strict';
import * as r from '../src/rules.js';
import {competitionSharpness} from '../src/readiness.js';
import {simulateWeatherChampionship} from '../src/championship.js';
const state=()=>({...r.newCampaign('sharpness','balanced'),day:30,stats:{stretch:65,strength:65,swing:75,skill:75},energy:100,fatigue:0,trainingLoad:0});
test('recent golf work raises sharpness; unrelated work and excess same-day golf do not',()=>{
 const s=state(),a=id=>({id,day:30});
 assert.equal(competitionSharpness(s).value,25);
 assert.equal(competitionSharpness({...s,actions:[a('gym'),a('rest'),a('job')]}).value,25);
 const early={...s,actions:[{id:'range',day:23}]},late={...s,actions:[a('range')]};
 assert.ok(competitionSharpness(late).value>competitionSharpness(early).value);
 const two={...s,actions:[a('range'),a('short')]};
 assert.deepEqual(competitionSharpness(two),competitionSharpness({...two,actions:[...two.actions,a('nine')]}));
 assert.equal(competitionSharpness({...s,decisions:[{id:'competition',day:30,result:{score:36}}]}).value,49);
});
test('identical development and condition, different timing: rating and strain unchanged, sharpness affects accuracy and touch',()=>{
 const s=state(),ids=['range','short','nine','range','short'];
 const early={...s,actions:ids.map((id,i)=>({id,day:10+i}))},late={...s,actions:ids.map((id,i)=>({id,day:25+i}))};
 assert.equal(r.performanceRating(early),r.performanceRating(late));
 const a=r.golfProfile(early),b=r.golfProfile(late);
 assert.ok(b.accuracy>a.accuracy&&b.touch>a.touch);
 assert.equal(a.strain,b.strain);assert.equal(a.drive,b.drive);assert.equal(a.stability,b.stability);
 assert.deepEqual(r.golfProfile({...early,version:r.CONSOLIDATION_VERSION}),r.golfProfile({...late,version:r.CONSOLIDATION_VERSION}));
 assert.equal(competitionSharpness({...s,version:r.PRICING_VERSION}),null);
});
test('V0.25 keeps V0.24 development, economics, events and deterministic replays',()=>{
 for(let i=0;i<8;i++){
  let a=r.newCampaign('period-'+i,'balanced',r.CONSOLIDATION_VERSION),b=r.newCampaign(a.seed,a.profile);
  while(a.phase==='playing'){
   for(const id of ['lesson','range','short','nine','job','rest'])if(!r.activityAvailability(a,id)){a=r.performActivity(a,id);b=r.performActivity(b,id)}
   a=r.endDay(a);b=r.endDay(b);
   const {version:av,tournament:at,...aa}=a,{version:bv,tournament:bt,...bb}=b;
   assert.deepEqual(aa,bb);
  }
  assert.ok(r.validateSave(a));assert.ok(r.validateSave(b));assert.deepEqual(b.tournament,simulateWeatherChampionship(b));
  assert.deepEqual(a.tournament,simulateWeatherChampionship({...b,version:r.CONSOLIDATION_VERSION}));
 }
});
