import test from 'node:test';
import assert from 'node:assert/strict';
import * as r from '../src/rules.js';
import {simulateWeatherChampionship} from '../src/championship.js';
import {focusPremium} from '../src/specialists.js';

test('V0.23 doubles only accuracy and touch experience contributions, with the same cap',()=>{
 const old=r.newCampaign('experience-test','balanced',r.PREMIUM_VERSION);
 Object.assign(old,{stats:{stretch:50,strength:50,swing:50,skill:50},energy:100,fatigue:0,trainingLoad:0,confidence:50,form:50,equipment:0,setbackDays:0});
 for(const count of [0,6,12,20]){
  old.actions=Array.from({length:count},()=>({id:'nine'}));
  const next={...old,version:r.COURSE_XP_VERSION},xp=Math.min(count,12);
  const a=r.golfProfile(old),b=r.golfProfile(next);
  assert.equal(r.courseExperience(next),xp);
  assert.equal(a.accuracy,Math.round((50+xp*.45)*10)/10);
  assert.equal(b.accuracy,Math.round((50+xp*.90)*10)/10);
  assert.equal(a.touch,Math.round((50+xp*.35)*10)/10);
  assert.equal(b.touch,Math.round((50+xp*.70)*10)/10);
  for(const k of ['drive','stability','strain'])assert.equal(a[k],b[k]);
  assert.equal(r.performanceRating(old),r.performanceRating(next));
 }
 assert.deepEqual(focusPremium(old),focusPremium({...old,version:r.COURSE_XP_VERSION}));
});

test('matched campaigns preserve every non-championship outcome and both rules replay exactly',()=>{
 for(let i=0;i<24;i++){
  const seed='xp-v23-'+i,profile=r.STARTING_PROFILES[i%r.STARTING_PROFILES.length].id;
  let old=r.newCampaign(seed,profile,r.PREMIUM_VERSION),next=r.newCampaign(seed,profile,r.COURSE_XP_VERSION);
  const compare=()=>{
   const {version:ov,tournament:ot,...a}=old,{version:nv,tournament:nt,...b}=next;
   assert.deepEqual(a,b);
   assert.ok(r.validateSave(JSON.parse(JSON.stringify(old))));
   assert.ok(r.validateSave(JSON.parse(JSON.stringify(next))));
  };
  while(old.phase==='playing'){
   compare();
   assert.deepEqual(r.championshipIntelligence(seed,old.day,old.version),r.championshipIntelligence(seed,next.day,next.version));
   if(r.currentDecision(old)?.id==='competition'&&!r.decisionAvailability(old,'enter')){
    old=r.resolveDecision(old,'enter');next=r.resolveDecision(next,'enter');compare();
   }
   for(const [id,focus] of [['nine','lies'],['range','flight'],['short','pace'],['job'],['rest']]){
    assert.equal(r.activityAvailability(old,id,focus),r.activityAvailability(next,id,focus));
    if(!r.activityAvailability(old,id,focus)){
     old=r.performActivity(old,id,focus);next=r.performActivity(next,id,focus);compare();
    }
   }
   old=r.endDay(old);next=r.endDay(next);
  }
  compare();
  for(const s of [old,next])assert.deepEqual(s.tournament,simulateWeatherChampionship(JSON.parse(JSON.stringify(s))));
  assert.equal(r.rulesLabel(old),'V0.21');assert.equal(r.rulesLabel(next),'V0.23');
 }
});

test('no course experience produces identical championship results across versions',()=>{
 for(let i=0;i<12;i++){
  let old=r.newCampaign('no-xp-'+i,'balanced',r.PREMIUM_VERSION),next=r.newCampaign(old.seed,old.profile,r.COURSE_XP_VERSION);
  while(old.phase==='playing'){old=r.endDay(old);next=r.endDay(next);}
  assert.equal(r.courseExperience(next),0);
  assert.deepEqual(old.tournament,next.tournament);
 }
});
