import test from 'node:test';
import assert from 'node:assert/strict';
import * as rules from '../src/rules.js';
import {definitionFor,createWeeklyRun,applyWeeklyCommand,verifyReceipt,weeklyReceipt,readWeek,saveRun} from '../src/weekly.js';
import {pendingReportDay,courseObservation} from '../src/experience.js';
test('new fixed prices preserve all other effects and legacy rules',()=>{
 for(const id of ['mobility','rest']){
  let a=rules.newCampaign('price-test','balanced',rules.PRICING_VERSION),b=rules.newCampaign('price-test','balanced','0.14.0');
  const price=id==='mobility'?8:12;
  assert.equal(rules.getActivity(a,id).cost,price);assert.equal(rules.getActivity(a,id).normalCost,price);assert.equal(rules.getActivity(b,id).cost,0);
  const before=a.money;a=rules.performActivity(a,id);b=rules.performActivity(b,id);
  assert.equal(a.money,before-price);
  for(const key of ['stats','energy','fatigue','trainingLoad','confidence','form','time'])assert.deepEqual(a[key],b[key]);
  assert.equal(rules.activityAvailability({...a,money:price-1},id),'Not enough cash');
  assert.throws(()=>rules.performActivity({...a,money:price-1},id),/Not enough cash/);
  assert.ok(rules.validateSave(a));assert.ok(rules.validateSave(b));
  const zero={...a,money:0,time:8,energy:50,fatigue:30,trainingLoad:40};
  assert.equal(rules.activityAvailability(zero,'job'),null);
  assert.ok(rules.performActivity(zero,'job').money>0);
  const next=rules.endDay(zero);assert.ok(next.energy>zero.energy);assert.ok(next.fatigue<zero.fatigue);assert.ok(next.trainingLoad<zero.trainingLoad);
 }
});
test('all 30 daily markets keep the fixed prices and identical other seeded offers; final scoring unchanged for identical golfer',()=>{
 let a=rules.newCampaign('comparison','balanced',rules.PRICING_VERSION),b=rules.newCampaign('comparison','balanced','0.14.0');
 while(a.phase==='playing'){
  assert.deepEqual({...a.market,rates:{...a.market.rates,mobility:0,rest:0}},b.market);
  assert.equal(a.market.rates.mobility,8);assert.equal(a.market.rates.rest,12);
  assert.ok(rules.validateSave(a));a=rules.endDay(a);b=rules.endDay(b);
 }
 assert.ok(rules.validateSave(a));assert.deepEqual(a.tournament,b.tournament);
});
test('weekly test starts on V0.17 immediately and replays verify',()=>{
 assert.equal(definitionFor('2026-12-14').version,rules.PRICING_VERSION);
 assert.equal(definitionFor('2026-12-21').version,rules.PRICING_VERSION);
 const now='2026-12-20T23:00:00Z';let a=createWeeklyRun('2026-12-21','official','new',now);
 assert.equal(rules.getActivity(a.game,'mobility').cost,8);
 a=applyWeeklyCommand(a,{type:'activity',id:'mobility'},now);
 const data=new Map(),db={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 saveRun(db,a,{start:true});assert.equal(readWeek(db,a.week).official.game.version,rules.PRICING_VERSION);
 while(a.game.phase==='playing')a=applyWeeklyCommand(a,{type:'end'},now);
 assert.deepEqual(verifyReceipt(weeklyReceipt(a)),a.game.tournament);
});
test('briefings are milestone-only with no repeat after acknowledgement',()=>{
 for(let d=1;d<=30;d++){assert.equal(pendingReportDay(d),[1,8,16,24].includes(d)?d:null);assert.equal(pendingReportDay(d,[d]),null)}
 for(let i=0;i<100;i++)assert.doesNotMatch(courseObservation(rules.championshipIntelligence('report'+i,1)),/reward|prioritize|train/i);
});
