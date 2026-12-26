import {classicReadback,practiceReadback,classicCompletion,practiceCompletion,officialCompletion,recordWars} from './daily-touch.js?v=0.26.3';
import {syncWars,warsResume,confirmedOfficial,verifyOfficialResume,TOKEN} from './activity-resume.js?v=1.1.0';
import {FEEDBACK_KEY,recordFor,transitionRecord,dailyChanges,formatDelta} from './decision-feedback.js?v=0.26';
import {productHeader,bindProductNavigation} from './product-shell.js?v=1.1.0-daily-preview-core040';
import {competitionSharpness} from './readiness.js?v=0.25';
import {consolidationSummary} from './consolidation.js?v=0.25';
import {specialistReview,reviewRecord,specialistTip} from './campaign-review.js?v=0.25';
import {hasSpecialists,SPECIALTIES,SPECIALTY_MAX,specialtyLevels,focusOptions,specialtyGain,focusPremium} from './specialists.js?v=0.25';
import {externalSummary} from './external.js?v=0.25';
import {UI_VERSION,campaignProgress,scoreBreakdown,revealStage,DEVELOPMENT_LINKS,activityBoost,championshipReadiness,championshipAnalysis,campaignInsights,tipMessage,tipReview,reportObservation,pendingReportDay,courseObservation} from './experience.js?v=0.26.3';
import {scorecardMarkup,decisionTimelineMarkup} from './results-view.js?v=0.17.3';
import {groupMarket,completedSessions} from './market-view.js?v=0.26.1';
import {updateHistory,previousCampaign} from './history.js?v=0.8';
import {newCampaign,performActivity,endDay,performanceRating,getActivity,activityAvailability,ACTIVITY_CATALOG,STARTING_PROFILES,LOCATIONS,validateSave,marketOffers,migrateSave,DAYS,currentDecision,decisionAvailability,resolveDecision,golfProfile,projectedGains,courseExperience,rulesLabel,VERSION,opportunityNews,opportunitySummary,campaignContext,sponsorPreview,strategySummary,championshipIntelligence,hasChampionship} from './rules.js?v=0.25';
import {weeklyDefinition,definitionFor,createWeeklyRun,applyWeeklyCommand,officialEligible,readWeek,validRun,saveRun,weeklyReceipt,VIEW_KEY,WEEKLY_PREFIX,V14_WEEKLY_PREFIX,LEGACY_WEEKLY_PREFIX} from './weekly.js?v=0.25';
import {getBoard,resumeShared,startShared,sendCommand,getReveal,setReveal} from './shared-weekly.js?v=0.25';
let mode='classic',weeklyRun=null,sharedSession=null,sharedBusy=false;
const $=id=>document.getElementById(id);let game=null,selection='all',decisionCollapsed=false;const KEY='tipwars.v05.save',BEST='tipwars.v20.best',V25_BEST='tipwars.v25.best',V24_BEST='tipwars.v24.best',V23_BEST='tipwars.v23.best',V19_BEST='tipwars.v19.best',V18_BEST='tipwars.v18.best',V17_BEST='tipwars.v17.best',V14_BEST='tipwars.v14.best',V10_BEST='tipwars.v10.best',V09_BEST='tipwars.v09.best',V08_BEST='tipwars.v08.best',OLD_BEST='tipwars.v05.best',LEGACY='tipwars.v04.save',MIGRATED='tipwars.v05.migrationChecked',HISTORY='tipwars.v05.history';
const safe=txt=>String(txt).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+n.toLocaleString('en-US'),sign=n=>n>0?'+'+n:String(n);
function bestKey(g){return (!g||g.version===VERSION)?V25_BEST:g?.version==='0.24.0'?V24_BEST:g?.version==='0.23.0'?V23_BEST:g?.version==='0.5.0'?OLD_BEST:g?.version==='0.8.0'?V08_BEST:g?.version==='0.9.0'?V09_BEST:g?.version==='0.10.0'?V10_BEST:g?.version==='0.14.0'?V14_BEST:g?.version==='0.17.0'?V17_BEST:g?.version==='0.18.0'?V18_BEST:g?.version==='0.19.0'?V19_BEST:BEST}
function savedBest(g){try{return JSON.parse(localStorage.getItem(bestKey(g)))}catch{return null}}
function advertise(preferred){try{syncWars(localStorage,preferred)}catch{}}
function officialConfirmed(attempt,preferred){try{confirmedOfficial(localStorage,attempt);syncWars(localStorage,preferred)}catch{}}
function store(){if(mode==='weekly'&&sharedSession){if(game.uiReveal)setReveal(sharedSession.run.id,game.uiReveal);officialConfirmed(sharedSession,'weekly-official');return}if(mode==='weekly'&&weeklyRun){weeklyRun={...weeklyRun,game};saveRun(localStorage,weeklyRun);advertise('weekly-practice');return}if(game){game.attemptId??=newAttemptId();localStorage.setItem(KEY,JSON.stringify(game));advertise('classic')}}
function load(){try{const v=JSON.parse(localStorage.getItem(KEY));if(validateSave(v)){game=v;store();return true}if(!localStorage.getItem(MIGRATED)){const previous=localStorage.getItem(LEGACY);const old=JSON.parse(previous??(localStorage.getItem('tipwars.v04.migrationChecked')?null:(localStorage.getItem('tipwars.v03.save')??(localStorage.getItem('tipwars.v03.migrationChecked')?null:(localStorage.getItem('tipwars.v02.save')??(localStorage.getItem('tipwars.v02.migrationChecked')?null:localStorage.getItem('tipwars.v01.save')))))));game=migrateSave(old);localStorage.setItem(MIGRATED,'1');if(game){store();return true}}}catch{}return false}

function newAttemptId(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)}
function freshSeed(){return Date.now().toString(36)+'-'+Math.floor(Math.random()*99999)}
function startCampaign(seed,profile,version=VERSION){mode='classic';weeklyRun=null;sharedSession=null;setView({mode:'classic'});game=newCampaign(seed,profile,version);selection='all';decisionCollapsed=false;store();render();window.scrollTo(0,0)}
function savedHistory(){try{const h=JSON.parse(localStorage.getItem(HISTORY));return Array.isArray(h)?h:[]}catch{return []}}
function resultRecord(g){return {...reviewRecord(g),...(competitionSharpness(g)?{sharpness:competitionSharpness(g).value}:{}),id:g.attemptId,version:g.version,seed:g.seed,profile:g.profile,score:g.tournament.score,relative:g.tournament.relative,stats:{...g.stats},rating:g.tournament.rating,first:g.tournament.first,second:g.tournament.second,fatigue:g.fatigue,energy:g.energy,load:g.trainingLoad,experience:courseExperience(g),competitions:g.decisions.filter(d=>d.result).length,date:new Date().toISOString()}}
function recordResult(g){const record=resultRecord(g),{history,prior}=updateHistory(savedHistory(),record);localStorage.setItem(HISTORY,JSON.stringify(history));return {prior,previous:previousCampaign(history,record)}}
function historyMarkup(expanded=false){const h=savedHistory();if(!h.length)return '';return `<details class="campaign-history" ${expanded?"open":""}><summary>Recent campaigns (${h.length})</summary><div class="history-list">${h.map((r,i)=>`<div><span><b>${safe(STARTING_PROFILES.find(p=>p.id===r.profile)?.name||r.profile)}</b><small>Rating ${r.rating??"—"} · Rules ${rulesLabel({version:r.version??"0.5.0"})} · Seed: ${safe(r.seed)}</small></span><strong>${sign(r.relative)}</strong><button type="button" data-history="${i}">${(r.version??"0.5.0")===VERSION?"Replay":"Replay "+rulesLabel({version:r.version??"0.5.0"})}</button></div>`).join('')}</div></details>`}
function bindHistory(){const h=savedHistory();for(const b of $('app').querySelectorAll('[data-history]'))b.onclick=()=>{const r=h[Number(b.dataset.history)];if(r&&canReplaceClassic())startCampaign(r.seed,r.profile,r.version??"0.5.0")}}

