// Only public geometry and the caller's own revealed information enter this module.
// Never import course generation, private layout, match state, opponents' shots or seed.
import {formatFor,neighbors,validCell,placements,mask,bit,roleAt,hash} from './geometry.mjs';
export const DIFFICULTIES=Object.freeze(['club','tour']);
function parse(knowledge){
  const f=formatFor(knowledge.format),shots=knowledge.shots;
  if(!Array.isArray(shots))throw new TypeError('Invalid knowledge');
  const seen=new Set(),hits=f.pars.map(()=>[]),rough=[],clear=[],miss=[];
  for(const shot of shots){
    if(!validCell(shot.cell,f.size)||seen.has(shot.cell))throw new Error('Invalid revealed cell');
    seen.add(shot.cell);
    if(shot.kind==='target'){
      if(!Number.isInteger(shot.hole)||shot.hole<1||shot.hole>hits.length||shot.par!==f.pars[shot.hole-1]||!['tee','fairway','green'].includes(shot.terrain))throw new Error('Invalid revealed target');
      hits[shot.hole-1].push(shot);
    }else if(shot.kind==='rough')rough.push(shot.cell);
    else if(shot.kind==='clear')clear.push(shot.cell);
    else if(shot.kind==='miss')miss.push(shot.cell);else throw new Error('Invalid clue');
  }
  return {f,seen,hits,rough,clear,miss};
}
export function chooseShot(knowledge,{difficulty='club',tieSeed='arena-tip'}={}){
  if(!DIFFICULTIES.includes(difficulty))throw new RangeError('Unknown difficulty');
  const {f,seen,hits,rough,clear,miss}=parse(knowledge),n=f.size;
  const available=Array.from({length:n*n},(_,i)=>i).filter(c=>!seen.has(c));
  if(!available.length)return null;
  const score=new Float64Array(n*n),allHits=hits.flat().map(h=>h.cell),hitMask=mask(allHits);
  const excluded=mask([...clear,...rough,...miss,...clear.flatMap(c=>neighbors(c,n))]);
  const add=(i,v)=>{if(!seen.has(i)&&!(bit(i)&excluded))score[i]+=v};
  // Clues already satisfied by a found adjacent target need no special priority.
  for(const c of rough){
    const ns=neighbors(c,n);if(ns.some(x=>allHits.includes(x)))continue;
    const unknown=ns.filter(x=>!seen.has(x)&&!(bit(x)&excluded));
    for(const x of unknown)add(x,unknown.length===1?(difficulty==='tour'?100:9):2/unknown.length);
  }
  if(difficulty==='club'){
    // Club follows a partly discovered hole using its revealed terrain and misses,
    // but does not build a full-board density map or eliminate foreign-hole buffers.
    for(let h=0;h<hits.length;h++)if(hits[h].length>0&&hits[h].length<f.pars[h]-1){
      const known=hits[h],own=mask(known.map(x=>x.cell)),foreign=hitMask&~own;
      const possible=placements(n,f.pars[h]).filter(p=>!(p.mask&(excluded|foreign))&&
        (p.mask&own)===own&&known.every(k=>roleAt(p.cells.indexOf(k.cell),p.cells.length)===k.terrain));
      if(possible.length){
        const support=new Uint16Array(n*n);
        for(const p of possible)for(const c of p.cells)if(!seen.has(c))support[c]++;
        for(const c of available)if(support[c])add(c,5*support[c]/possible.length);
      }
    }
    for(const c of available)add(c,1);
  }else{
    for(let i=0;i<hits.length;i++){
      const known=hits[i],par=f.pars[i];if(known.length>=par-1)continue;
      const own=mask(known.map(x=>x.cell)),foreign=hitMask&~own;
      const candidates=placements(n,par).filter(p=>!(p.mask&excluded)&&!(p.buffer&foreign)&&
        (p.mask&own)===own&&known.every(h=>roleAt(p.cells.indexOf(h.cell),p.cells.length)===h.terrain));
      if(!candidates.length)continue;
      const support=new Uint16Array(n*n);
      for(const p of candidates)for(const c of p.cells)if(!seen.has(c))support[c]++;
      for(const c of available)if(support[c]){
        // Exact per-hole constraints; guaranteed cells outrank heuristic searches.
        const ratio=support[c]/candidates.length;
        add(c,(known.length?8:1)*ratio+(ratio===1?50:0));
      }
    }
  }
  const tie=c=>hash(String(tieSeed)+':'+seen.size+':'+c);
  // Clear excludes its neighbors; if no scored candidate remains, still fire a legal shot.
  available.sort((a,b)=>score[b]-score[a]||Number(Boolean(bit(a)&excluded))-Number(Boolean(bit(b)&excluded))||tie(a)-tie(b)||a-b);
  return available[0];
}
