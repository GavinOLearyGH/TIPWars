import {competitionSharpness} from './readiness.js?v=0.25';
// Presentation-only helpers. Never mutate or advance the game, never draw RNG.
export const UI_VERSION='0.26.2';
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

// Read-only presentation of the existing engine's playing profile.
// The caller supplies golfProfile; no simulation or random draw is made here.
export function championshipReadiness(g,profileAt){
 const opening=profileAt(g,1),closing=profileAt(g,36);
 const issues=[];
 if(g.setbackDays>0)issues.push('Active setback adds playing strain.');
 if(g.energy<70)issues.push('Low energy adds playing strain.');
 if(g.fatigue>=15)issues.push('Fatigue adds playing strain.');
 if(g.trainingLoad>40)issues.push('Load above 40 adds playing strain even when fatigue is zero and energy is full.');
 const level=opening.strain>=20?'High strain':opening.strain>=10?'Some strain':'Fresh';
 return {opening,closing,level,issues,extraStrain:rounded(closing.strain-opening.strain)};
}

// Reconcile observed round differences rather than attributing random outcomes
// to one training choice. All numbers come from the stored scorecard.
export function championshipAnalysis(holes){
 const round=hs=>{
  const b=scoreBreakdown(hs);
  return {...b,approach:hs.reduce((n,h)=>n+h.approachStrokes,0),recovery:hs.reduce((n,h)=>n+h.recoveryStrokes,0),
   scrambles:hs.filter(h=>h.scramble).length,missedGreens:hs.filter(h=>!h.green).length,
   openingStrain:hs[0]?.strain,closingStrain:hs.at(-1)?.strain};
 };
 const first=round(holes.slice(0,18)),second=round(holes.slice(18));
 const components=[['Long game','approach'],['Recovery shots','recovery'],['Putting','putts'],['Penalties','penalties']].map(([label,key])=>({label,first:first[key],second:second[key],delta:second[key]-first[key]}));
 return {first,second,components,delta:second.score-first.score};
}

// Replay prompts are descriptive heuristics, not scoring predictions or engine rules.
export function campaignInsights(g,allocation=[],experience=null){
 const t=g.tournament;
 if(!t||t.holes?.length!==36)return null;
 const s=t.summary,missed=s.scrambleChances,threePutts=t.holes.filter(h=>h.putts>=3).length;
 const rows=[];
 const strain=t.holes[0].strain,ending=t.holes.at(-1).strain;
 const loadKnown=Number.isFinite(g.trainingLoad),energyKnown=Number.isFinite(g.energy),fatigueKnown=Number.isFinite(g.fatigue);
 const condition=[energyKnown?'Energy '+Math.round(g.energy):null,fatigueKnown?'fatigue '+Math.round(g.fatigue):null,loadKnown?'load '+Math.round(g.trainingLoad):null].filter(Boolean).join(' · ');
 const recovery=Number.isFinite(strain)&&strain>=10||g.setbackDays>0||g.fatigue>=15||g.energy<70;
 if(condition)rows.push({label:'Championship condition',title:recovery?'Room for recovery':strain<10?'Fresh at the start':'Final condition',detail:condition+(Number.isFinite(strain)&&Number.isFinite(ending)?'. Playing strain '+strain+' → '+ending+'.':'.')});
 const strongBall=s.fairwayChances>0&&s.fairways/s.fairwayChances>=.7&&s.greens/36>=.55;
 rows.push({label:'On the course',title:strongBall?'Strong ball striking':s.birdies+s.eagles>0?'Scoring opportunities':'Championship performance',detail:strongBall?s.fairways+'/'+s.fairwayChances+' fairways · '+s.greens+'/36 greens in regulation.':s.greens+'/36 greens · '+s.birdies+' birdies · '+s.eagles+' eagles.'});
 const main=allocation?.[0];
 if(main)rows.push({label:'Time invested',title:main[0]+' · '+main[1]+'h',detail:'Your largest time investment across the campaign.'});
 let next;
 if(recovery&&competitionSharpness(g))next={title:'Test a lighter final week',detail:'Reduce late training load while retaining some golf practice. Compare both opening strain and competitive sharpness.'};
 else if(!recovery&&competitionSharpness(g)?.level==='Rusty')next={title:'Test a sharper finish',detail:'You arrived fresh but with limited recent golf preparation. Try maintaining some golf practice while protecting recovery.'};
 else if(recovery)next={title:'Test a lighter final week',detail:'Try reducing late training load and protecting energy before the championship. Compare your opening strain and score.'};
 else if(missed>=5&&s.scrambles/missed<.5)next={title:'Test more short-game practice',detail:'You saved par or better on '+s.scrambles+' of '+missed+' missed greens. Try shifting one or two sessions toward short-game practice while preserving recovery.'};
 else if(s.greens<18)next={title:'Test more approach practice',detail:'You reached '+s.greens+' of 36 greens in regulation. Try shifting a session toward swing practice and compare your greens hit.'};
 else if(s.penalties>=3)next={title:'Test more accuracy practice',detail:'You recorded '+s.penalties+' penalty strokes. Try an extra swing session and compare your penalty count.'};
 else if(threePutts>=3)next={title:'Test more putting practice',detail:'You had '+threePutts+' holes with three or more putts. Try a different putting practice allocation and compare.'};
 else if(Number.isFinite(experience)&&experience<8)next={title:'Test more course play',detail:'You finished with '+experience+'/12 course experience. Try allocating another session to course play and compare the score.'};
 else next={title:'Test a different training mix',detail:'Keep your final condition strong and shift one or two sessions to a different development area. Compare the score and round statistics.'};
 return {rows,next};
}


