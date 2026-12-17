import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createWeeklyApi} from '../server/weekly-api.js';
import {createWeeklyRun,applyWeeklyCommand} from '../src/weekly.js';
test('official attempts, server replay, tied rankings, expiry and persistence',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'tipwars-board-'));let clock=new Date('2026-12-16T12:00Z');
 let server=createWeeklyApi({storeFile:join(dir,'weekly.json'),now:()=>clock});
 const listen=async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));return 'http://127.0.0.1:'+server.address().port+'/'};
 let url=await listen();const week='2026-12-14',token='a'.repeat(64),other='b'.repeat(64);
 const post=async(data,key=token)=>{const res=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({week,...data})});return {status:res.status,...await res.json()}};
 const get=async(suffix='')=>await(await fetch(url+suffix)).json();
 try{
  assert.deepEqual((await get()).entries,[]);
  assert.equal((await post({action:'start',name:'<script>'})).status,400);
  const a=(await post({action:'start',name:'Gavin'})).attempt;
  assert.equal((await post({action:'start',name:'Different name'})).attempt.run.id,a.run.id);
  assert.equal((await post({action:'resume'},other)).attempt,null);
  assert.equal((await post({action:'command',attemptId:a.run.id,revision:0,requestId:'wrong-player',command:{type:'end'}},other)).status,404);
  assert.equal((await post({action:'command',attemptId:a.run.id,revision:0,requestId:'fake-score',command:{type:'end',score:1}})).status,400);
  assert.equal((await post({action:'command',attemptId:a.run.id,revision:0,requestId:'bad-action',command:{type:'activity',id:'not-real'}})).status,409);
  const b=(await post({action:'start',name:'Player Two'},other)).attempt;
  let expected=createWeeklyRun(week,'official','test',clock);
  for(let n=0;n<30;n++){
   expected=applyWeeklyCommand(expected,{type:'end'},clock);
   for(const [attempt,key] of [[a,token],[b,other]]){
    const request={action:'command',attemptId:attempt.run.id,revision:n,requestId:'end-day-'+n,command:{type:'end'}};
    const result=await post(request,key);assert.equal(result.status,200);assert.equal(result.attempt.revision,n+1);
    if(n===0){assert.equal((await post(request,key)).attempt.revision,1);assert.equal((await post({...request,requestId:'another-tab'},key)).status,409)}
    if(n===29)assert.deepEqual(result.attempt.run.game.tournament,expected.game.tournament);
   }
  }
  const rows=(await get()).entries;assert.equal(rows.length,2);assert.equal(rows[0].rank,1);assert.equal(rows[1].rank,1);assert.equal(rows[0].score,expected.game.tournament.score);
  assert.equal(rows[0].name,'Gavin');assert.equal(rows[0].run,undefined);
  const late='c'.repeat(64),c=(await post({action:'start',name:'Late Player'},late)).attempt;
  clock=new Date('2026-12-20T22:59:59Z');
  assert.equal((await get()).current.week,week);
  assert.equal((await post({action:'command',attemptId:c.run.id,revision:0,requestId:'last-day-ok',command:{type:'end'}},late)).status,200);
  clock=new Date('2026-12-20T23:00:00Z');
  assert.equal((await post({action:'command',attemptId:c.run.id,revision:1,requestId:'too-late-day',command:{type:'end'}},late)).status,409);
  assert.equal((await get()).entries.length,0);assert.equal((await get()).current.week,'2026-12-21');assert.equal((await get('?week='+week)).entries.length,2);
  assert.equal((await post({action:'start',week:'2026-12-21',name:'Late Player'},late)).status,201);
  await new Promise(r=>server.close(r));server=createWeeklyApi({storeFile:join(dir,'weekly.json'),now:()=>clock});url=await listen();
  assert.equal((await get('?week='+week)).entries.length,2);assert.equal((await post({action:'resume'})).attempt.run.id,a.run.id);
 }finally{await new Promise(r=>server.close(r));rmSync(dir,{recursive:true,force:true})}
});
