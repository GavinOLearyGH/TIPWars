// Controlled order-only study: three identical sessions, one per day in a
// synthetic late-campaign fixture; fixed prices, readiness, resources, and
// seeded championship draws. Actual session engine and repeat logic unchanged.
import * as r from '../src/rules.js';
import {simulateWeatherChampionship} from '../src/championship.js';
import {consolidationSummary} from '../src/consolidation.js';
const count=Number(process.argv[2]||200);
const shortGame=process.argv[3]==='short';
const coach=shortGame?'clinic':'lesson',practice=shortGame?'short':'range';
const orders={forward:[coach,practice,'nine'],reverse:['nine',practice,coach],mixed:[practice,coach,'nine']};
for(let i=0;i<count;i++){
 const seed='order-v24-'+i,profile=r.STARTING_PROFILES[i%4].id;
 const out={seed,profile};
 for(const version of [r.COURSE_XP_VERSION,r.CONSOLIDATION_VERSION])for(const [name,order] of Object.entries(orders)){
  let s=r.newCampaign(seed,profile,version);
  Object.assign(s,{stats:{stretch:65,strength:65,swing:65,skill:65},money:500,confidence:65,form:65});
  for(let j=0;j<order.length;j++){
   // Isolate training order from incidental weather/events, and start each
   // session with the same condition. Money and time costs are still charged.
   const id=order[j];Object.assign(s,{day:24+j,time:8,energy:100,fatigue:0,trainingLoad:0,setbackDays:0,confidence:65,form:65});
   s.market={...s.market,event:{id:'none'},external:undefined,rates:{...s.market.rates,[id]:r.ACTIVITY_CATALOG.find(x=>x.id===id).cost},stock:{...s.market.stock,[id]:2}};
   s=r.performActivity(s,id);
  }
  Object.assign(s,{day:30,energy:100,fatigue:0,trainingLoad:0,setbackDays:0,confidence:65,form:65});
  out[version+'/'+name]={score:simulateWeatherChampionship(s).score,swing:s.stats.swing,skill:s.stats.skill,spend:500-s.money,summary:consolidationSummary(s)};
 }
 console.log(JSON.stringify(out));
}
