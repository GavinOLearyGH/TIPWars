import test from 'node:test';
import assert from 'node:assert/strict';
import {newCampaign,performActivity,endDay,dailyMarket,performanceRating,simulateTournament,activityAvailability,validateSave,DAYS,getActivity,marketOffers,migrateSave,ACTIVITY_CATALOG,currentDecision,decisionForDay,decisionAvailability,resolveDecision,simulateCompetition,golfProfile,GOLF_HOLES,projectedGains,courseExperience,VERSION} from '../src/engine.js';
test('new campaign has valid resources and four dimensions',()=>{const s=newCampaign('test');assert.equal(s.day,1);assert.equal(s.time,8);assert.ok(validateSave(s));assert.deepEqual(Object.keys(s.stats),['stretch','strength','swing','skill'])});
test('resource accounting, overspending and overbooking',()=>{let s=newCampaign('accounting');let a=performActivity(s,'range');assert.equal(a.money,s.money-s.market.rates.range);assert.equal(a.time,s.time-3);assert.equal(a.energy,s.energy-20);assert.equal(s.time,8);assert.throws(()=>performActivity(performActivity(a,'nine'),'range'),/Not enough time/);assert.ok(activityAvailability({...s,money:0},'lesson'))});
test('job pays cash and consumes resources',()=>{let s=newCampaign('job'),a=performActivity(s,'job');assert.equal(a.money,s.money-s.market.rates.job);assert.equal(a.time,s.time-4);assert.equal(a.energy,s.energy-23)});
test('markets deterministic but change with day',()=>{assert.deepEqual(dailyMarket('seed',1),dailyMarket('seed',1));assert.notDeepEqual(dailyMarket('seed',1).rates,dailyMarket('seed',2).rates)});
test('full campaign ends after 30 days',()=>{let s=newCampaign('clock');for(let i=0;i<DAYS;i++){s=endDay(s);if(i<29)assert.equal(s.day,i+2)}assert.equal(s.phase,'complete');assert.equal(s.history.length,30);assert.equal(s.tournament.holes.length,36);assert.throws(()=>endDay(s),/complete/)});
test('same choices and seed reproduce outcomes',()=>{function run(){let s=newCampaign('replay');for(let i=0;i<30;i++){s=performActivity(s,'mobility');s=endDay(s)}return s}assert.deepEqual(run(),run())});
test('score totals reconcile',()=>{const t=simulateTournament(newCampaign('score'));assert.equal(t.holes.length,36);assert.equal(t.holes.reduce((n,h)=>n+h.score,0),t.score);assert.equal(t.holes.reduce((n,h)=>n+h.par,0),t.par);assert.equal(t.score-t.par,t.relative);assert.equal(t.first+t.second,t.score)});
test('development improves rating, fatigue hurts it',()=>{let s=newCampaign('perf'),improved={...s,stats:{stretch:70,strength:70,swing:70,skill:70}};assert.ok(performanceRating(improved)>performanceRating(s));assert.ok(performanceRating({...improved,fatigue:95})<performanceRating(improved))});
test('fitting may only be bought once',()=>{let s=newCampaign('fit');while(getActivity(s,'fitting').remaining===0)s=endDay(s);s=performActivity({...s,money:500},'fitting');assert.match(activityAvailability(s,'fitting'),/Already purchased/)})

