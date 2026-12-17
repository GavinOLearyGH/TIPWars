// V0.24: ordered, bounded preparation cycles, derived from the action ledger.
// No extra save fields, RNG draws, resource charges, or scoring modifiers.
export const CONSOLIDATION_VERSION='0.24.0';
export const COACH_WINDOW=5, PRACTICE_WINDOW=4;
const tracks=['swing','skill'];
const coaching={lesson:['swing'],clinic:['skill'],masterclass:['swing','skill'],launchmonitor:['swing'],puttinglab:['skill']};
const practice={range:['swing'],short:['skill']};
const course=new Set(['nine','twilight']);
export const hasConsolidation=s=>[CONSOLIDATION_VERSION,'0.25.0'].includes(s?.version);
const blank=()=>({swing:null,skill:null});
function expire(state,day){
 for(const k of tracks){
  if(state.coach[k]!==null&&day-state.coach[k]>COACH_WINDOW){state.missed++;state.coach[k]=null}
  if(state.rehearsal[k]!==null&&day-state.rehearsal[k]>PRACTICE_WINDOW){state.rehearsal[k]=null}
 }
}
function factors(state,id){
 const result={};
 for(const k of coaching[id]||[])result[k]=state.coach[k]===null?.85:.65;
 for(const k of practice[id]||[])if(state.coach[k]!==null)result[k]=1.35;
 if(course.has(id))for(const k of tracks)if(state.rehearsal[k]!==null)result[k]=1.35;
 return result;
}
function advance(state,id,day){
 if(coaching[id])for(const k of coaching[id]){
  state.coached++;
  if(state.coach[k]!==null){state.repeated++;state.missed++}
  state.coach[k]=day;
  // A new technical change supersedes earlier rehearsal for that track.
  state.rehearsal[k]=null;
 }
 if(practice[id])for(const k of practice[id]){
  if(state.coach[k]!==null){state.followed++;state.coach[k]=null}
  state.rehearsal[k]=day;
 }
 if(course.has(id))for(const k of tracks)if(state.rehearsal[k]!==null){
  state.applied++;state.rehearsal[k]=null;
 }
}
export function consolidationState(s){
 const state={coach:blank(),rehearsal:blank(),coached:0,followed:0,applied:0,repeated:0,missed:0};
 if(!hasConsolidation(s))return state;
 for(const a of s.actions||[]){expire(state,a.day);advance(state,a.id,a.day)}
 expire(state,s.day);
 return state;
}
export function consolidationGains(s,id,gains){
 if(!hasConsolidation(s))return gains;
 const f=factors(consolidationState(s),id);
 return Object.fromEntries(Object.entries(gains).map(([k,v])=>[k,Math.round(Math.max(0,Math.min(99-s.stats[k],v*(f[k]??1)))*10)/10]));
}
export function consolidationSummary(s){
 if(!hasConsolidation(s))return null;
 const a=consolidationState(s);
 return {coached:a.coached,followed:a.followed,applied:a.applied,repeated:a.repeated,unreinforced:a.missed+tracks.filter(k=>a.coach[k]!==null).length};
}