function setView(value){localStorage.setItem(VIEW_KEY,JSON.stringify(value))}
function openWeekly(){game=null;weeklyRun=null;sharedSession=null;mode='weekly';setView({mode});weeklyLobby();window.scrollTo(0,0)}
function classicSave(){try{const v=JSON.parse(localStorage.getItem(KEY));return validateSave(v)?v:null}catch{return null}}
function canReplaceClassic(){const saved=classicSave();return !saved||(saved.phase==='complete'&&revealStage(saved)==='final')||confirm('Replace your unfinished Classic campaign? Your weekly attempts and campaign history will not be affected.')}
function openClassic(){mode='classic';weeklyRun=null;sharedSession=null;game=null;setView({mode});selection='all';decisionCollapsed=false;if(!load())classicSetup();else render();window.scrollTo(0,0)}
function openClassicSetup(){mode='classic';weeklyRun=null;sharedSession=null;game=null;setView({mode:'classic-setup'});classicSetup();window.scrollTo(0,0)}
function home(){advertise();game=null;weeklyRun=null;sharedSession=null;mode='home';setView({mode});splash();window.scrollTo(0,0)}
function formatWeek(week){return new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(week+'T00:00:00Z'))}
function formatWeeklyRange(d){
 const first=new Date(d.week+'T00:00:00Z'),last=new Date(first.getTime()+6*86400000);
 return first.getUTCMonth()===last.getUTCMonth()?formatWeek(d.week)+'–'+last.getUTCDate():formatWeek(d.week)+' – '+formatWeek(last.toISOString().slice(0,10));
}
function formatWeeklyClose(d){return 'Closes Sunday, '+new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'}).format(new Date(d.endsAt))+' · 6 PM ET'}
function weeklyRecords(){const weeks=new Set([weeklyDefinition().week]);for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);for(const prefix of [WEEKLY_PREFIX,V14_WEEKLY_PREFIX,LEGACY_WEEKLY_PREFIX])if(key?.startsWith(prefix)&&/^\d{4}-\d{2}-\d{2}$/.test(key.slice(prefix.length)))weeks.add(key.slice(prefix.length))}return [...weeks].sort().reverse().map(week=>readWeek(localStorage,week))}
function crestOutline(){return '<svg class="tip-crest" viewBox="0 0 24 26" width="24" height="26" aria-hidden="true" focusable="false"><path d="M3 2.5 Q7.5 5.2 12 2.5 Q16.5 5.2 21 2.5 V13 C21 17.8 18.3 20.2 12 24 C5.7 20.2 3 17.8 3 13 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'}
function productBrand(subtitle='Golf Strategy Simulation',heading=false){const tag=heading?'h1':'div';return `<div class="brand product-brand">${crestOutline()}<div class="brand-copy"><${tag} class="brand-name">TIP<span>Wars</span></${tag}><small>${subtitle}</small></div></div>`}
function screenHeader(title){return `${productHeader()}<div class="normal-title-row"><h1 class="menu-title">${title}</h1><button class="ghost" id="home-back">← Home</button></div>`}
function mayLeaveMenu(){const profile=document.querySelector?.('input[name=profile]:checked')?.value;const draft=$('seed')?.value?.trim()||$('weekly-player-name')?.value?.trim()||(profile&&profile!==STARTING_PROFILES[0].id);return !draft||confirm('Leave this setup? Your saved campaigns and history will remain, but unstarted setup choices may be lost.')}
function bindShell(){bindProductNavigation(document,{home,mayLeave:mayLeaveMenu})}
function bindHomeBack(){bindShell();$('home-back').onclick=home}
function runStatus(run){return run.game.phase==='complete'?'Score '+run.game.tournament.score+' ('+scoreText(run.game.tournament.relative)+')':'Day '+run.game.day+' / 30'}
function campaignsScreen(){
 mode='campaigns';game=null;weeklyRun=null;sharedSession=null;setView({mode});const classic=classicSave(),h=savedHistory(),weeks=weeklyRecords(),best=savedBest();
 const list=weeks.flatMap(l=>['official','practice'].filter(kind=>validRun(l[kind],l.week,kind)).map(kind=>l[kind]));
 $('app').innerHTML=`<section class="menu-screen">${screenHeader('My Campaigns')}<section class="menu-card"><h2>Classic Mode</h2>${best?`<p class="menu-meta">Personal best · Rules V0.25: <b>${best.score} (${scoreText(best.relative)})</b></p>`: ''}${classic?`<div class="menu-record"><div><b>${classic.phase==='playing'?'In progress':'Last campaign'}</b><small>${safe(STARTING_PROFILES.find(p=>p.id===classic.profile)?.name||classic.profile)} · ${classic.phase==='playing'?'Day '+classic.day+'/30':'Score '+classic.tournament.score}</small></div><button class="ghost" id="classic-record">${classic.phase==='playing'?'Resume':'View'}</button></div>`:''}${h.length?historyMarkup(true):'<p>No completed Classic campaigns yet.</p>'}</section><section class="menu-card"><h2>Weekly Challenge</h2>${list.length?list.map((run,i)=>`<div class="menu-record"><div><b>Week of ${safe(formatWeek(run.week))} · ${run.kind==='official'?'Local prototype':'Practice'}</b><small>${runStatus(run)} · Unranked</small></div><button class="ghost" data-week-record="${i}">${run.game.phase==='complete'?'View':'Resume'}</button></div>`).join(''):'<p>No weekly attempts yet.</p>'}${weeks.filter(l=>l.practiceBest).map(l=>`<p class="menu-meta">Week of ${safe(formatWeek(l.week))} · Practice best: ${l.practiceBest.score} (${scoreText(l.practiceBest.relative)})</p>`).join('')}</section><p class="fine">Local campaign records. Official server-verified results appear in the Weekly Challenge leaderboard. Practice records show the latest attempt and best score for each week.</p></section>`;
 bindHomeBack();bindHistory();if($('classic-record'))$('classic-record').onclick=openClassic;for(const b of $('app').querySelectorAll('[data-week-record]'))b.onclick=()=>{const run=list[Number(b.dataset.weekRecord)];if(run)resumeWeekly(run)};window.scrollTo(0,0)
}
function howToPlay(){
 mode='help';game=null;weeklyRun=null;sharedSession=null;setView({mode});
 $('app').innerHTML=`<section class="menu-screen help-screen">${screenHeader('How to Play')}
 <p class="help-intro">TIPWars is a golf strategy game, not a shot-by-shot golf game. You manage the golfer; the game simulates the championship. Can you build the best preparation and shoot the lowest score? A campaign takes about 15 minutes.</p>
 <section class="menu-card help-quickstart"><h2>Get started in three steps</h2><ol><li><b>Choose your golfer.</b> In Classic Mode, pick one of four starting golfers with different strengths, weaknesses and budgets.</li><li><b>Plan your 30 virtual days.</b> Spend time and money on training, practice, coaching, course play, work and recovery. Adapt to opportunities and championship reports.</li><li><b>Test your strategy.</b> Your golfer plays a simulated 36-hole championship across two 18-hole rounds. Review the scorecard and campaign insights, then play again to improve.</li></ol></section>
 <section class="menu-card"><h2>Choose your mode</h2><h3>Classic Mode — start here</h3><p>Play anytime, with unlimited campaigns. Experiment without using an official attempt. Try to beat your personal best, or replay the same golfer and campaign seed to compare strategies under the same conditions.</p><h3>Weekly Challenge</h3><p>Compete against other players in our open weekly championship. Everyone starts with the same golfer, starting cash, time, energy, attributes and initial opportunities, and plays the same championship. Your decisions determine how you develop and which opportunities you earn.</p><p>Classic and practice campaigns save on this device; official attempts use the shared service. Opening Weekly Challenge does not use an official attempt. One official attempt each week per browser identity. Resume your attempt anytime before Sunday at 6 PM ET. Only server-verified results count on the shared leaderboard; lowest score wins and ties share a position. Unlimited unranked practice is available on the same challenge.</p></section>
 <section class="menu-card"><h2>Manage each day</h2><ul><li><b>Time:</b> normally 8 hours a day. Activities and commitments use that time; unused hours do not carry over.</li><li><b>Cash:</b> pay for training and equipment, earn money through work, and look for discounts.</li><li><b>Energy:</b> activities use energy; plan recovery and rest. Unlike time, cash and energy carry across days.</li></ul><p>Browse the Development Market, compare activities and prices, and watch for limited offers, scheduled opportunities and unexpected events. End Day when you are ready to move on.</p><p>Selecting an activity completes it immediately. The button shows sessions completed today; ADD + completes another session if available. Check the resource and golfer headers for actual changes. Outlined values highlight the latest change; the smaller campaign gain remains separate. Open Today’s development for net changes since the day opened. Overnight changes are shown separately.</p></section>
 <section class="menu-card"><h2>Develop your golfer</h2><p>Train four foundations: Stretch, Strength, Swing and Skill. These build playing strengths such as stability, power, accuracy and touch.</p><p>In current Classic rules, eligible activities offer standard or specialist preparation. Standard practice builds broader attributes. Specialist practice costs an extra $8 and 1 hour and trades some general gains for a specific skill. A specialist is not automatically better: its value depends on the championship and what you give up to take it.</p><p>Course play builds experience that helps championship accuracy and touch in Classic, without directly raising golfer rating. In current Classic rules, coaching is most valuable when followed by relevant practice; recent range or short-game practice can then be applied during course play. Repeated coaching without reinforcement has diminishing returns, and these opportunities fade over several days.</p><p>In V0.25 Classic rules, competitive sharpness is separate from golfer rating. Recent golf practice and course play keep your game sharp; long breaks can leave you rusty. Heavy late training can still leave you tired. Build your foundations early, then find your own balance of rehearsal and recovery before the championship.</p></section>
 <section class="menu-card"><h2>Manage your condition</h2><p>Training harder is not always better. Energy, fatigue, confidence, form and training load affect preparation and performance. High training load can cause setbacks even when your energy is high.</p><p>Overnight recovery is free. Mobility and dedicated recovery also cost cash (base prices $8 and $12) and time. Balance training and recovery so your golfer arrives ready to play.</p></section>
 <section class="menu-card"><h2>Listen to TIP</h2><p>Championship intelligence arrives on Days 1, 8, 16 and 24. TIP observes the course and conditions rather than telling you what to train. Read each briefing before dismissing it; it will not stay on the daily screen.</p><p>In current Classic rules, forecasts can change before the championship, and the two rounds may have different conditions. Adapt your plan as new information arrives.</p></section>
 <section class="menu-card"><h2>Play the championship</h2><p>After Day 30, reveal two simulated 18-hole rounds. Your preparation, condition and the championship conditions influence the result. There is no additional training between rounds.</p><p>Review your scorecard, campaign insights and development to learn what worked. Golfer rating measures development and condition; it is not a predicted score. Your golfer attributes, ratings and readiness are simulated game metrics, not measurements of real-life golf performance. Replay the seed in Classic to test a different strategy.</p></section>
 </section>`;bindHomeBack();window.scrollTo(0,0)
}
function resumeWeekly(run){advertise('weekly-practice');sharedSession=null;mode='weekly';weeklyRun=run;game=run.game;selection='all';decisionCollapsed=false;setView({mode,week:run.week,kind:run.kind});render();window.scrollTo(0,0)}
function beginWeekly(kind){try{const d=weeklyDefinition();const run=createWeeklyRun(d.week,kind,newAttemptId());saveRun(localStorage,run,{start:true});resumeWeekly(run)}catch(e){alert(e.message);weeklyLobby()}}
function resumeOnline(attempt){
 officialConfirmed(attempt,'weekly-official');
 sharedSession=attempt;weeklyRun=attempt.run;mode='weekly';game=structuredClone(weeklyRun.game);
 if(game.phase==='complete')game.uiReveal=getReveal(weeklyRun.id)||'round1';
 selection='all';decisionCollapsed=false;setView({mode:'shared-weekly',week:weeklyRun.week});render();window.scrollTo(0,0)
}
async function sharedAction(command,label){
 if(sharedBusy||!sharedSession)return;
 sharedBusy=true;const attempt=sharedSession,view=$('app');
 const buttons=[...view.querySelectorAll('[data-action],[data-decision],#advance')];for(const button of buttons)button.disabled=true;
 try{
  const result=await sendCommand(attempt,command,newAttemptId());
  if(command.type==='end')void recordWars(officialCompletion(attempt,result,command,new Date().toISOString()));
  if(sharedSession!==attempt)return;
  const next=result.attempt;if(!next)throw Error('Attempt not found');
  sharedSession=next;weeklyRun=next.run;
  if(label)applyChoice(structuredClone(next.run.game),label,command.type==='activity'?command.id:null);
  else{advanceFeedback(structuredClone(next.run.game));decisionCollapsed=false;if(game.phase==='complete')game.uiReveal='round1';store();render();window.scrollTo(0,0)}
 }catch(e){
  if(sharedSession===attempt){officialConfirmed(null);alert('Could not confirm the action. Reconnect to resume your server-saved attempt. '+e.message);openWeekly()}
 }finally{sharedBusy=false}
}
function boardMarkup(entries){
 return entries.length?'<div class="shared-board"><table><thead><tr><th scope="col">Pos</th><th scope="col">Player</th><th scope="col">Score</th><th scope="col">To par</th></tr></thead><tbody>'+entries.map(r=>'<tr><td>'+r.rank+'</td><th scope="row">'+safe(r.name)+'</th><td>'+r.score+'</td><td>'+scoreText(r.relative)+'</td></tr>').join('')+'</tbody></table></div>':'<p>No official scores yet. Be the first to post a result.</p>';
}
function weeklyLobby(){
 const d=weeklyDefinition(),l=readWeek(localStorage,d.week),start=newCampaign(d.seed,d.profile,d.version),c=campaignContext(start),practice=l.practice,canPractice=validRun(practice,d.week,'practice');
 const practiceStatus=canPractice&&(practice.game.phase==='playing'||revealStage(practice.game)==='round1')?(practice.game.phase==='complete'?'Practice championship · Round 2 to reveal':'Practice in progress · Day '+practice.game.day):l.practiceBest?'Practice best: '+l.practiceBest.score+' ('+scoreText(l.practiceBest.relative)+')':'Unlimited unranked attempts';
 $('app').innerHTML=`<section class="menu-screen">${screenHeader('Weekly Challenge')}<section class="menu-card weekly-card"><h2 id="weekly-date">${formatWeeklyRange(d)}</h2><p id="weekly-close">${formatWeeklyClose(d)}</p><p>One championship. One starting point. Your strategy.</p><p>Compete against other TIPWars players. Every competitor starts with the same golfer, budget, available time, energy and initial conditions, and plays the same championship. Your decisions shape how you prepare.</p><div class="weekly-start-info" id="weekly-start"><b>${safe(STARTING_PROFILES.find(p=>p.id===d.profile).name)} · ${safe(c.name)}</b><p>${safe(c.description)}</p><p>Starting cash <b>${money(start.money)}</b> · Energy <b>${Math.round(start.energy)}/100</b></p><p>30 days · 36 holes · Foundations 45 each</p>${start.version===VERSION?'<p>Championship: <b>'+safe(championshipIntelligence(start.seed,1).name)+'</b></p>':''}</div><p>One official attempt per browser identity. Finish before Sunday at 6 PM ET to qualify for the shared leaderboard.</p><div class="menu-status"><span>Official attempt</span><b id="shared-status" aria-live="polite">Connecting…</b></div><div id="shared-entry"><button class="primary" disabled>START OFFICIAL ATTEMPT</button></div></section><section class="menu-card"><h2>Weekly Leaderboard</h2><p>One shared leaderboard. Lowest score wins; ties share a position.</p><div id="weekly-board" aria-live="polite"><p>Connecting…</p></div><button class="ghost mode-button" id="board-refresh">REFRESH LEADERBOARD</button><button class="menu-text-button" id="board-previous">Last week’s results</button></section><section class="menu-card"><h2>Practice</h2><p>Try the same challenge without using your official attempt.</p><p>${practiceStatus}</p><button class="ghost mode-button" id="weekly-practice">${canPractice&&(practice.game.phase==='playing'||revealStage(practice.game)==='round1')?'RESUME PRACTICE':'PRACTICE THIS WEEK'}</button>${canPractice&&(practice.game.phase==='playing'||revealStage(practice.game)==='round1')?'<button class="menu-text-button" id="weekly-reset-practice">Start new practice</button>':''}</section><p class="fine">Rules ${rulesLabel(start)} · One official attempt per browser identity. Keep your browser data to resume. Finish before Sunday at 6 PM ET. Practice and previous local prototype results are unranked.</p></section>`;
 bindHomeBack();
 $('weekly-practice').onclick=()=>canPractice&&(practice.game.phase==='playing'||revealStage(practice.game)==='round1')?resumeWeekly(practice):beginWeekly('practice');
 if($('weekly-reset-practice'))$('weekly-reset-practice').onclick=()=>{if(confirm('Replace the unfinished practice campaign?'))beginWeekly('practice')};
 const status=$('shared-status'),entry=$('shared-entry'),board=$('weekly-board'),refresh=$('board-refresh'),previous=$('board-previous');
 let current=d,showPrevious=false,busy=false;
 const live=()=>$('shared-status')===status;
 async function loadBoard(){
  if(busy)return;busy=true;refresh.disabled=true;
  try{
   const data=await getBoard(showPrevious?new Date(Date.parse(current.week+'T00:00:00Z')-604800000).toISOString().slice(0,10):undefined);
   if(!live())return;
   if(data.current.week!==current.week){weeklyLobby();return}
   current=data.current;board.innerHTML='<p class="menu-meta">Week of '+safe(formatWeek(data.definition.week))+' · '+data.entries.length+' official result'+(data.entries.length===1?'':'s')+'</p>'+boardMarkup(data.entries);
  }catch{if(live())board.innerHTML='<p>Shared leaderboard unavailable. Please try again.</p>'}
  finally{busy=false;refresh.disabled=false}
 }
 refresh.onclick=()=>{if(status.textContent==='Not connected'){weeklyLobby();return}loadBoard()};
 previous.onclick=()=>{showPrevious=!showPrevious;previous.textContent=showPrevious?'This week’s leaderboard':'Last week’s results';loadBoard()};
 (async()=>{
  try{
   const data=await getBoard();if(!live())return;
   current=data.current;board.innerHTML=boardMarkup(data.entries);
   if(current.week!==d.week){$('weekly-date').textContent=formatWeeklyRange(current);$('weekly-close').textContent=formatWeeklyClose(current);const initial=newCampaign(current.seed,current.profile,current.version),context=campaignContext(initial);$('weekly-start').innerHTML='<b>Balanced Amateur · '+safe(context.name)+'</b><p>'+safe(context.description)+'</p><p>Starting cash <b>'+money(initial.money)+'</b> · Energy <b>'+Math.round(initial.energy)+'/100</b></p><p>30 days · 36 holes · Foundations 45 each</p>'}
   const response=await resumeShared(current.week);if(!live())return;
   const attempt=response.attempt;
   officialConfirmed(attempt);
   if(attempt){
    status.textContent=attempt.run.game.phase==='complete'?'Official result posted':'Day '+attempt.run.game.day+'/30';
    entry.innerHTML='<button class="primary" id="weekly-official">'+(attempt.run.game.phase==='complete'?'VIEW OFFICIAL RESULT':'RESUME OFFICIAL ATTEMPT')+'</button>';
    $('weekly-official').onclick=()=>resumeOnline(attempt);
   }else{
    status.textContent='One official attempt available';
    entry.innerHTML='<div class="setup menu-setup"><label>Leaderboard name<input id="weekly-player-name" maxlength="24" autocomplete="nickname" placeholder="Your name"></label><button class="primary" id="weekly-official">START OFFICIAL ATTEMPT</button></div>';
    $('weekly-official').onclick=async()=>{
     const name=$('weekly-player-name').value.trim();
     if(name.length<2){alert('Enter your leaderboard name.');return}
     if(!confirm('Start your one official attempt this week? You can pause and resume, but cannot restart.'))return;
     const button=$('weekly-official');button.disabled=true;
     try{const result=await startShared(current.week,name);if(live())resumeOnline(result.attempt)}catch(e){if(live()){status.textContent=e.message;button.disabled=false}}
    }
   }
  }catch{if(live()){officialConfirmed(null);status.textContent='Not connected';entry.innerHTML='<p>Official play requires the shared service. Practice is available below.</p><button class="ghost mode-button" id="shared-retry">TRY AGAIN</button>';$('shared-retry').onclick=weeklyLobby;board.innerHTML='<p>Shared leaderboard unavailable. No local scores are ranked.</p>'}}
 })();
}
function weeklyAction(command,next,label){if(mode!=='weekly'){if(label)applyChoice(next,label,command.type==='activity'?command.id:null);return}weeklyRun=applyWeeklyCommand(weeklyRun,command);if(label)applyChoice(weeklyRun.game,label,command.type==='activity'?command.id:null);else advanceFeedback(weeklyRun.game)}
function splash(){
 const classic=classicSave(),active=classic?.phase==='playing',pending=classic?.phase==='complete'&&revealStage(classic)==='round1',d=weeklyDefinition(),ledger=readWeek(localStorage,d.week),practice=ledger.practice,pa=validRun(practice,d.week,'practice'),activeWeekly=pa&&(practice.game.phase==='playing'||revealStage(practice.game)==='round1')?practice:null;
 const weeklyStatus='Closes Sunday · 6 PM ET';
 const count=savedHistory().length+weeklyRecords().reduce((n,l)=>n+['official','practice'].filter(k=>validRun(l[k],l.week,k)&&l[k].game.phase==='complete').length,0);
 const classicTitle=active?'Resume Classic':pending?'Resume Championship':'Classic Mode';
 const classicDetail=active?'Day '+classic.day+' of 30 · Campaign in progress':pending?'Round 2 to reveal':'Develop your golfer. Beat your best.';
 const weeklyTitle=activeWeekly?'Resume Weekly Practice':'Weekly Challenge';
 const weeklyDetail=activeWeekly?(activeWeekly.game.phase==='complete'?'Round 2 to reveal':'Day '+activeWeekly.game.day+' of 30 · Unranked practice'):'Compete against other players.';
 $('app').innerHTML=`<section class="menu-screen home-screen">
 ${productHeader()}
 <div class="home-intro"><p class="pillar-label">TIPGames · Play the Game.</p><h1 class="home-tagline">Build your golfer.<br>Master your strategy.</h1><p class="home-explainer">Manage training, recovery, time and money to prepare for a simulated championship.</p><p class="home-format">30 virtual days · 36 holes · About 15 min</p></div>
 <div class="home-mode-group"><button type="button" class="home-mode-card classic-card" id="classic-entry"><span class="home-mode-copy"><strong class="home-mode-title">${classicTitle}</strong><span class="home-mode-detail">${classicDetail}</span>${active?`<span class="home-mode-progress" aria-hidden="true"><i style="width:${classic.day/30*100}%"></i></span>`:pending?'':'<span class="home-mode-meta">Play anytime · Unlimited campaigns</span>'}</span><span class="home-mode-chevron" aria-hidden="true">›</span></button>${active||pending?'<button class="menu-text-button home-mode-secondary" id="classic-new">New campaign</button>':classic?'<button class="menu-text-button home-mode-secondary" id="classic-last">View last result</button>':''}</div>
 <div class="home-mode-group"><button type="button" class="home-mode-card weekly-card" id="weekly-entry"><span class="home-mode-copy"><strong class="home-mode-title">${weeklyTitle}</strong><span class="home-mode-detail">${weeklyDetail}</span>${activeWeekly?'':'<span class="home-mode-meta">Same starting conditions · One official attempt</span>'}<span class="home-weekly-window"><span>${formatWeeklyRange(d)}</span><span>${weeklyStatus}</span></span></span><span class="home-mode-chevron" aria-hidden="true">›</span></button>${activeWeekly?'<button class="menu-text-button home-mode-secondary" id="weekly-menu-entry">Weekly competition &amp; leaderboard</button>':''}</div>
 <div class="home-utilities"><button class="menu-record-button" id="my-campaigns"><strong>My Campaigns${count?' ('+count+')':''}</strong><span aria-hidden="true">›</span></button><button class="menu-record-button" id="how-to-play"><strong>How to Play</strong><span aria-hidden="true">›</span></button></div>
 <footer class="home-footer"><span>V${UI_VERSION}</span><p class="master-brand">The Irish Par · Golf. Beyond the Course.</p></footer></section>`;
 bindShell();$('weekly-entry').onclick=()=>activeWeekly?resumeWeekly(activeWeekly):openWeekly();if($('weekly-menu-entry'))$('weekly-menu-entry').onclick=openWeekly;$('classic-entry').onclick=()=>active||pending?openClassic():openClassicSetup();if($('classic-new'))$('classic-new').onclick=openClassicSetup;if($('classic-last'))$('classic-last').onclick=openClassic;$('my-campaigns').onclick=campaignsScreen;$('how-to-play').onclick=howToPlay;
}
function classicSetup(){
 let selected=STARTING_PROFILES[0].id;
 const descriptions={balanced:'Even foundations in every area.',talent:'Strong swing, but less cash and mobility.',grinder:'Power and ball striking; weaker short game.',veteran:'Excellent touch; less power and mobility.'};
 $('app').innerHTML=`<section class="menu-screen classic-setup-screen">${screenHeader('Classic Mode')}<section class="menu-card profile-panel"><fieldset class="profile-choices"><legend>Choose your starting golfer</legend><p class="setup-brief">Test strategies and beat your personal best. Play anytime.</p><div class="profile-grid">${STARTING_PROFILES.map(p=>`<label class="profile-option"><input type="radio" name="profile" id="profile-${p.id}" value="${p.id}" ${p.id===selected?'checked':''}><span class="profile-card"><strong class="profile-name">${safe(p.name)}</strong><span class="profile-description">${safe(descriptions[p.id]||p.subtitle)}</span><span class="profile-stats">${Object.entries(p.stats).map(([k,v])=>`<span class="profile-stat"><span>${safe(DEVELOPMENT_LINKS[k].label)} <b>${v}</b></span><span class="profile-track" aria-hidden="true"><i style="width:${v}%"></i></span></span>`).join('')}</span><span class="profile-funds"><span>Base cash <b>${money(p.money)}</b></span><span>Confidence <b>${p.confidence}</b></span></span></span></label>`).join('')}</div></fieldset><p class="profile-note">Starting circumstances may adjust your cash and condition.</p></section><section class="classic-launch"><button class="primary" id="start">START CAMPAIGN</button><details class="seed-options"><summary>Campaign seed (optional)</summary><label><small>Reuse a seed to reproduce campaign conditions.</small><input id="seed" maxlength="48" placeholder="Fresh seed if left blank" autocomplete="off"></label></details></section></section>`;
 bindHomeBack();
 for(const p of STARTING_PROFILES)$('profile-'+p.id).onchange=()=>{if($('profile-'+p.id).checked)selected=p.id};
 $('start').onclick=()=>{if(canReplaceClassic())startCampaign($('seed').value.trim()||freshSeed(),selected)};
}
function bar(name,value,max=100){return `<div class="meter"><span>${name}</span><div class="track"><div style="width:${Math.min(100,Math.max(0,value/max*100))}%"></div></div><b>${Math.round(value)}</b>${highlight(name.toLowerCase())}</div>`}
function nav(){return `<header class="top">${productBrand((mode==='weekly'?'WEEKLY · '+(sharedSession?'OFFICIAL':weeklyRun.kind==='official'?'LOCAL TEST':'PRACTICE'):'CLASSIC')+' · V'+UI_VERSION+(game&&game.version!==VERSION?' · RULES '+rulesLabel(game):''))}<button class="ghost" id="reset">Home</button></header>`}

