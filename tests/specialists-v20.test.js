import test from 'node:test';
import assert from 'node:assert/strict';
import * as rules from '../src/rules.js';
import {SPECIALTIES,specialtyLevels,specialtyGain,SPECIALTY_MAX} from '../src/specialists.js';
import {simulateWeatherChampionship} from '../src/championship.js';
test('ordinary V0.20 campaign exactly matches V0.19 mechanics and results',()=>{
 for(let i=0;i<12;i++){
  let a=rules.newCampaign('classic-'+i,'balanced',rules.SPECIALIST_VERSION),b=rules.newCampaign(a.seed,a.profile,rules.WEATHER_VERSION);
  while(a.phase==='playing'){
   assert.deepEqual({...a,version:b.version},b);
   for(const id of ['help','meet','enter','recover'])if(!rules.decisionAvailability(a,id)){a=rules.resolveDecision(a,id);b=rules.resolveDecision(b,id);break}
   for(const id of ['range','short','nine','mobility','rest','job'])if(!rules.activityAvailability(a,id)){a=rules.performActivity(a,id);b=rules.performActivity(b,id)}
   a=rules.endDay(a);b=rules.endDay(b);
  }
  assert.deepEqual({...a,version:b.version},b);assert.ok(rules.validateSave(a));assert.ok(rules.validateSave(b));
 }
});
test('specialist practice consumes same booking and resources, trades general gains, respects caps and saves',()=>{
 for(const f of SPECIALTIES){
  let s=rules.newCampaign('special-'+f.id,'balanced',rules.SPECIALIST_VERSION);s.money=2000;s.energy=100;s.time=8;
  let n=0;
  while(s.phase==='playing'){
   if(!rules.activityAvailability(s,f.parent)&&specialtyGain(s,f.parent,f.id)>0){
    const normal=rules.performActivity(s,f.parent),preview=rules.projectedGains(s,f.parent,f.id),gain=specialtyGain(s,f.parent,f.id),next=rules.performActivity(s,f.parent,f.id);
    for(const k of ['money','time','energy','fatigue','trainingLoad','confidence','form','market','invitations'])assert.deepEqual(next[k],normal[k]);
    for(const [k,v] of Object.entries(preview))assert.equal(Math.round((next.stats[k]-s.stats[k])*10)/10,v);
    assert.equal(next.actions.at(-1).focus,f.id);assert.equal(next.actions.at(-1).focusGain,gain);
    assert.equal(rules.getActivity(next,f.parent).remaining,rules.getActivity(normal,f.parent).remaining);
    assert.ok(specialtyLevels(next)[f.id]<=SPECIALTY_MAX);assert.ok(rules.validateSave(JSON.parse(JSON.stringify(next))));s=next;n++;
   }
   if(!rules.activityAvailability(s,'job'))s=rules.performActivity(s,'job');
   s=rules.endDay(s);
  }
  assert.ok(n>=3);assert.ok(specialtyLevels(s)[f.id]>0);
  assert.throws(()=>rules.performActivity(rules.newCampaign('old','balanced',rules.WEATHER_VERSION),f.parent,f.id));
 }
});
test('specialties affect relevant scoring stages, with seeded repeatability and rating unchanged',()=>{
 const totals={};
 for(let i=0;i<1200;i++){
  const s={...rules.newCampaign('marginal-'+i,'balanced',rules.SPECIALIST_VERSION),day:30,stats:{stretch:70,strength:70,swing:72,skill:74},energy:100,fatigue:0,trainingLoad:0};
  const course=rules.championshipIntelligence(s.seed,30,s.version).id;
  const group=totals[course]??={n:0};group.n++;
  const base=simulateWeatherChampionship(s);
  for(const f of SPECIALTIES){
   const next={...s,actions:[{id:f.parent,focus:f.id,focusGain:12,day:1}]};
   const t=simulateWeatherChampionship(next);
   // Remove incidental course experience from the matched comparison.
   const matched=simulateWeatherChampionship({...s,actions:[{id:f.parent,day:1}]});
   assert.equal(t.rating,base.rating);assert.deepEqual(t,simulateWeatherChampionship(next));
   group[f.id]=(group[f.id]||0)+matched.score-t.score;
  }
 }
 assert.ok(totals.long.distance>totals.long.lies);
 assert.ok(totals.precision.flight>totals.precision.distance);
 assert.ok(totals.short.pace/totals.short.n>totals.precision.pace/totals.precision.n);
 assert.ok(totals.short.scramble/totals.short.n>totals.long.scramble/totals.long.n);
 for(const group of Object.values(totals))for(const f of SPECIALTIES)assert.ok(group[f.id]>=0);
 assert.ok(totals.links.lies>totals.links.distance);
});