test('scarce regular bookings cannot be bought twice when only one spot exists',()=>{const s=newCampaign('stock');s.market.stock.lesson=1;s.money=500;const a=performActivity(s,'lesson');assert.equal(getActivity(a,'lesson').remaining,0);assert.equal(activityAvailability(a,'lesson'),'Fully booked');assert.throws(()=>performActivity(a,'lesson'),/Fully booked/);assert.equal(getActivity(s,'lesson').remaining,1)});
test('inventory replenishes on next day independent of purchasing',()=>{const s=newCampaign('stock');const a=performActivity(s,'job');assert.equal(getActivity(a,'job').remaining,0);const n=endDay(a);assert.equal(getActivity(n,'job').remaining,1);assert.deepEqual(n.market,dailyMarket(s.seed,2))});
test('specials appear on day one, are limited, expire, and never appear in inactive list',()=>{let s=newCampaign('special');const special=s.market.specials.find(id=>ACTIVITY_CATALOG.find(a=>a.id===id).cost>0);assert.ok(special);assert.equal(getActivity(s,special).remaining,1);assert.ok(marketOffers(s).some(a=>a.id===special));s=performActivity({...s,money:1000},special);assert.equal(getActivity(s,special).remaining,0);assert.ok(!marketOffers(s).some(a=>a.id===special));let expired=false;for(let day=2;day<=30;day++){s=endDay(s);if(!s.market.specials.includes(special)){assert.equal(getActivity(s,special),null);assert.equal(activityAvailability(s,special),'Not offered today');expired=true;break}}assert.ok(expired)});
test('discounts and premium earnings are relative to normal catalogue prices',()=>{let s=newCampaign('offer');s.market.rates.range=12;s.market.rates.job=-120;assert.equal(getActivity(s,'range').value,50);assert.equal(getActivity(s,'range').deal,true);assert.equal(getActivity(s,'job').value,20);assert.ok(marketOffers(s).some(a=>a.id==='job'));s.market.rates.range=36;assert.equal(getActivity(s,'range').highPrice,true);assert.equal(getActivity(s,'range').value,-50)});
test('all 30 daily markets are deterministic, legal and refresh prices and offers',()=>{const seen=new Set(),rates=new Set();for(let d=1;d<=30;d++){const m=dailyMarket('week',d);assert.deepEqual(m,dailyMarket('week',d));for(const id of Object.keys(m.rates)){assert.ok(Number.isInteger(m.rates[id]));assert.ok(m.stock[id]===null||Number.isInteger(m.stock[id])&&m.stock[id]>=0)}for(const id of m.specials){seen.add(id);assert.equal(m.stock[id],1)}rates.add(m.rates.job);if(m.event.discount)assert.ok(m.stock[m.event.discount]>0)}assert.ok(seen.size>=3);assert.ok(rates.size>5)});
test('legacy active save preserves resources, event, prices and purchased actions',()=>{let s=performActivity(newCampaign('old'),'range');const old={...s,version:'0.1.0',market:{rates:Object.fromEntries(ACTIVITY_CATALOG.filter(a=>!a.special).map(a=>[a.id,s.market.rates[a.id]])),event:s.market.event,slots:{lesson:false}}};const m=migrateSave(old);assert.ok(validateSave(m));assert.equal(m.money,old.money);assert.equal(m.energy,old.energy);assert.equal(m.day,old.day);assert.deepEqual(m.actions,old.actions);assert.deepEqual(m.market.event,old.market.event);assert.equal(m.market.rates.range,old.market.rates.range);assert.equal(getActivity(m,'lesson').remaining,0);assert.equal(m.eventApplied,true);assert.equal(m.migrated,true);assert.equal(migrateSave({...old,phase:'complete'}),null)});
test('full mixed campaign cannot overspend resources and keeps all market actions replayable',()=>{for(let seed=0;seed<30;seed++){let s=newCampaign('mixed-'+seed);while(s.phase==='playing'){for(let i=0;i<4;i++){const options=ACTIVITY_CATALOG.filter(a=>!activityAvailability(s,a.id));if(!options.length)break;s=performActivity(s,options[(seed+s.day+i)%options.length].id);assert.ok(s.money>=0&&s.time>=0&&s.energy>=0&&s.energy<=100);for(const a of ACTIVITY_CATALOG){const v=getActivity(s,a.id);if(v&&v.remaining!==null)assert.ok(v.remaining>=0)}}s=endDay(s)}assert.equal(s.history.length,30);assert.equal(s.tournament.holes.length,36)}});

