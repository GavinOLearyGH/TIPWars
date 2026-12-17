import test from 'node:test';
import assert from 'node:assert/strict';
import * as rules from '../src/rules.js';
import {SPECIALTIES,focusPremium,specialtyLevels,specialistLayout} from '../src/specialists.js';
test('V0.21 prices focused practice, shares booking, and keeps standard unchanged',()=>{
 for(const f of SPECIALTIES){
  const s=rules.newCampaign('premium-'+f.id,'balanced',rules.PREMIUM_VERSION);Object.assign(s,{money:1000,time:8,energy:100});
  const a=rules.getActivity(s,f.parent),normal=rules.performActivity(s,f.parent),focused=rules.performActivity(s,f.parent,f.id);
  const p=focusPremium(s);
  assert.deepEqual(p,{cost:8,time:1});
  assert.equal(focused.money,normal.money-p.cost);assert.equal(focused.time,normal.time-p.time);
  assert.equal(focused.actions.at(-1).cost,a.cost+p.cost);assert.equal(focused.actions.at(-1).time,a.time+p.time);
  assert.equal(focused.energy,normal.energy);assert.equal(focused.trainingLoad,normal.trainingLoad);
  assert.equal(rules.getActivity(focused,f.parent).remaining,rules.getActivity(normal,f.parent).remaining);
  assert.ok(rules.validateSave(JSON.parse(JSON.stringify(focused))));
  assert.ok(specialtyLevels(focused)[f.id]>0);
  for(const [k,v] of Object.entries(rules.projectedGains(s,f.parent,f.id)))assert.equal(Math.round((focused.stats[k]-s.stats[k])*10)/10,v);
  for(const [key,value,reason] of [['money',a.cost,'Not enough cash'],['time',a.time,'Not enough time']]){
   const limited={...s,[key]:value};assert.equal(rules.activityAvailability(limited,f.parent),null);
   assert.equal(rules.activityAvailability(limited,f.parent,f.id),reason);
   assert.throws(()=>rules.performActivity(limited,f.parent,f.id),{message:reason});
   assert.ok(rules.performActivity(limited,f.parent));
  }
 }
});
test('dry short-game holes receive no distance bonus; relevant skills transfer',()=>{
 const holes=[{par:4,type:'green',weather:'Dry and fast',surface:'Firm greens'},{par:5,type:'long',weather:'Wet',surface:'Soft fairways'}];
 const state=rules.newCampaign('focus-layout','balanced',rules.PREMIUM_VERSION);
 const add=(id,focus)=>({...state,actions:[{id,focus,focusGain:8,day:1}]});
 const distance=specialistLayout(add('range','distance'),holes),pace=specialistLayout(add('short','pace'),holes);
 assert.equal(distance[0].approach,0);assert.equal(distance[0].reach,0);assert.ok(distance[1].approach<0);
 assert.ok(pace[0].putting<0);assert.equal(pace[1].putting,0);
});
test('new standard campaigns remain identical to V0.20; old specialist prices preserved',()=>{
 for(let i=0;i<8;i++){
  let a=rules.newCampaign('standard-'+i,'balanced',rules.PREMIUM_VERSION),b=rules.newCampaign(a.seed,a.profile,rules.SPECIALIST_VERSION);
  while(a.phase==='playing'){
   for(const id of ['range','short','nine','rest','mobility','job'])if(!rules.activityAvailability(a,id)){a=rules.performActivity(a,id);b=rules.performActivity(b,id)}
   a=rules.endDay(a);b=rules.endDay(b);
  }
  assert.deepEqual({...a,version:b.version},b);
 }
 const s=rules.newCampaign('old-focus','balanced',rules.SPECIALIST_VERSION);
 assert.deepEqual(focusPremium(s),{cost:0,time:0});
});