function circumstanceMarkup(g){
 const c=campaignContext(g);if(!c)return '';
 const detail=g.day===1?c.description:c.next===g.day?'Today: 2h lost to your commitment.':c.next!==undefined&&c.next-g.day<=2?'Day '+c.next+': 2h lost to your commitment.':'';
 return '<p class="condition-hint"><b>'+safe(c.name)+'</b>'+ (detail?' · '+safe(detail):'')+'</p>';
}
const REPORT_READ='tipwars.tip.briefings.v1';
const seenInSession=new Map();
function reportKey(g){return mode+':'+(weeklyRun?.id||g.attemptId||g.seed+':'+g.profile)}
function seenReports(g){
 const key=reportKey(g);
 try{return [...new Set([...(JSON.parse(localStorage.getItem(REPORT_READ)||'{}')[key]||[]),...(seenInSession.get(key)||[])])]}catch{return seenInSession.get(key)||[]}
}
function markReportSeen(g){
 const key=reportKey(g),seen=[...new Set([...seenReports(g),g.day])];seenInSession.set(key,seen);
 try{const all=JSON.parse(localStorage.getItem(REPORT_READ)||'{}');all[key]=seen;localStorage.setItem(REPORT_READ,JSON.stringify(all))}catch{}
}
function championshipMarkup(g,final=false){
 const intel=hasChampionship(g)?championshipIntelligence(g.seed,final?30:g.day,g.version):null;
 if(final){
  if(!intel)return '';
  return `<section class="championship-intel intel-final"><details class="intel-disclosure"><summary>Championship intelligence</summary><div class="intel-content"><h2>${safe(intel.name)}</h2><p>Day 1 · ${safe(courseObservation(intel))}</p>${intel.reports.map(r=>`<p class="intel-report"><b>Day ${r.day} · ${safe(r.label)}</b><br>${safe(reportObservation(r.text))}</p>`).join('')}${intel.layout?'<h3>Course layout · Par 72</h3><div class="course-layout">'+intel.layout.map(h=>'<div><b>'+h.number+'</b><span>Par '+h.par+'</span><span>'+safe(h.label)+'</span></div>').join('')+'</div>':''}</div></details></section>`;
 }
 const news=opportunityNews(g),tip=tipMessage(g,null,news,null,courseExperience(g));
 const e=g.market.external;
 const external=e?'<div class="tip-opportunity"><p class="tip-opportunity-label">Market update · Today</p><p class="tip-opportunity-name">'+safe(e.title)+'</p><p class="tip-opportunity-terms">'+safe(e.text+(e.protectedIds.length?' Your reserved booking is still available.':''))+'</p></div>':'';
 const notices=newsMarkup(g,news,external);
 const pending=intel&&pendingReportDay(g.day,seenReports(g));
 const latest=intel?.reports.at(-1);
 const observation=pending===1?courseObservation(intel):latest?reportObservation(latest.text):'';
 const report=pending?`<dialog id="tip-briefing" class="tip-briefing" aria-labelledby="tip-briefing-title"><div class="intel-heading"><span>TIP Says</span><small>Day ${g.day}</small></div><h2 id="tip-briefing-title">Championship intelligence</h2><p class="briefing-course">${safe(intel.name)}</p><p class="briefing-observation">“${safe(observation)}”</p><p class="intel-next">${intel.next?'Next report · Day '+intel.next:'Final conditions confirmed'}</p><button class="primary" id="tip-briefing-close" autofocus>BACK TO CAMPAIGN →</button></dialog>`:'';
 return (tip.text||notices?`<section class="championship-intel tip-adviser"><div class="intel-heading"><span>TIP Says</span></div>${tip.text?`<p class="tip-message">“${safe(tip.text)}”</p>`:''}${notices}</section>`:'')+report;
}
function bindBriefing(g){
 const dialog=$('tip-briefing');if(!dialog)return;
 const dismiss=()=>{markReportSeen(g);dialog.close?.();render()};
 $('tip-briefing-close').onclick=dismiss;
 dialog.oncancel=event=>{event.preventDefault();dismiss()};
 dialog.showModal?.();
}
function newsMarkup(g,news,external=''){
 if(!news.length&&!external)return '';
 return '<div class="tip-opportunities" aria-label="Scheduled opportunities">'+news.map(n=>{
  const today=n.day===g.day,used=today&&(n.kind==='competition'?g.decisions.some(d=>d.day===g.day&&d.option==='enter'):g.actions.some(a=>a.day===g.day&&a.id===n.id));
  const label=used?'Used today':today?'Today':n.day===g.day+1?'Tomorrow':'Day '+n.day;
  const quote=n.cost<0?'Earn '+money(-n.cost):money(n.cost);
  const source=n.kind==='referral'?'Sponsor follow-up':n.kind==='invite'?'Invite earned · '+n.from:n.kind==='competition'?'Competition notice':'Market news';
  const reason=today&&!used?(n.kind==='competition'?decisionAvailability(g,'enter'):activityAvailability(g,n.id)):null;
  const need=reason?' · '+reason:!today&&n.cost>g.money?' · '+money(n.cost-g.money)+' more needed':today&&!used&&campaignContext(g)?' · leaves '+(g.time-n.time)+'h, '+money(g.money-n.cost):'';
  const conflicts=campaignContext(g)?.days.includes(n.day)&&!today?' · 6h available that day (before setbacks)':'';
  return '<div class="tip-opportunity"><p class="tip-opportunity-label">'+safe(source)+' · '+safe(label)+'</p><p class="tip-opportunity-name">'+safe(n.name)+'</p><p class="tip-opportunity-terms">'+safe(quote)+' · '+n.time+'h · '+n.energy+' energy'+safe(need+conflicts)+(['invite','referral'].includes(n.kind)?' · 1 spot':'')+'</p></div>';
 }).join('')+external+'</div>';
}
function planningRecap(g){
 const a=opportunitySummary(g);if(!a)return '';
 return '<p>Announced opportunities used: <b>'+a.captured+'/'+a.planned+'</b> · Earned invitations used: <b>'+a.used+'/'+a.earned+'</b></p>'+(a.referral?'<p>Sponsor follow-up: <b>'+(a.referral.used?'Taken':'Passed / missed')+'</b></p>':'');
}
function renderDecision(g){
 const d=currentDecision(g);if(!d)return '';const referral=sponsorPreview(g);
 if(d.result){const r=d.result.result;return `<div class="decision-result" role="status"><strong>${safe(d.title)} · ${safe(d.result.label)}</strong>${r?`<p>Score ${r.score} (${sign(r.relative)} vs par ${r.par}) · Prize ${money(r.prize)} · Confidence ${sign(r.confidence)} · Form ${sign(r.form)}</p>`:''}</div>`}
 return `<details class="decision" ${decisionCollapsed?"":"open"}><summary>Decision · ${safe(d.title)} <span class="decision-prompt">Choose today</span></summary><p>${safe(d.description)}</p><div class="decision-options">${d.options.map(o=>{const reason=decisionAvailability(g,o.id);return `<button class="decision-option ${o.id==='decline'?'pass':''}" data-decision="${o.id}" ${reason?'disabled':''}><strong>${safe(o.label)}</strong><span>${safe(o.description)}${referral&&o.id==='help'?' Also unlocks a $125 paid shift on day '+referral.day+' (4h, 20 energy).':''}</span>${reason?`<span class="decision-unavailable">${safe(reason)}</span>`:""}</button>`}).join('')}</div><p class="decision-note">One choice today. Use your resources here or keep them for the market. Unanswered offers expire at End Day.</p></details>`;
}
function loadStatus(g){const label=g.trainingLoad>=65?'High · setback risk':g.trainingLoad>=40?'Building':'Manageable';return `<div class="load-status ${g.trainingLoad>=65?'high':''}"><span>Training load <b>${Math.round(g.trainingLoad)}/100</b>${highlight('trainingLoad')}</span><span>${label}</span></div>${g.setbackDays?`<p class="setback-note" role="status">Training setback · 6h/day for ${g.setbackDays} ${g.setbackDays===1?'day':'days'} including today; reduced gains. Recovery reduces load.</p>`:''}`}


