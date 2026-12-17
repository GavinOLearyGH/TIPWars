import {sharpnessAdjustment} from './readiness.js?v=0.25';
export const VERSION='0.8.0',DAYS=30;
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
{id:'gym',name:'Strength Training',location:'home',time:3,energy:24,cost:15,gains:{strength:4.2,stretch:.9},fatigue:9,confidence:0,form:0,desc:'Build power and supporting mobility, but tiring.'},
{id:'rest',name:'Recovery & Sleep',location:'home',time:2,energy:0,cost:0,gains:{},fatigue:-23,energyRestore:31,confidence:2,form:0,desc:'Repair fatigue and restore energy.'},
{id:'range',name:'Range Practice',location:'range',time:3,energy:20,cost:24,gains:{swing:3.5},fatigue:7,confidence:1,form:2,desc:'Improve ball striking and form.'},
{id:'short',name:'Short Game Drills',location:'short',time:3,energy:17,cost:20,gains:{skill:3.7},fatigue:5,confidence:1,form:1,desc:'Develop touch around the greens.'},
{id:'nine',name:'Play Nine Holes',location:'course',time:4,energy:24,cost:48,gains:{swing:1.5,skill:1.8},fatigue:8,confidence:2,form:4,desc:'Transfer practice to on-course form.'},
{id:'lesson',name:'Private Swing Lesson',location:'academy',time:3,energy:12,cost:85,gains:{swing:6.8},fatigue:2,confidence:3,form:0,desc:'Expensive but effective coaching.'},
{id:'clinic',name:'Scoring Clinic',location:'academy',time:3,energy:13,cost:74,gains:{skill:6.3},fatigue:2,confidence:3,form:1,desc:'Sharpen course management and touch.'},
{id:'fitting',name:'Club Fitting',location:'shop',time:2,energy:6,cost:115,gains:{strength:1.5,swing:1.2},fatigue:0,confidence:3,form:0,desc:'Buy a lasting equipment advantage.',once:true,equipment:2.3},
{id:'job',name:'Part-Time Shift',location:'home',time:4,energy:23,cost:-100,gains:{},fatigue:8,confidence:-1,form:-1,desc:'Earn a daily wage at the cost of preparation.'},
// Special opportunities: only listed on the day they are offered.
{id:'masterclass',name:'Guest Coach Masterclass',location:'academy',time:4,energy:18,cost:125,gains:{swing:7.5,skill:3},fatigue:5,confidence:4,form:1,desc:'A visiting coach works on technique and scoring.',special:true},
{id:'twilight',name:'Twilight Nine',location:'course',time:4,energy:22,cost:48,gains:{swing:1.5,skill:1.8},fatigue:8,confidence:2,form:4,desc:'A last-minute tee time at a reduced green fee.',special:true},
{id:'puttinglab',name:'Putting Lab',location:'short',time:3,energy:10,cost:65,gains:{skill:5.5},fatigue:2,confidence:2,form:1,desc:'A specialist session focused on converting chances.',special:true},
{id:'launchmonitor',name:'Launch Monitor Session',location:'range',time:3,energy:16,cost:60,gains:{swing:4.8,skill:.8},fatigue:5,confidence:2,form:2,desc:'A rare opening for guided ball-flight analysis.',special:true},
{id:'caddie',name:'Caddie Shift',location:'course',time:5,energy:32,cost:-145,gains:{skill:1.1},fatigue:12,confidence:1,form:0,desc:'Earn a fee and observe course management, but lose training time.',special:true},
{id:'demo',name:'Pro Shop Demo Shift',location:'shop',time:4,energy:20,cost:-120,gains:{swing:.6},fatigue:7,confidence:0,form:-1,desc:'Help at a demo day and earn virtual cash.',special:true}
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
// The market schedule depends only on the campaign seed and day.
// Stock is the initial number of bookable places; null means unlimited.
const STOCK={mobility:null,rest:null,gym:[2,3],range:[2,4],short:[2,4],nine:[1,2],lesson:[0,2],clinic:[0,2],fitting:[0,1],job:[1,1]};
const roll=(seed,day,key)=>randomNext(hashSeed([seed,'market-v2',day,key].join('|'))).value;
const int=(r,min,max)=>min+Math.floor(r*(max-min+1));
export function dailyMarket(seed,day){
 const rates={},stock={};
 const development=ACTIVITY_CATALOG.filter(a=>a.special&&a.cost>0);
 const work=ACTIVITY_CATALOG.filter(a=>a.special&&a.cost<0);
 const specials=[];
 if(day===1||roll(seed,day,'rare-development')<.58)specials.push(development[int(roll(seed,day,'which-development'),0,development.length-1)].id);
 if(roll(seed,day,'rare-work')<.32)specials.push(work[int(roll(seed,day,'which-work'),0,work.length-1)].id);
 for(const a of ACTIVITY_CATALOG){
  if(a.special&&!specials.includes(a.id))continue;
  const price=roll(seed,day,'price:'+a.id),availability=roll(seed,day,'stock:'+a.id);
  // Occasional real bargains and demand spikes: baseline is the normal catalogue price.
  const multiplier=price<.15?.55+price/.15*.20:price>.85?1.25+(price-.85)/.15*.25:.80+(price-.15)/.70*.40;
  rates[a.id]=a.cost>0?Math.max(1,Math.round(a.cost*(a.special?(a.id==='twilight'?.50+price*.25:.70+price*.30):multiplier))):a.cost<0?-Math.round(-a.cost*(.80+price*.40)):0;
  const limits=STOCK[a.id];
  stock[a.id]=a.special?1:limits===null?null:int(availability,...limits);
 }
 // Keep the original daily event schedule separate from market randomness.
 const r=randomNext(hashSeed(String(seed)+'|event|'+day)).value;
 const event=r<.43?EVENTS[0]:EVENTS[1+Math.min(EVENTS.length-2,Math.floor((r-.43)/.57*(EVENTS.length-1)))];
 if(event.discount){rates[event.discount]=Math.max(1,Math.round(rates[event.discount]*(1-event.bonus)));if(stock[event.discount]===0)stock[event.discount]=1;}
 return {rates,stock,specials,event};
}
const copy=s=>structuredClone(s);
function applyEvent(s){if(s.eventApplied)return s;s=copy(s);const e=s.market.event;s.money=Math.max(0,s.money+(e.money||0));s.energy=clamp(s.energy+(e.energy||0),0,100);s.fatigue=clamp(s.fatigue+(e.fatigue||0),0,100);s.confidence=confidenceAfter(s.confidence,e.confidence||0);s.eventApplied=true;return s}
export function newCampaign(seed='classic',profile='balanced'){const p=STARTING_PROFILES.find(p=>p.id===profile)||STARTING_PROFILES[0],s={version:VERSION,seed:String(seed),profile:p.id,day:1,phase:'playing',money:p.money,time:8,energy:75,fatigue:10,confidence:p.confidence,form:45,stats:{...p.stats},equipment:0,purchased:[],actions:[],history:[],trainingLoad:0,setbackDays:0,decisions:[],consequences:[],eventApplied:false,market:dailyMarket(seed,1),tournament:null};return applyEvent(s)}

