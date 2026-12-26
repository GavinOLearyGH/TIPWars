export {GOLF_SYMBOL_VERSION,GOLF_SYMBOLS,GOLF_SYMBOL_CATALOG,getGolfSymbol,validateGolfSymbolCatalog} from './catalog.mjs';
import {getGolfSymbol} from './catalog.mjs';
import {GOLF_SYMBOL_VECTORS} from './vectors.mjs';
const SVG='http://www.w3.org/2000/svg';
const viewModes=new Set(['glyph','vector','label']);
function vector(document,id){
  const svg=document.createElementNS(SVG,'svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('width','24');svg.setAttribute('height','24');
  svg.setAttribute('class','tip-golf-symbol__mark');
  svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
  const {stroke,fill}=GOLF_SYMBOL_VECTORS[id];
  for(const [d,isFill] of [[fill,true],[stroke,false]]){
    if(!d)continue;
    const path=document.createElementNS(SVG,'path');
    path.setAttribute('d',d);path.setAttribute('fill',isFill?'currentColor':'none');
    if(!isFill){path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','2');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');}
    svg.append(path);
  }
  return svg;
}
// Default vector avoids font/emoji variability. "glyph" renders the exact
// literal reference, "label" is the explicit text-only fallback.
// All modes keep the visible label. Do not infer identities from visual marks.
export function renderGolfSymbol(id,{mode='vector',document=globalThis.document}={}) {
  const s=getGolfSymbol(id);
  if(!s)throw new TypeError('Unknown golf symbol');
  if(!viewModes.has(mode))throw new TypeError('Unknown golf symbol render mode');
  if(!document?.createElement)throw new TypeError('DOM document required');
  const element=document.createElement('span');
  element.className='tip-golf-symbol';
  element.setAttribute('data-golf-symbol',s.id);
  element.setAttribute('data-golf-category',s.category);
  element.setAttribute('data-golf-frame',s.frame);
  if(mode==='glyph'){
    const mark=document.createElement('span');
    mark.className='tip-golf-symbol__mark tip-golf-symbol__glyph';
    mark.setAttribute('aria-hidden','true');mark.textContent=s.glyph;
    element.append(mark);
  }else if(mode==='vector'){
    try{element.append(vector(document,id));}catch{mode='label';}
  }
  element.setAttribute('data-golf-mode',mode);
  const label=document.createElement('span');
  label.className='tip-golf-symbol__label';label.textContent=s.label;element.append(label);
  return element;
}
