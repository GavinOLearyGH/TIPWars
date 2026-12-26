// A static, illustrative discovery board. Never imports match or opponent code.
import {renderGolfSymbol} from '../range-arena/vendor/tipcore-0.7.0/golf-symbols/1.0.0/index.mjs';
export const SHOWCASE_SHOTS=Object.freeze([
 {cell:5,kind:'target',hole:1,terrain:'tee'},
 {cell:16,kind:'target',hole:2,terrain:'tee',complete:true},
 {cell:17,kind:'target',hole:2,terrain:'fairway',complete:true},
 {cell:18,kind:'target',hole:2,terrain:'green',complete:true},
 {cell:29,kind:'target',hole:3,terrain:'tee'},
 {cell:36,kind:'target',hole:3,terrain:'fairway'},
 {cell:10,kind:'rough'},{cell:25,kind:'rough'},{cell:37,kind:'target',hole:3,terrain:'fairway'},
 {cell:0,kind:'clear'},{cell:43,kind:'rough'},{cell:47,kind:'clear'}
].map(Object.freeze));
export const SHOWCASE_REVEAL=18;

export function mountShowcase(preview){
 const wall=preview?.querySelector('#showcase-wall');
 if(!wall)return;
 const doc=wall.ownerDocument,shots=new Map(SHOWCASE_SHOTS.map(s=>[s.cell,s]));
 for(let i=0;i<49;i++){
  const shot=shots.get(i),tile=doc.createElement('div');
  tile.className='preview-cell';tile.dataset.kind=shot?.kind??'hidden';
  if(shot?.complete)tile.dataset.complete='true';
  if(i===SHOWCASE_REVEAL)tile.dataset.reveal='true';
  if(shot?.kind==='target'){
   const hole=doc.createElement('span');hole.className='preview-hole';hole.textContent=shot.hole;
   tile.append(hole,renderGolfSymbol(shot.terrain,{document:doc}));
  }else if(shot?.kind==='rough')tile.append(renderGolfSymbol('rough',{document:doc}));
  else if(shot?.kind==='clear'){
   const clear=doc.createElement('span');clear.className='preview-clear';clear.textContent='×';tile.append(clear);
  }
  wall.append(tile);
 }
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 if(motion.matches||document.hidden||typeof Element.prototype.animate!=='function')return;
 const stage=preview.querySelector('.showcase-stage'),ball=preview.querySelector('.range-ball'),target=wall.querySelector('[data-reveal]');
 const dot=doc.createElement('span');dot.className='showcase-flight';stage.append(dot);
 const from=ball.getBoundingClientRect(),to=target.getBoundingClientRect(),origin=stage.getBoundingClientRect();
 const x=from.left+from.width/2-origin.left-5,y=from.top+from.height/2-origin.top-5,tx=to.left+to.width/2-origin.left-5,ty=to.top+to.height/2-origin.top-5;
 const frames=[{transform:'translate('+x+'px,'+y+'px) scale(1)'},{transform:'translate('+((x+tx)/2)+'px,'+((y+ty)/2-44)+'px) scale(.75)',offset:.5},{transform:'translate('+tx+'px,'+ty+'px) scale(.45)'}];
 preview.dataset.showcase='flight';
 const animation=dot.animate(frames,{delay:500,duration:850,fill:'both',easing:'cubic-bezier(.18,.52,.48,1)'});
 let timer;
 const stop=()=>{clearTimeout(timer);animation.cancel();dot.remove();preview.dataset.showcase='static';motion.removeEventListener('change',stop);};
 motion.addEventListener('change',stop);
 animation.finished.then(()=>{
  dot.remove();if(motion.matches){stop();return;}
  preview.dataset.showcase='impact';
  timer=setTimeout(()=>{preview.dataset.showcase='settled';motion.removeEventListener('change',stop)},1050);
 },stop);
}
