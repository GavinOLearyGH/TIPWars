// Optional producer: only an actual, newly committed End Day handler calls this.
// No game mutation, save migration, reconstruction from history or network calls.
import {validateSave} from './rules.js?v=0.25';
import {readWeek,validRun} from './weekly.js?v=0.25';
import {warsCompletion,createIndexedDBStore} from '../vendor/tipcore-0.6.0/daily-touch/1.1.0/index.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const identity=id=>typeof id==='string'&&/^[a-zA-Z0-9._:-]{1,140}$/.test(id);
export function classicReadback(storage,game){
 try {const saved=JSON.parse(storage.getItem('tipwars.v05.save'));return identity(game?.attemptId)&&validateSave(saved)&&same(saved,game);}catch{return false;}
}
export function practiceReadback(storage,run){
 try {const saved=readWeek(storage,run.week).practice;return identity(run.id)&&validRun(saved,run.week,'practice')&&same(saved,run);}catch{return false;}
}
function newDay(before,after){
 if(!validateSave(before)||!validateSave(after)||before.phase!=='playing'||before.seed!==after.seed||before.profile!==after.profile||before.version!==after.version)return false;
 const day=before.day;
 return after.history.length===before.history.length+1&&same(after.history.slice(0,-1),before.history)&&
  !before.history.some(h=>h.day===day)&&after.history.at(-1)?.day===day&&
  (day===30?after.day===30&&after.phase==='complete'&&!!after.tournament:after.day===day+1&&after.phase==='playing');
}
function newEnd(before,after,kind){
 return identity(before?.id)&&before.id===after?.id&&before.week===after.week&&
  validRun(before,before.week,kind)&&validRun(after,before.week,kind)&&
  after.commands.length===before.commands.length+1&&same(after.commands.slice(0,-1),before.commands)&&
  same(after.commands.at(-1),{type:'end'})&&newDay(before.game,after.game);
}
function facts(mode,id,before,completedAt,serverAccepted=false){
 return {mode,completionKey:mode+':'+id+':'+before.day,completedAt,day:before.day,
  directUserAction:true,newCompletion:true,persistedAndValidated:true,normalExperience:true,dayCommitted:true,
  explicitActivityCount:before.actions.filter(a=>a.day===before.day).length,
  explicitDecision:before.decisions.some(d=>d.day===before.day&&typeof d.option==='string'&&d.option!==''&&d.option!=='expired'),
  serverAccepted};
}
export function classicCompletion(before,after,preSaved,postSaved,completedAt){
 try {return preSaved&&postSaved&&identity(before.attemptId)&&before.attemptId===after.attemptId&&newDay(before,after)?facts('classic',before.attemptId,before,completedAt):null;}catch{return null;}
}
export function practiceCompletion(before,after,preSaved,postSaved,completedAt){
 try {return preSaved&&postSaved&&newEnd(before,after,'practice')?facts('weekly-practice',before.id,before.game,completedAt):null;}catch{return null;}
}
export function officialCompletion(before,result,command,completedAt){
 try {
  const after=result?.attempt;
  return same(command,{type:'end'})&&result.current?.week===before.run.week&&
   before.revision===before.run.commands.length&&after.revision===before.revision+1&&
   after.revision===after.run.commands.length&&newEnd(before.run,after.run,'official')?
   facts('weekly-official',before.run.id,before.run.game,completedAt,true):null;
 }catch{return null;}
}
export async function recordWars(f,{store,now=Date.now()}={}){
 try {const event=await warsCompletion(f,{now});if(!event)return null;return await (store??createIndexedDBStore()).record(event,{now});}catch{return null;}
}
