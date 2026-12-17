import test from 'node:test';
import assert from 'node:assert/strict';
import * as rules from '../src/rules.js';
import * as base from '../src/engine.js';
import * as v09 from '../src/opportunities.js';
import {circumstance} from '../src/campaign.js';

const newV10=(seed,profile='balanced')=>rules.newCampaign(seed,profile,'0.10.0');
const seedFor=(id)=>Array.from({length:200},(_,i)=>'scenario-'+i).find(seed=>circumstance(seed).id===id);
test('V0.10 circumstances cover four paths, reproduce from the seed, preserve base market and profile',()=>{
 const seen=new Set();
 for(let i=0;i<100;i++){
  const seed='scenario-'+i,s=newV10(seed,'talent'),prior=v09.newCampaign(seed,'talent'),c=rules.campaignContext(s);
  seen.add(c.id);assert.deepEqual(s,newV10(seed,'talent'));assert.deepEqual(s.market,prior.market);assert.deepEqual(s.stats,prior.stats);
  assert.equal(s.money,Math.max(0,prior.money+c.cash));assert.equal(s.energy,Math.min(100,prior.energy+c.energy));assert.equal(s.trainingLoad,c.load);
  assert.ok(rules.validateSave(JSON.parse(JSON.stringify(s))));
 }
 assert.equal(seen.size,4);
});
test('commitments reduce available hours only on stated days and do not alter the market',()=>{
 let s=newV10(seedFor('busy')),other=v09.newCampaign(s.seed);
 for(let day=1;day<=30;day++){
  assert.equal(s.time,[5,12,19,26].includes(day)?6:8);
  assert.deepEqual(s.market,other.market);
  s=rules.endDay(s);other=v09.endDay(other);
 }
 assert.equal(s.phase,'complete');assert.deepEqual(s.tournament,base.simulateTournament(s));assert.ok(rules.validateSave(s));
});
test('sponsor help earns one optional paid follow-up, expires and uses base activity accounting',()=>{
 const start=newV10(seedFor('standard')),offer=rules.sponsorPreview(start);
 assert.ok(offer);
 const pass=rules.resolveDecision(start,'practice');assert.equal(pass.referral,null);
 let s=rules.resolveDecision(start,'help');assert.deepEqual(s.referral,offer);
 assert.ok(rules.opportunityNews(s).some(n=>n.key===offer.key));
 while(s.day<offer.day)s=rules.endDay(s);
 assert.equal(s.market.stock.demo,1);assert.equal(rules.getActivity(s,'demo').cost,-125);
 const after=rules.performActivity(s,'demo');
 assert.deepEqual(after,base.performActivity(s,'demo'));assert.equal(after.money,s.money+125);assert.equal(after.time,s.time-4);
 assert.equal(rules.activityAvailability(after,'demo'),'Fully booked');
 assert.equal(rules.opportunitySummary(after).referral.used,true);
 assert.equal(rules.opportunitySummary(s).referral.used,false);
 assert.equal(rules.opportunityNews(rules.endDay(after)).some(n=>n.key===offer.key),false);
 assert.ok(rules.validateSave(JSON.parse(JSON.stringify(after))));
});
test('V0.10 standard path without referrals exactly matches V0.9 after dropping version metadata',()=>{
 let s=newV10(seedFor('standard')),old=v09.newCampaign(s.seed);
 for(let i=0;i<30;i++){
  const {referral,...rest}=s;assert.equal(referral,null);assert.deepEqual({...rest,version:v09.VERSION},old);
  for(const id of ['mobility','rest'])if(!rules.activityAvailability(s,id)){s=rules.performActivity(s,id);old=v09.performActivity(old,id)}
  s=rules.endDay(s);old=v09.endDay(old);
 }
 assert.deepEqual(s.tournament,old.tournament);
});
test('strategy hours reconcile all time spent on activities and decisions; old versions retain their rules',()=>{
 let s=newV10(seedFor('standard'));
 s=rules.resolveDecision(s,'help');s=rules.performActivity(s,'mobility');s=rules.performActivity(s,'rest');
 const entries=rules.strategySummary(s),total=entries.reduce((n,[,h])=>n+h,0);
 assert.equal(total,s.actions.reduce((n,a)=>n+a.time,0)+s.decisions.reduce((n,d)=>n+d.time,0));
 const old=rules.newCampaign('old','balanced','0.9.0');assert.equal(rules.rulesLabel(old),'V0.9');assert.equal(rules.campaignContext(old),null);assert.deepEqual(rules.endDay(old),v09.endDay(old));
});
test('championship and decisions remain deterministic across a full replay with identical choices',()=>{
 const play=seed=>{
 let s=newV10(seed,'balanced');
 for(let day=1;day<=30;day++){
  const d=rules.currentDecision(s);
  if(d?.id==='sponsor'&&!rules.decisionAvailability(s,'help'))s=rules.resolveDecision(s,'help');
  for(const id of ['demo','nine','short','gym','job','rest','mobility'])if(!rules.activityAvailability(s,id))s=rules.performActivity(s,id);
  s=rules.endDay(s);
 }
 return s;
 };
 for(const kind of ['standard','busy','budget','comeback']){
  const seed=seedFor(kind),s=play(seed);
  assert.deepEqual(s,play(seed));assert.equal(s.history.length,30);assert.ok(s.money>=0);assert.deepEqual(s.tournament,base.simulateTournament(s));assert.ok(rules.validateSave(s));
 }
});
