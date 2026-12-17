import test from 'node:test';
import assert from 'node:assert/strict';
import * as rules from '../src/rules.js';
import {externalSchedule,applyExternalMarket,externalSummary} from '../src/external.js';
import {scheduledNews} from '../src/opportunities.js';
import {championshipConditions,conditionedLayout} from '../src/conditions.js';
import {simulateWeatherChampionship,simulateDistinctChampionship} from '../src/championship.js';
import {dailyMarket,ACTIVITY_CATALOG} from '../src/engine.js';
test('five external events are seeded, varied, spaced and never replace announced offers or competitions',()=>{
 for(let i=0;i<500;i++){
  const seed='market-'+i,events=externalSchedule(seed);
  assert.deepEqual(events,externalSchedule(seed));
  assert.equal(events.length,5);assert.equal(new Set(events.map(e=>e.day)).size,5);
  assert.equal(events.filter(e=>e.kind==='closure').length,2);
  assert.equal(events.filter(e=>e.kind==='offer').length,2);
  assert.equal(events.filter(e=>e.kind==='work').length,1);
  for(const e of events){assert.ok(!scheduledNews(seed).some(n=>n.day===e.day));assert.ok(e.title&&e.text);}
 }
});
test('market changes are enforced, preserve reservations and are recorded without modifying legacy days',()=>{
 for(let i=0;i<20;i++){
  let s=rules.newCampaign('market-'+i,'balanced',rules.WEATHER_VERSION),old=rules.newCampaign(s.seed,s.profile,rules.LAYOUT_VERSION);
  while(s.phase==='playing'){
   const e=s.market.external;
   assert.ok(rules.validateSave(s));assert.ok(!old.market.external);
   assert.equal(s.market.rates.mobility,8);assert.equal(s.market.rates.rest,12);
   if(e?.kind==='closure'){
    assert.ok(e.affected.length);
    for(const id of e.affected){assert.equal(rules.activityAvailability(s,id),'Closed today');assert.throws(()=>rules.performActivity(s,id));}
    const special=ACTIVITY_CATALOG.find(a=>a.location===e.location&&a.special);
    if(special){
     const modified={...s,market:{...s.market,external:undefined,rates:{...s.market.rates,[special.id]:42},stock:{...s.market.stock,[special.id]:1}},invitations:[{id:special.id,day:s.day}]};
     const restored=applyExternalMarket(modified);
     assert.equal(restored.market.rates[special.id],42);assert.equal(restored.market.stock[special.id],1);
    }
   }else if(e){
    const m=dailyMarket(s.seed,s.day);
    assert.equal(s.market.rates[e.id],e.cost);assert.equal(s.market.stock[e.id],m.stock[e.id]+1);
    assert.ok(e.cost<=m.rates[e.id]);assert.ok(rules.marketOffers(s).some(a=>a.id===e.id));
    if(!rules.activityAvailability(s,e.id)){s=rules.performActivity(s,e.id);assert.equal(s.market.external.cost,e.cost);}
   }else for(const [id,price] of Object.entries(old.market.rates))assert.equal(s.market.rates[id],price);
   s=rules.endDay(s);old=rules.endDay(old);
  }
  assert.equal(externalSummary(s).length,5);assert.ok(rules.validateSave(s));assert.equal(old.tournament.roundConditions,undefined);
 }
});
test('forecast reveals only on report days, actual weather determines each round, and replay is deterministic',()=>{
 let changed=0,different=0,scoreChanged=0;
 for(let i=0;i<500;i++){
  const s={...rules.newCampaign('weather-'+i,'balanced',rules.WEATHER_VERSION),day:30,stats:{stretch:70,strength:72,swing:77,skill:75},energy:100,fatigue:0,trainingLoad:0};
  const c=championshipConditions(s.seed),intel=day=>rules.championshipIntelligence(s.seed,day,s.version);
  assert.equal(intel(1).reports.length,0);assert.equal(intel(7).reports.length,0);assert.equal(intel(8).reports.length,1);assert.equal(intel(15).reports.length,1);
  assert.equal(intel(16).reports.length,2);assert.equal(intel(23).reports.length,2);assert.equal(intel(24).reports.length,3);
  assert.ok(!intel(23).reports.at(-1).text.includes('Round 2:'));assert.ok(intel(24).reports.at(-1).text.includes('Round 2:'));
  changed+=Number(c.outlook!==c.rounds[0]);different+=Number(c.rounds[0]!==c.rounds[1]);
  const t=simulateWeatherChampionship(s);assert.deepEqual(t,simulateWeatherChampionship(s));assert.equal(t.par,144);assert.equal(t.first+t.second,t.score);
  assert.deepEqual(t.roundConditions,c.rounds.map(w=>w.name));assert.equal(t.rating,rules.performanceRating(s));
  const layout=conditionedLayout(s.seed,intel(30).layout);
  for(let j=0;j<36;j++){assert.equal(t.holes[j].par,intel(30).layout[j%18].par);assert.equal(t.holes[j].par,layout[j].par);}
  scoreChanged+=Number(t.score!==simulateDistinctChampionship(s).score);
 }
 assert.ok(changed>150&&changed<400);assert.ok(different>200);assert.ok(scoreChanged>200);
});
