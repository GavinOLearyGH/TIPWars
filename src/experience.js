// Presentation-only helpers. Never mutate or advance the game, never draw RNG.
export const UI_VERSION='0.6.2';
const rounded=n=>Math.round(n*10)/10;
const names={stretch:'Stretch',strength:'Strength',swing:'Swing',skill:'Skill',money:'Cash',time:'Time',energy:'Energy',fatigue:'Fatigue',confidence:'Confidence',form:'Form',trainingLoad:'Load'};
export function stateChanges(before,after){
 return [...Object.keys(before.stats).map(key=>({key,label:names[key],delta:rounded(after.stats[key]-before.stats[key])})),
 ...['money','time','energy','fatigue','confidence','form','trainingLoad'].map(key=>({key,label:names[key],delta:rounded(after[key]-before[key])}))].filter(x=>x.delta!==0);
}
export function campaignProgress(g,start,rating){
 const points=[{day:0,rating:start.rating},...g.history.map(h=>({day:h.day,rating:h.rating}))];
 if(g.phase==='playing')points.push({day:g.day,rating});
 return {points,dimensions:Object.keys(start.stats).map(key=>({key,label:names[key],start:start.stats[key],current:g.stats[key],gain:rounded(g.stats[key]-start.stats[key])})),
 ratingGain:rounded(rating-start.rating),phase:g.day<=10?'Build foundations':g.day<=20?'Develop your game':'Championship preparation'};
}
export function scoreBreakdown(holes){
 const result={score:0,par:0,relative:0,fairways:0,fairwayChances:0,greens:0,putts:0,penalties:0,groups:[]};
 const groups=new Map();
 for(const h of holes){
  const delta=h.score-h.par;result.score+=h.score;result.par+=h.par;result.relative+=delta;
  result.fairways+=Number(h.fairway===true);result.fairwayChances+=Number(h.fairway!==null);result.greens+=Number(h.green);result.putts+=h.putts;result.penalties+=h.penalties;
  const name=delta<=-3?'Albatross or better':delta===-2?'Eagles':delta===-1?'Birdies':delta===0?'Pars':delta===1?'Bogeys':'Doubles or worse';
  const group=groups.get(name)||{name,count:0,delta:0,order:delta<=-3?-3:delta>=2?2:delta};group.count++;group.delta+=delta;groups.set(name,group);
 }
 result.groups=[...groups.values()].sort((a,b)=>a.order-b.order);return result;
}
export function revealStage(g){return g.phase==='complete'&&g.uiReveal==='round1'?'round1':'final'}

export const DEVELOPMENT_LINKS=Object.freeze({stretch:{label:'Stretch',strength:'Stability',key:'stability'},strength:{label:'Strength',strength:'Power',key:'drive'},swing:{label:'Swing',strength:'Accuracy',key:'accuracy'},skill:{label:'Skill',strength:'Touch',key:'touch'}});
export function developsDimension(activity,dimension){return Object.hasOwn(DEVELOPMENT_LINKS,dimension)&&Number(activity?.gains?.[dimension])>0}
export function activityBoost(event,activity){return event?.bonus>0&&developsDimension(activity,event.boost)?{dimension:event.boost,percent:Math.round(event.bonus*100)}:null}