// Independent seeded schedule: choices never consume or change market inventory.
const decisionRoll=(seed,day,key)=>randomNext(hashSeed([seed,'decisions-v3',day,key].join('|'))).value;
const decline={id:'decline',label:'Pass',description:'Keep your resources and continue your day.',time:0,cost:0,energy:0};
const DILEMMAS=[
 {id:'sponsor',title:'Sponsor request',description:'A local sponsor needs help at a promotional event.',options:[{id:'help',label:'Help the sponsor',description:'Earn $85 · 3h · 16 energy · +5 fatigue, +7 load.',time:3,cost:-85,energy:16,fatigue:5,load:7},{id:'practice',label:'Protect practice time',description:'Keep your schedule; up to +3 confidence.',time:0,cost:0,energy:0,confidence:3}]},
 {id:'recovery',title:'A chance to recharge',description:'A friend offers a quiet afternoon away from golf.',options:[{id:'recover',label:'Take the afternoon',description:'2h · restore 20 energy, relieve 15 fatigue and 18 training load.',time:2,cost:0,energy:0,restore:20,fatigue:-15,load:-18},{id:'push',label:'Keep pushing',description:'+4 form · +9 training load.',time:0,cost:0,energy:0,form:4,load:9}]},
 {id:'mentor',title:'A mentor calls',description:'An experienced golfer offers a one-to-one strategy session.',options:[{id:'meet',label:'Meet the mentor',description:'$35 · 2h · 8 energy. Base skill +2.5 · +3 form · up to +5 confidence.',time:2,cost:35,energy:8,gains:{skill:2.5},form:3,confidence:5},{id:'independent',label:'Practise independently',description:'Keep the money and time; up to +2 confidence.',time:0,cost:0,energy:0,confidence:2}]},
 {id:'commitment',title:'A conflicting commitment',description:'A friend asks for help today. Your training plans are at risk.',options:[{id:'help',label:'Make time for them',description:'2h · 10 energy. −6 fatigue · −4 load · up to +5 confidence.',time:2,cost:0,energy:10,fatigue:-6,confidence:5,load:-4},{id:'train',label:'Stick to the plan',description:'Keep your training time, but lose 4 confidence.',time:0,cost:0,energy:0,confidence:-4}]}
];
const INVITATION={id:'competition',title:'Nine-hole club competition',description:'Test your game under pressure. A strong result earns virtual prizes; a poor one may hurt confidence.',options:[{id:'enter',label:'Enter competition',description:'$45 · 5h · 30 energy. Up to $180 virtual prizes · +12 fatigue, +15 load; 2.5 course experience · form and confidence depend on score.',time:5,cost:45,energy:30,fatigue:12,load:15,competition:true}]};
export function decisionForDay(seed,day){
 if(day<1||day>DAYS)return null;
 const first=int(decisionRoll(seed,0,'invite-1'),6,10),second=int(decisionRoll(seed,0,'invite-2'),18,22);
 let d=day===1?DILEMMAS[0]:day===first||day===second?INVITATION:decisionRoll(seed,day,'offer')<.32?DILEMMAS[int(decisionRoll(seed,day,'type'),0,DILEMMAS.length-1)]:null;
 return d?copy({...d,options:[...d.options,decline]}):null;
}
export function currentDecision(s){if(s.phase!=='playing')return null;const offer=decisionForDay(s.seed,s.day);return offer?{...offer,result:s.decisions.find(d=>d.day===s.day)||null}:null}
export function decisionAvailability(s,id){
 const d=currentDecision(s);if(!d)return 'No decision today';if(d.result)return 'Already decided';
 const o=d.options.find(o=>o.id===id);if(!o)return 'Unknown option';
 if(s.money<o.cost)return 'Not enough cash';if(s.time<o.time)return 'Not enough time';if(s.energy<o.energy)return 'Not enough energy';return null;
}
export function simulateCompetition(s){
 const round=simulateGolf(s,9,'club-competition'),relative=round.relative,prize=relative<=0?180:relative<=3?110:relative<=6?55:0;
 return {...round,prize,confidence:Math.round((confidenceAfter(s.confidence,relative<=3?10:relative<=6?4:-4)-s.confidence)*10)/10,form:Math.round((clamp(s.form+(relative<=3?8:relative<=6?4:-2),0,100)-s.form)*10)/10};
}
export function resolveDecision(state,id){
 const reason=decisionAvailability(state,id);if(reason)throw new Error(reason);
 const s=copy(state),d=currentDecision(s),o=d.options.find(o=>o.id===id),result=o.competition?simulateCompetition(s):null;
 s.money-=o.cost;s.time-=o.time;s.energy=clamp(s.energy-o.energy+(o.restore||0),0,100);
 s.fatigue=clamp(s.fatigue+(o.fatigue||0),0,100);s.trainingLoad=clamp(s.trainingLoad+(o.load||0),0,100);
 s.confidence=result?round(clamp(s.confidence+result.confidence,0,100)):confidenceAfter(s.confidence,o.confidence||0);s.form=clamp(s.form+(o.form||0)+(result?.form||0),0,100);
 for(const [stat,value] of Object.entries(o.gains||{}))s.stats[stat]=round(clamp(s.stats[stat]+value*clamp((102-s.stats[stat])/60,.12,1.1)*trainingEfficiency(state)*repeatFactor(state,stat),0,99));
 if(result)s.money+=result.prize;
 s.decisions.push({day:s.day,id:d.id,title:d.title,option:id,label:o.label,cost:o.cost,time:o.time,energy:o.energy,result});return s;
}
// Confidence gains slow as confidence rises; setbacks retain their full effect.
export function confidenceAfter(current,delta){return round(clamp(current+(delta>0?delta*clamp((100-current)/45,.15,1):delta),0,100))}
function trainingEfficiency(s){return clamp(1-s.fatigue/175,.45,1)*clamp(1-(s.trainingLoad||0)/250,.6,1)*clamp(.72+s.energy*.0056,.72,1)*(s.setbackDays>0?.8:1)}
function activityLoad(a){return a.id==='rest'?-22:a.id==='mobility'?-2:Math.max(0,a.energy-8)*.4+Math.max(0,a.fatigue)*.5}