test('decision costs and effects are applied once, without changing market or actions',()=>{
 const s=newCampaign('decision'),d=currentDecision(s);assert.equal(d.id,'sponsor');
 const n=resolveDecision(s,'help');assert.equal(n.money,s.money+85);assert.equal(n.time,s.time-3);assert.equal(n.energy,s.energy-16);assert.equal(n.trainingLoad,7);
 assert.deepEqual(n.market,s.market);assert.deepEqual(n.actions,s.actions);assert.equal(n.decisions.length,1);assert.equal(s.decisions.length,0);
 assert.throws(()=>resolveDecision(n,'help'),/Already decided/);assert.throws(()=>resolveDecision({...s,time:2},'help'),/Not enough time/);assert.throws(()=>resolveDecision({...s,energy:0},'help'),/Not enough energy/);
});
test('ignored decisions expire, pass has no cost and both are logged',()=>{
 const s=newCampaign('decision');const n=endDay(s);assert.equal(n.decisions[0].option,'expired');
 const passed=resolveDecision(s,'decline');assert.equal(passed.money,s.money);assert.equal(passed.time,s.time);assert.equal(passed.energy,s.energy);assert.equal(endDay(passed).decisions.length,1);
});
test('invitation windows reproducible and competitions reconcile prizes and entry cost',()=>{
 for(let j=0;j<25;j++){const seed='competition-'+j,days=Array.from({length:30},(_,i)=>i+1).filter(d=>decisionForDay(seed,d)?.id==='competition');assert.equal(days.length,2);assert.ok(days[0]>=6&&days[0]<=10&&days[1]>=18&&days[1]<=22);assert.deepEqual(decisionForDay(seed,days[0]),decisionForDay(seed,days[0]));
 const s={...newCampaign(seed),day:days[0],money:500},r=simulateCompetition(s),n=resolveDecision(s,'enter');assert.deepEqual(n.decisions[0].result,r);assert.equal(n.money,s.money-45+r.prize);assert.equal(n.time,s.time-5);assert.equal(n.energy,s.energy-30);assert.equal(r.score-r.par,r.relative);assert.ok([0,55,110,180].includes(r.prize));
 assert.throws(()=>resolveDecision({...s,money:44},'enter'),/Not enough cash/);const better={...s,stats:Object.fromEntries(Object.keys(s.stats).map(k=>[k,95]))};assert.ok(simulateCompetition(better).score<=r.score);
 }
});
test('load builds with intensive activity, recovery lowers load and high load reduces development and readiness',()=>{
 const s=newCampaign('load'),hard=performActivity(s,'range');assert.ok(hard.trainingLoad>0);const loaded={...s,trainingLoad:80};assert.ok(performActivity(loaded,'range').stats.swing<hard.stats.swing);assert.ok(performActivity(loaded,'rest').trainingLoad<loaded.trainingLoad);assert.ok(performanceRating(loaded)<performanceRating(s));
 const idle=endDay({...s,trainingLoad:30});assert.equal(idle.trainingLoad,20);
});
test('seeded overload setback is deterministic, limits two days, and recovery helps prevent it',()=>{
 let found=false;for(let i=0;i<100;i++){let s={...newCampaign('overload-'+i),trainingLoad:100,time:0};const n=endDay(s);if(!n.setbackDays)continue;found=true;assert.deepEqual(n,endDay(s));assert.equal(n.setbackDays,2);assert.equal(n.time,6);assert.equal(n.consequences.length,1);
 let next=endDay({...n,trainingLoad:0});assert.equal(next.setbackDays,1);assert.equal(next.time,6);next=endDay(next);assert.equal(next.setbackDays,0);assert.equal(next.time,8);
 const recovered=endDay(performActivity({...s,time:4,trainingLoad:80},'rest'));assert.equal(recovered.setbackDays,0);break}assert.ok(found);
});
test('V0.2 active save migration preserves exact existing market, resources and history',()=>{
 const s=performActivity(newCampaign('migrate-v2'),'range');const old={...s,version:'0.2.0'};delete old.trainingLoad;delete old.setbackDays;delete old.decisions;delete old.consequences;
 const next=migrateSave(old);assert.ok(validateSave(next));for(const k of ['market','money','time','energy','fatigue','stats','history','actions','eventApplied'])assert.deepEqual(next[k],old[k]);assert.equal(next.trainingLoad,0);assert.equal(next.decisions.length,0);
});
test('mixed decisions and market actions remain deterministic and solvent over 30 days',()=>{
 function run(seed){let s=newCampaign(seed);while(s.phase==='playing'){const d=currentDecision(s);if(d){const o=d.options.find(o=>o.id!=='decline'&&!decisionAvailability(s,o.id));if(o)s=resolveDecision(s,o.id)}for(let i=0;i<3;i++){const a=ACTIVITY_CATALOG.find(a=>a.id!=='mobility'&&a.id!=='rest'&&!activityAvailability(s,a.id));if(!a)break;s=performActivity(s,a.id)}
 assert.ok(s.money>=0&&s.time>=0&&s.energy>=0&&s.energy<=100&&s.trainingLoad>=0&&s.trainingLoad<=100);s=endDay(s);assert.ok(validateSave(s))}return s}
 for(let i=0;i<15;i++){const s=run('mixed-v3-'+i);assert.equal(s.history.length,30);assert.deepEqual(s,run('mixed-v3-'+i))}
});