function performanceRecap(t){
 const s=t.summary,ratio=(n,d)=>d?`${n}/${d}`:'—';
 const metrics=[['Fairways hit',ratio(s.fairways,s.fairwayChances)],['Greens in regulation',ratio(s.greens,t.holes.length)],['Scrambling',ratio(s.scrambles,s.scrambleChances)],['Putts',s.putts],['Penalty strokes',s.penalties],['Birdies / Eagles',s.birdies+' / '+s.eagles]];
 return `<section class="performance-recap"><div class="performance-grid">${metrics.map(([name,value])=>`<div><small>${name}</small><strong>${value}</strong></div>`).join('')}</div><p>${s.bogeys} ${s.bogeys===1?"bogey":"bogeys"} · ${s.doublePlus} ${s.doublePlus===1?"double or worse":"doubles or worse"} · ${t.first===t.second?'Both rounds scored equally.':t.second<t.first?'Stronger second round.':'Stronger first round.'}</p></section>`
}


const scoreText=n=>n===0?'E':sign(n);
function startingSnapshot(g){const s=newCampaign(g.seed,g.profile,g.version);return {rating:performanceRating(s),stats:s.stats}}
function progressMarkup(g,final=false){
 const p=campaignProgress(g,startingSnapshot(g),performanceRating(g));
 const lo=Math.min(0,...p.points.map(x=>x.rating)),hi=Math.max(100,...p.points.map(x=>x.rating)),scale=hi-lo||1;
 const last=p.points.at(-1),first=p.points[0];
 return `<details class="progress-detail"><summary>${final?'Your development':'Campaign progress'} <span class="progress-gain">${sign(p.ratingGain)} rating</span></summary><p class="progress-phase">${p.phase} · day ${g.day}/30</p><div class="development-grid">${p.dimensions.map(d=>`<div><span>${d.label}</span><b>${Math.round(d.start)} → ${Math.round(d.current)}</b><small>${sign(d.gain)}</small><div class="development-bar"><i style="width:${Math.max(0,Math.min(100,d.start/99*100))}%"></i><i style="width:${Math.max(0,Math.min(100-d.start/99*100,d.gain/99*100))}%"></i></div></div>`).join('')}</div><div class="trend-heading"><span>Rating over the campaign</span><b>${first.rating} → ${last.rating}</b></div><div class="rating-trend" role="img" aria-label="Rating from ${first.rating} at start to ${last.rating} on day ${last.day}">${p.points.map(x=>`<i style="height:${Math.max(2,(x.rating-lo)/scale*100)}%" title="${x.day===0?'Start':'Day '+x.day}: ${x.rating}"></i>`).join('')}</div><div class="trend-heading"><small>Start</small><small>${g.phase==='complete'?'Day 30':'Day '+g.day}</small></div><p>Rating summarizes development and condition; it is not a predicted score.</p></details>`
}
function conditionHint(g){
 const notes=[];
 if(g.setbackDays)notes.push('Setback limits time and training gains.');
 else if(g.trainingLoad>=65)notes.push('High load: a setback is possible if load stays high after overnight recovery.');
 else if(g.trainingLoad>40&&campaignContext(g))notes.push('Accumulated load adds playing strain even with full energy and zero fatigue. Recovery lowers load.');
 else if(g.fatigue>=25)notes.push('Fatigue is reducing training gains and playing readiness.');
 else if(g.energy<35)notes.push('Energy is low. Recovery or ending the day restores energy.');
 else if(g.day>=27)notes.push('Prepare for the championship: current condition affects both rounds.');
 if(!notes.length)return '';
 return `<p class="condition-hint">${safe(notes.join(' '))}</p>`
}

