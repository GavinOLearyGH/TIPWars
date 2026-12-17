// Read-only post-championship diagnostics. Never change a save or the engine.
import {championshipIntelligence,simulateWeatherChampionship} from './championship.js?v=0.25';
import {conditionedLayout} from './conditions.js?v=0.25';
import {SPECIALTIES,specialtyLevels,specialistLayout,focusPremium,hasSpecialists} from './specialists.js?v=0.25';
import {hasChampionship} from './rules.js?v=0.25';

const withoutFocus=(g,except=null)=>({...g,actions:g.actions.map(a=>{
 if(a.focus===except)return {...a};
 const {focus,focusGain,...rest}=a;return rest;
})});
const stages=h=>['approach','penalty','recovery','recoveryPutt','putting',...(h.par!==3?['fairway']:[]),...(h.par===5?['reach']:[])];
const reasons={
 distance:'Long approaches, soft fairways or wet weather (non-par 3s)',
 flight:'Narrow landing areas or crosswinds',
 scramble:'Demanding surrounds or thick rough; only when recovery is needed',
 pace:'Demanding greens, firm greens or dry and fast weather',
 lies:'Exposed terrain'
};
export function specialistReview(g){
 if(!['0.21.0','0.23.0','0.24.0','0.25.0'].includes(g.version)||g.phase!=='complete'||g.tournament?.holes?.length!==36)return null;
 const layout=conditionedLayout(g.seed,championshipIntelligence(g.seed,30,g.version).layout);
 const neutral=withoutFocus(g),base=specialistLayout(neutral,layout),levels=specialtyLevels(g);
 const rows=SPECIALTIES.map(f=>{
  const sessions=g.actions.filter(a=>a.focus===f.id).length;
  // Probe the existing engine at one point to count eligible holes even for unused skills.
  const probe={...neutral,actions:[...neutral.actions,{focus:f.id,focusGain:1}]};
  const focused=specialistLayout(probe,layout);
  const matches=focused.map((h,i)=>stages(h).some(k=>Math.abs((h[k]||0)-(base[i][k]||0))>1e-9));
  return {...f,level:levels[f.id],sessions,first:matches.slice(0,18).filter(Boolean).length,second:matches.slice(18).filter(Boolean).length,reason:reasons[f.id]};
 });
 const count=rows.reduce((n,r)=>n+r.sessions,0),premium=focusPremium(g);
 // Reproduce the recorded scorecard before displaying any hypothetical result.
 const actual=simulateWeatherChampionship(g);
 const reproducible=actual.score===g.tournament.score&&actual.holes.every((h,i)=>Object.keys(h).every(k=>h[k]===g.tournament.holes[i][k]));
 const off=count&&reproducible?simulateWeatherChampionship(neutral):null;
 return {rows,count,cost:count*premium.cost,hours:count*premium.time,comparison:off?{actual:actual.score,without:off.score,delta:off.score-actual.score}:null};
}

export function reviewRecord(g){
 const t=g.tournament,s=t?.summary;
 if(!s)return {};
 const entries=[...g.actions,...(g.decisions||[])],premium=focusPremium(g);
 const count=hasSpecialists(g)?g.actions.filter(a=>a.focus).length:0;
 return {
  championship:hasChampionship(g)?championshipIntelligence(g.seed,30,g.version).name:undefined,
  surface:t.surface,weather:t.roundConditions?.join(' / '),
  specialistSessions:count,specialistCash:count*premium.cost,specialistHours:count*premium.time,
  bookedHours:entries.every(a=>Number.isFinite(a.time))?entries.reduce((n,a)=>n+a.time,0):undefined,
  bookedSpend:entries.every(a=>Number.isFinite(a.cost))?entries.reduce((n,a)=>n+Math.max(0,a.cost),0):undefined,
  cashLeft:g.money,fairways:s.fairways+'/'+s.fairwayChances,greens:s.greens+'/36',scrambling:s.scrambles+'/'+s.scrambleChances,putts:s.putts,penalties:s.penalties
 };
}
export function specialistTip(g,review){
 if(!review?.count)return null;
 const s=g.tournament.summary,used=review.rows.filter(r=>r.sessions>0);
 const unmatched=used.filter(r=>r.first+r.second===0);
 const main=[...used].sort((a,b)=>b.sessions-a.sessions||b.level-a.level)[0];
 const detail=unmatched.length?' Our '+unmatched.map(r=>r.name.toLowerCase()).join(', ')+' focus had no matching holes.':' Our largest specialist investment was '+main.name.toLowerCase()+', applicable on '+(main.first+main.second)+' of 36 holes.';
 return 'We used '+review.count+' specialist '+(review.count===1?'session':'sessions')+' ('+review.hours+' extra '+(review.hours===1?'hour':'hours')+' and $'+review.cost+').'+detail+' '+(s.scrambleChances?'We saved par or better on '+s.scrambles+' of '+s.scrambleChances+' missed greens.':'We reached every green in regulation.')+' Where would a different allocation have helped?';
}
