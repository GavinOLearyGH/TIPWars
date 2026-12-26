// Presentation only. No course generation, opponent policy or shot resolution.
export function wallTiming(pace,reduceMotion){
 if(reduceMotion)return {think:100,incoming:80,impact:210,return:0};
 if(pace==='fast')return {think:580,incoming:320,impact:740,return:200};
 return {think:900,incoming:700,impact:1600,return:300};
}
export function flightTiming(pace,reduceMotion){return reduceMotion?0:pace==='fast'?560:760;}
export function describeImpact(before,after,shot){
 const kind=shot.kind==='target'?'target':shot.kind==='rough'?'rough':'clear';
 const completed=kind==='target'&&
  !before.opponent.holes[shot.hole-1].complete&&after.opponent.holes[shot.hole-1].complete;
 return {cell:shot.cell,kind,completedHole:completed?shot.hole:null,
  title:completed?'TIP completed hole '+shot.hole:kind==='target'?'TIP hit a target':kind==='rough'?'TIP found rough':'TIP found clear'};
}