// TIP is a read-only adviser. It receives only already-revealed information.
// These thresholds select a message, not a game mechanic or an optimal action.
export function tipMessage(g,intel=null,news=[],_playing={},experience=null){
 const day=g.day,latest=intel?.reports.at(-1);
 if(intel&&day===1)return {kind:'championship',text:'We’re preparing for '+intel.name+'. '+intel.description};
 if(latest?.day===day)return {kind:'report',text:day===24?'The final forecast is in. Let’s see what the championship will demand.':'I’ve received an update from the championship course. It may change our preparation.'};
 if(day===30&&competitionSharpness(g))return {kind:'readiness',text:'We need to arrive both fresh and sharp. Is another golf session worth the strain today?'};
 if(day===30)return {kind:'readiness',text:'Any extra work now has to pay off immediately on the course. Is the potential gain worth arriving less fresh?'};
 if(g.setbackDays>0)return {kind:'condition',text:'With less time to work with, some of our original plans may no longer fit.'};
 if(g.trainingLoad>=65)return {kind:'condition',text:'The benefits of another demanding session need to outweigh the cost of arriving tired.'};
 if(g.energy<35||g.fatigue>=25)return {kind:'condition',text:'A session that looks good on paper may offer less value when we’re not fresh.'};
 if(day>=25&&g.trainingLoad>40)return {kind:'condition',text:'We have fewer days to absorb the strain of any remaining training.'};
 const upcoming=news.find(n=>n.day>=day&&n.day<=day+2&&!(n.day===day&&(n.kind==='competition'?g.decisions?.some(d=>d.day===day&&(d.id==='competition'||d.result)):g.actions?.some(a=>a.day===day&&a.id===n.id))));
 if(upcoming){
  const event=g.market?.event;
  const text=upcoming.cost>g.money?'We’re short on cash for this opportunity. Earning more would leave less time for preparation.':
   upcoming.cost<0?(event?.id==='expense'?'Today’s bill makes extra income worth considering, but it comes at the cost of preparation time.':'Extra income gives us more room to invest later, but it comes at the cost of preparation time.'):
   'A limited opportunity is worth weighing against what else we could do with the same time and cash.';
  return {kind:'opportunity',text};
 }
 if(g.trainingLoad>40)return {kind:'condition',text:'A day with less training could leave us more room for a demanding session later.'};
 if(day>=26&&competitionSharpness(g)?.level==='Rusty')return {kind:'readiness',text:'We have been away from golf practice recently. Can we restore some sharpness without adding too much strain?'};
 if(day>=26)return {kind:'readiness',text:'There’s less time now for a new investment to pay off.'};
 if(day>=12&&Number.isFinite(experience)&&experience<day/5)return {kind:'course',text:'We’ve had limited time on the course so far. How much competitive preparation fits into our plan?'};
 const stats=Object.entries(g.stats||{}).sort((a,b)=>a[1]-b[1]);
 if(stats.length&&stats.at(-1)[1]-stats[0][1]>=12)return {kind:'development',text:'Your '+DEVELOPMENT_LINKS[stats.at(-1)[0]].label.toLowerCase()+' has progressed ahead of your '+DEVELOPMENT_LINKS[stats[0][0]].label.toLowerCase()+'. Is that balance intentional?'};
 if(g.money<50)return {kind:'resources',text:'Cash is getting tight. Keep the remaining opportunities and your time budget in mind.'};
 return {kind:'quiet',text:''};
}

