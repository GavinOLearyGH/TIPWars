import test from 'node:test';
import assert from 'node:assert/strict';
import {weeklyDefinition,createWeeklyRun,applyWeeklyCommand,officialEligible,readWeek,saveRun,weeklyReceipt,verifyReceipt,validRun} from '../src/weekly.js';
import {newCampaign,endDay,performActivity,activityAvailability} from '../src/rules.js';
const now='2026-12-16T12:00:00Z',week='2026-12-14';
function storage(){const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}}
function finish(run,at=now){while(run.game.phase==='playing')run=applyWeeklyCommand(run,{type:'end'},at);return run}
test('UTC week rolls at Monday midnight and is identical across time zones',()=>{
 assert.deepEqual(weeklyDefinition('2026-12-20T23:59:59Z'),weeklyDefinition(now));
 assert.equal(weeklyDefinition('2026-12-21T00:00:00Z').week,'2026-12-21');
 assert.equal(weeklyDefinition('2026-12-20T19:00:00-05:00').week,'2026-12-21');
});
test('official and practice are exactly the same as Classic under same seed and profile',()=>{
 let a=createWeeklyRun(week,'official','a',now),b=createWeeklyRun(week,'practice','b',now),classic=newCampaign(a.game.seed,'balanced');
 assert.deepEqual(a.game,classic);assert.deepEqual(a.game,b.game);
 for(let day=1;day<=30;day++){
  if(!activityAvailability(classic,'mobility')){
   classic=performActivity(classic,'mobility');a=applyWeeklyCommand(a,{type:'activity',id:'mobility'},now);b=applyWeeklyCommand(b,{type:'activity',id:'mobility'},now);
  }
  classic=endDay(classic);a=applyWeeklyCommand(a,{type:'end'},now);b=applyWeeklyCommand(b,{type:'end'},now);
 }
 assert.deepEqual(a.game,classic);assert.deepEqual(a.game,b.game);
 assert.deepEqual(verifyReceipt(weeklyReceipt(a)),classic.tournament);
 assert.throws(()=>verifyReceipt({...weeklyReceipt(a),score:1}));
 assert.throws(()=>verifyReceipt({...weeklyReceipt(a),commands:[...a.commands,{type:'end'}]}));
});
test('one official attempt persists separately from practice and Classic',()=>{
 const db=storage();db.setItem('tipwars.v05.save','classic sentinel');
 let a=createWeeklyRun(week,'official','a',now);saveRun(db,a,{start:true});
 assert.throws(()=>saveRun(db,createWeeklyRun(week,'official','b',now),{start:true}));
 a=applyWeeklyCommand(a,{type:'end'},now);saveRun(db,a);
 assert.equal(readWeek(db,week).official.game.day,2);
 const b=createWeeklyRun(week,'practice','p',now);saveRun(db,b,{start:true});
 const c=finish(b);saveRun(db,c);assert.equal(readWeek(db,week).practiceBest.score,c.game.tournament.score);
 saveRun(db,createWeeklyRun(week,'practice','q',now),{start:true});
 assert.equal(readWeek(db,week).practiceBest.score,c.game.tournament.score);
 assert.equal(readWeek(db,week).official.game.day,2);
 assert.equal(db.getItem('tipwars.v05.save'),'classic sentinel');
 assert.ok(validRun(readWeek(db,week).official,week,'official'));
 assert.equal(readWeek(db,'2026-12-21').official,null);
});
test('deadline eligibility is based on finish, not round reveal; practice never official',()=>{
 const a=createWeeklyRun(week,'official','a',now);
 assert.ok(officialEligible(finish(a,'2026-12-20T23:59:59Z')));
 assert.equal(officialEligible(finish(a,'2026-12-21T00:00:00Z')),false);
 assert.equal(officialEligible(finish(createWeeklyRun(week,'practice','p',now))),false);
 assert.throws(()=>createWeeklyRun(week,'official','late','2026-12-21T00:00:00Z'));
});
