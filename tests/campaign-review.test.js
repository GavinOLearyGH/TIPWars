import test from 'node:test';
import assert from 'node:assert/strict';
import * as rules from '../src/rules.js';
import {specialistReview,reviewRecord,specialistTip} from '../src/campaign-review.js';
import {simulateWeatherChampionship} from '../src/championship.js';

function campaign(seed,version=rules.VERSION,train=true){
 let g=rules.newCampaign(seed,'balanced',version);
 while(g.phase==='playing'){
  if(train)for(const [id,focus] of [['range','distance'],['short','pace'],['nine','lies'],['job'],['rest']]){
   if(!rules.activityAvailability(g,id,focus))g=rules.performActivity(g,id,focus);
  }
  g=rules.endDay(g);
 }
 return g;
}
test('Links playtest seed reports actual eligible holes, not forecast or trained levels',()=>{
 const g=campaign('mxrlxudz-50668',rules.VERSION,false),r=specialistReview(g);
 assert.deepEqual(r.rows.map(x=>[x.id,x.first,x.second]),[['distance',14,14],['flight',0,0],['scramble',2,2],['pace',1,1],['lies',13,13]]);
 assert.equal(r.count,0);assert.equal(r.comparison,null);assert.equal(specialistTip(g,r),null);
});
test('matched specialist diagnostic is deterministic, non-mutating, and preserves the recorded result',()=>{
 for(let i=0;i<24;i++){
  const g=campaign('review-'+i,i%2?rules.PREMIUM_VERSION:rules.VERSION),snapshot=JSON.stringify(g),r=specialistReview(g);
  assert.ok(r.count>0);assert.equal(r.cost,r.count*8);assert.equal(r.hours,r.count);
  assert.equal(r.comparison.actual,g.tournament.score);
  assert.deepEqual(r,specialistReview(JSON.parse(snapshot)));
  const off=structuredClone(g);for(const a of off.actions){delete a.focus;delete a.focusGain;}
  assert.equal(r.comparison.without,simulateWeatherChampionship(off).score);
  assert.equal(r.comparison.delta,r.comparison.without-g.tournament.score);
  assert.equal(r.rows.reduce((n,x)=>n+x.sessions,0),r.count);
  assert.ok(r.rows.every(x=>x.first>=0&&x.first<=18&&x.second>=0&&x.second<=18));
  const rec=reviewRecord(g);assert.equal(rec.specialistSessions,r.count);assert.equal(rec.specialistCash,r.cost);
  assert.equal(rec.bookedHours,[...g.actions,...g.decisions].reduce((n,a)=>n+a.time,0));
  assert.equal(rec.bookedSpend,[...g.actions,...g.decisions].reduce((n,a)=>n+Math.max(a.cost,0),0));
  assert.equal(JSON.stringify(g),snapshot);assert.match(specialistTip(g,r),/different allocation/);
  g.tournament.holes[0].score++;assert.equal(specialistReview(g).comparison,null);
 }
});
test('in-progress and legacy or weekly rules do not show new fit or hypothetical score',()=>{
 assert.equal(specialistReview(rules.newCampaign('playing')),null);
 for(const v of [rules.PRICING_VERSION,rules.SPECIALIST_VERSION]){
  const g=campaign('legacy-'+v,v,false);assert.equal(specialistReview(g),null);assert.equal(reviewRecord(g).specialistSessions,0);
 }
});
