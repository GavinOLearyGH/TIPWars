// Explicit developer-only CLI: never included in player bundles. No network/storage.
import {generateCourse,validateCourse,courseSignature,targetAt} from '../src/course.mjs';
import {FORMATS} from '../src/geometry.mjs';
import {createMatchFromCourses,generateMatchCourses} from '../src/match.mjs';
import {chooseShot} from '../src/opponent.mjs';
const args=process.argv.slice(2),operation=args[0]??'simulate';
const opt=(k,f)=>args.find(x=>x.startsWith('--'+k+'='))?.split('=').slice(1).join('=')??f;
const formats=opt('format','all')==='all'?Object.keys(FORMATS):[opt('format','all')];
const count=Number(opt('count','100')),seed=opt('seed','range-lab-v1');
const player=opt('player','club'),tip=opt('tip','tour');
const clues={rough:opt('rough','on')==='on',clear:opt('clear','on')==='on'};
if(!Number.isSafeInteger(count)||count<1||count>10000)throw Error('count 1–10000');
for(const format of formats){
 if(operation==='inspect'){
  const c=generateCourse(format,seed);console.log(JSON.stringify(c,null,2));
  for(let r=0;r<c.size;r++)console.log(Array.from({length:c.size},(_,x)=>{const t=targetAt(c,r*c.size+x);return t?String(t.hole)+t.terrain[0].toUpperCase(): '..'}).join(' '));
 }else if(operation==='validate'){
  const signatures=new Set();let duplicates=0;
  for(let i=0;i<count;i++){const c=generateCourse(format,seed+'-'+i);if(validateCourse(c).length)throw Error('Invalid generated course');const s=courseSignature(c);duplicates+=Number(signatures.has(s));signatures.add(s)}
  console.log(JSON.stringify({format,layouts:count,unique:signatures.size,duplicates,valid:true}));
 }else if(operation==='simulate'){
  const stats={format,layouts:count,matches:0,player,tip,clues,playerWins:0,tipWins:0,halves:0,playerShots:0,tipShots:0,finalReplies:0,minShots:Infinity,maxShots:0};
  for(let i=0;i<count;i++){
   const pair=generateMatchCourses(format,seed+'-'+i);
   // Balance both starting seats and both layout assignments.
   for(const courses of [pair,{player:pair.tip,tip:pair.player}])for(const first of ['player','tip']){
    const m=createMatchFromCourses(courses,{first,clues});let replies=0;
    for(let j=0;j<2*courses.player.size*courses.player.size;j++){
     const v=m.view('player');if(v.phase==='complete')break;
     if(v.phase==='final-reply')replies++;
     const seat=v.turn,cell=chooseShot(m.knowledge(seat),{difficulty:seat==='player'?player:tip,tieSeed:'policy-v1-'+i+':'+seat});
     if(!m.legalShots(seat).includes(cell))throw Error('Illegal AI move');m.shoot({seat,cell,expectedRevision:v.revision});
    }
    const v=m.view('player');if(v.phase!=='complete'||v.own.shots!==v.opponent.shots)throw Error('Match termination/equal-shot invariant failed');
    stats.matches++;stats.playerWins+=Number(v.outcome==='player');stats.tipWins+=Number(v.outcome==='tip');stats.halves+=Number(v.outcome==='halved');stats.playerShots+=v.own.shots;stats.tipShots+=v.opponent.shots;stats.finalReplies+=replies;stats.minShots=Math.min(stats.minShots,v.own.shots);stats.maxShots=Math.max(stats.maxShots,v.own.shots);
   }
  }
  stats.meanShotsPerSeat=+(stats.playerShots/stats.matches).toFixed(2);console.log(JSON.stringify(stats));
 }else throw Error('Use inspect, validate or simulate');
}
