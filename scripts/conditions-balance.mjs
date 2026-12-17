import * as rules from '../src/rules.js';
import {play,POLICIES} from './balance.mjs';
import {simulateDistinctChampionship,simulateWeatherChampionship} from '../src/championship.js';
const n=Number(process.argv[2])||40;
const oldRules={...rules,newCampaign:(seed,p)=>rules.newCampaign(seed,p,rules.LAYOUT_VERSION)};
const rows=[];
for(const policy of POLICIES){
 let old=0,next=0,matched=0;
 for(let i=0;i<n;i++){
  const seed='policy-'+i,p=rules.STARTING_PROFILES[i%4].id,a=play(oldRules,seed,p,policy),b=play({...rules,newCampaign:(seed,p)=>rules.newCampaign(seed,p,rules.WEATHER_VERSION)},seed,p,policy);
  old+=a.tournament.relative;next+=b.tournament.relative;matched+=simulateWeatherChampionship(a).score-simulateDistinctChampionship(a).score;
 }
 rows.push({policy,v18:+(old/n).toFixed(2),v19:+(next/n).toFixed(2),weatherOnly:+(matched/n).toFixed(2)});
}
console.table(rows);
