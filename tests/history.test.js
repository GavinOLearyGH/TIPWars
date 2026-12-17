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

import {previousCampaign} from '../src/history.js';
test('previous completed campaign comparison survives reload and supports differing seeds',()=>{
 const a=r('a','first'),b=r('b','second'),c=r('c','third');
 const h=updateHistory(updateHistory([a],b).history,c).history;
 assert.deepEqual(previousCampaign(h,c),b);
 assert.deepEqual(previousCampaign(h,b),a);
 assert.equal(previousCampaign(h,a),null);
 assert.deepEqual(previousCampaign(h,r('new')),c);
 assert.equal(previousCampaign([],c),null);
});
test('reopening an older complete save enriches its archive entry without duplicates or date changes',()=>{
 const old={...r('old'),date:'2026-12-15',rating:86};
 const updated=updateHistory([old],{...old,date:'2026-12-16',energy:45,load:50}).history;
 assert.equal(updated.length,1);assert.equal(updated[0].date,old.date);
 assert.equal(updated[0].energy,45);assert.equal(updated[0].load,50);
});