function sharpnessLine(g){const sharp=competitionSharpness(g);return sharp?'<div class="experience-line">Competitive sharpness <b>'+sharp.value+'/100</b>'+highlight('sharpness')+'</div>':''}
function readinessMarkup(g){
 const r=championshipReadiness(g,golfProfile),sharp=competitionSharpness(g);
 const note=g.day===30?'Final day: no overnight recovery before the championship. Higher strain reduces playing strengths.':r.issues.length?r.issues.join(' '):'Higher strain reduces playing strengths. Protect energy and manage fatigue.';
 return `<div class="readiness"><div class="readiness-head"><b>Championship readiness</b><strong class="${r.level==='Fresh'?'fresh':r.level==='High strain'?'high':''}">${r.level}</strong></div><div class="readiness-line"><span>Playing strain · opening → final hole</span><b>${r.opening.strain} → ${r.closing.strain}</b></div>${sharp?`<div class="readiness-line"><span>Competitive sharpness</span><b class="${sharp.level==='Sharp'?'fresh':''}">${sharp.level} · ${sharp.value}/100</b>${highlight('sharpness')}</div>`:''}<p>${safe(note)}${g.day===30&&r.issues.length?' '+safe(r.issues.join(' ')):''}</p></div>`
}
function strategyMarkup(g){
 const c=campaignContext(g),allocation=strategySummary(g);if(!c)return '';
 return '<p>Campaign circumstances: <b>'+safe(c.name)+'</b> · '+safe(c.description)+'</p>'+ (allocation.length?'<p>Time invested: '+allocation.map(([k,h])=>safe(k)+' <b>'+h+'h</b>').join(' · ')+'</p>':'');
}
function roundAnalysisMarkup(t){
 const a=championshipAnalysis(t.holes);
 const rows=a.components.map(c=>`<tr><th scope="row">${c.label}</th><td>${c.first}</td><td>${c.second}</td><td class="${c.delta>0?'score-over':c.delta<0?'score-under':''}">${sign(c.delta)}</td></tr>`).join('');
 return `<section class="round-analysis">${t.roundConditions?'<p>Round 1 · '+safe(t.roundConditions[0])+' · Round 2 · '+safe(t.roundConditions[1])+'</p>':''}<p class="round-verdict">${a.delta===0?'Both rounds took the same strokes.':a.delta>0?`Round 2 cost ${a.delta} more ${a.delta===1?'stroke':'strokes'}.`:`Round 2 saved ${-a.delta} ${a.delta===-1?'stroke':'strokes'}.`}</p><table><thead><tr><th scope="col">Strokes</th><th scope="col">R1</th><th scope="col">R2</th><th scope="col">Change</th></tr></thead><tbody>${rows}<tr class="analysis-total"><th scope="row">Total</th><td>${a.first.score}</td><td>${a.second.score}</td><td>${sign(a.delta)}</td></tr></tbody></table><div class="round-metrics"><span>Greens <b>${a.first.greens}/18 → ${a.second.greens}/18</b></span><span>Scrambling <b>${a.first.scrambles}/${a.first.missedGreens} → ${a.second.scrambles}/${a.second.missedGreens}</b></span><span>Playing strain <b>${a.first.openingStrain} → ${a.second.closingStrain}</b></span></div><p>Strain reduces playing strengths as holes accumulate. The stroke breakdown shows what happened, not how many strokes fatigue alone caused. Seeded variation also matters.</p></section>`
}
function comparisonMarkup(g,previous){
 if(!previous)return '';
 const t=g.tournament,sameRules=(previous.version??"0.5.0")===g.version,same=sameRules&&previous.seed===g.seed&&previous.profile===g.profile;
 const now=reviewRecord(g);
 const extra=[['Championship','championship'],['Surface','surface'],['Round weather','weather'],['Specialist sessions','specialistSessions'],['Extra specialist cash','specialistCash','money'],['Extra specialist time','specialistHours','hours'],['Booked time','bookedHours','hours'],['Booking spend','bookedSpend','money'],['Remaining cash','cashLeft','money'],['Fairways','fairways'],['Greens','greens'],['Scrambling','scrambling'],['Putts','putts'],['Penalties','penalties']].filter(([,k])=>now[k]!=null||previous[k]!=null).map(([label,k,format])=>{const fmt=v=>v==null?null:format==='money'?money(v):format==='hours'?v+'h':v;return [label,fmt(previous[k]),fmt(now[k])]});
 const rows=[['Score',previous.score,t.score],['Rating',previous.rating,t.rating],...((previous.sharpness!=null||competitionSharpness(g))?[['Competitive sharpness',previous.sharpness,competitionSharpness(g)?.value]]:[]),['Fatigue',previous.fatigue,Math.round(g.fatigue)],['Energy',previous.energy,Math.round(g.energy)],['Training load',previous.load,Math.round(g.trainingLoad)],['Course experience',previous.experience,courseExperience(g)],...Object.keys(g.stats).map(k=>[dimensionTitle(k),previous.stats?.[k]===undefined?undefined:Math.round(previous.stats[k]),Math.round(g.stats[k])]),...extra];
 const delta=t.relative-previous.relative;
 return `<section class="campaign-comparison"><p class="round-verdict">${delta===0?'Same score':`${Math.abs(delta)} ${Math.abs(delta)===1?'stroke':'strokes'} ${delta<0?'better':'worse'}`} · ${same?'Same seed & golfer':!sameRules?'Different rules versions':'Different campaign conditions'}</p><table><thead><tr><th scope="col">Metric</th><th scope="col">Previous</th><th scope="col">Now</th></tr></thead><tbody>${rows.map(([label,before,now])=>`<tr><th scope="row">${label}</th><td>${safe(before??'—')}</td><td>${safe(now??'—')}</td></tr>`).join('')}</tbody></table><p>${same?'The same seed and profile face the same random draws; different choices can change the result.':!sameRules?'Rules changed; score differences are not a controlled comparison.':'Different seeds or profiles can change the result independently of strategy.'} A dash means the older save did not record that metric.</p></section>`
}
// Keep presentation records separate from authoritative save/replay data.
let feedbackCache={},activeFeedback=null;
function feedbackKey(g){return mode==='weekly'?'weekly:'+weeklyRun?.id:'classic:'+g.attemptId}
function readFeedback(g){
 const key=feedbackKey(g);
 try{feedbackCache={...JSON.parse(localStorage.getItem(FEEDBACK_KEY)||'{}'),...feedbackCache}}catch{}
 const record=recordFor(g,feedbackCache[key]);saveFeedback(g,record);return record;
}
function saveFeedback(g,record){
 const key=feedbackKey(g);delete feedbackCache[key];feedbackCache[key]=record;
 feedbackCache=Object.fromEntries(Object.entries(feedbackCache).slice(-20));
 try{localStorage.setItem(FEEDBACK_KEY,JSON.stringify(feedbackCache))}catch{}
}
function advanceFeedback(next){
 if(next.phase==='playing')saveFeedback(next,transitionRecord(game,next,readFeedback(game),'Day opened'));
 game=next;
}
function applyChoice(next,label,activityId=null){
 saveFeedback(next,transitionRecord(game,next,readFeedback(game),label,activityId));game=next;store();render();
}
function chip(c){return '<span class="feedback-delta '+c.tone+'" aria-label="'+safe(c.label+' '+formatDelta(c))+'">'+safe(formatDelta(c))+'</span>'}
function highlight(key){const c=(activeFeedback?.latest||activeFeedback?.recovery)?.changes.find(c=>c.key===key);return c?chip(c):''}
function changeList(changes){return changes.length?'<div class="feedback-changes">'+changes.map(c=>'<span>'+safe(c.label)+' '+chip(c)+'</span>').join('')+'</div>':'<span class="feedback-empty">No measurable changes</span>'}
function dailyMarkup(g){
 const f=activeFeedback,changes=dailyChanges(g,f);
 return '<details class="daily-feedback"><summary>'+(f.partial?'Development since resume':'Today’s development')+' <span>'+changes.length+' changed</span></summary><p>Net changes '+(f.partial?'since feedback began this day.':'since this day opened.')+'</p>'+changeList(changes)+(f.latest?'<p class="feedback-opening">Latest · '+safe(f.latest.label)+'</p>'+changeList(f.latest.changes):'')+(f.recovery?'<p class="feedback-opening">Day opened · Overnight and daily changes</p>'+changeList(f.recovery.changes):'')+'</details>';
}
function footerFeedback(g,actions){
 const f=activeFeedback?.latest;
 if(f)return '<strong class="last-action">✓ '+safe(f.label)+(f.activityId?' completed':' · Recorded')+'</strong>';
 if(activeFeedback?.recovery)return '<strong class="last-action">Day '+g.day+' opened</strong>';
 const d=currentDecision(g);if(d&&!d.result)return 'Decision available today';
 return actions.length?'Last: '+safe(getActivity(g,actions.at(-1).id)?.name||'Activity'):'Choose an activity'
}
function bindDetails(){
 const d=document.querySelector('.decision');if(d)d.ontoggle=()=>{decisionCollapsed=!d.open};
}
function roundOne(){
 const g=game,r=scoreBreakdown(g.tournament.holes.slice(0,18));
 $('app').innerHTML=`${nav()}<main class="final championship-reveal"><p class="eyebrow">CHAMPIONSHIP · ROUND 1 OF 2</p>${hasChampionship(g)?'<p class="intel-result-name">'+safe(championshipIntelligence(g.seed,30,g.version).name)+'</p>':''}${g.tournament.roundConditions?'<p class="intel-result-name">'+safe(g.tournament.roundConditions[0])+'</p>':''}<h1>First round complete</h1><div class="finalscore">${r.score}<span>${scoreText(r.relative)} vs par ${r.par}</span></div><div class="performance-grid"><div><small>Fairways hit</small><strong>${r.fairways}/${r.fairwayChances}</strong></div><div><small>Greens in regulation</small><strong>${r.greens}/18</strong></div><div><small>Putts</small><strong>${r.putts}</strong></div><div><small>Penalty strokes</small><strong>${r.penalties}</strong></div></div><div class="round-metrics reveal-strain"><span>Playing strain <b>${g.tournament.holes[0].strain} → ${g.tournament.holes[17].strain}</b></span></div><p class="reveal-note"><span class="tip-round-label">TIP Says</span>${r.relative<0?'A strong start. Can you hold the momentum?':r.relative===0?'Level par. Everything to play for.':'A challenging start. There are 18 holes still to reveal.'}</p><button class="primary reveal-button" id="round-two">REVEAL ROUND 2 →</button><p class="fine">Both rounds use your final golfer condition and the same seeded championship. No further training between rounds.</p></main>`;
 $('reset').onclick=confirmRestart;$('round-two').onclick=()=>{try{game.uiReveal='final';store();render();window.scrollTo(0,0)}catch(e){alert(e.message);if(mode==='weekly')openWeekly()}};
}
function scoringStory(t){const b=scoreBreakdown(t.holes);return `<section class="scoring-story"><div class="score-arithmetic"><span>Course par <b>${b.par}</b></span><span>Scoring difference <b>${scoreText(b.relative)}</b></span><span>Final strokes <b>${b.score}</b></span></div><div class="scoring-groups">${b.groups.map(x=>`<div><span>${x.count} ${safe(x.name.toLowerCase())}</span><b class="${x.delta<0?'score-under':x.delta>0?'score-over':''}">${scoreText(x.delta)}</b></div>`).join('')}</div><p>Every hole combines long-game strokes, recovery shots, putts and penalties. Your attributes and condition affect those outcomes; the seed provides the variation. Your rating is not a score prediction.</p></section>`}


