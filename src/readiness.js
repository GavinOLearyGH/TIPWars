// V0.25: short-lived competition sharpness, distinct from durable attributes,
// form, condition and golfer rating. No new save fields or random draws.
export const READINESS_VERSION='0.25.0';
export const hasReadiness=s=>s?.version===READINESS_VERSION;
const golfWork={range:16,short:16,nine:23,twilight:23,lesson:8,clinic:8,masterclass:8,puttinglab:12,launchmonitor:12};
const WINDOW=7,DAILY_CAP=24,DECAY=.78;
export function competitionSharpness(s){
 if(!hasReadiness(s))return null;
 const daily=Array(WINDOW).fill(0);
 const add=(day,amount)=>{
  const age=s.day-day;
  if(Number.isInteger(age)&&age>=0&&age<WINDOW)daily[age]+=amount;
 };
 for(const a of s.actions||[])add(a.day,golfWork[a.id]||0);
 for(const d of s.decisions||[])if(d.id==='competition'&&d.result)add(d.day,24);
 const value=Math.min(100,Math.round(25+daily.reduce((total,n,age)=>total+Math.min(n,DAILY_CAP)*DECAY**age,0)));
 return {value,level:value>=70?'Sharp':value>=50?'Building':'Rusty',golfDays:daily.filter(n=>n>0).length,daysSinceGolf:daily.findIndex(n=>n>0)};
}
export function sharpnessAdjustment(s){
 const r=competitionSharpness(s);
 if(!r)return {accuracy:0,touch:0};
 return {accuracy:(r.value-60)*.12,touch:(r.value-60)*.10};
}
