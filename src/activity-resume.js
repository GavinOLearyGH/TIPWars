import {validateSave} from './rules.js?v=0.25';
import {weeklyDefinition,readWeek,validRun,WEEKLY_PREFIX,V14_WEEKLY_PREFIX,LEGACY_WEEKLY_PREFIX} from './weekly.js?v=0.25';
import {publishActivity,clearActivity,readProductActivity,fingerprint} from '../vendor/tipcore-activity-1.1.0/status-v1.mjs';
export const CLASSIC='tipwars.v05.save',TOKEN='tipwars.shared.identity.v1',RECEIPT='tipwars.activity.official.v1';
const ID='tipwars';
const read=(s,k)=>{try{return JSON.parse(s.getItem(k));}catch{return null;}};
const keyFor=d=>(d.version==='0.17.0'?WEEKLY_PREFIX:d.version==='0.14.0'?V14_WEEKLY_PREFIX:LEGACY_WEEKLY_PREFIX)+d.week;
const activeRun=(run,d,kind,now)=>validRun(run,d.week,kind)&&run.game.phase==='playing'&&run.completedAt===null&&typeof run.id==='string'&&run.id.length>0&&Date.parse(run.startedAt)>=Date.parse(d.startsAt)&&Date.parse(run.startedAt)<=now&&now<Date.parse(d.endsAt);
export function confirmedOfficial(storage,attempt,now=Date.now()){
 try{
  const d=weeklyDefinition(now),token=storage.getItem(TOKEN),run=attempt?.run;
  if(!/^[a-f0-9]{64}$/.test(token||'')||!activeRun(run,d,'official',now)||!Number.isSafeInteger(attempt.revision)||attempt.revision<0){storage.removeItem(RECEIPT);return false;}
  storage.setItem(RECEIPT,JSON.stringify({week:d.week,attemptId:run.id,expiresAt:Date.parse(d.endsAt),identityFingerprint:fingerprint(token)}));return true;
 }catch{return false;}
}
export function warsCandidates(storage,now=Date.now()){
 try{
  const d=weeklyDefinition(now),expiresAt=Date.parse(d.endsAt),key=keyFor(d),classic=read(storage,CLASSIC),practice=readWeek(storage,d.week).practice,receipt=read(storage,RECEIPT),token=storage.getItem(TOKEN);
  return [
   ...(validateSave(classic)&&classic.phase==='playing'?[{resumeId:'classic',sourceKey:CLASSIC,label:'Classic campaign',game:classic}]:[]),
   ...(activeRun(practice,d,'practice',now)?[{resumeId:'weekly-practice',sourceKey:key,label:'Weekly practice campaign',expiresAt,run:practice}]:[]),
   ...(receipt?.week===d.week&&receipt.expiresAt===expiresAt&&typeof receipt.attemptId==='string'&&/^[a-f0-9]{64}$/.test(token||'')&&receipt.identityFingerprint===fingerprint(token)?[{resumeId:'weekly-official',sourceKey:RECEIPT,label:'Weekly official campaign',expiresAt,receipt}]:[])
  ];
 }catch{return [];}
}
export function syncWars(storage,preferred,now=Date.now()){
 try{
  const candidates=warsCandidates(storage,now),old=readProductActivity(storage,ID,now),next=candidates.find(c=>c.resumeId===preferred)||candidates.find(c=>c.resumeId===old?.resumeId&&c.sourceKey===old.sourceKey)||candidates[0];
  if(!next){clearActivity(storage,ID);return null;}
  const {sourceKey,label,resumeId,expiresAt}=next;
  return publishActivity(storage,ID,sourceKey,storage.getItem(sourceKey),label,{resumeId,expiresAt})?next:null;
 }catch{return null;}
}
export function warsResume(storage,target,source,now=Date.now()){
 const status=readProductActivity(storage,ID,now);
 if(status?.resumeId!==target||status.sourceKey!==source)return null;
 return warsCandidates(storage,now).find(c=>c.resumeId===target&&c.sourceKey===source)||null;
}
export function verifyOfficialResume(storage,result,candidate,now=Date.now()){
 try{
  const d=weeklyDefinition(now),attempt=result?.attempt;
  if(result?.current?.week!==d.week||candidate?.receipt?.attemptId!==attempt?.run?.id||!activeRun(attempt.run,d,'official',now)||!confirmedOfficial(storage,attempt,now))return null;
  return attempt;
 }catch{return null;}
}