function dimensionTitle(k){return DEVELOPMENT_LINKS[k]?.label||k}
function golferTiles(g){
 const start=STARTING_PROFILES.find(p=>p.id===g.profile)||STARTING_PROFILES[0],playing=golfProfile(g);
 return Object.entries(g.stats).map(([k,v])=>{
  const info=DEVELOPMENT_LINKS[k],gain=Math.round((v-start.stats[k])*10)/10,boost=g.market.event.boost===k;
  return `<div class="golfer-tile"><span class="tile-name">${info.label}</span><span class="tile-value">${Math.round(v)} <small class="tile-gain">${sign(gain)}</small></span><span class="tile-latest">${highlight(k)}</span><span class="tile-track"><i style="width:${Math.max(0,Math.min(100,start.stats[k]/99*100))}%"></i><i style="width:${Math.max(0,Math.min(100-start.stats[k]/99*100,gain/99*100))}%"></i></span><span class="tile-strength">${info.strength} <b>${Math.round(playing[info.key])}</b></span>${boost?`<span class="tile-boost">+${Math.round(g.market.event.bonus*100)}% today</span>`:''}</div>`
 }).join('')
}
function marketNote(){return selection==='offers'?'Limited opportunities and above-average value. Paid activities: low to high.':'Price: low to high · Prices and availability change daily. Gains include condition, recent training and event bonuses.'}

