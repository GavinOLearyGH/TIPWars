// Pure, public rules; no hidden course or game seed.
export const VERSION='0.1.0';
export const PRODUCT_ID='tipwars-arena'; // candidate only; not registered
export const FORMATS=Object.freeze({
  'play-3':Object.freeze({id:'play-3',size:7,pars:Object.freeze([3,4,5]),par:12,targets:9}),
  'front-nine':Object.freeze({id:'front-nine',size:9,pars:Object.freeze([4,4,3,5,4,4,3,5,4]),par:36,targets:27})
});
export function formatFor(id){if(!Object.hasOwn(FORMATS,id))throw new RangeError('Unknown format');return FORMATS[id]}
export const validCell=(i,size)=>Number.isInteger(i)&&i>=0&&i<size*size;
export const bit=i=>1n<<BigInt(i);
export const mask=arr=>arr.reduce((m,i)=>m|bit(i),0n);
export function neighbors(i,size){
  if(!validCell(i,size))throw new RangeError('Invalid cell');
  const x=i%size,y=Math.floor(i/size),a=[];
  if(x>0)a.push(i-1);if(x<size-1)a.push(i+1);if(y>0)a.push(i-size);if(y<size-1)a.push(i+size);
  return a;
}
export const roleAt=(i,length)=>i===0?'tee':i===length-1?'green':'fairway';
const cache=new Map();
// All oriented legal tee-to-green paths. No reversal, no diagonal, at most one turn.
export function placements(size,par){
  const key=size+':'+par;if(cache.has(key))return cache.get(key);
  if(![7,9].includes(size)||![3,4,5].includes(par))throw new RangeError('Unsupported geometry');
  const results=[];
  function visit(path,step,turns){
    if(path.length===par-1){
      const m=mask(path),buffer=mask(path.flatMap(i=>neighbors(i,size)))|m;
      results.push(Object.freeze({cells:Object.freeze([...path]),mask:m,buffer}));return;
    }
    for(const next of neighbors(path.at(-1),size)){
      if(path.includes(next))continue;
      const d=next-path.at(-1),t=turns+(step!==null&&d!==step?1:0);
      if(t<=1)visit([...path,next],d,t);
    }
  }
  for(let i=0;i<size*size;i++)visit([i],null,0);
  const frozen=Object.freeze(results);cache.set(key,frozen);return frozen;
}
export function hash(value){let h=2166136261;for(const c of String(value))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
export function seeded(seed){let s=hash(seed);return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}
export function shuffle(items,rng){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