export function getActivity(s,id){
 const a=ACTIVITY_CATALOG.find(a=>a.id===id);
 if(!a||!Object.hasOwn(s.market.rates,id))return null;
 const cost=s.market.rates[id],stock=s.market.stock[id],used=s.actions.filter(x=>x.day===s.day&&x.id===id).length;
 const remaining=stock===null?null:Math.max(0,stock-used);
 const change=a.cost===0?0:Math.round((Math.abs(cost)-Math.abs(a.cost))/Math.abs(a.cost)*100);
 const value=a.cost>0?-change:a.cost<0?change:0;
 return {...a,cost,normalCost:a.cost,remaining,change,value,deal:value>=15,highPrice:a.cost>0&&change>=15};
}
export function activityAvailability(s,id){
 if(s.phase!=='playing')return 'Campaign complete';
 const a=getActivity(s,id);
 if(!a)return 'Not offered today';
 if(a.once&&s.purchased.includes(id))return 'Already purchased';
 if(a.remaining===0)return 'Fully booked';
 if(s.time<a.time)return 'Not enough time';
 if(s.energy<a.energy)return 'Not enough energy';
 if(s.money<a.cost)return 'Not enough cash';
 return null;
}
export function marketOffers(s){
 return ACTIVITY_CATALOG.map(a=>getActivity(s,a.id)).filter(a=>a&&(a.special||a.deal)&&a.remaining!==0&&!(a.once&&s.purchased.includes(a.id))).sort((a,b)=>Number(b.special)-Number(a.special)||b.value-a.value||a.id.localeCompare(b.id));
}
// Resume an old active campaign without replaying today's event or charging for past actions.
export function migrateSave(old){
 if(!old||!['0.1.0','0.2.0','0.3.0','0.4.0'].includes(old.version)||old.phase!=='playing'||!old.market||!Array.isArray(old.actions))return null;
 const next=copy(old);if(['0.3.0','0.4.0'].includes(old.version)){next.version=VERSION;next.migrated=true;return validateSave(next)?next:null}Object.assign(next,{version:VERSION,trainingLoad:0,setbackDays:0,decisions:[],consequences:[],migrated:true});
 if(old.version==='0.2.0')return validateSave(next)?next:null;
 const market=dailyMarket(next.seed,next.day);
 for(const a of ACTIVITY_CATALOG){
  if(a.special||!Object.hasOwn(old.market.rates,a.id))continue;
  market.rates[a.id]=old.market.rates[a.id];
  const used=next.actions.filter(x=>x.day===next.day&&x.id===a.id).length;
  if(old.market.slots?.[a.id]===false)market.stock[a.id]=used;
  else if(market.stock[a.id]!==null)market.stock[a.id]=Math.max(used,market.stock[a.id]);
 }
 market.event=copy(old.market.event);next.market=market;next.version=VERSION;
 next.eventApplied=true;next.migrated=true;
 return validateSave(next)?next:null;
}
// Repeating development of the same dimension on one day has diminishing returns.
function repeatFactor(s,stat){
 const count=s.actions.filter(x=>x.day===s.day&&ACTIVITY_CATALOG.find(a=>a.id===x.id)?.gains[stat]>0).length+
  s.decisions.filter(d=>d.day===s.day&&d.id==='mentor'&&d.option==='meet'&&stat==='skill').length;
 // Recent sessions in this dimension count across the preceding three days.
 const recent=s.actions.filter(x=>x.day<s.day&&x.day>=s.day-3&&ACTIVITY_CATALOG.find(a=>a.id===x.id)?.gains[stat]>0).length+
  s.decisions.filter(d=>d.day<s.day&&d.day>=s.day-3&&d.id==='mentor'&&d.option==='meet'&&stat==='skill').length;
 return 1/(1+.40*count)*Math.max(.65,1/(1+.12*recent));
}
// Preview the actual rounded gain, using exactly the same rule as the action.
export function projectedGains(s,id){
 const a=getActivity(s,id);if(!a)return {};
 return Object.fromEntries(Object.entries(a.gains).map(([stat,value])=>{
  const diminishing=clamp((102-s.stats[stat])/60,.12,1.1),boost=s.market.event.boost===stat?1+s.market.event.bonus:1;
  const next=round(clamp(s.stats[stat]+value*diminishing*trainingEfficiency(s)*repeatFactor(s,stat)*boost,0,99));
  return [stat,round(next-s.stats[stat])];
 }));
}
export function courseExperience(s){
 return Math.min(12,s.actions.filter(a=>['nine','twilight'].includes(a.id)).length+
  s.decisions.filter(d=>d.id==='competition'&&d.result).length*2.5);
}
export function performActivity(state,id){const reason=activityAvailability(state,id);if(reason)throw new Error(reason);const s=copy(state),a=getActivity(s,id);s.money-=a.cost;s.time-=a.time;s.energy-=a.energy;
for(const [stat,gain] of Object.entries(projectedGains(state,id)))s.stats[stat]=round(s.stats[stat]+gain);
s.fatigue=clamp(s.fatigue+a.fatigue,0,100);s.energy=clamp(s.energy+(a.energyRestore||0),0,100);const usefulRecovery=state.fatigue>=15||state.energy<=65||state.trainingLoad>=20;
s.confidence=confidenceAfter(s.confidence,a.id==='rest'&&(!usefulRecovery||s.actions.some(x=>x.day===s.day&&x.id==='rest'))?0:a.confidence);s.form=clamp(s.form+a.form,0,100);
s.trainingLoad=round(clamp(s.trainingLoad+activityLoad(a),0,100));
if(a.once){s.purchased.push(id);s.equipment+=a.equipment||0}s.actions.push({day:s.day,id,cost:a.cost,time:a.time});return s}
export function performanceRating(s){const x=s.stats,development=x.stretch*.14+x.strength*.21+x.swing*.35+x.skill*.30,balancedBonus=(Math.min(...Object.values(x))-40)*.05;return round(development+balancedBonus+s.equipment+s.form*.10+s.confidence*.055-s.fatigue*.16+(s.energy-50)*.045-Math.max(0,(s.trainingLoad||0)-40)*.10-(s.setbackDays>0?2:0))}

 // Fixed fictional nine-hole loops; the championship plays four loops over two rounds.
 // Difficulty affects approach and tee accuracy; no real course data or shot inputs.
