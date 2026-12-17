import test from 'node:test';
import assert from 'node:assert/strict';
import * as v8 from '../src/engine.js';
import * as v5 from '../src/engine-v05.js';
import * as rules from '../src/rules.js';
import {updateHistory} from '../src/history.js';

test('market prices, stock, events and competition schedule are unchanged across rules versions',()=>{
 for(let i=0;i<10;i++)for(let day=1;day<=30;day++){
  const seed='market-balance-'+i;
  assert.deepEqual(v8.dailyMarket(seed,day),v5.dailyMarket(seed,day));
  const a=v8.decisionForDay(seed,day),b=v5.decisionForDay(seed,day);
  assert.equal(a?.id,b?.id);assert.deepEqual(a?.options.map(o=>[o.id,o.cost,o.time,o.energy]),b?.options.map(o=>[o.id,o.cost,o.time,o.energy]));
 }
});
test('recent development has diminishing returns, with recovery after a gap; preview equals actual',()=>{
 const s={...v8.newCampaign('variety'),day:8,energy:100,fatigue:0,trainingLoad:0};
 const recent={...s,actions:[{day:7,id:'mobility'},{day:6,id:'mobility'},{day:5,id:'mobility'}]};
 const expired={...s,actions:[{day:4,id:'mobility'},{day:3,id:'mobility'}]};
 assert.ok(v8.projectedGains(recent,'mobility').stretch<v8.projectedGains(s,'mobility').stretch);
 assert.deepEqual(v8.projectedGains(expired,'mobility'),v8.projectedGains(s,'mobility'));
 assert.ok(v8.projectedGains(s,'gym').stretch>0);
 const n=v8.performActivity(recent,'mobility');
 assert.equal(Math.round((n.stats.stretch-recent.stats.stretch)*10)/10,v8.projectedGains(recent,'mobility').stretch);
});
test('confidence gains taper, high confidence regresses, useful recovery earns confidence, idle recovery does not',()=>{
 assert.ok(v8.confidenceAfter(92,5)-92<v8.confidenceAfter(55,5)-55);
 assert.equal(v8.confidenceAfter(92,-5),87);
 const s={...v8.newCampaign('mental'),energy:100,fatigue:0,confidence:90,form:90,trainingLoad:0};
 assert.equal(v8.performActivity(s,'rest').confidence,90);
 assert.ok(v8.performActivity({...s,energy:50},'rest').confidence>90);
 const next=v8.endDay(s);assert.ok(next.confidence<90);assert.ok(next.form<90);
});
test('lower energy reduces projected development and unused hours improve overnight energy, but not on day 30',()=>{
 const s={...v8.newCampaign('energy'),energy:45,trainingLoad:0,fatigue:0};
 assert.ok(v8.projectedGains(s,'gym').strength<v8.projectedGains({...s,energy:100},'gym').strength);
 const full={...s,time:0},spare={...s,time:4};assert.equal(v8.endDay(spare).energy-v8.endDay(full).energy,8);
 const final=v8.endDay({...spare,day:30});assert.equal(final.energy,45);
});
test('competition confidence and form feedback exactly match committed effects',()=>{
 for(let i=0;i<20;i++){
  const seed='competition-feedback-'+i,day=Array.from({length:30},(_,i)=>i+1).find(d=>v8.decisionForDay(seed,d)?.id==='competition');
  const s={...v8.newCampaign(seed),day,confidence:95,form:98,money:500,energy:90};
  const n=v8.resolveDecision(s,'enter'),r=n.decisions.at(-1).result;
  assert.equal(Math.round((n.confidence-s.confidence)*10)/10,r.confidence);
  assert.equal(Math.round((n.form-s.form)*10)/10,r.form);
 }
});
test('legacy active and completed games remain exactly on original rules, and explicit V0.8 games use original rules',()=>{
 let s=v5.newCampaign('legacy-save');assert.ok(rules.validateSave(s));
 for(let day=1;day<=30;day++){
  const a=rules.performActivity(s,'mobility');assert.deepEqual(a,v5.performActivity(s,'mobility'));
  assert.deepEqual(rules.endDay(a),v5.endDay(a));s=rules.endDay(a);
 }
 assert.ok(rules.validateSave(s));assert.equal(s.version,v5.VERSION);
 assert.equal(rules.newCampaign('new','balanced',v8.VERSION).version,v8.VERSION);
 const h=[{id:'old',seed:'same',profile:'balanced',relative:-5}];
 const newRecord={id:'new',seed:'same',profile:'balanced',version:v8.VERSION,relative:2};
 assert.equal(updateHistory(h,newRecord).prior,null);
});
