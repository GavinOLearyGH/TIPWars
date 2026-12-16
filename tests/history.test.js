import test from 'node:test';
import assert from 'node:assert/strict';
import {updateHistory} from '../src/history.js';
const r=(id,seed='same',profile='balanced',relative=2)=>({id,seed,profile,relative});
test('same-seed attempts remain separate; prior best excludes other profiles and reloads',()=>{
 let h=updateHistory([],r('a')).history;h=updateHistory(h,r('b','same','balanced',-1)).history;h=updateHistory(h,r('c','same','talent',-8)).history;
 const n=updateHistory(h,r('d','same','balanced',0));assert.equal(n.prior.id,'b');assert.equal(n.history.length,4);
 const reload=updateHistory(n.history,r('d','same','balanced',0));assert.deepEqual(reload,n);
});
test('local history is bounded to latest 20 attempts',()=>{
 let h=[];for(let i=0;i<25;i++)h=updateHistory(h,r(String(i))).history;assert.equal(h.length,20);assert.equal(h[0].id,'24');assert.equal(h.at(-1).id,'5');
});