export const GOLF_HOLES=Object.freeze([
 {par:4,difficulty:0},{par:5,difficulty:.02},{par:3,difficulty:.04},
 {par:4,difficulty:-.03},{par:4,difficulty:.06},{par:3,difficulty:-.02},
 {par:5,difficulty:-.04},{par:4,difficulty:.03},{par:4,difficulty:0}
].map(Object.freeze));
const chance=(n,lo=.01,hi=.98)=>clamp(n,lo,hi);
// Readiness is evaluated per hole, with simulated fatigue accumulating during a round.
// This does not alter the campaign state or charge resources again.
export function golfProfile(s,hole=1){
 const x=s.stats,fitness=(x.stretch+x.strength)/2;
 const inRound=(hole-1)%18,second=hole>18?1:0;
 const strain=Math.max(0,s.fatigue*.38+(100-s.energy)*.26+Math.max(0,s.trainingLoad-40)*.25+(s.setbackDays>0?8:0)
  +inRound*(.85-fitness*.006)+second*(5-fitness*.045));
 // V0.23 doubles championship course-experience transfer; older rules retain original coefficients.
 const experience=courseExperience(s)*(['0.23.0','0.24.0','0.25.0'].includes(s.version)?2:1),mental=(s.confidence-50)*.12+(s.form-50)*.16;
 const sharp=sharpnessAdjustment(s);
 return {strain:round(strain),drive:round(clamp(x.strength+.18*(x.stretch-50)-strain*.65,0,100)),
  accuracy:round(clamp(x.swing+.27*(x.stretch-50)+mental+s.equipment+experience*.45-strain+sharp.accuracy,0,100)),
  touch:round(clamp(x.skill+mental+experience*.35-strain*.60+sharp.touch,0,100)),
  stability:round(clamp(x.stretch+mental-strain*.80,0,100))};
}
// Draw exactly seven values per hole, keyed only to the campaign, event and hole.
// Changing training choices never changes which random draws the golfer faces.
function simulateGolf(s,count,scope,adjustProfile,layout=GOLF_HOLES){
 const holes=[];
 for(let i=0;i<count;i++){
  const hole=i+1,setup=layout[i%layout.length],{par,difficulty}=setup,raw=golfProfile(s,hole),p=adjustProfile?adjustProfile(raw,par,setup):raw;
  let rng=hashSeed([s.seed,'golf-v4',scope,s.day,hole].join('|'));
  const u=Array.from({length:7},()=>{const r=randomNext(rng);rng=r.seed;return r.value});
  const fairway=par===3?null:u[0]<chance(.29+p.accuracy*.006+p.stability*.0015-difficulty-(setup.fairway||0));
  const penalty=u[1]<chance(.13-p.accuracy*.0008-p.stability*.0004+difficulty*.25+(setup.penalty||0)+(setup.type==='narrow'?(85-raw.accuracy)*.002:0),.005,.25)?1:0;
  const green=u[2]<chance(.145+p.accuracy*.0044+p.drive*.0018+(fairway===true?.10:fairway===false?-.07:0)-difficulty-(setup.approach||0)+(setup.type==='exposed'?(p.stability-75)*.006:setup.type==='long'?(p.drive-75)*.006:setup.type==='narrow'?(raw.accuracy-85)*.007:0)-penalty*.10);
  const reachable=par===5&&green&&fairway&&!penalty&&u[3]<chance((p.drive-35)*.010+p.accuracy*.001+(setup.reach||0)+(setup.type==='long'?(p.drive-75)*.004:0),.00,.65);
  const approachStrokes=par-2-(reachable?1:0);
  const recoveryStrokes=green?0:1+(u[4]<chance(.34-p.touch*.0028+(setup.recovery||0),.02,setup.type ? .42 : .35)?1:0);
  // A missed green makes the first putt shorter on average; one-putt thresholds
  // never overlap the three-putt range, preserving the scoring benefit of GIR.
  const onePutt=chance(.06+p.touch*.00365+(green?0:.18+(setup.recoveryPutt||0))+(reachable?-.035:0)-difficulty*.25-(setup.putting||0),.04,.78);
  const threePutt=chance(.235-p.touch*.0019+difficulty*.18+(setup.putting||0),.025,setup.type ? .35 : .30);
  const putts=u[5]<onePutt?1:u[5]>1-threePutt?3:2;
  // Rare short-game hole-out: only on a clean one-stroke recovery and would-be one putt.
  const chipIn=!green&&recoveryStrokes===1&&putts===1&&u[6]<chance(p.touch*.0007,0,.07);
  const actualPutts=chipIn?0:putts;
  const score=approachStrokes+penalty+recoveryStrokes+actualPutts;
  // A penalty stroke can mean GIR is lost even if the approach reached the green.
  const greens=green&&approachStrokes+penalty<=par-2;
  holes.push({hole,par,score,relative:score-par,fairway,green:greens,approachStrokes,recoveryStrokes,putts:actualPutts,penalties:penalty,
   scramble:!greens&&score<=par,reachable,strain:p.strain,...(setup.type?{characteristic:setup.label}: {})});
 }
 const score=holes.reduce((n,h)=>n+h.score,0),par=holes.reduce((n,h)=>n+h.par,0);
 const summary=holes.reduce((a,h)=>{a.fairways+=Number(h.fairway===true);a.fairwayChances+=Number(h.fairway!==null);a.greens+=Number(h.green);a.scrambles+=Number(h.scramble);a.scrambleChances+=Number(!h.green);a.putts+=h.putts;a.penalties+=h.penalties;a.birdies+=Number(h.relative===-1);a.eagles+=Number(h.relative<=-2);a.bogeys+=Number(h.relative===1);a.doublePlus+=Number(h.relative>=2);return a},{fairways:0,fairwayChances:0,greens:0,scrambles:0,scrambleChances:0,putts:0,penalties:0,birdies:0,eagles:0,bogeys:0,doublePlus:0});
 return {holes,score,par,relative:score-par,rating:performanceRating(s),summary};
}
export function simulateTournament(s,adjustProfile,layout){
 const t=simulateGolf(s,36,'championship',adjustProfile,layout);
 return {...t,first:t.holes.slice(0,18).reduce((n,h)=>n+h.score,0),second:t.holes.slice(18).reduce((n,h)=>n+h.score,0)};
}
export function endDay(state){if(state.phase!=='playing')throw new Error('Campaign complete');let s=copy(state),actions=s.actions.filter(a=>a.day===s.day);const decision=currentDecision(s);if(decision&&!decision.result){s.decisions.push({day:s.day,id:decision.id,title:decision.title,option:'expired',label:'Expired',cost:0,time:0,energy:0,result:null})}const chosen=s.decisions.find(d=>d.day===s.day);if(!actions.length&&(!chosen||['decline','expired'].includes(chosen.option)))s.confidence=clamp(s.confidence-2,0,100);s.history.push({day:s.day,actions:actions.map(a=>a.id),market:{rates:{...s.market.rates},stock:{...s.market.stock},specials:[...s.market.specials],...(s.market.external?{external:structuredClone(s.market.external)}:{})},money:s.money,stats:{...s.stats},fatigue:s.fatigue,trainingLoad:s.trainingLoad,decision:chosen?.option||null,rating:performanceRating(s),unusedTime:s.time});
if(s.day===DAYS){s.tournament=simulateTournament(s);s.phase='complete';s.time=0;return s}
const wasLimited=s.setbackDays>0;
 s.setbackDays=Math.max(0,s.setbackDays-1);
 s.trainingLoad=round(clamp(s.trainingLoad-6-(s.time>=2?4:0),0,100));
 s.day++;s.time=8;
 if(!wasLimited&&s.trainingLoad>=65&&decisionRoll(s.seed,s.day,'setback')<.30+(s.trainingLoad-65)/50){
  s.setbackDays=2;
  s.consequences.push({day:s.day,id:'overload',title:'Training setback',load:s.trainingLoad,duration:2});
 }
 if(s.setbackDays>0)s.time=6;s.energy=clamp(s.energy+38+Math.min(8,s.history.at(-1).unusedTime*2),0,100);s.fatigue=clamp(s.fatigue-13,0,100);if(s.consequences.at(-1)?.day===s.day){s.fatigue=clamp(s.fatigue+8,0,100);s.energy=clamp(s.energy-10,0,100)}s.form=round(clamp(s.form+(45-s.form)*.055,0,100));s.confidence=round(clamp(s.confidence+(55-s.confidence)*.045,0,100));s.market=dailyMarket(s.seed,s.day);s.eventApplied=false;return applyEvent(s)}
export function validateSave(s){return !!(s&&s.version===VERSION&&typeof s.seed==='string'&&Number.isInteger(s.day)&&s.day>=1&&s.day<=30&&['playing','complete'].includes(s.phase)&&Array.isArray(s.history)&&Array.isArray(s.actions)&&s.market&&s.market.stock&&s.market.rates&&Array.isArray(s.market.specials)&&Array.isArray(s.purchased)&&Array.isArray(s.decisions)&&Array.isArray(s.consequences)&&Number.isFinite(s.trainingLoad)&&s.trainingLoad>=0&&s.trainingLoad<=100&&Number.isInteger(s.setbackDays)&&s.setbackDays>=0&&s.setbackDays<=2&&DIMENSIONS.every(d=>Number.isFinite(s.stats?.[d]))&&['money','time','energy','fatigue','confidence','form'].every(k=>Number.isFinite(s[k])))}
