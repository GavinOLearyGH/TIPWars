export const VERSION='0.1.0',DAYS=30;
export const LOCATIONS={course:'Course',range:'Range',short:'Short Game Area',academy:'Academy',shop:'Pro Shop',home:'Home'};
export const DIMENSIONS=['stretch','strength','swing','skill'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const round=x=>Math.round(x*10)/10;
export function hashSeed(input){let h=2166136261;for(const c of String(input))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0||1}
export function randomNext(seed){const s=(seed+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return {seed:s,value:((t^(t>>>14))>>>0)/4294967296}}
export const STARTING_PROFILES=[
{id:'balanced',name:'Balanced Amateur',subtitle:'Solid all-rounder',stats:{stretch:45,strength:45,swing:45,skill:45},money:360,confidence:55},
{id:'talent',name:'Natural Talent',subtitle:'Brilliant swing, limited funds',stats:{stretch:38,strength:43,swing:57,skill:43},money:280,confidence:57},
{id:'grinder',name:'Range Grinder',subtitle:'Power and ball striking',stats:{stretch:42,strength:49,swing:51,skill:33},money:420,confidence:49},
{id:'veteran',name:'Weekend Veteran',subtitle:'Experienced around the greens',stats:{stretch:35,strength:38,swing:41,skill:59},money:410,confidence:54}
];
export const ACTIVITY_CATALOG=[
{id:'mobility',name:'Mobility Session',location:'home',time:2,energy:12,cost:0,gains:{stretch:3.3},fatigue:2,confidence:0,form:0,desc:'Build flexibility and consistency.'},
{id:'gym',name:'Strength Training',location:'home',time:3,energy:24,cost:15,gains:{strength:4.2},fatigue:9,confidence:0,form:0,desc:'More power, but tiring.'},
{id:'rest',name:'Recovery & Sleep',location:'home',time:2,energy:0,cost:0,gains:{},fatigue:-23,energyRestore:31,confidence:2,form:0,desc:'Repair fatigue and restore energy.'},
{id:'range',name:'Range Practice',location:'range',time:3,energy:20,cost:24,gains:{swing:3.5},fatigue:7,confidence:1,form:2,desc:'Improve ball striking and form.'},
{id:'short',name:'Short Game Drills',location:'short',time:3,energy:17,cost:20,gains:{skill:3.7},fatigue:5,confidence:1,form:1,desc:'Develop touch around the greens.'},
{id:'nine',name:'Play Nine Holes',location:'course',time:4,energy:24,cost:48,gains:{swing:1.5,skill:1.8},fatigue:8,confidence:2,form:4,desc:'Transfer practice to on-course form.'},
{id:'lesson',name:'Private Swing Lesson',location:'academy',time:3,energy:12,cost:85,gains:{swing:6.8},fatigue:2,confidence:3,form:0,desc:'Expensive but effective coaching.'},
{id:'clinic',name:'Scoring Clinic',location:'academy',time:3,energy:13,cost:74,gains:{skill:6.3},fatigue:2,confidence:3,form:1,desc:'Sharpen course management and touch.'},
{id:'fitting',name:'Club Fitting',location:'shop',time:2,energy:6,cost:115,gains:{strength:1.5,swing:1.2},fatigue:0,confidence:3,form:0,desc:'Buy a lasting equipment advantage.',once:true,equipment:2.3},
{id:'job',name:'Part-Time Shift',location:'home',time:4,energy:23,cost:-100,gains:{},fatigue:8,confidence:-1,form:-1,desc:'Earn $100 at the cost of preparation.'}
];
const EVENTS=[
{id:'none',title:'A quiet day',description:'No surprises today.',kind:'neutral'},
{id:'bonus',title:'Local Sponsor',description:'A sponsor contributes $65.',kind:'reward',money:65},
{id:'expense',title:'Unexpected Bill',description:'An unexpected bill costs $50.',kind:'setback',money:-50},
{id:'wind',title:'Windy Practice',description:'Swing training is 35% more effective today.',kind:'opportunity',boost:'swing',bonus:.35},
{id:'coach',title:'Guest Coach',description:'Private lessons are 35% off today.',kind:'opportunity',discount:'lesson',bonus:.35},
{id:'short',title:'Fast Greens',description:'Skill development is 35% more effective today.',kind:'opportunity',boost:'skill',bonus:.35},
{id:'sore',title:'Stiff Morning',description:'You wake up stiff. Recover or push through?',kind:'setback',fatigue:9},
{id:'focus',title:'Confidence Boost',description:'A breakthrough lifts confidence.',kind:'reward',confidence:6},
{id:'fees',title:'Green Fee Special',description:'Nine holes cost 40% less today.',kind:'opportunity',discount:'nine',bonus:.4},
{id:'energy',title:'Long Night',description:'Poor sleep costs you energy.',kind:'setback',energy:-12},
{id:'deal',title:'Pro Shop Sale',description:'Club fittings are 30% cheaper today.',kind:'opportunity',discount:'fitting',bonus:.3}
];
export function dailyMarket(seed,day){let x=hashSeed(String(seed)+'|market|'+day);const rates={};
for(const a of ACTIVITY_CATALOG){const r=randomNext(x);x=r.seed;rates[a.id]=a.cost>0?clamp(Math.round(a.cost*(.8+r.value*.48)),1,999):a.cost}
const r=randomNext(hashSeed(String(seed)+'|event|'+day)).value;
const event=r<.43?EVENTS[0]:EVENTS[1+Math.min(EVENTS.length-2,Math.floor((r-.43)/.57*(EVENTS.length-1)))];
if(event.discount)rates[event.discount]=Math.round(rates[event.discount]*(1-event.bonus));
const slots={lesson:randomNext(hashSeed(String(seed)+'|lesson|'+day)).value>.23,clinic:randomNext(hashSeed(String(seed)+'|clinic|'+day)).value>.3,fitting:randomNext(hashSeed(String(seed)+'|fitting|'+day)).value>.22};
return {rates,event,slots}}
const copy=s=>structuredClone(s);
function applyEvent(s){if(s.eventApplied)return s;s=copy(s);const e=s.market.event;s.money=Math.max(0,s.money+(e.money||0));s.energy=clamp(s.energy+(e.energy||0),0,100);s.fatigue=clamp(s.fatigue+(e.fatigue||0),0,100);s.confidence=clamp(s.confidence+(e.confidence||0),0,100);s.eventApplied=true;return s}
export function newCampaign(seed='classic',profile='balanced'){const p=STARTING_PROFILES.find(p=>p.id===profile)||STARTING_PROFILES[0],s={version:VERSION,seed:String(seed),profile:p.id,day:1,phase:'playing',money:p.money,time:8,energy:75,fatigue:10,confidence:p.confidence,form:45,stats:{...p.stats},equipment:0,purchased:[],actions:[],history:[],eventApplied:false,market:dailyMarket(seed,1),tournament:null};return applyEvent(s)}
export function getActivity(s,id){const a=ACTIVITY_CATALOG.find(a=>a.id===id);return a?{...a,cost:s.market.rates[id]}:null}
export function activityAvailability(s,id){if(s.phase!=='playing')return 'Campaign complete';const a=getActivity(s,id);if(!a)return 'Unknown activity';if(a.once&&s.purchased.includes(id))return 'Already purchased';if(s.market.slots[id]===false)return 'No openings today';if(s.time<a.time)return 'Not enough time';if(s.energy<a.energy)return 'Not enough energy';if(s.money<a.cost)return 'Not enough cash';return null}
export function performActivity(state,id){const reason=activityAvailability(state,id);if(reason)throw new Error(reason);const s=copy(state),a=getActivity(s,id);s.money-=a.cost;s.time-=a.time;s.energy-=a.energy;
for(const [stat,value]of Object.entries(a.gains)){const diminishing=clamp((102-s.stats[stat])/60,.12,1.1),boost=s.market.event.boost===stat?1+s.market.event.bonus:1,multiplier=clamp(1-s.fatigue/175,.45,1);s.stats[stat]=round(clamp(s.stats[stat]+value*diminishing*multiplier*boost,0,99))}
s.fatigue=clamp(s.fatigue+a.fatigue,0,100);s.energy=clamp(s.energy+(a.energyRestore||0),0,100);s.confidence=clamp(s.confidence+a.confidence,0,100);s.form=clamp(s.form+a.form,0,100);
if(a.once){s.purchased.push(id);s.equipment+=a.equipment||0}s.actions.push({day:s.day,id,cost:a.cost,time:a.time});return s}
export function performanceRating(s){const x=s.stats,development=x.stretch*.14+x.strength*.21+x.swing*.35+x.skill*.30,balancedBonus=(Math.min(...Object.values(x))-40)*.05;return round(development+balancedBonus+s.equipment+s.form*.10+s.confidence*.055-s.fatigue*.16+(s.energy-50)*.045)}
export function simulateTournament(s){const rating=performanceRating(s);let rng=hashSeed([s.seed,'final',s.day,JSON.stringify(s.stats),s.fatigue,s.form,s.confidence,s.equipment].join('|'));const holes=[];const pars=Array.from({length:36},(_,i)=>[4,5,3,4,4,3,5,4,4][i%9]);for(let i=0;i<36;i++){const r=randomNext(rng);rng=r.seed;const par=pars[i],skill=clamp((rating-40)/65,0,.85),u=r.value,eagle=par===5?.006+skill*.026:.002+skill*.002,birdie=eagle+.11+skill*.24,parLine=birdie+.42+skill*.16,bogeyLine=parLine+.30-skill*.19,doubleLine=bogeyLine+.13-skill*.13,score=Math.max(1,par+(u<eagle?-2:u<birdie?-1:u<parLine?0:u<bogeyLine?1:u<doubleLine?2:3));holes.push({hole:i+1,par,score,relative:score-par})}
const total=holes.reduce((n,h)=>n+h.score,0),par=pars.reduce((n,p)=>n+p,0);return {holes,score:total,par,relative:total-par,rating,first:holes.slice(0,18).reduce((n,h)=>n+h.score,0),second:holes.slice(18).reduce((n,h)=>n+h.score,0)}}
export function endDay(state){if(state.phase!=='playing')throw new Error('Campaign complete');let s=copy(state),actions=s.actions.filter(a=>a.day===s.day);if(!actions.length)s.confidence=clamp(s.confidence-2,0,100);s.history.push({day:s.day,actions:actions.map(a=>a.id),money:s.money,stats:{...s.stats},fatigue:s.fatigue,rating:performanceRating(s)});
if(s.day===DAYS){s.tournament=simulateTournament(s);s.phase='complete';s.time=0;return s}
s.day++;s.time=8;s.energy=clamp(s.energy+34,0,100);s.fatigue=clamp(s.fatigue-13,0,100);s.form=clamp(s.form-1,0,100);s.confidence=clamp(s.confidence-.4,0,100);s.market=dailyMarket(s.seed,s.day);s.eventApplied=false;return applyEvent(s)}
export function validateSave(s){return !!(s&&s.version===VERSION&&typeof s.seed==='string'&&Number.isInteger(s.day)&&s.day>=1&&s.day<=30&&['playing','complete'].includes(s.phase)&&Array.isArray(s.history)&&Array.isArray(s.actions)&&s.market&&DIMENSIONS.every(d=>Number.isFinite(s.stats?.[d]))&&['money','time','energy','fatigue','confidence','form'].every(k=>Number.isFinite(s[k])))}
