import {VERSION,formatFor,validCell,hash} from './geometry.mjs';
import {generateCourse,validateCourse,resolveShot,targetAt} from './course.mjs';
export const SEATS=Object.freeze(['player','tip']);
const other=p=>p==='player'?'tip':'player';
const clone=structuredClone;
const validSeat=p=>SEATS.includes(p);
// Independent boards, identical format and construction constraints. Reject even
// geometrically identical occupancy with different labels/orientation.
const occupancy=c=>c.holes.flatMap(h=>h.cells).sort((a,b)=>a-b).join(',');
export function generateMatchCourses(format,seed,opponentSeed){
  if(typeof seed!=='string'||!seed.length||seed.length>256)throw new TypeError('Provide a nonempty seed string');
  if(opponentSeed!==undefined&&(typeof opponentSeed!=='string'||!opponentSeed.length||opponentSeed.length>256))throw new TypeError('Invalid opponent seed');
  const derived=(s,label)=>label+':'+s.slice(0,220)+':'+hash(s);
  const player=generateCourse(format,derived(seed,'player-course'));
  for(let i=0;i<8;i++){
    const tip=generateCourse(format,derived(opponentSeed??seed,'tip-course-'+i));
    if(occupancy(player)!==occupancy(tip))return {player,tip};
  }
  throw new Error('Unable to produce distinct courses');
}
export function createMatch({format='play-3',seed,opponentSeed,first='player',clues={rough:true,clear:true}}={}){
  return createMatchFromCourses(generateMatchCourses(format,seed,opponentSeed),{first,clues});
}
// Trusted authority factory. A seat attacks the other seat's course; a view may
// show its own course only. The AI receives knowledge(), never view() or seeds.
export function createMatchFromCourses(input,{first='player',clues={rough:true,clear:true}}={}){
  if(!input||SEATS.some(seat=>validateCourse(input[seat]).length)||input.player.format!==input.tip.format||occupancy(input.player)===occupancy(input.tip))throw new Error('Invalid or identical courses');
  if(!validSeat(first)||typeof clues?.rough!=='boolean'||typeof clues?.clear!=='boolean')throw new TypeError('Invalid match settings');
  const courses=clone(input),f=formatFor(courses.player.format),settings={rough:clues.rough,clear:clues.clear};
  const ownTiles=Object.fromEntries(SEATS.map(seat=>[seat,Array.from({length:f.size*f.size},(_,cell)=>({cell,...targetAt(courses[seat],cell)})).filter(t=>t.kind==='target')]));
  const shots={player:[],tip:[]};let turn=first,revision=0,phase='playing',finisher=null,outcome=null;
  function progress(seat){
    const found=shots[seat].filter(s=>s.kind==='target');
    const holes=f.pars.map((par,i)=>{const count=found.filter(s=>s.hole===i+1).length;return {number:i+1,par,found:count,targets:par-1,complete:count===par-1}});
    return {shots:shots[seat].length,found:found.length,completedHoles:holes.filter(h=>h.complete).length,holes};
  }
  function knowledge(seat){
    if(!validSeat(seat))throw new RangeError('Invalid seat');
    return clone({version:VERSION,format:f.id,clues:settings,shots:shots[seat]});
  }
  function view(seat){
    const k=knowledge(seat);
    return {...k,revision,phase,turn,first,finalReply:phase==='final-reply',outcome,
      own:progress(seat),opponent:progress(other(seat)),previousShot:clone(shots[seat].at(-1)??null),
      defense:clone({tiles:ownTiles[seat],shots:shots[other(seat)],previousShot:shots[other(seat)].at(-1)??null})};
  }
  function legalShots(seat){
    if(!validSeat(seat))throw new RangeError('Invalid seat');
    if(phase==='complete'||turn!==seat)return [];
    const used=new Set(shots[seat].map(x=>x.cell));return Array.from({length:f.size*f.size},(_,i)=>i).filter(i=>!used.has(i));
  }
  function shoot({seat,cell,expectedRevision}={}){
    if(!validSeat(seat))throw new RangeError('Invalid seat');
    if(phase==='complete')throw new Error('Match complete');
    if(expectedRevision!==revision)throw new Error('Stale revision');
    if(turn!==seat)throw new Error('Out of turn');
    if(!validCell(cell,f.size))throw new RangeError('Invalid cell');
    if(shots[seat].some(s=>s.cell===cell))throw new Error('Repeated shot');
    const shot={cell,...resolveShot(courses[other(seat)],cell,settings)};shots[seat].push(shot);revision++;
    const complete=progress(seat).found===f.targets;
    if(phase==='final-reply'){
      outcome=complete?'halved':finisher;phase='complete';turn=null;
    }else if(complete){
      finisher=seat;
      if(seat===first){phase='final-reply';turn=other(seat)}
      else{phase='complete';outcome=seat;turn=null}
    }else turn=other(seat);
    return {shot:clone(shot),revision,phase,turn,outcome};
  }
  return Object.freeze({view,knowledge,legalShots,shoot});
}
