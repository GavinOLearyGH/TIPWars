import {VERSION,formatFor,validCell,neighbors,placements,bit,mask,roleAt,seeded,shuffle} from './geometry.mjs';
// Authority-side layout only, never imported by the opponent.
export function validateCourse(course){
  try{
    const f=formatFor(course.format);
    if(course.version!==VERSION||course.size!==f.size||!Array.isArray(course.holes)||course.holes.length!==f.pars.length)return ['Invalid course envelope'];
    const issues=[];let occupied=0n,blocked=0n;
    for(let i=0;i<f.pars.length;i++){
      const h=course.holes[i],par=f.pars[i];
      if(!h||h.number!==i+1||h.par!==par||!Array.isArray(h.cells)||h.cells.length!==par-1||h.cells.some(c=>!validCell(c,f.size))||new Set(h.cells).size!==h.cells.length){issues.push('Invalid hole '+(i+1));continue}
      let turns=0,prev=null;
      for(let j=1;j<h.cells.length;j++){
        const a=h.cells[j-1],b=h.cells[j],d=b-a;
        if(!neighbors(a,f.size).includes(b)){issues.push('Disconnected hole '+h.number);break}
        if(prev!==null&&d!==prev)turns++;prev=d;
      }
      if(turns>1)issues.push('Multiple doglegs on hole '+h.number);
      const m=mask(h.cells);if(m&occupied)issues.push('Overlapping hole '+h.number);if(m&blocked)issues.push('Touching hole '+h.number);
      occupied|=m;blocked|=mask(h.cells.flatMap(c=>neighbors(c,f.size)))|m;
    }
    return issues;
  }catch{return ['Invalid course envelope']}
}
export function courseSignature(course){if(validateCourse(course).length)throw new Error('Invalid course');return course.format+':'+course.holes.map(h=>h.cells.join('.')).join('|')}
// Deterministic seeded backtracking. Long holes placed first; no unsafe fallback.
export function generateCourse(format,seed){
  const f=formatFor(format);if(typeof seed!=='string'||seed.length===0||seed.length>256)throw new TypeError('Provide a nonempty seed string');
  const order=f.pars.map((par,i)=>({number:i+1,par})).sort((a,b)=>b.par-a.par||a.number-b.number);
  for(let attempt=0;attempt<8;attempt++){
    const rng=seeded('range-layout-v1:'+format+':'+seed+':'+attempt);
    const options=order.map(h=>shuffle(placements(f.size,h.par),rng));const chosen=[];let nodes=0;
    function search(i,blocked){
      if(i===order.length)return true;
      if(++nodes>120000)return false;
      for(const p of options[i]){
        if(p.mask&blocked)continue;
        chosen[i]=p;
        if(search(i+1,blocked|p.buffer))return true;
        if(nodes>120000)return false;
      }
      return false;
    }
    if(!search(0,0n))continue;
    const holes=order.map((h,i)=>({...h,cells:[...chosen[i].cells]})).sort((a,b)=>a.number-b.number);
    const course={version:VERSION,format,size:f.size,holes};
    if(validateCourse(course).length)throw new Error('Generator invariant failure');
    return course;
  }
  throw new Error('Seeded placement budget exhausted; choose a new seed');
}
export function targetAt(course,cell){
  for(const h of course.holes){const i=h.cells.indexOf(cell);if(i!==-1)return {kind:'target',hole:h.number,par:h.par,terrain:roleAt(i,h.cells.length)}}
  return null;
}
export function resolveShot(course,cell,clues={rough:true,clear:true}){
  if(!validCell(cell,course.size))throw new RangeError('Invalid cell');
  const known=targetAt(course,cell);if(known)return known;
  const near=neighbors(cell,course.size).some(c=>targetAt(course,c));
  return {kind:near?(clues.rough?'rough':'miss'):(clues.clear?'clear':'miss')};
}
