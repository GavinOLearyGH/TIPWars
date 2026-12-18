import test from 'node:test';
import assert from 'node:assert/strict';
import {groupMarket,completedSessions} from '../src/market-view.js';
import * as r from '../src/rules.js';
test('market groups paid activities low to high by actual prices, not offers or base rates',()=>{
 const items=[{id:'job',cost:-90},{id:'premium',cost:30,normalCost:80,special:true},{id:'mobility',cost:8},{id:'work',cost:-130,special:true},{id:'discount',cost:5,normalCost:20,deal:true},{id:'free',cost:0}];
 const original=structuredClone(items);
 const groups=groupMarket(items);
 assert.deepEqual(groups.development.map(a=>a.id),['free','discount','mobility','premium']);
 assert.deepEqual(groups.work.map(a=>a.id),['work','job']);
 assert.deepEqual(items,original);
});
test('all locations and offers preserve actual market entries and rules over multiple days',()=>{
 for(let i=0;i<10;i++){
 let g=r.newCampaign('market-view-'+i,'balanced');
 for(let day=1;day<=30;day++){
 const snapshot=structuredClone(g);
 const available=r.ACTIVITY_CATALOG.map(a=>r.getActivity(g,a.id)).filter(Boolean);
 for(const list of [available,r.marketOffers(g),...Object.keys(r.LOCATIONS).map(k=>available.filter(a=>a.location===k))]){
 const {development,work}=groupMarket(list);
 assert.equal(development.length+work.length,list.length);
 assert.deepEqual(development.map(a=>a.cost),development.map(a=>a.cost).sort((a,b)=>a-b));
 assert.ok(development.every(a=>a.cost>=0));assert.ok(work.every(a=>a.cost<0));
 assert.deepEqual(new Set([...development,...work]),new Set(list));
 }
 assert.deepEqual(g,snapshot);g=r.endDay(g);
 }
 }
});


test('completion count follows actual sessions, focus and virtual day without changing state',()=>{
 let g={day:3,actions:[{day:2,id:'gym'},{day:3,id:'gym'},{day:3,id:'gym'},{day:3,id:'range'},{day:3,id:'range',focus:'flight'},{day:3,id:'work'},{day:3,id:'rest'}]};
 const saved=structuredClone(g);
 assert.equal(completedSessions(g,'gym'),2);assert.equal(completedSessions(g,'range'),2);assert.equal(completedSessions(g,'range','flight'),1);assert.equal(completedSessions(g,'range','distance'),0);assert.equal(completedSessions(g,'work'),1);assert.equal(completedSessions(g,'rest'),1);assert.deepEqual(g,saved);assert.equal(completedSessions({...g,day:4},'gym'),0);
});
