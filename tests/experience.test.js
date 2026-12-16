import test from 'node:test';
import assert from 'node:assert/strict';
import {stateChanges,campaignProgress,scoreBreakdown,revealStage} from '../src/experience.js';
import {newCampaign,performActivity,endDay,performanceRating,simulateTournament} from '../src/engine.js';
test('activity feedback reports actual deltas, not estimates',()=>{
 const a=newCampaign('feedback'),b=performActivity(a,'mobility'),changes=stateChanges(a,b);
 assert.equal(changes.find(c=>c.key==='stretch').delta,Math.round((b.stats.stretch-a.stats.stretch)*10)/10);
 assert.equal(changes.find(c=>c.key==='time').delta,-2);
 assert.equal(changes.find(c=>c.key==='energy').delta,-12);
 assert.equal(changes.some(c=>c.key==='money'),false);
});
test('progress includes initial profile, completed days, current day and actual growth',()=>{
 const a=newCampaign('progress'),b=endDay(performActivity(a,'mobility')),start={stats:a.stats,rating:performanceRating(a)},p=campaignProgress(b,start,performanceRating(b));
 assert.deepEqual(p.points.map(x=>x.day),[0,1,2]);assert.equal(p.points[1].rating,b.history[0].rating);assert.equal(p.dimensions.find(x=>x.key==='stretch').gain,Math.round((b.stats.stretch-a.stats.stretch)*10)/10);assert.equal(p.phase,'Build foundations');
});
test('scoring explanation reconciles every stroke and separate round totals',()=>{
 for(let i=0;i<60;i++){const t=simulateTournament(newCampaign('breakdown-'+i)),a=scoreBreakdown(t.holes.slice(0,18)),b=scoreBreakdown(t.holes.slice(18)),all=scoreBreakdown(t.holes);
 assert.equal(a.score,t.first);assert.equal(b.score,t.second);assert.equal(all.score,t.score);assert.equal(all.par,t.par);assert.equal(all.par+all.groups.reduce((n,x)=>n+x.delta,0),all.score);assert.equal(all.groups.reduce((n,x)=>n+x.count,0),36);}
});
test('reveal stage survives serialization; old complete saves still show final',()=>{
 const s=newCampaign('stage');assert.equal(revealStage(s),'final');const c={...s,phase:'complete',uiReveal:'round1'};assert.equal(revealStage(JSON.parse(JSON.stringify(c))),'round1');assert.equal(revealStage({...c,uiReveal:'final'}),'final');assert.equal(revealStage({...s,phase:'complete'}),'final');
});
