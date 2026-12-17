import test from 'node:test';
import assert from 'node:assert/strict';
import {newCampaign,endDay} from '../src/rules.js';
import {scorecardRounds,scoreMark,scorecardMarkup,decisionTimeline,decisionTimelineMarkup} from '../src/results-view.js';

test('four nines reconcile with actual tournament and round results without mutating saves',()=>{
 for(const version of ['0.17.0','0.14.0','0.5.0']){
  let g=newCampaign('mxrjk71k-3830','balanced',version);
  for(let i=0;i<30;i++)g=endDay(g);
  const t=g.tournament,before=JSON.stringify(g),rounds=scorecardRounds(t.holes);
  assert.equal(rounds.length,2);
  assert.deepEqual(rounds.map(r=>r.score),[t.first,t.second]);
  for(const r of rounds){
   assert.deepEqual(r.nines.map(n=>n.holes.length),[9,9]);
   assert.deepEqual(r.nines.flatMap(n=>n.holes.map(h=>h.number)),Array.from({length:18},(_,i)=>i+1));
   for(const key of ['score','par','putts','penalties','greens','scrambles','missed'])assert.equal(r.nines.reduce((s,n)=>s+n[key],0),r[key]);
  }
  assert.equal(rounds.reduce((s,r)=>s+r.score,0),t.score);
  assert.equal(rounds.reduce((s,r)=>s+r.par,0),t.par);
  assert.equal(rounds.reduce((s,r)=>s+r.putts,0),t.summary.putts);
  assert.equal(rounds.reduce((s,r)=>s+r.greens,0),t.summary.greens);
  assert.equal(rounds.reduce((s,r)=>s+r.scrambles,0),t.summary.scrambles);
  assert.equal(rounds.reduce((s,r)=>s+r.penalties,0),t.summary.penalties);
  const html=scorecardMarkup(t.holes);
  assert.equal((html.match(/<table /g)||[]).length,4);
  assert.equal((html.match(/aria-label="\d+ strokes,/g)||[]).length,36);
  assert.equal(JSON.stringify(g),before);
 }
});
test('traditional scoring symbols cover all score differences',()=>{
 assert.deepEqual([-3,-2,-1,0,1,2,3].map(scoreMark),['eagle','eagle','birdie','par','bogey','double','double']);
});
test('timeline merges only the corresponding announced competition and is chronological',()=>{
 const decisions=[{day:21,id:'competition',title:'Club competition',label:'Enter',result:{score:35,relative:-1,prize:180}},{day:9,id:'competition',title:'Club competition',label:'Expired'},{day:1,id:'sponsor',title:'Sponsor',label:'Help'}];
 const opps=[{day:9,kind:'competition',name:'Club competition',used:false},{day:21,kind:'competition',name:'Club competition',used:true},{day:4,kind:'referral',name:'Shop shift',used:false},{day:9,kind:'invite',name:'Putting lab',used:true}];
 const consequences=[{day:5,title:'Setback',duration:2}];
 const before=JSON.stringify([decisions,opps,consequences]),rows=decisionTimeline(decisions,opps,consequences);
 assert.deepEqual(rows.map(e=>e.day),[1,4,5,9,9,21]);
 assert.equal(rows.filter(e=>e.announced).length,2);
 const markup=decisionTimelineMarkup(decisions,opps,consequences);
 assert.equal((markup.match(/Club competition/g)||[]).length,2);
 assert.match(markup,/Prize \$180/);assert.match(markup,/Putting lab/);assert.match(markup,/Setback/);
 assert.equal(JSON.stringify([decisions,opps,consequences]),before);
});
