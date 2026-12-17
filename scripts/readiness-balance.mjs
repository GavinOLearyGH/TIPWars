import * as r from '../src/rules.js';
import {consolidationState,consolidationSummary,consolidationGains} from '../src/consolidation.js';
import {externalSummary} from '../src/external.js';
import {specialtyLevels} from '../src/specialists.js';
import {competitionSharpness} from '../src/readiness.js';
const plans=process.argv[5]?.split(',')||['adaptive-sequence','adaptive-taper','adaptive-rest','adaptive-push','adaptive-late'];
const quota=Number(process.argv[2]||5),part=Number(process.argv[3]||0),parts=Number(process.argv[4]||1);
const counts={},seeds=[];
for(let i=0;seeds.length<quota*20;i++){
 const seed='v22-depth-'+i,c=r.championshipIntelligence(seed,1,r.COURSE_XP_VERSION).id;
 const p=r.STARTING_PROFILES.map(x=>x.id).find(p=>(counts[c+'|'+p]||0)<quota);if(!p)continue;
 counts[c+'|'+p]=(counts[c+'|'+p]||0)+1;seeds.push({seed,c,p});
}
function weights(s){
 const intel=r.championshipIntelligence(s.seed,s.day,s.version);
 const w={distance:0,flight:0,scramble:0,pace:0,lies:0};
 const types={long:'distance',narrow:'flight',recovery:'scramble',green:'pace',exposed:'lies'};
 for(const h of intel.layout)if(types[h.type])w[types[h.type]]+=1/3;
 const surface=intel.reports.find(x=>x.day===8)?.text||'',forecast=intel.reports.filter(x=>x.day>=16).at(-1)?.text||'';
 if(/rough/i.test(surface))w.scramble+=5;
 if(/soft/i.test(surface))w.distance+=5;
 if(/firm/i.test(surface))w.pace+=5;
 if(/Crosswinds/i.test(forecast))w.flight+=4;
 if(/Wet\./i.test(forecast))w.distance+=4;
 if(/Dry and fast/i.test(forecast))w.pace+=4;
 return w;
}
function play(seed,profile,plan,version){
 let s=r.newCampaign(seed,profile,version);
 const adaptive=plan.startsWith('adaptive'),taper=plan!=='adaptive-no-taper',cheap=plan==='cheapest',exp=plan==='expensive';
 while(s.phase==='playing'){
  const w=weights(s),d=r.currentDecision(s);
  if(d&&!(plan==='adaptive-rest'&&s.day>=25)){
   const option=cheap||exp?'decline':d.id==='competition'?((plan==='course-first'||s.day>=18)&&s.money>=100&&s.fatigue<25?'enter':'decline'):d.id==='sponsor'?(s.money<180||plan==='cash-hoard'?'help':'practice'):d.id==='recovery'?(s.fatigue>15||s.trainingLoad>25?'recover':'decline'):d.id==='mentor'?(s.money>160?'meet':'independent'):'decline';
   if(!r.decisionAvailability(s,option))s=r.resolveDecision(s,option);
  }
  for(let i=0;i<4;i++){
   const choices=r.ACTIVITY_CATALOG.map(a=>r.getActivity(s,a.id)).filter(a=>a&&!r.activityAvailability(s,a.id));
   if(!choices.length)break;
   if(plan==='adaptive-rest'&&s.day>=25){const a=choices.find(a=>a.id==='rest');if(a&&(s.energy<90||s.fatigue>0||s.trainingLoad>10))s=r.performActivity(s,a.id);else break;continue;}
   if(cheap||exp){
    const paid=choices.filter(a=>a.cost>=0).sort((a,b)=>(cheap?1:-1)*(a.cost-b.cost)||a.id.localeCompare(b.id));
    const a=paid[0]||choices.sort((a,b)=>a.cost-b.cost)[0];
    s=r.performActivity(s,a.id);continue;
   }
   const last=s.day===30,late=taper&&s.day>=27;const seq=consolidationState({...s,version:r.CONSOLIDATION_VERSION});
   const p=plan==='ball-striker'?{stretch:.7,strength:1.3,swing:2.7,skill:.7}:plan==='short-game'?{stretch:.7,strength:.7,swing:.8,skill:2.8}:{stretch:1,strength:1.15,swing:1.55,skill:1.65};
   if(adaptive){p.strength+=w.distance*.10;p.swing+=w.flight*.10;p.skill+=(w.scramble+w.pace)*.085;p.stretch+=w.lies*.16;}
   function value(a){
    if(plan==='adaptive-push'&&s.day>=25&&a.id==='rest')return -100;
    if(a.id==='rest')return (s.fatigue*.065+s.trainingLoad*.04+(100-s.energy)*.025)*(late?(last?2.3:1.35):(last?2:1))-.8;
    if(a.cost<0)return last?-100:plan==='cash-hoard'?(s.money<550?5:.6):s.money<45?6:s.money<105?3.5:s.money<180?1.8:.2;
    let v=Object.entries(a.gains).reduce((sum,[k,g])=>sum+g*p[k]*(102-s.stats[k])/60,0)/a.time;
    if(plan==='balanced'||adaptive)v+=Object.keys(a.gains).reduce((sum,k)=>sum+Math.max(0,Math.max(...Object.values(s.stats))-s.stats[k])*.025,0);
    if(['nine','twilight'].includes(a.id))v+=plan==='course-first'?2.8:plan==='adaptive-moderate-course'?(r.courseExperience(s)<8?2.1:r.courseExperience(s)<12?1.1:.2):adaptive?(r.courseExperience(s)<8?1.2:.35):.55;
    if(a.id==='fitting')v+=s.money>200?1.5:.25;
    v+=(a.deal&&plan!=='adaptive-no-market'?.30:0)-Math.max(a.cost,0)/(Math.max(s.money,70))*1.1-a.fatigue*.035;
    if(adaptive&&late)v-=a.fatigue*(last?.15:.07);else if(last)v-=a.fatigue*.12;
    if(adaptive){
     // Uses only prior activities and visible resources; no future market or course knowledge.
     if(['lesson','clinic','masterclass','launchmonitor','puttinglab'].includes(a.id)){
      const key=['clinic','puttinglab'].includes(a.id)?'skill':'swing';
      v+=!late&&s.money>=170&&seq.coach[key]===null?.85:-1.0;
     }
     if(a.id==='range'&&seq.coach.swing!==null||a.id==='short'&&seq.coach.skill!==null)v+=1.15;
     if(['nine','twilight'].includes(a.id)&&(seq.rehearsal.swing!==null||seq.rehearsal.skill!==null))v+=.75;
    }
    if(plan==='adaptive-taper'&&s.day>=25){
     const golfToday=s.actions.some(x=>x.day===s.day&&['range','short','nine','twilight'].includes(x.id));
     if(['range','short','nine','twilight'].includes(a.id)&&!golfToday&&s.day<=29)v+=1.7;
     if(['gym','job','lesson','clinic','masterclass'].includes(a.id))v-=2;
     if(golfToday||s.day===30)v-=a.fatigue*.12;
    }
    if(plan==='adaptive-push'&&s.day>=25&&['range','short','nine','twilight','gym'].includes(a.id))v+=3;
    if(plan==='adaptive-late'&&s.day>=25&&['range','short','nine','twilight','gym'].includes(a.id))v+=1.25;
    if(plan==='cash-hoard')v*=.75;
    return v;
   }
   choices.sort((a,b)=>value(b)-value(a)||a.id.localeCompare(b.id));const a=choices[0];if(value(a)<0)break;
   let focus;
   if((plan==='adaptive-focus'||plan==='adaptive-blind')&&s.day<27&&s.actions.filter(a=>a.focus).length<6){
    const levels=specialtyLevels(s);
    const options=r.focusOptions(s,a.id).filter(f=>!r.activityAvailability(s,a.id,f.id)&&levels[f.id]<9&&(plan==='adaptive-blind'||w[f.id]>=2));
    focus=options.sort((x,y)=>(plan==='adaptive-focus'?w[y.id]-w[x.id]:0)||levels[x.id]-levels[y.id])[0]?.id;
   }
   s=r.performActivity(s,a.id,focus);
  }
  s=r.endDay(s);
 }
 return s;
}
for(const [i,{seed,c,p}] of seeds.entries()){
 if(i%parts!==part)continue;
 const results={};
 for(const version of [r.CONSOLIDATION_VERSION,r.VERSION])for(const plan of plans){
  const g=play(seed,p,plan,version),t=g.tournament,s=t.summary,review=consolidationSummary(g),entries=[...g.actions,...g.decisions],ext=externalSummary(g),count={};
  for(const x of g.actions)count[x.id]=(count[x.id]||0)+1;
  results[version+'/'+plan]={sharp:competitionSharpness(g)?.value??null,score:t.score,rating:t.rating,cash:g.money,energy:g.energy,fatigue:g.fatigue,load:g.trainingLoad,exp:r.courseExperience(g),first:t.first,second:t.second,gir:s.greens,fairway:s.fairways,putts:s.putts,scrambles:s.scrambles,misses:s.scrambleChances,penalties:s.penalties,setbacks:g.consequences.length,hrs:entries.reduce((n,a)=>n+a.time,0),spent:entries.reduce((n,a)=>n+Math.max(0,a.cost),0),count,focus:g.actions.filter(a=>a.focus).length,reinforced:review?.followed??0,applied:review?.applied??0,unreinforced:review?.unreinforced??0,deals:ext.filter(x=>x.kind!=='closure'&&x.used).length};
 }
 console.log(JSON.stringify({seed,c,p,results}));if(i%10===part)console.error('completed',i+1,'/',seeds.length);
}