function specialistFitMarkup(r){
 const total=r.first+r.second;
 return '<small class="specialist-fit">'+(r.sessions?'<b>'+total+'/36 matching holes</b>':'<b>'+total+'/36 potential matching holes · Not trained</b>')+' · R1 '+r.first+'/18 · R2 '+r.second+'/18</small><small>'+safe(r.reason)+'</small>';
}
function specialistComparisonMarkup(review){
 const c=review.comparison;
 return '<p class="specialty-note">Matching holes are opportunities for a skill to influence a scoring stage, not shots saved. Actual use depends on the shots played.</p>'+(c?'<div class="specialist-counterfactual"><h3>Same golfer, specialist effects off</h3><div class="score-arithmetic"><span>Actual score <b>'+c.actual+'</b></span><span>Effects off <b>'+c.without+'</b></span></div><p class="round-verdict">'+(c.delta===0?'No score change on this seed':Math.abs(c.delta)+' '+(Math.abs(c.delta)===1?'stroke':'strokes')+(c.delta>0?' lower with specialist effects':' higher with specialist effects'))+'</p><p>Same final attributes, condition, course and random draws. Only focused-skill scoring modifiers are removed. This is not a replay with standard practice or a measure of net return on time and money.</p></div>':review.count?'<p class="specialty-note">Matched score comparison unavailable for this saved result.</p>':'');
}
function specialtiesMarkup(g,final=false,review=null){
 if(!hasSpecialists(g))return '';
 const levels=specialtyLevels(g),count=g.actions.filter(a=>a.focus).length;
 const inner='<div class="specialty-levels">'+SPECIALTIES.map(f=>'<div><span>'+safe(f.name)+'</span><b>'+levels[f.id]+'/'+SPECIALTY_MAX+(final?'':highlight(f.id))+'</b><span class="specialty-track"><i style="width:'+levels[f.id]/SPECIALTY_MAX*100+'%"></i></span>'+(final?'<small>'+g.actions.filter(a=>a.focus===f.id).length+' focused '+(g.actions.filter(a=>a.focus===f.id).length===1?'session':'sessions')+'</small>'+ (review?specialistFitMarkup(review.rows.find(r=>r.id===f.id)):''):'')+'</div>').join('')+'</div><p class="specialty-note">Focused skills influence relevant championship shots, not golfer rating.</p>'+(final&&focusPremium(g).cost>0?'<p class="specialty-note">Extra specialist investment: '+money(count*focusPremium(g).cost)+' · '+count*focusPremium(g).time+'h</p>':'');
 return final?inner+(review?specialistComparisonMarkup(review):''):'<details class="specialty-panel"><summary>Specialist preparation <span>'+count+' '+(count===1?'session':'sessions')+'</span></summary>'+inner+'</details>';
}
function practiceFocusMarkup(g,a,reason){
 const options=focusOptions(g,a.id);if(!options.length||reason)return '';
 const premium=focusPremium(g),priced=focusPremium(g).cost>0;
 const extra=[premium.cost?'+'+money(premium.cost):'',premium.time?'+'+premium.time+'h':''].filter(Boolean).join(' · ');
 return '<details class="practice-focus"><summary>'+(priced?'Specialist options · '+extra:'Choose a practice focus')+'</summary><p>'+(priced?'Standard: full development. Specialist: 65% of normal development plus a targeted skill. Its value depends on championship conditions.':'Same time, price and booking. 65% of normal development plus specialist experience.')+'</p>'+options.map(f=>{
  const gain=specialtyGain(g,a.id,f.id),general=Object.entries(projectedGains(g,a.id,f.id)).map(([k,v])=>dimensionTitle(k)+' +'+v).join(' · '),unavailable=activityAvailability(g,a.id,f.id),count=completedSessions(g,a.id,f.id);
  return '<button class="focus-choice" data-action="'+a.id+'" data-focus="'+f.id+'" data-completed="'+count+'" '+(unavailable?'disabled':'')+'><strong>'+safe(f.name)+' <span>'+(gain>0?'+'+gain:'Max')+'</span></strong><small>'+safe(f.description)+'</small>'+(priced?'<small class="focus-price">'+money(a.cost+premium.cost)+' · '+(a.time+premium.time)+'h · '+a.energy+' energy</small>':'')+'<small>'+safe(general)+(count?' · '+count+' done'+(unavailable?'':' · ADD +'):'')+'</small>'+(unavailable?'<small class="focus-unavailable">'+safe(unavailable)+'</small>':'')+'</button>';
 }).join('')+'</details>';
}
function ratingMarkup(g){const rating=performanceRating(g),delta=Math.round((rating-startingSnapshot(g).rating)*10)/10;return `<span class="rating-readout">Rating <b>${rating}</b> <small class="rating-change ${delta>0?'positive':delta<0?'negative':'neutral'}" title="Rating change since campaign start" aria-label="${sign(delta)} rating change since campaign start">${sign(delta)}</small>${highlight('rating')}</span>`}
function render(){if(!game)return mode==='weekly'?weeklyLobby():home();if(game.phase==='complete')return revealStage(game)==='round1'?roundOne():results();const g=game;activeFeedback=readFeedback(g);const actions=g.actions.filter(x=>x.day===g.day),offers=marketOffers(g);
$('app').innerHTML=`${nav()}<main class="play"><section class="status" aria-label="Campaign resources"><div class="day"><h1>Day ${g.day} <span>/ ${DAYS}</span></h1><span class="remaining">${DAYS-g.day} days remaining</span></div><div class="progress"><div style="width:${(g.day/DAYS)*100}%"></div></div><div class="resources"><div><small>CASH</small><strong>${money(g.money)}</strong><span class="resource-latest">${highlight('money')}</span></div><div><small>TIME LEFT</small><strong>${g.time}<em>h</em></strong><span class="resource-latest">${highlight('time')}</span></div><div><small>ENERGY</small><strong>${Math.round(g.energy)}<em>/100</em></strong><span class="resource-latest">${highlight('energy')}</span></div></div></section>
<section class="stats"><div class="sectionhead"><h2>Your Golfer</h2>${ratingMarkup(g)}</div><div class="statgrid">${golferTiles(g)}</div><p class="tile-hint">Small gain: since campaign start · outlined change: latest action or day opening</p><div class="conditions">${bar('Fatigue',g.fatigue)}${bar('Confidence',g.confidence)}${bar('Form',g.form)}</div>${loadStatus(g)}<div class="experience-line">Course experience <b>${courseExperience(g)}/12</b>${highlight('experience')}</div>${g.day>=24?readinessMarkup(g):conditionHint(g)+sharpnessLine(g)}${circumstanceMarkup(g)}${specialtiesMarkup(g)}${dailyMarkup(g)}</section>
${championshipMarkup(g)}<section class="event ${g.market.event.kind}"><h2>${safe(g.market.event.title)}</h2><p>${g.market.event.money?(g.market.event.money<0?'−':'+')+money(Math.abs(g.market.event.money)):safe(g.market.event.description)}</p>${renderDecision(g)}</section>
<section class="market" id="market-section"><div class="sectionhead"><h2>Development Market</h2><div class="market-switch"><button id="all-locations" class="all-locations ${selection==='all'?'active':''}" aria-pressed="${selection==='all'}">All</button><button id="offers" class="all-locations ${selection==='offers'?'active':''}" aria-pressed="${selection==='offers'}">Offers (${offers.length})</button></div></div><div class="filters" id="filters">${Object.entries(LOCATIONS).map(([id,label])=>`<button data-filter="${id}" aria-pressed="${selection===id}" class="${selection===id?'active':''}">${label}</button>`).join('')}</div><div class="market-note">${marketNote()}</div><div id="activities" class="activities"></div></section>
<section class="bottom" aria-label="Day controls"><div class="day-summary"><strong>${actions.length} ${actions.length===1?'activity':'activities'} today</strong><p class="actionlog" aria-live="polite">${footerFeedback(g,actions)}</p></div><button class="primary" id="advance">${g.day===DAYS?'PLAY ROUND 1':'END DAY →'}</button></section><p class="fine">Seed: ${safe(g.seed)} · ${sharedSession?'Official actions save to the server.':'Changes save automatically to this browser.'}${mode==='classic'?'':' · Week of '+safe(weeklyRun.week)+' · '+(sharedSession?'Server-saved official attempt':weeklyDefinition().week===weeklyRun.week?'Device-local · unranked':'Expired week · unranked')}</p></main>`;
$('reset').onclick=confirmRestart;for(const b of $('app').querySelectorAll('[data-decision]'))b.onclick=()=>{try{if(sharedSession){sharedAction({type:'decision',id:b.dataset.decision},currentDecision(game).options.find(o=>o.id===b.dataset.decision).label);return}weeklyAction({type:'decision',id:b.dataset.decision},mode==='classic'?resolveDecision(game,b.dataset.decision):null,currentDecision(game).options.find(o=>o.id===b.dataset.decision).label)}catch(e){alert(e.message);if(mode==='weekly')openWeekly()}};$('all-locations').onclick=()=>{selection='all';render()};$('offers').onclick=()=>{selection='offers';render()};for(const btn of $('filters').querySelectorAll('button'))btn.onclick=()=>{selection=btn.dataset.filter;render()};$('advance').onclick=()=>{try{if(sharedSession){sharedAction({type:'end'});return}const before=game,priorRun=weeklyRun,preSaved=mode==='weekly'?practiceReadback(localStorage,priorRun):classicReadback(localStorage,before);if(mode==='weekly')weeklyAction({type:'end'});else advanceFeedback(endDay(game));decisionCollapsed=false;if(game.phase==='complete')game.uiReveal='round1';store();const completedAt=new Date().toISOString();if(mode==='weekly')void recordWars(practiceCompletion(priorRun,weeklyRun,preSaved,practiceReadback(localStorage,weeklyRun),completedAt));else void recordWars(classicCompletion(before,game,preSaved,classicReadback(localStorage,game),completedAt));render();window.scrollTo(0,0)}catch(e){alert(e.message);if(mode==='weekly')openWeekly()}};renderActivities();bindDetails();bindBriefing(g)}
function renderActivities(){
 const g=game,offers=marketOffers(g),news=opportunityNews(g);
 const available=ACTIVITY_CATALOG.map(a=>getActivity(g,a.id)).filter(Boolean);
 const selected=selection==='offers'?offers:available.filter(a=>selection==='all'||a.location===selection);
 const {development,work}=groupMarket(selected);
 const card=a=>{
  const reason=activityAvailability(g,a.id),boost=activityBoost(g.market.event,a),gains=Object.entries(projectedGains(g,a.id)).map(([k,v])=>`${dimensionTitle(k)} +${v}`).join(' · ');
  const price=a.cost<0?'+'+money(-a.cost):a.cost===0?'FREE':money(a.cost);
  const normal=a.cost<0?'+'+money(-a.normalCost):money(a.normalCost);
  const comparison=a.normalCost===0?'':a.value>0?`<span class="price-good">${a.cost>0?'−':'+'}${a.value}%</span>`:a.value<0?`<span class="price-bad">${a.cost>0?'+':'−'}${-a.value}%</span>`:'<span>Normal rate</span>';
  const stock=a.remaining===null?'':a.remaining===0?'No spots left':a.remaining===1?'1 spot left':a.remaining+' spots left';
  const invite=news.find(n=>['invite','referral'].includes(n.kind)&&n.day===g.day&&n.id===a.id);
  const extra=g.market.external?.kind!=='closure'&&g.market.external?.id===a.id;
  const label=extra?'EXTRA OPENING':invite?(invite.kind==='referral'?'SPONSOR SHIFT':'EARNED INVITE'):a.special?'TODAY ONLY':a.deal?(a.cost<0?'HIGH PAY':'GOOD VALUE'):a.highPrice?'HIGH DEMAND':'';
  const count=completedSessions(g,a.id),initial=a.cost<0?'WORK':focusPremium(g).cost>0&&focusOptions(g,a.id).length?'STANDARD':'SELECT';
  const buttonText=count?(reason?`✓ ${count} DONE<span class="booking-reason">${safe(reason)}</span>`:`${count} · ADD +`):reason?safe(reason):initial;
  const buttonLabel=count?`${a.name}: ${count} completed today. ${reason||('Add another '+(initial==='STANDARD'?'standard session':'session'))}`:`${a.name}: ${reason||initial}`;
  return `<article class="activity ${focusOptions(g,a.id).length&&!reason?'has-focus':''} ${a.special?'special-offer':''} ${a.deal?'value-offer':''} ${boost?'boosted-activity':''}"><div class="activitycopy"><div class="activity-tags">${selection==='all'||selection==='offers'?`<span class="meta">${safe(LOCATIONS[a.location])}</span>`:''}${label?`<span class="market-tag ${a.highPrice?'demand':a.special?'rare':'deal'}">${label}</span>`:''}</div><h3>${safe(a.name)}</h3><p class="activity-description">${safe(a.desc)}</p><div class="impact">${gains?gains+' · ':''}${a.id==='rest'?'Recover 31 energy · –23 fatigue':a.cost<0?'Earn cash':`Fatigue ${sign(a.fatigue)}`}${a.equipment?' · Equipment bonus':''}</div>${boost?`<div class="boost-indicator">+${boost.percent}% ${dimensionTitle(boost.dimension)} boost · included</div>`:''}${stock?`<div class="availability ${a.remaining===1?'last-spot':''}">${stock}</div>`:''}</div><div class="action"><div class="cost">${price}</div>${a.normalCost!==0?`<div class="market-price">${a.change!==0?`<span class="normal-price ${a.value>0&&a.cost>0?'strike':''}">${a.value>0&&a.cost>0?normal:'Norm '+normal}</span>`:''}${comparison}</div>`:''}<small>${a.time}h · ${a.energy} energy</small><button data-action="${a.id}" data-completed="${count}" aria-label="${safe(buttonLabel)}" ${reason?'disabled':''}>${buttonText}</button></div>${practiceFocusMarkup(g,a,reason)}</article>`;
 };
 $('activities').innerHTML=selected.length?development.map(card).join('')+(work.length?`<h3 class="market-group-heading">Earn Cash</h3>`+work.map(card).join(''):''):`<div class="empty-market">No offers left today. Try All or another location.</div>`;
 for(const b of $('activities').querySelectorAll('[data-action]'))b.onclick=()=>{try{if(sharedSession){sharedAction({type:'activity',id:b.dataset.action},getActivity(game,b.dataset.action).name);return}weeklyAction({type:'activity',id:b.dataset.action},mode==='classic'?performActivity(game,b.dataset.action,b.dataset.focus):null,b.dataset.focus?(getActivity(game,b.dataset.action).name+' · '+(SPECIALTIES.find(f=>f.id===b.dataset.focus)?.name||'Specialist')):getActivity(game,b.dataset.action).name)}catch(e){alert(e.message);if(mode==='weekly')openWeekly()}}
}
function confirmRestart(){home()}
function externalRecap(g){
 const events=externalSummary(g);if(!events.length)return '';
 return '<div class="recap">'+events.map(e=>'<p><b>Day '+e.day+' · '+safe(e.title)+'</b><br>'+safe(e.text)+(e.kind==='closure'?'':e.used?' · Used '+e.used+' '+(e.used===1?'time':'times'):' · Not used')+'</p>').join('')+'</div>';
}
function resultDetail(title,content){return content?`<details class="result-detail"><summary>${safe(title)}</summary>${content}</details>`:''}
function consolidationMarkup(g){
 const a=consolidationSummary(g);if(!a)return '';
 return '<div class="recap"><p>Coaching topics reinforced <b>'+a.followed+'/'+a.coached+'</b></p><p>Recent practice applied on the course <b>'+a.applied+'</b></p><p>Coaching topics left unreinforced <b>'+a.unreinforced+'</b></p><p>Coaching topics count swing and short game separately. These are completed preparation steps, not strokes saved.</p></div>';
}
function insightsMarkup(g,review){
 const i=campaignInsights(g,strategySummary(g),courseExperience(g)),sharp=competitionSharpness(g);if(!i)return '';
 return `<section class="campaign-insights"><h2>Campaign insights</h2><div class="tip-final-note"><small>TIP Says</small><p>“${safe(specialistTip(g,review)||tipReview(g.tournament))}”</p></div>${i.rows.map(r=>`<div class="insight-row"><small>${safe(r.label)}</small><strong>${safe(r.title)}</strong><p>${safe(r.detail)}</p></div>`).join('')}${sharp?`<div class="insight-row"><small>Competitive sharpness</small><strong>${sharp.level} · ${sharp.value}/100</strong><p>Golf preparation on ${sharp.golfDays} of the final 7 days. Sharpness affects championship accuracy and touch, independently of rating and playing strain.</p></div>`:''}<div class="next-experiment"><small>TRY NEXT CAMPAIGN</small><strong>${safe(i.next.title)}</strong><p>${safe(i.next.detail)}</p>${mode==='weekly'?'<p class="experiment-note">Try this in Classic or unranked practice.</p>':'<p class="experiment-note">Replay the same seed to test your strategy.</p>'}</div></section>`;
}
function results(){const g=game,t=g.tournament,review=specialistReview(g),best=mode==='classic'?savedBest(g):null,{prior,previous}=mode==='classic'?recordResult(g):{};if(mode==='classic'&&(!best||t.relative<best.relative||(t.relative===best.relative&&t.score<best.score))){localStorage.setItem(bestKey(g),JSON.stringify({score:t.score,relative:t.relative,seed:g.seed}))}
const earned=g.actions.reduce((n,x)=>n+Math.max(0,-x.cost),0),saved=g.actions.reduce((n,x)=>{const item=ACTIVITY_CATALOG.find(a=>a.id===x.id);return n+(item?.cost>0?Math.max(0,item.cost-x.cost+(x.focus?focusPremium(g).cost:0)):0)},0),specialCount=g.actions.filter(x=>ACTIVITY_CATALOG.find(a=>a.id===x.id)?.special).length;
const actions=Object.fromEntries(ACTIVITY_CATALOG.map(a=>[a.id,g.actions.filter(v=>v.id===a.id).length])),highest=Object.entries(actions).sort((a,b)=>b[1]-a[1])[0];
$('app').innerHTML=`${productHeader()}<main class="final completed-campaign"><div class="results-local-nav"><button class="ghost" id="reset">Home</button></div><p class="eyebrow">CAMPAIGN COMPLETE · 36-HOLE CHAMPIONSHIP</p>${hasChampionship(g)?'<p class="intel-result-name">'+safe(championshipIntelligence(g.seed,30,g.version).name)+'</p>':''}<h1>Final Score</h1><div class="finalscore">${t.score}<span>${scoreText(t.relative)} vs par ${t.par}</span></div><div class="rounds"><div><small>ROUND 1</small><strong>${t.first}</strong><small>${scoreText(t.first-scoreBreakdown(t.holes.slice(0,18)).par)} vs par</small></div><div><small>ROUND 2</small><strong>${t.second}</strong><small>${scoreText(t.second-scoreBreakdown(t.holes.slice(18)).par)} vs par</small></div><div><small>GOLFER RATING</small><strong>${t.rating}</strong><small>${sign(Math.round((t.rating-startingSnapshot(g).rating)*10)/10)} since start</small></div></div>${mode==='weekly'?'<p class="replay-comparison">'+(sharedSession?'Official result posted to shared leaderboard':weeklyRun.kind==='practice'?'Practice result · unranked':'Local prototype result · unranked')+' · Week of '+safe(weeklyRun.week)+'</p>':''}${insightsMarkup(g,review)}<div class="finalactions"><button class="primary" id="same-seed">${mode==='weekly'?"WEEKLY MENU / LEADERBOARD":"REPLAY SAME SEED"}</button><button id="replay">${mode==='weekly'?'HOME':'NEW CAMPAIGN'}</button><button id="share">COPY RESULTS</button></div><h2 class="details-heading">Campaign details</h2>${championshipMarkup(g,true)}${resultDetail("External market changes",externalRecap(g))}${resultDetail("Specialist preparation",specialtiesMarkup(g,true,review))}${resultDetail("Training consolidation",consolidationMarkup(g))}${resultDetail("How you scored",scoringStory(t))}${resultDetail("Championship performance",performanceRecap(t))}${resultDetail("Round-by-round analysis",roundAnalysisMarkup(t))}${prior?`<p class="replay-comparison">Same seed &amp; golfer: previous best ${sign(prior.relative)} · ${t.relative<prior.relative?`${prior.relative-t.relative} ${prior.relative-t.relative===1?"stroke":"strokes"} better`:t.relative>prior.relative?`${t.relative-prior.relative} ${t.relative-prior.relative===1?"stroke":"strokes"} worse`:"Matched your best"}</p>`:""}${resultDetail("Compare your last campaign",comparisonMarkup(g,previous))}${progressMarkup(g,true)}<details class="result-detail"><summary>Campaign summary</summary><div class="recap"><p>Starting profile: <b>${safe(STARTING_PROFILES.find(x=>x.id===g.profile)?.name||g.profile)}</b></p><p>Remaining cash: <b>${money(g.money)}</b></p><p>Work earnings: <b>${money(earned)}</b> · Discounts captured: <b>${money(saved)}</b></p><p>Course experience: <b>${courseExperience(g)}/12</b></p><p>Special opportunities used: <b>${specialCount}</b></p>${planningRecap(g)}${strategyMarkup(g)}<p>Training setbacks: <b>${g.consequences.length}</b> · Final load: <b>${Math.round(g.trainingLoad)}</b>${g.setbackDays?' · Active setback at championship':''}</p><p>Decisions made: <b>${g.decisions.filter(d=>!['decline','expired'].includes(d.option)).length}</b> · Competitions: <b>${g.decisions.filter(d=>d.result).length}</b></p><p>Most-used activity: <b>${highest&&highest[1]?safe(ACTIVITY_CATALOG.find(a=>a.id===highest[0]).name)+' ('+highest[1]+')':'None'}</b></p><p>Final energy: <b>${Math.round(g.energy)}</b> · Fatigue: <b>${Math.round(g.fatigue)}</b> · Confidence: <b>${Math.round(g.confidence)}</b></p></div></details>${resultDetail("Decisions & consequences",decisionTimelineMarkup(g.decisions,opportunitySummary(g)?.list||[],g.consequences))}${resultDetail("36-hole scorecard",scorecardMarkup(t.holes))}${mode==='weekly'?'<button class="ghost" id="weekly-receipt">COPY REPLAY RECEIPT</button>':historyMarkup()}<p class="fine">Rules ${rulesLabel(g)} · Seed: ${safe(g.seed)}${mode==='classic'?' · Best: '+((savedBest(g)||{}).score||t.score):sharedSession?' · Server-verified official':' · Device-local · unranked'} · Simulated scores, not predictions of real rounds.</p></main>`;
bindShell();if(mode==='classic'){bindHistory()} else $('weekly-receipt').onclick=()=>copyText(JSON.stringify(weeklyReceipt(weeklyRun)),'weekly-receipt');$('reset').onclick=confirmRestart;$('same-seed').onclick=()=>mode==='weekly'?openWeekly():startCampaign(g.seed,g.profile,g.version);$('replay').onclick=()=>{if(mode==='weekly'){home();return}openClassicSetup()};$('share').onclick=async()=>{const txt=`TIPWars ${mode==='weekly'?'Weekly · '+weeklyRun.week+' · '+(sharedSession?'Official · server-verified':'Unranked')+' · ':''}V${UI_VERSION} · Rules ${rulesLabel(g)} | 36 holes: ${t.score} (${sign(t.relative)} vs ${t.par}) | Rating ${t.rating} | Seed ${g.seed}`;try{await navigator.clipboard.writeText(txt);$('share').textContent='COPIED!'}catch{prompt('Copy your result:',txt)}}}
async function copyText(txt,id){try{await navigator.clipboard.writeText(txt);$(id).textContent='COPIED!'}catch{prompt('Copy your result:',txt)}}
async function resumeFromClubhouse(params){
 try{
  const c=warsResume(localStorage,params.get('activity'),params.get('source'));
  if(c?.resumeId==='classic'){mode='classic';weeklyRun=null;sharedSession=null;game=c.game;selection='all';decisionCollapsed=false;setView({mode});render();window.scrollTo(0,0);return;}
  if(c?.resumeId==='weekly-practice'){resumeWeekly(c.run);return;}
  if(c?.resumeId==='weekly-official'&&/^[a-f0-9]{64}$/.test(localStorage.getItem(TOKEN)||'')){
   const response=await resumeShared(c.receipt.week),attempt=verifyOfficialResume(localStorage,response,c);
   if(attempt){resumeOnline(attempt);return;}
   officialConfirmed(null);
  }
 }catch{officialConfirmed(null);}
 home();
}
function boot(){
 const params=new URLSearchParams(globalThis.location?.search||"");
 if(params.get('resume')==='1'||params.get('home')==='1'){
  const clean=new URL(location.href);for(const k of ['resume','activity','source','home'])clean.searchParams.delete(k);history.replaceState(null,'',clean);
  if(params.get('resume')==='1'){void resumeFromClubhouse(params);return;}
  home();return;
 }
 advertise();
 try{const view=JSON.parse(localStorage.getItem(VIEW_KEY));if(view?.mode==='shared-weekly'){openWeekly();return}if(view?.mode==='weekly'){if(view.week&&view.kind){const run=readWeek(localStorage,view.week)[view.kind];if(validRun(run,view.week,view.kind)){resumeWeekly(run);return}}openWeekly();return}if(view?.mode==='classic'){openClassic();return}if(view?.mode==='classic-setup'){openClassicSetup();return}if(view?.mode==='campaigns'){campaignsScreen();return}if(view?.mode==='help'){howToPlay();return}}catch{}mode='classic';game=null;load();home()}
boot();


