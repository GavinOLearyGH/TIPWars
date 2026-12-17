import test from 'node:test';
import assert from 'node:assert/strict';
import {stateChanges,campaignProgress,scoreBreakdown,revealStage,developsDimension,activityBoost,DEVELOPMENT_LINKS} from '../src/experience.js';
import {newCampaign,performActivity,endDay,performanceRating,simulateTournament,ACTIVITY_CATALOG,getActivity,projectedGains} from '../src/engine.js';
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

test('development filters use catalogue gains, including secondary dimensions and work shifts',()=>{
 const a=id=>ACTIVITY_CATALOG.find(a=>a.id===id);
 assert.equal(developsDimension(a('range'),'swing'),true);assert.equal(developsDimension(a('range'),'skill'),false);
 assert.equal(developsDimension(a('nine'),'swing'),true);assert.equal(developsDimension(a('nine'),'skill'),true);
 assert.equal(developsDimension(a('demo'),'swing'),true);assert.equal(developsDimension(a('rest'),'stretch'),false);
 assert.equal(developsDimension(a('range'),'unknown'),false);assert.equal(DEVELOPMENT_LINKS.skill.key,'touch');
});
test('event boosts only match the affected dimension and projected gain includes the same boost',()=>{
 let s=newCampaign('boost-ui');s.market.event={boost:'swing',bonus:.35};
 const nine=getActivity(s,'nine'),gym=getActivity(s,'gym');assert.deepEqual(activityBoost(s.market.event,nine),{dimension:'swing',percent:35});assert.equal(activityBoost(s.market.event,gym),null);
 const boosted=projectedGains(s,'nine'),plain=projectedGains({...s,market:{...s.market,event:{}}},'nine');
 assert.ok(boosted.swing>plain.swing);assert.equal(boosted.skill,plain.skill);
 const a=performActivity(s,'nine');assert.equal(Math.round((a.stats.swing-s.stats.swing)*10)/10,boosted.swing);
});

import {championshipReadiness,championshipAnalysis} from '../src/experience.js';
import {golfProfile} from '../src/engine.js';
test('readiness uses exact current-condition hole profiles without changing the game',()=>{
 const s={...newCampaign('readiness'),day:30,energy:45,fatigue:25,trainingLoad:55,setbackDays:1};
 const before=JSON.stringify(s),r=championshipReadiness(s,golfProfile);
 assert.deepEqual(r.opening,golfProfile(s,1));assert.deepEqual(r.closing,golfProfile(s,36));
 assert.equal(r.issues.length,4);assert.equal(r.level,'High strain');assert.equal(JSON.stringify(s),before);
 const fresh=championshipReadiness({...s,energy:100,fatigue:0,trainingLoad:0,setbackDays:0},golfProfile);
 assert.equal(fresh.level,'Fresh');assert.ok(fresh.closing.strain<r.closing.strain);
});
test('round analysis reconciles stroke categories and strain for 100 seeded championships',()=>{
 for(let i=0;i<100;i++){
  const s=newCampaign('round-analysis-'+i),t=simulateTournament(s),a=championshipAnalysis(t.holes);
  assert.equal(a.first.score,t.first);assert.equal(a.second.score,t.second);
  assert.equal(a.components.reduce((sum,c)=>sum+c.first,0),t.first);
  assert.equal(a.components.reduce((sum,c)=>sum+c.second,0),t.second);
  assert.equal(a.components.reduce((sum,c)=>sum+c.delta,0),a.delta);
  assert.equal(a.second.closingStrain,t.holes[35].strain);
  assert.equal(a.first.scrambles+a.second.scrambles,t.summary.scrambles);
 }
});

import {campaignInsights} from '../src/experience.js';
test('campaign intelligence uses actual observations and recommends a replay experiment without mutation',()=>{
 const g={energy:100,fatigue:0,trainingLoad:0,tournament:{holes:Array.from({length:36},(_,i)=>({strain:i/4,putts:2})),summary:{fairways:24,fairwayChances:28,greens:26,scrambles:3,scrambleChances:10,birdies:7,eagles:0,penalties:2}}};
 const a=[['Foundations',73],['Technical practice',49]],before=JSON.stringify(g);
 const i=campaignInsights(g,a,8.5);
 assert.equal(i.rows[0].title,'Fresh at the start');assert.equal(i.rows[1].title,'Strong ball striking');assert.match(i.rows[2].title,/73h/);assert.equal(i.next.title,'Test more short-game practice');assert.match(i.next.detail,/3 of 10/);
 assert.deepEqual(campaignInsights(g,a,8.5),i);assert.equal(JSON.stringify(g),before);
 const tired={...g,tournament:{...g.tournament,holes:g.tournament.holes.map(h=>({...h,strain:h.strain+11}))},trainingLoad:48};
 assert.match(campaignInsights(tired,a,8.5).next.title,/lighter final week/);
 const perfect={...g,tournament:{...g.tournament,summary:{...g.tournament.summary,greens:36,scrambles:0,scrambleChances:0}}};
 assert.equal(campaignInsights(perfect,null,9).next.title,'Test a different training mix');
 assert.equal(campaignInsights({},null,null),null);
});

