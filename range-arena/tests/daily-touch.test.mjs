import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createMatchFromCourses,generateMatchCourses} from '../src/match.mjs';
import {createCompletionTracker,RECEIPT_PREFIX} from '../arena/daily-touch.mjs';
import {createMemoryStore,createEvent} from '../vendor/tipcore-0.8.0/daily-touch/1.2.0/index.mjs';
import {registry} from '../vendor/tipcore-0.8.0/registry/products.generated.mjs';
import {menuModel,validateRegistry} from '../vendor/tipcore-0.8.0/registry/registry.mjs';
const instant=Date.parse('2026-12-26T17:00:00Z');
function fixture(opts={}){
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},store=createMemoryStore();
 let now=instant;
 const tracker=createCompletionTracker({getStorage:()=>storage,store,clock:()=>now,...opts});
 return {data,storage,store,tracker,advance:t=>{now=t}};
}
function simulate(format,first,winner,tracker,{direct=true}={}){
 const courses=generateMatchCourses(format,'player-fixture','tip-fixture');
 const match=createMatchFromCourses(courses,{first});
 const targets=seat=>courses[seat==='player'?'tip':'player'].holes.flatMap(h=>h.cells);
 const orders={};
 for(const seat of ['player','tip']){
  const hits=targets(seat),misses=Array.from({length:format==='play-3'?49:81},(_,i)=>i).filter(i=>!hits.includes(i));
  orders[seat]=winner==='halved'||winner===seat?[...hits,...misses]:[...misses,...hits];
 }
 let terminal,reply,events=[];
 while(match.view('player').phase!=='complete'){
  const before=match.view('player'),seat=before.turn;
  const result=match.shoot({seat,cell:orders[seat].shift(),expectedRevision:before.revision});
  const after=match.view('player'),args=[before,after,result,{directUserAction:direct&&seat==='player'}];
  const p=tracker.accepted(...args);
  if(after.phase==='final-reply'){reply=args;assert.equal(p,undefined)}
  if(after.phase==='complete')terminal=args;else assert.equal(p,undefined);
  if(p)events.push(p);
 }
 assert.equal(match.view('player').outcome,winner);
 return {match,terminal,reply,events};
}
for(const format of ['play-3','front-nine'])for(const first of ['player','tip'])for(const outcome of ['player','tip','halved']){
 test(format+' '+first+' first '+outcome+' terminal transition',async()=>{
  const f=fixture(),s=simulate(format,first,outcome,f.tracker);
  assert.equal(s.events.length,1);assert.deepEqual(await s.events[0],{status:'recorded'});
  const r=await f.store.read({now:instant});assert.equal(r.summary.totalActivities,1);assert.deepEqual(r.summary.today.productIds,['tipwars-arena']);
  assert.equal(f.data.size,1);const [key,raw]=[...f.data][0],receipt=JSON.parse(raw);
  assert.equal(key,RECEIPT_PREFIX+receipt.matchId);assert.equal(receipt.completedAt,new Date(instant).toISOString());assert.equal(receipt.format,format);assert.equal(receipt.validation,'completed');
  assert.deepEqual(Object.keys(receipt),['schemaVersion','matchId','productId','format','completedAt','validation']);
  f.advance(instant+1000);assert.deepEqual(await f.tracker.accepted(...s.terminal),{status:'duplicate'});assert.equal(f.data.get(key),raw);
  assert.equal(f.tracker.accepted(s.terminal[1],s.terminal[1],s.terminal[2]),undefined);
 });
}
test('no human participation, partial match, abandoned and new tracker stay uncredited',async()=>{
 const f=fixture();simulate('play-3','player','player',f.tracker,{direct:false});assert.equal(f.data.size,0);
 const next=fixture();const match=createMatchFromCourses(generateMatchCourses('play-3','a','b'));let before=match.view('player'),result=match.shoot({seat:'player',cell:0,expectedRevision:0});next.tracker.accepted(before,match.view('player'),result,{directUserAction:true});assert.equal(next.data.size,0);
 assert.equal((await next.store.read({now:instant})).summary.totalActivities,0);
});
test('failed receipt write/readback, crypto denial, ledger rejection cannot alter completed match',async()=>{
 const cases=[{getStorage:()=>{throw Error('denied')}},{getStorage:()=>({getItem:()=>null,setItem(){}})},{getStorage:()=>({getItem:()=> 'conflict',setItem(){throw Error('must not overwrite')}})},{store:{record(){throw Error('denied')}}},{crypto:null}];
 for(const opts of cases){const f=fixture(opts),s=simulate('play-3','player','halved',f.tracker);assert.equal(s.match.view('player').phase,'complete');for(const p of s.events)assert.ok(['unavailable','conflict'].includes((await p).status));assert.equal((await f.store.read({now:instant})).summary.totalActivities,0)}
});
test('concurrent retry is atomically deduped and timestamps remain stable',async()=>{
 const f=fixture(),s=simulate('play-3','player','player',f.tracker);
 const results=await Promise.all([s.events[0],f.tracker.accepted(...s.terminal),f.tracker.accepted(...s.terminal)]);
 assert.equal(results.filter(r=>r.status==='recorded').length,1);assert.equal(results.filter(r=>r.status==='duplicate').length,2);
});
test('Eastern midnight and DST, mixed versions and independent stores',async()=>{
 const store=createMemoryStore(),separate=createMemoryStore();
 for(const [at,expected] of [['2026-03-08T04:59:59Z','2026-03-07'],['2026-03-08T05:00:00Z','2026-03-08'],['2026-03-09T03:59:59Z','2026-03-08'],['2026-11-01T04:00:00Z','2026-11-01'],['2026-11-02T04:59:59Z','2026-11-01']]){
  const now=Date.parse(at),f=fixture({store,clock:()=>now}),s=simulate('play-3','player','player',f.tracker);await s.events[0];
  assert.equal((await store.read({now})).summary.today.date,expected);
 }
 const now=Date.parse('2026-11-02T04:59:59Z');
 for(const [productId,activityType] of [['tipwars','campaign-day-completed'],['tipdots','hole-completed']]){
  const e=await createEvent({productId,activityType,completionKey:'fixture-'+productId,completedAt:new Date(now).toISOString()},{now});
  await store.record(e,{now});
 }
 const s=(await store.read({now})).summary;assert.equal(s.today.activityCount,4);assert.equal(s.totalParticipationDays,3);assert.equal(s.invalidCount,0);assert.deepEqual(s.today.productIds,['tipwars','tipwars-arena','tipdots']);
 assert.equal((await separate.read({now})).summary.totalParticipationDays,0);
});
test('pinned 0.8.0 manifest and registry distinguish legacy and arena identities',()=>{
 const pin=JSON.parse(readFileSync(new URL('../vendor/tipcore-0.8.0/PIN.json',import.meta.url)));
 assert.equal(pin.sourceCommit,'17a830e6dd0a9a3bce247bb77b9e5fb48a65bc59');
 for(const f of pin.files){const p=new URL('../../'+f.path,import.meta.url);assert.equal(createHash('sha256').update(readFileSync(p)).digest('hex'),f.sha256,f.path)}
 assert.deepEqual(validateRegistry(registry),[]);const json=JSON.parse(readFileSync(new URL('../vendor/tipcore-0.8.0/registry/products.json',import.meta.url)));assert.deepEqual(registry,json);
 const model=menuModel(registry,'tipwars-arena');const items=model.groups.flatMap(g=>g.products);
 assert.equal(items.filter(p=>p.current).length,1);assert.equal(items.find(p=>p.current).descriptor,'The Range Arena');assert.ok(!items.some(p=>['tipwars','tiptour'].includes(p.id)));
});
