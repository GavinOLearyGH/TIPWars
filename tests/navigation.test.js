import test from 'node:test';
import assert from 'node:assert/strict';
import {newCampaign} from '../src/rules.js';
import {weeklyDefinition,createWeeklyRun,applyWeeklyCommand,WEEKLY_PREFIX,V14_WEEKLY_PREFIX} from '../src/weekly.js';
test('homepage, offline/practice and shared navigation preserve Classic saves',async()=>{
 const local=new Map(),elements=new Map();
 const app={html:'',set innerHTML(v){this.html=v;elements.clear()},get innerHTML(){return this.html},querySelectorAll(){return []}};
 const el=id=>{if(id==='app')return app;if(!app.html.includes('id="'+id+'"')&&![...elements.values()].some(e=>e.innerHTML.includes('id="'+id+'"')))return null;if(!elements.has(id))elements.set(id,{innerHTML:'',querySelectorAll(){return id==='filters'?(this.buttons??=[...app.html.matchAll(/<button data-filter="([^"]+)"/g)].map(m=>({dataset:{filter:m[1]}}))):id==='activities'?(this.focusButtons??=[...this.innerHTML.matchAll(/data-action="([^"]+)"(?: data-focus="([^"]+)")?([^>]*)>/g)].filter(m=>!/\bdisabled\b/.test(m[3])).map(m=>({dataset:{action:m[1],focus:m[2]}}))):[]},style:{},scrollIntoView(){}});return elements.get(id)};
 globalThis.document={getElementById:el,querySelector:()=>null};
 globalThis.localStorage={getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k),get length(){return local.size},key:i=>[...local.keys()][i]};
 globalThis.window={scrollTo(){}};let approve=true;globalThis.confirm=()=>approve;globalThis.alert=msg=>{throw Error(msg)};
 const state=newCampaign('classic-save');state.attemptId='classic';local.set('tipwars.v05.save',JSON.stringify(state));
 const d=weeklyDefinition();let attempt=null,online=false;
 globalThis.fetch=async(url,options)=>{
  if(!online)throw Error('Offline');let data=options?.body?JSON.parse(options.body):null;
  if(data?.action==='start')attempt={name:data.name,revision:0,run:createWeeklyRun(d.week,'official','server-attempt')};
  if(data?.action==='command'){attempt={...attempt,revision:attempt.revision+1,run:applyWeeklyCommand(attempt.run,data.command)}}
  const result=data?{attempt,current:d}:{current:d,definition:d,entries:attempt?.run.game.phase==='complete'?[{name:attempt.name,rank:1,score:attempt.run.game.tournament.score,relative:attempt.run.game.tournament.relative}]:[]};
  return new Response(JSON.stringify(result),{headers:{'Content-Type':'application/json'}});
 };
 const tick=()=>new Promise(r=>setTimeout(r,0));
 const readOnly=()=>{
  assert.match(app.html,/<div class="golfer-tile">/);
  assert.doesNotMatch(app.html,/intel-demands/);
  assert.doesNotMatch(app.html,/data-dimension|data-jump|clear-dimension|readiness-recovery|boost-link|tap a dimension|Tap a strength/);
  const adviser=app.html.match(/<section class="championship-intel tip-adviser">.*?<\/section>/)?.[0]||'';
  const event=app.html.match(/<section class="event [^"]+">.*?<\/section>/)?.[0]||'';
  assert.doesNotMatch(adviser,/<small>Day \d+<\/small>/);
  assert.doesNotMatch(event,/tip-opportunities|Scheduled opportunities/);
  if(adviser.includes('tip-opportunities'))assert.equal((app.html.match(/class="tip-opportunities"/g)||[]).length,1);
  assert.doesNotMatch(app.html.match(/<section class="bottom".*?<\/section>/)?.[0]||'',/\d+h left/);
  assert.match(app.html,/id="all-locations"/);assert.match(app.html,/id="offers"/);assert.match(app.html,/data-filter="home"/);
 };

 await import('../src/app.js');
 assert.match(app.html,/Weekly Challenge/);assert.match(app.html,/Resume Classic/);
 assert.ok(app.html.indexOf('id="classic-entry"')<app.html.indexOf('id="weekly-entry"'));
 assert.ok(app.html.indexOf('id="weekly-entry"')<app.html.indexOf('id="my-campaigns"'));
 assert.match(app.html,/<button type="button" class="home-mode-card classic-card" id="classic-entry">/);
 assert.match(app.html,/<button type="button" class="home-mode-card weekly-card" id="weekly-entry">/);
 assert.match(app.html,/Day 1 of 30 · Campaign in progress/);assert.match(app.html,/V0\.26\.2<\/span>/);
assert.match(app.html,/<header class="tip-app-header"/);assert.match(app.html,/<span class="tip-app-header__mark"/);
 assert.match(app.html,/<span class="tip-app-header__name">TIP<strong>Wars<\/strong><\/span><span class="tip-app-header__descriptor">Golf Strategy Simulation<\/span>/);
 assert.match(app.html,/<\/header>\s*<div class="home-intro"><p class="pillar-label">TIP Games · Play the Game\.<\/p>/);
 assert.match(app.html,/Build your golfer.<br>Master your strategy./);assert.match(app.html,/<svg viewBox="0 0 24 26"[^>]+aria-hidden="true"/);assert.match(app.html,/stroke="currentColor"/);assert.doesNotMatch(app.html,/tip-crest-field|tip-crest\.png/);assert.match(app.html,/30 virtual days · 36 holes · About 15 min/);assert.match(app.html,/Same starting conditions · One official attempt/);assert.match(app.html,/Compete against other players\./);assert.match(app.html,/id="how-to-play"/);assert.doesNotMatch(app.html,/One championship. One starting point. Your strategy./);assert.match(app.html,/Closes Sunday · 6 PM ET/);
 const classic=local.get('tipwars.v05.save');
 const menu=el('tip-products-toggle'),panel=el('tip-product-navigation');assert.equal(panel.hidden,true);menu.onclick();assert.equal(panel.hidden,false);el('appHeader').onkeydown({key:'Escape',preventDefault(){}});assert.equal(panel.hidden,true);assert.match(app.html,/aria-current="page"><span>TIPWars/);assert.equal(local.get('tipwars.v05.save'),classic);
 el('how-to-play').onclick();assert.match(app.html,/<header class="tip-app-header"/);assert.match(app.html,/How to Play/);assert.match(app.html,/Get started in three steps/);assert.match(app.html,/You manage the golfer; the game simulates the championship/);assert.match(app.html,/Everyone starts with the same golfer, starting cash, time, energy, attributes and initial opportunities/);assert.match(app.html,/same championship/);assert.match(app.html,/Unlimited unranked practice/);assert.match(app.html,/Sunday at 6 PM ET/);assert.match(app.html,/Days 1, 8, 16 and 24/);assert.match(app.html,/standard or specialist preparation/);assert.match(app.html,/extra \$8 and 1 hour/);assert.match(app.html,/36-hole championship/);assert.equal(local.get('tipwars.v05.save'),classic);el('home-back').onclick();assert.match(app.html,/Resume Classic/);
 const oldBest=JSON.stringify({score:136,relative:-8,seed:'old-best'});local.set('tipwars.v20.best',oldBest);
 el('classic-new').onclick();assert.match(app.html,/Choose your starting golfer/);assert.ok(app.html.indexOf('id="start"')<app.html.indexOf('class="seed-options"'));assert.equal((app.html.match(/name="profile"/g)||[]).length,4);assert.match(app.html,/Test strategies and beat your personal best/);assert.match(app.html,/Natural Talent/);assert.match(app.html,/Base cash <b>\$280/);assert.match(app.html,/Confidence <b>57/);assert.match(app.html,/profile-balanced[^>]*checked/);el('profile-talent').checked=true;el('profile-talent').onchange();el('seed').value='new';approve=false;el('start').onclick();assert.equal(local.get('tipwars.v05.save'),classic);el('home-back').onclick();approve=true;
 el('weekly-entry').onclick();await tick();assert.match(el('weekly-board').innerHTML,/unavailable/);assert.match(app.html,/6 PM ET/);assert.match(app.html,/One championship. One starting point. Your strategy./);assert.match(app.html,/One official attempt per browser identity/);
 el('weekly-practice').onclick();assert.match(app.html,/WEEKLY · PRACTICE/);assert.doesNotMatch(app.html,/tip-products-toggle/);assert.match(app.html,/TIP Says/);assert.match(app.html,/Championship intelligence/);assert.match(app.html,/id="tip-briefing"/);assert.match(app.html,/Next report · Day 8/);assert.doesNotMatch(app.html,/Final forecast/);el("tip-briefing-close").onclick();assert.doesNotMatch(app.html,/id="tip-briefing"/);
 readOnly();
 const all=el('activities').innerHTML;assert.match(all,/Mobility Session/);assert.match(all,/Range Practice/);assert.ok(all.indexOf('Mobility Session')<all.indexOf('Recovery Session'));assert.ok(all.indexOf('Earn Cash')<all.indexOf('Part-Time Shift'));assert.ok(all.indexOf('Earn Cash')>all.indexOf('Range Practice'));assert.match(app.html,/Price: low to high/);
 const homeFilter=el('filters').querySelectorAll('button').find(b=>b.dataset.filter==='home');homeFilter.onclick();assert.match(app.html,/data-filter="home" aria-pressed="true"/);assert.match(el('activities').innerHTML,/Mobility Session/);assert.doesNotMatch(el('activities').innerHTML,/Range Practice/);
 el('offers').onclick();assert.match(app.html,/id="offers" class="all-locations active"/);el('all-locations').onclick();assert.match(el('activities').innerHTML,/Range Practice/);
 el('advance').onclick();el('reset').onclick();el('weekly-menu-entry').onclick();online=true;el('home-back').onclick();el('weekly-menu-entry').onclick();await tick();
 el('weekly-player-name').value='Gavin';await el('weekly-official').onclick();assert.match(app.html,/WEEKLY · OFFICIAL/);
 const booking=el('activities').querySelectorAll('[data-action]').find(b=>b.dataset.action==='range'&&!b.dataset.focus);
 assert.ok(booking?.onclick);booking.onclick();await tick();
 assert.equal(attempt.run.game.actions.at(-1).id,'range');assert.equal(attempt.run.game.uiFeedback,undefined);
 assert.match(app.html,/Range Practice completed/);assert.doesNotMatch(el('activities').innerHTML,/activity-receipt/);assert.match(el('activities').innerHTML,/data-action="range" data-completed="1"/);
 for(let day=1;day<=30;day++){readOnly();if([1,8,16,24].includes(day)){assert.ok(el("tip-briefing-close"));el("tip-briefing-close").onclick();assert.doesNotMatch(app.html,/id="tip-briefing"/)}el('advance').onclick();await tick()}
 assert.match(app.html,/ROUND 1 OF 2/);el('round-two').onclick();assert.match(app.html,/Official result posted to shared leaderboard/);assert.match(app.html,/<header class="tip-app-header"/);assert.match(app.html,/Campaign insights/);assert.match(app.html,/Try this in Classic or unranked practice/);assert.match(app.html,/Campaign details/);assert.ok(app.html.indexOf('id="same-seed"')<app.html.indexOf('Campaign details'));
 assert.equal(local.get('tipwars.v05.save'),classic);assert.equal(local.has('tipwars.v05.history'),false);
 const ledger=JSON.parse(local.get((d.version==="0.14.0"?V14_WEEKLY_PREFIX:WEEKLY_PREFIX)+d.week));assert.equal(ledger.official,null);assert.equal(ledger.practice.game.day,2);
 el('same-seed').onclick();await tick();assert.match(el('weekly-board').innerHTML,/Gavin/);assert.match(el('shared-entry').innerHTML,/VIEW OFFICIAL RESULT/);
 el('home-back').onclick();el('classic-entry').onclick();assert.match(app.html,/CLASSIC · V0\.26/);assert.match(app.html,/<header class="top"><div class="brand product-brand"><svg class="tip-crest"/);
 assert.doesNotMatch(app.html,/Campaign insights/);assert.match(app.html,/Specialist preparation/);
 el("tip-briefing-close").onclick();assert.match(el("activities").innerHTML,/Specialist options · \$8|Specialist options · \+\$8/);assert.match(el("activities").innerHTML,/STANDARD/);assert.match(el("activities").innerHTML,/65% of normal development/);
 const focus=el("activities").querySelectorAll("[data-action]").find(b=>b.dataset.focus==="pace");
 assert.ok(focus?.onclick);focus.onclick();assert.equal(JSON.parse(local.get("tipwars.v05.save")).actions.at(-1).focus,"pace");assert.match(app.html,/Putting pace/);assert.doesNotMatch(el("activities").innerHTML,/activity-receipt/);assert.match(el("activities").innerHTML,/data-completed="1"/);assert.match(app.html,/Today’s development/);
 for(let day=1;day<=30;day++){readOnly();if(day===8){assert.match(app.html,/id="tip-briefing"/);assert.match(app.html,/Next report · Day 16/)}if(day===24){assert.match(app.html,/id="tip-briefing"/);assert.match(app.html,/Final conditions confirmed/)}if([8,16,24].includes(day)){el('tip-briefing-close').onclick();assert.doesNotMatch(app.html,/id="tip-briefing"/);el('all-locations').onclick();assert.doesNotMatch(app.html,/id="tip-briefing"/)}else assert.doesNotMatch(app.html,/id="tip-briefing"/);el('advance').onclick();}
 assert.match(app.html,/ROUND 1 OF 2/);assert.doesNotMatch(app.html,/Campaign insights/);el('round-two').onclick();
 assert.match(app.html,/Campaign insights/);assert.match(app.html,/Replay the same seed to test your strategy/);assert.match(app.html,/REPLAY SAME SEED/);
 assert.match(app.html,/Competitive sharpness/);assert.match(app.html,/Training consolidation/);assert.match(app.html,/matching holes/);assert.match(app.html,/Same golfer, specialist effects off/);assert.match(app.html,/36-hole scorecard/);assert.match(app.html,/Your development/);assert.equal((app.html.match(/class="golf-scorecard"/g)||[]).length,4);assert.equal((app.html.match(/aria-label="\d+ strokes,/g)||[]).length,36);assert.doesNotMatch(app.html,/<p>stretch:/);
 assert.equal(local.get('tipwars.v20.best'),oldBest);assert.ok(local.get('tipwars.v25.best'));
 el('same-seed').onclick();assert.match(app.html,/Day 1/);
 el('reset').onclick();el('classic-new').onclick();el('profile-veteran').checked=true;el('profile-veteran').onchange();el('seed').value='profile-selection';el('start').onclick();const chosen=JSON.parse(local.get('tipwars.v05.save'));assert.equal(chosen.profile,'veteran');assert.equal(chosen.seed,'profile-selection');assert.deepEqual(chosen.stats,{stretch:35,strength:38,swing:41,skill:59});

 // First-time state is derived from existing saved data, not a new storage flag.
 for(const k of ['tipwars.v05.save','tipwars.v05.history','tipwars.v25.best'])local.delete(k);
 el('reset').onclick();assert.match(app.html,/Classic Mode/);assert.doesNotMatch(app.html,/Personal best · Rules V0.25/);assert.match(app.html,/id="how-to-play"/);
});


