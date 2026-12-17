// Optional practice focus trades part of broad development for a specific skill.
// V0.21 adds a premium; the session still shares its parent booking.
export const SPECIALTIES=Object.freeze([
 {id:'distance',parent:'range',name:'Distance control',description:'Long approaches and reaching par 5s.'},
 {id:'flight',parent:'range',name:'Ball-flight control',description:'Narrow landing areas and crosswinds.'},
 {id:'scramble',parent:'short',name:'Greenside recovery',description:'Awkward misses and thick rough.'},
 {id:'pace',parent:'short',name:'Putting pace',description:'Demanding greens and quick surfaces.'},
 {id:'lies',parent:'nine',name:'Uneven lies',description:'Exposed terrain and awkward stances.'}
]);
export const SPECIALTY_MAX=12;
export const GENERAL_FACTOR=.65;
export const hasSpecialists=s=>['0.20.0','0.21.0','0.23.0','0.24.0','0.25.0'].includes(s?.version);
export const focusPremium=s=>['0.21.0','0.23.0','0.24.0','0.25.0'].includes(s?.version)?{cost:8,time:1}:{cost:0,time:0};
const round=x=>Math.round(x*10)/10;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export const specialtyLevels=s=>Object.fromEntries(SPECIALTIES.map(f=>[f.id,round((s.actions||[]).filter(a=>a.focus===f.id).reduce((n,a)=>n+a.focusGain,0))]));
export function focusOptions(s,id){return hasSpecialists(s)?SPECIALTIES.filter(f=>f.parent===id):[]}
export function specialtyGain(s,id,focus){
 if(!focusOptions(s,id).some(f=>f.id===focus))return 0;
 const level=specialtyLevels(s)[focus],recent=s.actions.filter(a=>a.focus===focus&&a.day>=s.day-3).length;
 const efficiency=clamp(1-s.fatigue/175,.45,1)*clamp(1-s.trainingLoad/250,.6,1)*clamp(.72+s.energy*.0056,.72,1)*(s.setbackDays>0?.8:1);
 return round(Math.min(SPECIALTY_MAX-level,3.5*efficiency*(1-level/20)*Math.max(.50,1/(1+.26*recent))));
}
export function focusedGains(gains){return Object.fromEntries(Object.entries(gains).map(([k,v])=>[k,round(v*GENERAL_FACTOR)]))}
export function applyFocus(before,after,id,focus,normal){
 if(!focus)return after;
 const gain=specialtyGain(before,id,focus);
 if(gain<=0)throw Error('Specialty fully developed');
 const gains=focusedGains(normal);
 for(const [k,value] of Object.entries(gains))after.stats[k]=round(before.stats[k]+value);
 const premium=focusPremium(before),action=after.actions.at(-1);
 after.money-=premium.cost;after.time-=premium.time;
 action.cost+=premium.cost;action.time+=premium.time;
 Object.assign(action,{focus,focusGain:gain});
 return after;
}
export function validateFocus(s){
 return s.actions.every(a=>a&&(a.focus===undefined?a.focusGain===undefined:SPECIALTIES.some(f=>f.id===a.focus&&f.parent===a.id)&&Number.isFinite(a.focusGain)&&a.focusGain>0&&a.focusGain<=3.5))&&Object.values(specialtyLevels(s)).every(n=>n>=0&&n<=SPECIALTY_MAX);
}
// Skill transfers selectively into particular scoring stages, not a universal
// rating bonus. Small normal-condition effects; larger in matching conditions.
export function specialistLayout(s,layout){
 const levels=specialtyLevels(s);
 return layout.map(h=>{
  const d=levels.distance/12*.7,f=levels.flight/12*.7,r=levels.scramble/12*.7,p=levels.pace/12*.7,l=levels.lies/12*.7;
  const long=h.type==='long',narrow=h.type==='narrow',exposed=h.type==='exposed',rough=h.type==='recovery'||h.surface==='Thick rough',fast=h.type==='green'||h.weather==='Dry and fast'||h.surface==='Firm greens',wind=h.weather==='Crosswinds',wet=h.weather==='Wet'||h.surface==='Soft fairways';
  if(['0.21.0','0.23.0','0.24.0','0.25.0'].includes(s.version))return {...h,
   fairway:(h.fairway||0)-f*(narrow?.14:wind?.095:0)-l*(exposed?.055:0),
   penalty:(h.penalty||0)-f*(narrow?.045:wind?.025:0),
   approach:(h.approach||0)-d*(h.par===3?0:long?.17:wet?.10:0)-l*(exposed?.145:0)-f*((wind||narrow)?.065:0),
   reach:(h.reach||0)+d*(long?.23:wet?.15:0),
   recovery:(h.recovery||0)-r*(h.type==='recovery'?.22:rough?.12:0)-l*(exposed?.09:0),
   recoveryPutt:r*(h.type==='recovery'?.17:rough?.08:0),
   putting:(h.putting||0)-p*(h.type==='green'?.09:fast?.038:0)
  };
  return {...h,
   fairway:(h.fairway||0)-f*(narrow?.075:wind?.055:.012)-l*(exposed?.035:0),
   penalty:(h.penalty||0)-f*(narrow?.025:wind?.015:.003),
   approach:(h.approach||0)-d*(h.par===3?0:long?.085:wet?.055:.012)-l*(exposed?.09:0)-f*(wind?.035:narrow?.035:0),
   reach:(h.reach||0)+d*(long?.16:wet?.10:.04),
   recovery:(h.recovery||0)-r*(rough?.15:.045)-l*(exposed?.06:0),
   recoveryPutt:r*(rough?.11:.04),
   putting:(h.putting||0)-p*(fast?.072:.018)
  };
 });
}