import {tipMessage,tipReview} from '../src/experience.js';
import {championshipIntelligence} from '../src/championship.js';
test('TIP uses only revealed intelligence and does not mutate the campaign',()=>{
 const g={...newCampaign('tip-advice'),day:3,fatigue:27,trainingLoad:41};
 const intel=championshipIntelligence(g.seed,g.day),before=JSON.stringify(g);
 assert.equal(tipMessage(g,intel,[],golfProfile(g),0).kind,'condition');
 assert.equal(JSON.stringify(g),before);
 assert.equal(tipMessage({...g,day:8},championshipIntelligence(g.seed,8)).kind,'report');
 const day30=tipMessage({...g,day:30},championshipIntelligence(g.seed,30));
 assert.match(day30.text,/pay off immediately/);
 const opportunity={day:4,name:'Guest Coach',cost:g.money+10};
 const n=tipMessage({...g,fatigue:0,trainingLoad:0},intel,[opportunity]);
 assert.doesNotMatch(n.text,/tomorrow|Guest Coach/);assert.match(n.text,/short on cash/);
 const hidden=tipMessage({...g,fatigue:0,trainingLoad:0},intel,[{day:20,name:'Hidden future offer'}]);
 assert.doesNotMatch(hidden.text,/Hidden future offer/);
 for(let day=1;day<=30;day++){
  const s={...g,day},report=championshipIntelligence(s.seed,day);
  assert.ok(tipMessage(s,report).text.length>0);
  assert.ok(report.reports.every(r=>r.day<=day));
 }
});
test('TIP round review describes observed scores, not an inferred cause',()=>{
 const holes=Array.from({length:36},(_,i)=>({score:i<18?4:i<26?5:4,par:4,fairway:true,green:true,putts:i>=18&&i<26?3:2,penalties:0,approachStrokes:2,recoveryStrokes:0}));
 const t={holes},before=JSON.stringify(t),review=tipReview(t);
 assert.match(review,/72 \(level par\)/);assert.match(review,/80 \(8 over par\)/);
 assert.match(review,/Putting used 8 more strokes/);assert.match(review,/doesn’t tell us the cause/);
 assert.equal(JSON.stringify(t),before);assert.equal(tipReview({holes:holes.slice(0,18)}),'');
});

import {reportObservation} from '../src/experience.js';
test('championship reports remain factual without prescribing a training focus',()=>{
 const seen=new Set();
 for(let i=0;i<100;i++){
  const intel=championshipIntelligence('agency-'+i,30);
  for(const report of intel.reports){
   seen.add(report.text);
   assert.doesNotMatch(reportObservation(report.text),/prioritize|will help|will be valuable|will matter more/i);
   assert.ok(reportObservation(report.text).length);
  }
 }
 assert.equal(seen.size,9);
});
test('TIP does not diagnose a targeted high-demand development activity',()=>{
 const g={...newCampaign('agency'),day:5,energy:100,fatigue:0,trainingLoad:0,market:{event:{}}};
 const intel={reports:[],demands:[{key:'accuracy',label:'Accuracy',level:'High'}]};
 assert.deepEqual(tipMessage(g,intel,[],{accuracy:10}),tipMessage(g,intel,[],{accuracy:90}));
});

test('TIP does not echo the schedule, cash event amount, or generic quiet-day filler',()=>{
 const g={...newCampaign('tip-cleanup'),day:2,energy:80,fatigue:0,trainingLoad:0,setbackDays:0,money:313,market:{event:{id:'expense',money:-50}}};
 const upcoming={day:4,name:'Pro Shop Demo Shift',kind:'referral',cost:-125,time:4,energy:20};
 const note=tipMessage(g,null,[upcoming],null,1);
 assert.equal(note.kind,'opportunity');
 assert.match(note.text,/bill.*income.*preparation time/);
 assert.doesNotMatch(note.text,/Demo Shift|Day 4|125|50/);
 assert.deepEqual(tipMessage(g,null,[],null,1),{kind:'quiet',text:''});
 assert.deepEqual(tipMessage({...g,market:{event:{id:'wind',boost:'swing',bonus:.35}}},null,[],null,1),{kind:'quiet',text:''});
});
