import test from 'node:test';
import assert from 'node:assert/strict';
import * as rules from '../src/rules.js';
import {CHAMPIONSHIP_LAYOUTS} from '../src/course-layouts.js';
import {championshipIntelligence,simulateDistinctChampionship,simulateChampionship} from '../src/championship.js';
test('five distinct par-72 layouts each have two par-36 nines, four par 3s and four par 5s',()=>{
 const layouts=Object.values(CHAMPIONSHIP_LAYOUTS);
 assert.equal(layouts.length,5);
 assert.equal(new Set(layouts.map(l=>l.map(h=>h.par).join(','))).size,5);
 for(const layout of layouts){
  assert.equal(layout.length,18);
  for(const nine of [layout.slice(0,9),layout.slice(9)])assert.equal(nine.reduce((n,h)=>n+h.par,0),36);
  for(const par of [3,5])assert.equal(layout.filter(h=>h.par===par).length,4);
 }
});
test('V0.18 leaves all daily choices, prices, gains, conditions and club results unchanged',()=>{
 for(const seed of ['mxrjk71k-3830','scenario-1','scenario-2','scenario-3','scenario-4']){
  let a=rules.newCampaign(seed,'balanced',rules.LAYOUT_VERSION),b=rules.newCampaign(seed,'balanced',rules.PRICING_VERSION);
  while(a.phase==='playing'){
   assert.deepEqual({...a,version:b.version},b);
   for(const id of ['enter','help','meet','recover'])if(!rules.decisionAvailability(a,id)){a=rules.resolveDecision(a,id);b=rules.resolveDecision(b,id);break}
   for(const id of ['mobility','gym','short','nine','rest','job'])if(!rules.activityAvailability(a,id)){a=rules.performActivity(a,id);b=rules.performActivity(b,id)}
   assert.deepEqual({...a,version:b.version},b);
   a=rules.endDay(a);b=rules.endDay(b);
  }
  assert.deepEqual({...a,version:b.version,tournament:b.tournament},b);
  assert.deepEqual(a.tournament,simulateDistinctChampionship(a));
  assert.deepEqual(b.tournament,simulateChampionship(b));
  assert.equal(a.tournament.rating,b.tournament.rating);
  assert.ok(rules.validateSave(a));assert.ok(rules.validateSave(b));
 }
});
test('championship layout is seeded, both rounds repeat it, and every score reconciles',()=>{
 const ids=new Set();
 for(let i=0;i<80;i++){
  const s={...rules.newCampaign('layout-'+i,'balanced',rules.LAYOUT_VERSION),day:30,stats:{stretch:70,strength:72,swing:77,skill:75},energy:90,fatigue:0,trainingLoad:15};
  const intel=championshipIntelligence(s.seed,1,s.version),result=simulateDistinctChampionship(s);
  ids.add(intel.id);assert.deepEqual(result,simulateDistinctChampionship(s));assert.equal(result.par,144);
  assert.equal(result.first+result.second,result.score);assert.equal(result.holes.length,36);
  assert.equal(result.summary.fairwayChances,28);
  for(let j=0;j<36;j++){
   const h=result.holes[j],course=intel.layout[j%18];
   assert.equal(h.par,course.par);assert.equal(h.characteristic,course.label);
   assert.equal(h.score,h.approachStrokes+h.recoveryStrokes+h.putts+h.penalties);
  }
  assert.deepEqual(intel.reports,[]);
  assert.equal(championshipIntelligence(s.seed,24,s.version).reports.length,3);
 }
 assert.equal(ids.size,5);
});
test('the intended attribute has the largest marginal scoring benefit on each specialist course',()=>{
 const baseline={stretch:75,strength:75,swing:75,skill:75},sums={};
 const expected={long:'strength',precision:'swing',short:'skill',links:'stretch'};
 for(let i=0;i<800;i++){
  const seed='isolate-'+i,id=championshipIntelligence(seed).id;
  if(!expected[id])continue;
  const state={...rules.newCampaign(seed,'balanced',rules.LAYOUT_VERSION),day:30,stats:baseline,energy:100,fatigue:0,trainingLoad:0,confidence:75,form:70};
  const score=simulateDistinctChampionship(state).score,group=sums[id]??={};
  for(const k of Object.keys(baseline)){
   group[k]=(group[k]||0)+score-simulateDistinctChampionship({...state,stats:{...baseline,[k]:85}}).score;
  }
 }
 for(const [id,k] of Object.entries(expected))
  assert.equal(Object.keys(sums[id]).sort((a,b)=>sums[id][b]-sums[id][a])[0],k,id);
});
