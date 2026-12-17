// Independent guest identity; never shares or uploads Classic or practice saves.
import {definitionFor} from './weekly.js?v=0.25';
export const ENDPOINT='https://theirishpar.com/TIPWars/api/weekly';
const TOKEN='tipwars.shared.identity.v1',REVEAL='tipwars.shared.reveal.v1';
function identity(){
 let token=localStorage.getItem(TOKEN);
 if(!/^[a-f0-9]{64}$/.test(token||'')){
  token=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  localStorage.setItem(TOKEN,token);
 }
 return token;
}
async function request(data,week){
 const url=ENDPOINT+(week?'?week='+encodeURIComponent(week):'');
 const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(10000),...(data?{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+identity()},body:JSON.stringify(data)}:{})});
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Shared leaderboard is not connected.');
 const result=await response.json();if(!response.ok)throw Error(result.error||'Weekly service unavailable');
 const current=result?.current;
 if(!current)throw Error('Weekly server schedule unavailable');
 const expected=definitionFor(current.week);
 if(current.startsAt!==expected.startsAt||current.endsAt!==expected.endsAt||current.version!==expected.version||current.seed!==expected.seed)throw Error('Weekly server schedule needs updating');
 return result;
}
export const getBoard=week=>request(null,week);
export const resumeShared=week=>request({action:'resume',week});
export const startShared=(week,name)=>request({action:'start',week,name});
export const sendCommand=(attempt,command,requestId)=>request({action:'command',week:attempt.run.week,attemptId:attempt.run.id,revision:attempt.revision,command,requestId});
export function getReveal(id){try{return JSON.parse(localStorage.getItem(REVEAL)||'{}')[id]}catch{return null}}
export function setReveal(id,stage){try{const values=JSON.parse(localStorage.getItem(REVEAL)||'{}');values[id]=stage;localStorage.setItem(REVEAL,JSON.stringify(values))}catch{}}
