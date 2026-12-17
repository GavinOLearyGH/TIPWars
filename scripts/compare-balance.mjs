// Compare the same heuristic policies, seed and profile on both versions.
// Not an optimizer or a prediction of real golfer results.
import * as old from '../src/engine-v05.js';
import * as current from '../src/engine.js';
import {play,POLICIES} from './balance.mjs';
const count=Number(process.argv[2])||80,rows=[];
for(const policy of POLICIES){
 const sums={v05:0,v08:0,mobilityOld:0,mobilityNew:0,confidenceOld:0,confidenceNew:0,energyOld:0,energyNew:0,competitionsOld:0,competitionsNew:0};
 for(let i=0;i<count;i++){
  const seed='policy-'+i,profile=current.STARTING_PROFILES[i%current.STARTING_PROFILES.length].id;
  const a=play(old,seed,profile,policy),b=play(current,seed,profile,policy);
  sums.v05+=a.tournament.relative;sums.v08+=b.tournament.relative;
  sums.mobilityOld+=a.actions.filter(x=>x.id==='mobility').length;sums.mobilityNew+=b.actions.filter(x=>x.id==='mobility').length;
  sums.confidenceOld+=a.confidence;sums.confidenceNew+=b.confidence;
  sums.energyOld+=a.energy;sums.energyNew+=b.energy;
  sums.competitionsOld+=a.decisions.filter(d=>d.result).length;sums.competitionsNew+=b.decisions.filter(d=>d.result).length;
 }
 rows.push({policy,...Object.fromEntries(Object.entries(sums).map(([k,v])=>[k,Math.round(v/count*10)/10]))});
}
console.table(rows);
