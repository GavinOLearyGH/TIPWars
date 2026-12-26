import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {newCampaign,performActivity,endDay,currentDecision,decisionAvailability,resolveDecision,activityAvailability} from '../src/rules.js';
import {createWeeklyRun,applyWeeklyCommand,weeklyDefinition,saveRun} from '../src/weekly.js';
import {classicReadback,practiceReadback,classicCompletion,practiceCompletion,officialCompletion,recordWars} from '../src/daily-touch.js';
import {warsCompletion,createMemoryStore,createIndexedDBStore,createEvent,participationDate} from '../vendor/tipcore-0.6.0/daily-touch/1.1.0/index.mjs';
const iso='2026-12-26T14:00:00.000Z', now=Date.parse(iso), clock=new Date(iso), week=weeklyDefinition(clock).week;
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}};
const classic=()=>({...newCampaign('daily-touch','balanced'),attemptId:'classic-fixture'});
const write=(s,g)=>s.setItem('tipwars.v05.save',JSON.stringify(g));
const cFacts=(g,at=iso)=>{const s=memory();write(s,g);const next=endDay(g);write(s,next);return classicCompletion(g,next,true,classicReadback(s,next),at)};
const run=(kind='practice')=>createWeeklyRun(week,kind,'weekly-'+kind,clock);
const command=(g,c)=>applyWeeklyCommand(g,c,clock);
const snapshot=g=>({run:g,revision:g.commands.length});
const result=g=>({attempt:snapshot(g),current:weeklyDefinition(clock)});
const qualify=async f=>!!await warsCompletion(f,{now});
test('TIPCore pinned runtime hashes',()=>{const p=JSON.parse(readFileSync(new URL('../vendor/tipcore-0.6.0/PIN.json',import.meta.url)));assert.equal(p.sourceCommit,'90742ca6af1aefd2ae278f22c191b10de22aaaf1');for(const f of p.files)assert.equal(createHash('sha256').update(readFileSync(new URL('../'+f.path,import.meta.url))).digest('hex'),f.sha256)});
test('Classic paid development, rest and legacy free activity qualify only at persisted end',async()=>{
 for(const g of [performActivity(classic(),'gym'),performActivity(classic(),'rest'),performActivity({...newCampaign('free','balanced','0.8.0'),attemptId:'legacy-free'},'mobility')]){
  const s=memory();write(s,g);const next=endDay(g);assert.equal(classicReadback(s,next),false);assert.equal(await qualify(classicCompletion(g,next,true,false,iso)),false);
  write(s,next);assert.equal(await qualify(classicCompletion(g,next, true,classicReadback(s,next),iso)),true);
  assert.equal(await qualify(classicCompletion(g,g,true,true,iso)),false);
  assert.equal(await qualify(classicCompletion(g,next,false,true,iso)),false);
 }
});
test('explicit decisions including decline count; automatic expiry and idle do not',async()=>{
 const g=classic();assert.ok(currentDecision(g));const d=currentDecision(g);
 for(const o of d.options.filter(o=>!decisionAvailability(g,o.id)))assert.equal(await qualify(cFacts(resolveDecision(g,o.id))),true,o.id);
 assert.ok(d.options.some(o=>o.id==='decline'&&!decisionAvailability(g,o.id)));
 assert.equal(await qualify(cFacts(resolveDecision(g,'decline'))),true);
 assert.equal(endDay(g).decisions.at(-1).option,'expired');assert.equal(await qualify(cFacts(g)),false);
 let idle=endDay(g);while(currentDecision(idle)&&idle.day<29)idle=endDay(idle);assert.equal(await qualify(cFacts(idle)),false);
});
test('practice requires matching stored run and new command; local prototype official excluded',async()=>{
 const s=memory();const initial=run();saveRun(s,initial,{start:true});
 const before=command(initial,{type:'activity',id:'rest'});saveRun(s,before);assert.ok(practiceReadback(s,before));
 const after=command(before,{type:'end'});assert.equal(practiceReadback(s,after),false);saveRun(s,after);
 assert.equal(await qualify(practiceCompletion(before,after,true,practiceReadback(s,after),iso)),true);
 assert.equal(await qualify(practiceCompletion(before,after,true,false,iso)),false);
 assert.equal(await qualify(practiceCompletion(before,{...after,id:'other'},true,true,iso)),false);
 const idle=command(initial,{type:'end'});assert.equal(await qualify(practiceCompletion(initial,idle,true,true,iso)),false);
 const official=command(run('official'),{type:'activity',id:'rest'});assert.equal(await qualify(practiceCompletion(official,command(official,{type:'end'}),true,true,iso)),false);
});
test('official authoritative acceptance must append exactly matching end command and revision',async()=>{
 const before=command(run('official'),{type:'activity',id:'rest'});const after=command(before,{type:'end'});const end={type:'end'};
 assert.equal(await qualify(officialCompletion(snapshot(before),result(after),end,iso)),true);
 for(const bad of [null,{error:'rejected'},result(before),result({...after,id:'different'}),{...result(after),attempt:{...snapshot(after),revision:0}}, {...result(after),current:{week:'wrong'}}])assert.equal(await qualify(officialCompletion(snapshot(before),bad,end,iso)),false);
 assert.equal(await qualify(officialCompletion(snapshot(before),result(after),{type:'activity',id:'rest'},iso)),false);
 assert.equal(await qualify(officialCompletion(snapshot(after),result(after),end,iso)),false);
 const idle=run('official');assert.equal(await qualify(officialCompletion(snapshot(idle),result(command(idle,end)),end,iso)),false);
});
test('final day all three pathways preserve championship outcomes',async()=>{
 let g=classic(),p=run(),o=run('official');for(let i=0;i<29;i++){g=endDay(g);p=command(p,{type:'end'});o=command(o,{type:'end'})}
 g=performActivity(g,'rest');p=command(p,{type:'activity',id:'rest'});o=command(o,{type:'activity',id:'rest'});
 const final=endDay(g),pf=command(p,{type:'end'}),of=command(o,{type:'end'});
 const fs=[classicCompletion(g,final,true,true,iso),practiceCompletion(p,pf,true,true,iso),officialCompletion(snapshot(o),result(of),{type:'end'},iso)];
 for(const f of fs){assert.equal(f.day,30);assert.equal(await qualify(f),true);}
 const store=createMemoryStore();for(const f of fs)assert.equal((await recordWars(f,{store,now})).status,'recorded');
 assert.deepEqual(final,endDay(g));assert.deepEqual(pf.game.tournament,of.game.tournament);
 assert.equal(await qualify(classicCompletion(final,final,true,true,iso)),false);
});
test('no invented attempt, duplicate callbacks, clock conflicts, failed storage and same-day aggregation',async()=>{
 const g=performActivity(classic(),'rest'),f=cFacts(g);const store=createMemoryStore();
 assert.equal(await qualify(cFacts({...g,attemptId:undefined})),false);
 assert.equal((await recordWars(f,{store,now})).status,'recorded');
 assert.equal((await recordWars(f,{store,now})).status,'duplicate');
 assert.equal((await recordWars({...f,completedAt:'2026-12-26T13:00:00.000Z'},{store,now})).status,'conflict');
 const g2=performActivity(endDay(g),'rest');await recordWars(cFacts(g2),{store,now});
 const event=await createEvent({productId:'tipdots',activityType:'hole-completed',completionKey:'other-game',completedAt:iso},{now});await store.record(event,{now});
 const summary=(await store.read({now})).summary;assert.equal(summary.totalActivities,3);assert.equal(summary.totalParticipationDays,1);assert.equal(summary.currentStreak,1);assert.ok(summary.today.productIds.includes('tipwars'));
 assert.equal((await createMemoryStore().read({now})).summary.totalActivities,0);
 assert.equal(await recordWars(f,{store:{record(){throw Error('disabled')}},now}),null);
 assert.equal((await recordWars(f,{store:createIndexedDBStore({getIndexedDB:()=>null}),now})).status,'unavailable');
 assert.equal(classicReadback({getItem(){throw Error('disabled')}},g),false);
});
test('Eastern midnight and DST use actual instant, not virtual day',async()=>{
 for(const [time,date] of [['2026-12-26T04:59:59.000Z','2026-12-25'],['2026-12-26T05:00:00.000Z','2026-12-26'],['2026-07-01T03:59:59.000Z','2026-06-30'],['2026-07-01T04:00:00.000Z','2026-07-01'],['2026-03-09T04:00:00.000Z','2026-03-09'],['2026-11-02T05:00:00.000Z','2026-11-02']]){
  const event=await warsCompletion(cFacts(performActivity(classic(),'rest'),time),{now:Date.parse(time)});
  assert.equal(event.participationDate,date);assert.equal(participationDate(Date.parse(time)),date);
 }
});
