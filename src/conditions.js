// Championship weather is seeded independently of training and daily markets.
import {hashSeed,randomNext} from './engine.js?v=0.21';
const pick=(seed,key,items)=>items[Math.floor(randomNext(hashSeed(seed+'|conditions-v19|'+key)).value*items.length)];
const surfaces=[
 {name:'Thick rough',text:'The rough around the greens has grown thick. Missed approaches are leaving awkward recovery shots.',focus:{touch:.25},recovery:.035},
 {name:'Soft fairways',text:'The fairways are soft after recent rain. Drives are stopping sooner than usual.',focus:{drive:.25},reach:-.065,approach:.015},
 {name:'Firm greens',text:'The greens have firmed up. Approach shots are releasing and putts are running farther.',focus:{touch:.25},approach:.015,putting:.015}
];
const weather=[
 {name:'Calm',text:'Light winds and settled skies.',focus:{}},
 {name:'Crosswinds',text:'Crosswinds are moving the ball on exposed holes.',focus:{stability:.3,accuracy:.2},fairway:.035,approach:.025,penalty:.008},
 {name:'Wet',text:'Rain is reducing carry and roll on longer holes.',focus:{drive:.35},approach:.025,reach:-.07},
 {name:'Dry and fast',text:'Dry conditions are producing quick greens and more release.',focus:{touch:.35},putting:.025,reach:.035}
];
export function championshipConditions(seed){
 const surface=pick(seed,'surface',surfaces),outlook=pick(seed,'outlook',weather);
 const first=pick(seed,'revision',[outlook,outlook,...weather.filter(w=>w!==outlook)]);
 const second=pick(seed,'second',[first,...weather]);
 return {surface,outlook,rounds:[first,second]};
}
export function conditionsReports(seed,day){
 const {surface,outlook,rounds}=championshipConditions(seed);
 return [
 {day:8,label:'Course report',text:surface.text,focus:surface.focus},
 {day:16,label:'Early conditions outlook',text:outlook.name+'. '+outlook.text+' This is the early outlook; it may change.',focus:outlook.focus},
 {day:24,label:'Final forecast',text:(rounds[0]===outlook?'The opening forecast holds. ':'The opening forecast has changed. ')+'Round 1: '+rounds[0].name+'. '+rounds[0].text+' Round 2: '+rounds[1].name+'. '+rounds[1].text,focus:rounds[0].focus}
 ].filter(r=>r.day<=day);
}
export function conditionedLayout(seed,layout){
 const {surface,rounds}=championshipConditions(seed);
 return rounds.flatMap(w=>layout.map(h=>{
  const exposed=h.type==='exposed'?1.35:1;
  const long=h.par===3?0:h.type==='long'?1.25:1;
  const factors={fairway:exposed,approach:1,penalty:exposed,reach:long,recovery:1,putting:1};
  return {...h,surface:surface.name,weather:w.name,...Object.fromEntries(Object.entries(factors).map(([k,f])=>[k,(h[k]||0)+((surface[k]||0)+(w[k]||0))*f])),
   focus:Object.fromEntries(['drive','accuracy','touch','stability'].map(k=>[k,(h.focus[k]||0)+(surface.focus[k]||0)+(w.focus[k]||0)*(k==='drive'?long:k==='stability'?exposed:1)]))};
 }));
}
