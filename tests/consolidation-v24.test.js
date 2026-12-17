import test from 'node:test';
import assert from 'node:assert/strict';
import * as r from '../src/rules.js';
import {consolidationGains,consolidationState,consolidationSummary} from '../src/consolidation.js';
import {simulateWeatherChampionship} from '../src/championship.js';
const state=(actions=[],day=8,version=r.CONSOLIDATION_VERSION)=>({...r.newCampaign('sequence', 'balanced',version),day,actions:actions.map(a=>typeof a==='string'?{id:a,day}:a)});
const gains=(s,id,k)=>consolidationGains(s,id,{[k]:4})[k];
test('only prior relevant practice reinforces a fresh lesson, one use per topic',()=>{
 assert.equal(gains(state(),'lesson','swing'),3.4);
 assert.equal(gains(state(['lesson']),'lesson','swing'),2.6);
 assert.equal(gains(state(['lesson']),'range','swing'),5.4);
 assert.equal(gains(state(['lesson']),'short','skill'),4);
 assert.equal(gains(state(['lesson','range']),'range','swing'),4);
 assert.equal(gains(state(['lesson','range']),'lesson','swing'),3.4);
 assert.equal(gains(state(['range','lesson']),'nine','swing'),4);
 assert.equal(gains(state(['lesson','range']),'nine','swing'),5.4);
 assert.equal(gains(state(['lesson','range','nine']),'nine','swing'),4);
 assert.equal(gains(state(['short','nine']),'nine','skill'),4);
 assert.equal(gains(state(['short']),'nine','skill'),5.4);
});
test('windows expire, recovery and unrelated activities do not erase valid work, no stacking',()=>{
 assert.equal(gains(state([{id:'lesson',day:2}],8),'range','swing'),4);
 assert.equal(gains(state([{id:'lesson',day:3}],8),'range','swing'),5.4);
 assert.equal(gains(state([{id:'range',day:3}],8),'nine','swing'),4);
 assert.equal(gains(state([{id:'range',day:4}],8),'nine','swing'),5.4);
 assert.equal(gains(state(['lesson','rest','short','range','range']),'nine','swing'),5.4);
 const s=state(['masterclass','range','nine','clinic','clinic','short','twilight']);
 assert.deepEqual(consolidationSummary(s),{coached:4,followed:2,applied:2,repeated:2,unreinforced:2});
 assert.equal(gains({...state(['lesson']),stats:{swing:98}},'range','swing'),1);
 assert.equal(consolidationSummary(state([],8,r.COURSE_XP_VERSION)),null);
});
test('actual activity preview equals applied gains, with fixed resource and specialist premiums',()=>{
 for(const [id,focus] of [['lesson'],['range'],['short','pace'],['nine','lies'],['clinic'],['rest']]){
  const s=state([{id:'lesson',day:7},{id:'clinic',day:7},{id:'short',day:7}]);
  Object.assign(s,{money:2000,time:8,energy:100});
  s.market.stock[id]=3;
  if(r.activityAvailability(s,id,focus))continue;
  const old={...s,version:r.COURSE_XP_VERSION};
  const a=r.performActivity(s,id,focus),b=r.performActivity(old,id,focus);
  for(const [k,v] of Object.entries(r.projectedGains(s,id,focus)))assert.equal(Math.round((a.stats[k]-s.stats[k])*10)/10,v);
  for(const k of ['money','time','energy','fatigue','trainingLoad','confidence','form','actions','invitations'])assert.deepEqual(a[k],b[k]);
  assert.ok(r.validateSave(JSON.parse(JSON.stringify(a))));
 }
});
test('V0.24 replays deterministically, retains V0.23 course influence, and leaves same final state scoring unchanged',()=>{
 for(let i=0;i<10;i++){
  const run=()=>{let s=r.newCampaign('consolidation-'+i,r.STARTING_PROFILES[i%4].id,r.CONSOLIDATION_VERSION);
   while(s.phase==='playing'){
    for(const id of ['lesson','clinic','range','short','nine','job','rest'])if(!r.activityAvailability(s,id))s=r.performActivity(s,id);
    s=r.endDay(s);
   }return s;
  };
  const s=run();assert.deepEqual(s,run());assert.ok(r.validateSave(s));
  assert.deepEqual(s.tournament,simulateWeatherChampionship({...s,version:r.COURSE_XP_VERSION}));
  assert.deepEqual(s.tournament,simulateWeatherChampionship(s));
 }
});