export function tipReview(t){
 if(t?.holes?.length!==36)return '';
 const a=championshipAnalysis(t.holes),delta=a.delta;
 const parText=r=>r.relative===0?'level par':Math.abs(r.relative)+(r.relative<0?' under par':' over par');
 const context='We opened with '+a.first.score+' ('+parText(a.first)+') and finished with '+a.second.score+' ('+parText(a.second)+').';
 if(delta>=4||delta<=-4){
  const changed=a.components.filter(c=>delta>0?c.delta>0:c.delta<0).sort((x,y)=>Math.abs(y.delta)-Math.abs(x.delta))[0];
  const detail=changed?' '+(changed.label==='Recovery shots'?'We took '+Math.abs(changed.delta)+' '+(changed.delta>0?'more':'fewer')+' recovery '+(Math.abs(changed.delta)===1?'shot':'shots'):changed.label+' used '+Math.abs(changed.delta)+' '+(changed.delta>0?'more':'fewer')+' '+(Math.abs(changed.delta)===1?'stroke':'strokes'))+' in Round 2.':'';
  return context+detail+' Let’s test a different preparation strategy; the score alone doesn’t tell us the cause.';
 }
 if(delta===0)return context+' Consistent scoring across both rounds. Where could we find the next improvement?';
 return context+' '+(delta<0?'We improved in the second round.':'The second round was a little tougher.')+' Let’s build on what worked and test one change next time.';
}

// Present the seeded course reports as observations, not training instructions.
// This changes no report identity, demand weight, or championship condition.
export function reportObservation(text){
 return ({
  'Thick rough around the greens. Touch will help with recovery.':'The rough around the greens is growing thick. Recovery shots could be demanding.',
  'Soft fairways limit roll. Extra power will be valuable.':'Soft fairways are limiting roll. Approach shots could be longer than usual.',
  'Tight landing areas are expected. Accuracy will be valuable.':'Tight landing areas are expected, leaving less room for misses.',
  'Firm greens are expected. Touch will matter more.':'Firm greens are expected. Approaches may be harder to hold.',
  'Exposed fairways make stability especially useful.':'Exposed fairways could offer little shelter.',
  'Long approaches are playing into the wind. Power will help.':'Long approaches are playing into the wind.',
  'Crosswinds expected. Prioritize stability and accuracy.':'Crosswinds are expected across the course. Ball flight and balance may be tested.',
  'Fast putting surfaces expected. Touch will help.':'Fast putting surfaces are expected. Pace control could be demanding.',
  'Calm conditions expected. No additional playing demands.':'Calm conditions are expected. No additional playing demands.'
 })[text]??text;
}

export const REPORT_DAYS=Object.freeze([1,8,16,24]);
export function pendingReportDay(day,seen=[]){return REPORT_DAYS.includes(day)&&!seen.includes(day)?day:null}
export function courseObservation(intel){
 return intel.observation||({long:'Long approaches and demanding par 5s await.',precision:'Narrow landing areas leave little room for misses.',short:'Small greens and challenging surrounds await.',links:'Exposed holes and uneven lies await.',balanced:'The course presents a varied mix of challenges.'})[intel.id]||intel.description;
}


