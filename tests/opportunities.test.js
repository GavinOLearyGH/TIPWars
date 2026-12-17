import test from 'node:test';
import assert from 'node:assert/strict';
import * as base from '../src/engine.js';
import * as rules from '../src/rules.js';
import {scheduledNews,opportunityNews,opportunitySummary} from '../src/opportunities.js';
const plain=({invitations, ...s})=>({...s,version:base.VERSION});
test('V0.9 forecasts only actual base offers and competitions, deterministically',()=>{
 for(let i=0;i<100;i++){
  const seed='news-'+i,news=scheduledNews(seed);
  assert.deepEqual(news,scheduledNews(seed));
  assert.equal(news.filter(n=>n.kind==='competition').length,2);
  assert.ok(news.length>=4&&news.length<=5);
  for(const n of news){
   assert.ok(n.notice>=1&&n.day<=30&&n.notice<n.day);
   if(n.kind==='competition'){
    const o=base.decisionForDay(seed,n.day).options.find(o=>o.id==='enter');
    assert.deepEqual([n.cost,n.time,n.energy],[o.cost,o.time,o.energy]);
   }else{
    const m=base.dailyMarket(seed,n.day);
    assert.equal(m.rates[n.id],n.cost);
    assert.notEqual(m.stock[n.id],0);
   }
  }
  const s=rules.newCampaign(seed,'balanced','0.9.0');
  for(let day=1;day<=30;day++){
   const view=opportunityNews({...s,day});
   assert.ok(view.every(n=>n.notice<=day&&n.day>=day));
  }
 }
});
test('same choices without earned invitations preserve V0.8 market, resources and entire tournament',()=>{
 for(let i=0;i<12;i++){
  let old=base.newCampaign('unchanged-'+i),next=rules.newCampaign(old.seed,'balanced','0.9.0');
  assert.equal(next.version,'0.9.0');
  for(let day=1;day<=30;day++){
   assert.deepEqual(plain(next),old);
   if(!base.activityAvailability(old,'mobility')){old=base.performActivity(old,'mobility');next=rules.performActivity(next,'mobility')}
   if(!base.activityAvailability(old,'rest')){old=base.performActivity(old,'rest');next=rules.performActivity(next,'rest')}
   const d=base.currentDecision(old);
   if(d&&!base.decisionAvailability(old,'decline')){old=base.resolveDecision(old,'decline');next=rules.resolveDecision(next,'decline')}
   old=base.endDay(old);next=rules.endDay(next);
  }
  assert.deepEqual(plain(next),old);
  assert.ok(rules.validateSave(JSON.parse(JSON.stringify(next))));
 }
});
test('earned invitation requires distinct visits, is persisted, limited, and uses original accounting',()=>{
 let s=rules.newCampaign('earned-followup','balanced','0.9.0');
 s={...s,money:1000,energy:100};
 s=rules.performActivity(s,'range');assert.equal(s.invitations.length,0);
 if(!rules.activityAvailability(s,'range'))s=rules.performActivity(s,'range');
 assert.equal(s.invitations.length,0);
 s=rules.endDay(s);s=rules.performActivity(s,'range');
 assert.equal(s.invitations.length,1);
 const n=s.invitations[0];assert.equal(n.id,'launchmonitor');assert.ok(n.day>=s.day+2);
 assert.ok(opportunityNews(s).some(a=>a.key===n.key));
 const serialized=JSON.parse(JSON.stringify(s));assert.ok(rules.validateSave(serialized));assert.deepEqual(opportunityNews(s),opportunityNews(serialized));
 while(s.day<n.day)s=rules.endDay(s);
 const baseline=base.dailyMarket(s.seed,s.day);
 assert.ok(!Object.hasOwn(baseline.rates,n.id));
 assert.deepEqual({...s.market.rates,[n.id]:undefined},{...baseline.rates,[n.id]:undefined});
 assert.deepEqual(s.market.event,baseline.event);
 assert.equal(s.market.stock[n.id],1);
 assert.equal(rules.getActivity(s,n.id).cost,n.cost);
 const gains=rules.projectedGains(s,n.id);
 const after=rules.performActivity(s,n.id),expected=base.performActivity(s,n.id);
 assert.deepEqual(after,expected);
 assert.equal(after.money,s.money-n.cost);
 assert.equal(after.time,s.time-n.time);
 assert.equal(Math.round((after.stats.swing-s.stats.swing)*10)/10,gains.swing);
 assert.equal(rules.activityAvailability(after,n.id),'Fully booked');
 assert.equal(opportunitySummary(after).used,1);
 const tomorrow=rules.endDay(after);assert.ok(!opportunityNews(tomorrow).some(a=>a.key===n.key));
 assert.deepEqual(tomorrow.market,base.dailyMarket(tomorrow.seed,tomorrow.day));
});
test('existing V0.8 saves retain their rules and never see V0.9 news',()=>{
 let s=base.newCampaign('v08-save');
 assert.ok(rules.validateSave(s));assert.equal(rules.rulesLabel(s),'V0.8');
 assert.deepEqual(opportunityNews(s),[]);
 assert.deepEqual(rules.performActivity(s,'mobility'),base.performActivity(s,'mobility'));
 assert.deepEqual(rules.endDay(s),base.endDay(s));
});