test('golf scoring stages, statistics and both rounds reconcile',()=>{
 for(let i=0;i<100;i++){const s=newCampaign('stages-'+i),t=simulateTournament(s);assert.deepEqual(t,simulateTournament(s));
 assert.equal(t.par,144);assert.equal(t.summary.fairwayChances,28);assert.equal(t.holes.length,36);
 for(const h of t.holes){assert.equal(h.score,h.approachStrokes+h.recoveryStrokes+h.putts+h.penalties);assert.equal(h.relative,h.score-h.par);assert.ok(h.score>=1&&h.putts>=0&&h.putts<=3);assert.equal(h.fairway===null,h.par===3);}
 for(const [key,predicate] of [['fairways',h=>h.fairway===true],['greens',h=>h.green],['scrambles',h=>h.scramble],['scrambleChances',h=>!h.green],['birdies',h=>h.relative===-1],['eagles',h=>h.relative<=-2],['bogeys',h=>h.relative===1],['doublePlus',h=>h.relative>=2]])assert.equal(t.summary[key],t.holes.filter(predicate).length);
 assert.equal(t.summary.putts,t.holes.reduce((n,h)=>n+h.putts,0));assert.equal(t.summary.penalties,t.holes.reduce((n,h)=>n+h.penalties,0));assert.equal(t.first+t.second,t.score);
 }
});
test('each dimension improves its intended playing strength and high fitness reduces late-round strain',()=>{
 const s=newCampaign('profile'),p=golfProfile(s);for(const [dimension,key] of [['stretch','stability'],['strength','drive'],['swing','accuracy'],['skill','touch']])assert.ok(golfProfile({...s,stats:{...s.stats,[dimension]:90}})[key]>p[key]);
 const fit={...s,stats:{...s.stats,stretch:90,strength:90}};
 assert.ok(golfProfile(fit,36).strain<golfProfile(s,36).strain);assert.ok(golfProfile(s,18).strain>golfProfile(s,1).strain);
 const bad={...s,energy:0,fatigue:90,trainingLoad:95,setbackDays:2};assert.ok(golfProfile(bad).accuracy<p.accuracy);assert.ok(golfProfile(bad).touch<p.touch);
});
test('paired-seed simulations reward all four dimensions and good condition in aggregate',()=>{
 const scores={baseline:0,stretch:0,strength:0,swing:0,skill:0,tired:0,ready:0},stats={};
 for(let i=0;i<250;i++){const s=newCampaign('balance-'+i);const b=simulateTournament(s);scores.baseline+=b.score;
 for(const d of ['stretch','strength','swing','skill']){const t=simulateTournament({...s,stats:{...s.stats,[d]:85}});scores[d]+=t.score;stats[d]??={fairways:0,greens:0,putts:0,reach:0};stats[d].fairways+=t.summary.fairways;stats[d].greens+=t.summary.greens;stats[d].putts+=t.summary.putts;stats[d].reach+=t.holes.filter(h=>h.reachable).length}
 scores.tired+=simulateTournament({...s,fatigue:85,energy:10,trainingLoad:90,setbackDays:2}).score;scores.ready+=simulateTournament({...s,fatigue:0,energy:100,trainingLoad:0}).score;}
 for(const d of ['stretch','strength','swing','skill'])assert.ok(scores[d]<scores.baseline,d);
 assert.ok(scores.tired>scores.baseline&&scores.ready<scores.baseline);assert.ok(stats.swing.fairways>stats.skill.fairways);assert.ok(stats.swing.greens>stats.skill.greens);assert.ok(stats.skill.putts<stats.swing.putts);assert.ok(stats.strength.reach>stats.skill.reach);
});
test('V0.3 active migration retains decisions, load, market and prior competition results',()=>{
 let s=resolveDecision(newCampaign('v3'),'help');s=endDay(s);const old={...s,version:'0.3.0',trainingLoad:68,setbackDays:1,consequences:[{day:2,id:'overload',duration:2}]};const next=migrateSave(old);
 assert.ok(validateSave(next));assert.deepEqual(next,{...old,version:VERSION,migrated:true});assert.deepEqual(old.decisions,next.decisions);
});
test('simulation does not mutate state and tournament is independent of competition runs',()=>{
 const s=newCampaign('immutable'),snapshot=structuredClone(s),first=simulateTournament(s);
 const c=simulateCompetition(s);assert.equal(c.holes.length,9);assert.equal(c.par,36);assert.equal(c.score,c.holes.reduce((n,h)=>n+h.score,0));assert.deepEqual(s,snapshot);assert.deepEqual(simulateTournament(s),first);
});

