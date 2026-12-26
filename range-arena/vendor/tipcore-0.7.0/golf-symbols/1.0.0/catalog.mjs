// TIPCore Golf Symbol Library 1.0.0 — presentation semantics only.
export const GOLF_SYMBOL_VERSION = '1.0.0';
const category = Object.freeze({
  position: Object.freeze({themeToken:'--tip-golf-symbol-position-fg',frame:'solid'}),
  skill: Object.freeze({themeToken:'--tip-golf-symbol-skill-fg',frame:'double'}),
  trouble: Object.freeze({themeToken:'--tip-golf-symbol-trouble-fg',frame:'dashed'})
});
const definition=(id,glyph,label,kind,origin='tipdots')=>Object.freeze({
  id,glyph,label,category:kind,...category[kind],origin
});
// The TIPDots keys and literal glyphs are preserved, including the duplicate ≋.
// Tee is the Lab proposal; no associated card, points, rule or product activation.
export const GOLF_SYMBOLS = Object.freeze([
  definition('fairway','≋','Fairway','position'),
  definition('green','⚑','Green','position'),
  definition('putt','●','One Putt','position'),
  definition('short','↗','Short Game','skill'),
  definition('recovery','↪','Recovery','skill'),
  definition('rough','≋','Rough','trouble'),
  definition('bunker','◒','Bunker','trouble'),
  definition('trees','♠','Trees','trouble'),
  definition('water','≈','Water','trouble'),
  definition('tee','⊤','Tee','position','lab-proposal')
]);
export const GOLF_SYMBOL_CATALOG = Object.freeze({version:GOLF_SYMBOL_VERSION,symbols:GOLF_SYMBOLS});
const byId=new Map(GOLF_SYMBOLS.map(s=>[s.id,s]));
export const getGolfSymbol=id=>typeof id==='string'?byId.get(id)??null:null;
// Validate portable JSON as a pinned catalog, not arbitrary game state.
// Changes to an established symbol or record shape require a reviewed new library version.
function exactFields(obj,reference){
  return !!obj&&Object.getPrototypeOf(obj)===Object.prototype&&
    Reflect.ownKeys(obj).length===Object.keys(reference).length&&Object.keys(reference).every(k=>{
      const d=Object.getOwnPropertyDescriptor(obj,k);
      return d?.enumerable===true&&Object.hasOwn(d,'value');
    });
}
export function validateGolfSymbolCatalog(input) {
  try {
    if(!exactFields(input,GOLF_SYMBOL_CATALOG)||input.version!==GOLF_SYMBOL_VERSION||
       !Array.isArray(input.symbols)||input.symbols.length!==GOLF_SYMBOLS.length)return ['Invalid 1.0.0 catalog envelope'];
    const errors=[];
    for(let i=0;i<GOLF_SYMBOLS.length;i++){
      const expected=GOLF_SYMBOLS[i],actual=input.symbols[i];
      if(!exactFields(actual,expected)||!Object.keys(expected).every(k=>actual[k]===expected[k]))errors.push('Invalid definition at '+i+' ('+expected.id+')');
    }
    return errors;
  }catch{return ['Invalid catalog'];}
}
