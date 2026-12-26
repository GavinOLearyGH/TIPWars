import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {FORMATS,VERSION,PRODUCT_ID,neighbors,placements,roleAt} from '../src/geometry.mjs';
import {generateCourse,validateCourse,courseSignature,resolveShot,targetAt} from '../src/course.mjs';
import {createMatch,createMatchFromCourse} from '../src/match.mjs';
import {chooseShot} from '../src/opponent.mjs';
import {shotSymbol} from '../src/symbols.mjs';
import {GOLF_SYMBOL_CATALOG,validateGolfSymbolCatalog} from '../vendor/tipcore-0.7.0/golf-symbols/1.0.0/catalog.mjs';
const fixture={version:VERSION,format:'play-3',size:7,holes:[
 {number:1,par:3,cells:[0,1]}, {number:2,par:4,cells:[14,15,16]}, {number:3,par:5,cells:[32,33,40,47]}
]};
const targets=fixture.holes.flatMap(h=>h.cells);
const act=(m,seat,cell)=>m.shoot({seat,cell,expectedRevision:m.view(seat).revision});
const ready=(first='player')=>createMatchFromCourse(fixture,{first});
test('exact formats, integer dimensions, par and target counts; no Play 18',()=>{
 assert.deepEqual(FORMATS['play-3'].pars,[3,4,5]);assert.deepEqual(FORMATS['front-nine'].pars,[4,4,3,5,4,4,3,5,4]);
 for(const f of Object.values(FORMATS)){assert.equal(f.pars.reduce((a,b)=>a+b),f.par);assert.equal(f.pars.reduce((a,b)=>a+b-1,0),f.targets)}
 assert.throws(()=>generateCourse('play-18','seed'));assert.throws(()=>generateCourse('play-3',''));
});
test('placement enumeration includes every legal straight or single-dogleg path, no wrapping/reversal',()=>{
 for(const f of Object.values(FORMATS))for(const par of [3,4,5]){
  const list=placements(f.size,par);assert.equal(new Set(list.map(p=>p.cells.join(','))).size,list.length);
  for(const p of list){
   assert.equal(p.cells.length,par-1);assert.equal(new Set(p.cells).size,p.cells.length);
   const deltas=p.cells.slice(1).map((c,i)=>{assert.ok(neighbors(p.cells[i],f.size).includes(c));return c-p.cells[i]});
   assert.ok(deltas.filter((d,i)=>i&&d!==deltas[i-1]).length<=1);
  }
 }
 assert.deepEqual(neighbors(6,7).sort((a,b)=>a-b),[5,13]);assert.deepEqual(neighbors(7,7).sort((a,b)=>a-b),[0,8,14]);
});
test('2,000 deterministic generated layouts, all legal, unique in sample, exact terrain and numbering',()=>{
 for(const f of Object.values(FORMATS)){
  const signatures=new Set();
  for(let s=0;s<1000;s++){
   const seed='validation-v1-'+s,c=generateCourse(f.id,seed);assert.deepEqual(validateCourse(c),[]);
   assert.deepEqual(generateCourse(f.id,seed),c);
   const sig=courseSignature(c);assert.ok(!signatures.has(sig),'duplicate layout in sample');signatures.add(sig);
   assert.equal(c.holes.flatMap(h=>h.cells).length,f.targets);
   for(const h of c.holes)for(const [i,cell] of h.cells.entries())assert.deepEqual(targetAt(c,cell),{kind:'target',hole:h.number,par:h.par,terrain:roleAt(i,h.cells.length)});
  }
 }
});
test('validator rejects overlap, orthogonal contact, gaps, extra turn, diagonal, wrong par, invalid role length',()=>{
 assert.deepEqual(validateCourse(fixture),[]);
 for(const changed of [[0,7,14],[7,8,9],[14,16,17],[14,22,23],[14,15],[14,15,49]]){
  const x=structuredClone(fixture);x.holes[1].cells=changed;assert.notEqual(validateCourse(x).length,0,changed.join());
 }
 const x=structuredClone(fixture);x.holes[2].cells=[32,33,40,41];assert.notEqual(validateCourse(x).length,0);
 const y=structuredClone(fixture);y.holes[1].par=5;assert.notEqual(validateCourse(y).length,0);
 const diag=structuredClone(fixture);diag.holes[1].cells=[9,10,11];assert.deepEqual(validateCourse(diag),[]); // diagonals are permitted
});
test('shot resolution exhaustive against independent Manhattan calculation; both clue switches',()=>{
 for(const format of Object.keys(FORMATS))for(let s=0;s<50;s++){
  const c=generateCourse(format,'clues-'+s),all=c.holes.flatMap(h=>h.cells);
  for(let i=0;i<c.size*c.size;i++){
   const shot=resolveShot(c,i),near=all.some(j=>Math.abs(i%c.size-j%c.size)+Math.abs(Math.floor(i/c.size)-Math.floor(j/c.size))===1);
   assert.equal(shot.kind,all.includes(i)?'target':near?'rough':'clear');
   if(shot.kind!=='target'){
    assert.equal(resolveShot(c,i,{rough:false,clear:false}).kind,'miss');
    assert.equal(resolveShot(c,i,{rough:false,clear:true}).kind,near?'miss':'clear');
    assert.equal(resolveShot(c,i,{rough:true,clear:false}).kind,near?'rough':'miss');
   }
  }
 }
});
test('legal shot authorization and revision are atomic, repeated cell prohibited per seat',()=>{
 const m=ready(),initial=m.view('player');
 for(const cmd of [{seat:'tip',cell:0,expectedRevision:0},{seat:'player',cell:-1,expectedRevision:0},{seat:'player',cell:49,expectedRevision:0},{seat:'player',cell:0.5,expectedRevision:0},{seat:'player',cell:0,expectedRevision:1}]){
  assert.throws(()=>m.shoot(cmd));assert.deepEqual(m.view('player'),initial);
 }
 act(m,'player',0);act(m,'tip',0);const before=m.view('player');assert.throws(()=>act(m,'player',0));assert.deepEqual(m.view('player'),before);
 assert.equal(m.legalShots('tip').length,0);assert.equal(m.legalShots('player').length,48);
 assert.equal(before.own.shots,1);assert.equal(before.own.holes[0].found,1);
});
test('same-shot finish is halved; equal-shot final reply only once; both starting seats',()=>{
 for(const first of ['player','tip']){
  const m=ready(first),second=first==='player'?'tip':'player';
  for(const cell of targets.slice(0,-1)){act(m,first,cell);act(m,second,cell)}
  const r=act(m,first,targets.at(-1));assert.equal(r.phase,'final-reply');assert.equal(r.turn,second);
  assert.throws(()=>act(m,first,3));const final=act(m,second,targets.at(-1));assert.equal(final.phase,'complete');assert.equal(final.outcome,'halved');assert.equal(m.view(first).own.shots,9);assert.equal(m.view(first).opponent.shots,9);
  assert.throws(()=>act(m,first,3));assert.deepEqual(m.legalShots(second),[]);
 }
});
test('first seat wins on final reply miss, second seat can win immediately on equal shots',()=>{
 const a=ready();for(const cell of targets.slice(0,-1)){act(a,'player',cell);act(a,'tip',cell)}
 act(a,'player',targets.at(-1));assert.equal(act(a,'tip',3).outcome,'player');
 const b=ready();act(b,'player',3);act(b,'tip',targets[0]);
 for(let i=1;i<targets.length;i++){act(b,'player',targets[i-1]);act(b,'tip',targets[i])}
 assert.equal(b.view('player').outcome,'tip');assert.equal(b.view('player').phase,'complete');
});
test('progress highlights completed holes without exposing hidden positions',()=>{
 const m=ready();act(m,'player',1);act(m,'tip',14);act(m,'player',0);
 const v=m.view('player'),k=m.knowledge('player');assert.equal(v.own.holes[0].complete,true);assert.equal(v.own.completedHoles,1);
 assert.equal(v.opponent.holes[1].found,1);assert.deepEqual(Object.keys(k).sort(),['clues','format','shots','version']);
 assert.equal(k.shots.length,2);assert.equal(k.shots[0].terrain,'green');assert.equal(k.shots[1].terrain,'tee');
 assert.ok(!JSON.stringify(v).includes('"cells"'));assert.ok(!JSON.stringify(v).includes('"seed"'));assert.equal(v.previousShot.cell,0);
 k.shots[0].terrain='rough';assert.equal(m.knowledge('player').shots[0].terrain,'green');
});
test('opponent chooses solely from own revealed info: counterfactual worlds with different hidden layouts and opponent shots',()=>{
 for(const format of Object.keys(FORMATS)){
  const a=generateCourse(format,'fairness-reference'),firstCell=a.holes[0].cells[0];
  const candidates=[];
  for(let s=0;s<3000&&candidates.length<6;s++){
   const b=generateCourse(format,'fairness-'+s);
   if(courseSignature(a)!==courseSignature(b)&&JSON.stringify(resolveShot(a,firstCell))===JSON.stringify(resolveShot(b,firstCell)))candidates.push(b);
  }
  assert.equal(candidates.length,6);
  for(const b of candidates){
   const x=createMatchFromCourse(a),y=createMatchFromCourse(b);
   act(x,'player',2);act(y,'player',3);
   for(const difficulty of ['club','tour'])assert.equal(chooseShot(x.knowledge('tip'),{difficulty}),chooseShot(y.knowledge('tip'),{difficulty}));
   act(x,'tip',firstCell);act(y,'tip',firstCell);act(x,'player',4);act(y,'player',5);
   assert.deepEqual(x.knowledge('tip'),y.knowledge('tip'));
   for(const difficulty of ['club','tour']){
    const p=chooseShot(x.knowledge('tip'),{difficulty});assert.equal(p,chooseShot(y.knowledge('tip'),{difficulty}));assert.ok(x.legalShots('tip').includes(p));assert.ok(y.legalShots('tip').includes(p));
   }
  }
 }
 const source=readFileSync(new URL('../src/opponent.mjs',import.meta.url),'utf8');assert.match(source,/from '\.\/geometry\.mjs'/);assert.doesNotMatch(source,/from '\.\/(course|match)\.mjs'/);
});
test('Tour exploits a forced rough clue; neither difficulty repeats a shot; disabled clues work',()=>{
 const k={format:'play-3',shots:[{cell:0,kind:'rough'},{cell:1,kind:'miss'}]};
 assert.equal(chooseShot(k,{difficulty:'tour'}),7);
 for(const clues of [{rough:true,clear:true},{rough:false,clear:false},{rough:false,clear:true},{rough:true,clear:false}]){
  const m=createMatch({format:'front-nine',seed:JSON.stringify(clues),clues});
  for(let i=0;i<162;i++){
   const v=m.view('player');if(v.phase==='complete')break;
   const c=chooseShot(m.knowledge(v.turn),{difficulty:v.turn==='player'?'club':'tour',tieSeed:v.turn});
   assert.ok(m.legalShots(v.turn).includes(c));act(m,v.turn,c);
  }
  assert.equal(m.view('player').phase,'complete');assert.equal(m.view('player').own.shots,m.view('player').opponent.shots);
 }
});
test('symbol catalog exact pin, shared semantic IDs and distinct noncolour distinction',()=>{
 const root=new URL('../vendor/tipcore-0.7.0/',import.meta.url),pin=JSON.parse(readFileSync(new URL('PIN.json',root)));
 assert.equal(pin.sourceCommit,'569e313b644cc4486080ccee0699d2e4a7da4121');
 for(const f of pin.files)assert.equal(createHash('sha256').update(readFileSync(new URL(f.path,root))).digest('hex'),f.sha256);
 assert.deepEqual(validateGolfSymbolCatalog(GOLF_SYMBOL_CATALOG),[]);
 const fairway=shotSymbol({kind:'target',terrain:'fairway'}),rough=shotSymbol({kind:'rough'});
 assert.equal(fairway.glyph,rough.glyph);assert.notEqual(fairway.frame,rough.frame);assert.notEqual(fairway.label,rough.label);
 assert.equal(shotSymbol({kind:'clear'}).glyph,'×');assert.equal(shotSymbol(null).id,'hidden');assert.equal(shotSymbol({kind:'target',terrain:'tee'}).glyph,'⊤');
 assert.equal(PRODUCT_ID,'tipwars-arena');
});
test('mixed target, rough and clear knowledge is counterfactually identical',()=>{
 const other=structuredClone(fixture);other.holes[2].cells=[32,33,34,41];
 assert.deepEqual(validateCourse(other),[]);
 const a=createMatchFromCourse(fixture),b=createMatchFromCourse(other);
 for(const [i,cell] of [0,2,4].entries()){
  act(a,'player',32+i);act(b,'player',41+i);
  act(a,'tip',cell);act(b,'tip',cell);
 }
 assert.deepEqual(a.knowledge('tip'),b.knowledge('tip'));
 assert.deepEqual(a.knowledge('tip').shots.map(s=>s.kind),['target','rough','clear']);
 for(const difficulty of ['club','tour'])assert.equal(chooseShot(a.knowledge('tip'),{difficulty}),chooseShot(b.knowledge('tip'),{difficulty}));
});
test('Front Nine has the same equal-shot final reply and immediate second-seat finish',()=>{
 const c=generateCourse('front-nine','final-paths'),ts=c.holes.flatMap(h=>h.cells),miss=Array.from({length:81},(_,i)=>i).find(i=>!ts.includes(i));
 for(const finalCell of [ts.at(-1),miss]){
  const m=createMatchFromCourse(c);
  for(const cell of ts.slice(0,-1)){act(m,'player',cell);act(m,'tip',cell)}
  assert.equal(act(m,'player',ts.at(-1)).phase,'final-reply');
  assert.equal(act(m,'tip',finalCell).outcome,finalCell===miss?'player':'halved');
 }
 const n=createMatchFromCourse(c);act(n,'player',miss);act(n,'tip',ts[0]);
 for(let i=1;i<ts.length;i++){act(n,'player',ts[i-1]);act(n,'tip',ts[i])}
 assert.equal(n.view('player').outcome,'tip');
});