test('projected gains reconcile exactly and repeated daily development is less efficient',()=>{
 const s=newCampaign('preview'),a={...s,energy:100};const g1=projectedGains(a,'range').swing,n=performActivity(a,'range');assert.equal(Math.round((n.stats.swing-a.stats.swing)*10)/10,g1);
 const g2=projectedGains(n,'range').swing;assert.ok(g2<g1);
 const fresh={...n,day:n.day+1};assert.ok(projectedGains(fresh,'range').swing>g2);
 const second=performActivity(n,'range');assert.equal(Math.round((second.stats.swing-n.stats.swing)*10)/10,g2);
});
test('repeated recovery keeps restoration but confidence only rises on first session',()=>{
 const s={...newCampaign('rest-test'),energy:10,fatigue:70,confidence:50};const a=performActivity(s,'rest'),b=performActivity(a,'rest');
 assert.equal(a.confidence,52);assert.equal(b.confidence,52);assert.ok(b.fatigue<a.fatigue&&b.energy>a.energy);
});
test('course experience rewards play and competitive exposure, with a hard cap',()=>{
 const s=newCampaign('course-xp'),a=performActivity(s,'nine');assert.equal(courseExperience(s),0);assert.equal(courseExperience(a),1);
 const d={...s,decisions:[{id:'competition',result:{score:36}}]};assert.equal(courseExperience(d),2.5);assert.ok(golfProfile(d).accuracy>golfProfile(s).accuracy);
 const max={...s,actions:Array.from({length:25},()=>({id:'nine'}))};assert.equal(courseExperience(max),12);
});
test('V0.4 migration preserves active campaign unchanged except version and migration flag',()=>{
 const s=performActivity(newCampaign('legacy-v4'),'mobility'),old={...s,version:'0.4.0'};assert.deepEqual(migrateSave(old),{...old,version:VERSION,migrated:true});
});
