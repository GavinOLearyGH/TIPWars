import test from 'node:test';import assert from 'node:assert/strict';
import {newCampaign,endDay} from '../src/rules.js';
import {weeklyDefinition,createWeeklyRun,saveRun} from '../src/weekly.js';
import {syncWars,warsResume,confirmedOfficial,verifyOfficialResume,CLASSIC,TOKEN,RECEIPT} from '../src/activity-resume.js';
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const now=Date.parse('2026-12-19T16:00:00Z'),d=weeklyDefinition(now);
test('Classic, practice, completed and current weekly expiry, without save changes',()=>{
 const s=store(),classic=newCampaign('existing','balanced'),raw=JSON.stringify(classic);
 s.setItem(CLASSIC,raw);const p=createWeeklyRun(d.week,'practice','p',now);saveRun(s,p,{start:true});
 let c=syncWars(s,'weekly-practice',now);assert.equal(c.resumeId,'weekly-practice');assert.equal(warsResume(s,c.resumeId,c.sourceKey,now).run.id,'p');
 assert.equal(warsResume(s,c.resumeId,c.sourceKey,Date.parse(d.endsAt)),null);
 c=syncWars(s,'classic',now);assert.equal(c.resumeId,'classic');assert.equal(s.getItem(CLASSIC),raw);
 assert.equal(warsResume(s,'classic','bad',now),null);
 s.setItem(CLASSIC,'bad');assert.equal(warsResume(s,'classic',CLASSIC,now),null);assert.equal(syncWars(s,null,now).resumeId,'weekly-practice');
});
test('official confirmation requires current valid attempt and same identity; no attempt creation',()=>{
 const s=store(),run=createWeeklyRun(d.week,'official','o',now),attempt={run,revision:0};
 assert.equal(confirmedOfficial(s,attempt,now),false);s.setItem(TOKEN,'a'.repeat(64));assert.equal(confirmedOfficial(s,attempt,now),true);
 const c=syncWars(s,'weekly-official',now);assert.equal(c.resumeId,'weekly-official');assert.equal(c.sourceKey,RECEIPT);
 assert.equal(verifyOfficialResume(s,{current:d,attempt},c,now),attempt);
 assert.equal(verifyOfficialResume(s,{current:d,attempt:null},c,now),null);
 assert.equal(verifyOfficialResume(s,{current:d,attempt:{...attempt,run:{...run,id:'other'}}},c,now),null);
 assert.equal(warsResume(s,c.resumeId,c.sourceKey,Date.parse(d.endsAt)),null);
 s.removeItem(TOKEN);assert.equal(warsResume(s,c.resumeId,c.sourceKey,now),null);assert.equal(syncWars(s,null,now),null);
});
test('storage unavailable never throws',()=>{const s={getItem(){throw Error()},setItem(){throw Error()},removeItem(){throw Error()}};assert.equal(syncWars(s),null);});
