// Weekly prototype: a deterministic scenario and device-local attempt ledger.
// No changes to the Classic rules, activity catalogue, market or simulator.
import {newCampaign,performActivity,resolveDecision,endDay,validateSave} from './rules.js?v=0.17';
export const WEEKLY_RULES='0.17.0', WEEKLY_PROFILE='balanced', WEEKLY_PREFIX='tipwars.v17.week.', V14_WEEKLY_PREFIX='tipwars.v14.week.', LEGACY_WEEKLY_PREFIX='tipwars.v11.week.', VIEW_KEY='tipwars.v11.view';
const DAY=86400000;
export const WEEKLY_TIME_ZONE='America/New_York';
// The challenge key remains the Monday date, preserving existing seeds and saves.
// Each window opens the preceding Sunday at 18:00 Eastern and ends the next Sunday at 18:00.
const easternClock=new Intl.DateTimeFormat('en-US',{timeZone:WEEKLY_TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function easternParts(date){
 return Object.fromEntries(easternClock.formatToParts(date).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]));
}
function sundayCutoff(sunday){
 const wall=Date.UTC(sunday.getUTCFullYear(),sunday.getUTCMonth(),sunday.getUTCDate(),18);
 const p=easternParts(new Date(wall));
 const offset=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-wall;
 return new Date(wall-offset).toISOString();
}
export function definitionFor(week){
 if(typeof week!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(week))throw new Error('Invalid challenge week');
 const monday=new Date(week+'T00:00:00Z');
 if(!Number.isFinite(monday.getTime())||monday.toISOString().slice(0,10)!==week||monday.getUTCDay()!==1)throw new Error('Invalid challenge week');
 const startsAt=sundayCutoff(new Date(monday.getTime()-DAY));
 const endsAt=sundayCutoff(new Date(monday.getTime()+6*DAY));
 return {week,seed:'tipwars-weekly-v1-'+week,profile:WEEKLY_PROFILE,version:week<'2026-12-14'?'0.10.0':week<'2026-12-21'?'0.14.0':WEEKLY_RULES,startsAt,endsAt};
}
export function weeklyDefinition(now=new Date()){
 const d=new Date(now);if(!Number.isFinite(d.getTime()))throw new Error('Invalid date');
 const p=easternParts(d),localDate=new Date(Date.UTC(p.year,p.month-1,p.day));
 const sunday=new Date(localDate.getTime()-localDate.getUTCDay()*DAY);
 const opening=Number(d)>=Date.parse(sundayCutoff(sunday))?sunday:new Date(sunday.getTime()-7*DAY);
 return definitionFor(new Date(opening.getTime()+DAY).toISOString().slice(0,10));
}
export function createWeeklyRun(week,kind,id,now=new Date()){
 const d=definitionFor(week);
 if(!['official','practice'].includes(kind)||!id||weeklyDefinition(now).week!==week)throw new Error('Challenge is not current');
 return {week,kind,id,startedAt:new Date(now).toISOString(),completedAt:null,commands:[],game:newCampaign(d.seed,d.profile,d.version)};
}
export function applyWeeklyCommand(run,command,now=new Date()){
 if(run.game.phase!=='playing')throw new Error('Campaign complete');
 let next;
 if(command.type==='activity')next=performActivity(run.game,command.id);
 else if(command.type==='decision')next=resolveDecision(run.game,command.id);
 else if(command.type==='end')next=endDay(run.game);
 else throw new Error('Unknown command');
 return {...run,game:next,commands:[...run.commands,{...command}],completedAt:next.phase==='complete'?new Date(now).toISOString():null};
}
export function officialEligible(run){
 if(run?.kind!=='official'||run.game?.phase!=='complete'||!run.completedAt)return false;
 const d=definitionFor(run.week),start=Date.parse(run.startedAt),finish=Date.parse(run.completedAt);
 return run.game.version===d.version&&start>=Date.parse(d.startsAt)&&finish>=start&&finish<Date.parse(d.endsAt);
}
const weekKey=week=>(definitionFor(week).version===WEEKLY_RULES?WEEKLY_PREFIX:definitionFor(week).version==='0.14.0'?V14_WEEKLY_PREFIX:LEGACY_WEEKLY_PREFIX)+week;
export function readWeek(storage,week){
 try{const v=JSON.parse(storage.getItem(weekKey(week)));
 if(v&&v.week===week)return v;}catch{}
 return {week,official:null,practice:null,practiceBest:null};
}
export function validRun(run,week,kind){
 try{const d=definitionFor(week);return run?.week===week&&run.kind===kind&&Array.isArray(run.commands)&&validateSave(run.game)&&run.game.seed===d.seed&&run.game.profile===d.profile&&run.game.version===d.version;}catch{return false}
}
export function saveRun(storage,run,{start=false}={}){
 const ledger=readWeek(storage,run.week),old=ledger[run.kind];
 if(!validRun(run,run.week,run.kind))throw new Error('Invalid weekly save');
 if(start&&run.kind==='official'&&old)throw new Error('Official attempt already started on this device.');
 if(!start&&(!old||old.id!==run.id||old.commands.length>run.commands.length||JSON.stringify(old.commands)!==JSON.stringify(run.commands.slice(0,old.commands.length))))throw new Error('Attempt changed in another tab. Return to the weekly menu.');
 ledger[run.kind]=run;
 if(run.kind==='practice'&&run.game.phase==='complete'){
  const score=run.game.tournament.score;
  if(!ledger.practiceBest||score<ledger.practiceBest.score)ledger.practiceBest={score,relative:run.game.tournament.relative};
 }
 storage.setItem(weekKey(run.week),JSON.stringify(ledger));return ledger;
}
export function weeklyReceipt(run){
 const d=definitionFor(run.week);
 if(run.game.phase!=='complete')throw new Error('Campaign incomplete');
 return {schema:1,...d,kind:run.kind,startedAt:run.startedAt,completedAt:run.completedAt,commands:run.commands,score:run.game.tournament.score,relative:run.game.tournament.relative};
}
// Deterministic replay verifies the score, not the device's identity, clock or eligibility.
export function verifyReceipt(receipt){
 const d=definitionFor(receipt.week);
 if(receipt.schema!==1||receipt.seed!==d.seed||receipt.profile!==d.profile||receipt.version!==d.version||!Array.isArray(receipt.commands)||receipt.commands.length>500)throw new Error('Invalid receipt');
 let s=newCampaign(d.seed,d.profile,d.version);
 for(const c of receipt.commands){
  if(s.phase!=='playing')throw new Error('Extra commands after completion');
  if(c.type==='activity')s=performActivity(s,c.id);
  else if(c.type==='decision')s=resolveDecision(s,c.id);
  else if(c.type==='end')s=endDay(s);
  else throw new Error('Unknown command');
 }
 if(s.phase!=='complete'||s.tournament.score!==receipt.score||s.tournament.relative!==receipt.relative)throw new Error('Result does not match replay');
 return s.tournament;
}
