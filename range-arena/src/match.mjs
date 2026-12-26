import {VERSION,formatFor,validCell} from './geometry.mjs';
import {generateCourse,validateCourse,resolveShot} from './course.mjs';
export const SEATS=Object.freeze(['player','tip']);
const other=p=>p==='player'?'tip':'player';
const clone=structuredClone;
const validSeat=p=>SEATS.includes(p);
export function createMatch({format='play-3',seed,first='player',clues={rough:true,clear:true}}={}){
  return createMatchFromCourse(generateCourse(format,seed),{first,clues});
}
// Trusted factory: the course is copied into a closure, not exposed in views/snapshots.
// Same course for both seats, separate observations. No seed or opposing coordinates in public views.
export function createMatchFromCourse(input,{first='player',clues={rough:true,clear:true}}={}){
  if(validateCourse(input).length)throw new Error('Invalid course');
  if(!validSeat(first)||typeof clues?.rough!=='boolean'||typeof clues?.clear!=='boolean')throw new TypeError('Invalid match settings');
  const course=clone(input),f=formatFor(course.format),settings={rough:clues.rough,clear:clues.clear};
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
      own:progress(seat),opponent:progress(other(seat)),previousShot:clone(shots[seat].at(-1)??null)};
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
    const shot={cell,...resolveShot(course,cell,settings)};shots[seat].push(shot);revision++;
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
