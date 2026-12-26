import test from 'node:test';
import assert from 'node:assert/strict';
import {wallTiming,describeImpact} from '../arena/war-wall.mjs';
const state=(complete=false)=>({opponent:{holes:[{complete}]}});
test('war wall intervals preserve fast and reduced motion options',()=>{
 const normal=wallTiming('normal',false),fast=wallTiming('fast',false),reduce=wallTiming('normal',true);
 const total=o=>Object.values(o).reduce((a,b)=>a+b,0);
 assert.ok(total(normal)>total(fast));assert.ok(total(fast)>total(reduce));assert.equal(reduce.return,0);
 assert.deepEqual(wallTiming('fast',true),reduce);
});
test('war wall impact classifies committed engine outcomes and newly completed holes only',()=>{
 for(const kind of ['target','rough','clear']){
  const shot={cell:3,kind,hole:1};
  const v=describeImpact(state(),state(),shot);
  assert.equal(v.kind,kind);assert.equal(v.cell,3);assert.equal(v.completedHole,null);
 }
 assert.equal(describeImpact(state(),state(true),{kind:'target',cell:3,hole:1}).completedHole,1);
 assert.equal(describeImpact(state(true),state(true),{kind:'target',cell:3,hole:1}).completedHole,null);
 assert.equal(describeImpact(state(),state(true),{kind:'rough',cell:3}).completedHole,null);
});
