// Presentation mapping only. A hidden cell must use a generic marker, not any terrain definition.
import {getGolfSymbol} from '../vendor/tipcore-0.7.0/golf-symbols/1.0.0/catalog.mjs';
export function shotSymbol(shot){
  if(!shot)return {id:'hidden',glyph:'',label:'Unrevealed',frame:'neutral'};
  if(shot.kind==='target')return getGolfSymbol(shot.terrain);
  if(shot.kind==='rough')return getGolfSymbol('rough');
  if(shot.kind==='clear')return {id:'clear',glyph:'×',label:'Clear',frame:'neutral'};
  if(shot.kind==='miss')return {id:'miss',glyph:'·',label:'No target',frame:'neutral'};
  throw new Error('Unknown shot result');
}
