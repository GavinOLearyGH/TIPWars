// Rules V0.18: fictional championship layouts. Each course has 18 distinct
// holes, par 36 out / 36 in. Both rounds use the same layout.
// Characteristics affect only tournament probabilities, never training or rating.
const types=Object.freeze({
 long:{label:'Long approach',focus:{drive:1.35,accuracy:.20},approach:.035,reach:-.10},
 narrow:{label:'Narrow landing',focus:{accuracy:1.35,stability:.35},fairway:.08,penalty:.035,approach:.035},
 recovery:{label:'Demanding surrounds',focus:{touch:1.35,accuracy:.20},approach:.035,recovery:.065},
 green:{label:'Demanding green',focus:{touch:1.35},putting:.035},
 exposed:{label:'Exposed terrain',focus:{stability:1.45,accuracy:.35},fairway:.035,approach:.025,penalty:.008},
 mixed:{label:'Balanced test',focus:{drive:.25,accuracy:.25,touch:.25,stability:.25}}
});
const make=rows=>Object.freeze(rows.map(([par,type,difficulty],i)=>Object.freeze({number:i+1,par,type,difficulty,...types[type]})));
export const CHAMPIONSHIP_LAYOUTS=Object.freeze({
 long:make([
 [4,'long',.01],[5,'long',.02],[4,'narrow',-.02],[3,'green',-.03],[4,'long',.04],[5,'long',-.01],[3,'exposed',.01],[4,'long',-.03],[4,'mixed',0],
 [5,'long',.02],[4,'long',-.01],[3,'mixed',-.02],[4,'narrow',.03],[4,'long',.04],[3,'green',-.03],[5,'long',-.02],[4,'exposed',.01],[4,'long',0]]),
 precision:make([
 [4,'narrow',.01],[4,'narrow',.03],[3,'recovery',-.02],[5,'narrow',0],[4,'exposed',-.01],[3,'narrow',.02],[4,'narrow',-.03],[5,'mixed',-.02],[4,'narrow',.02],
 [4,'narrow',-.01],[3,'green',.01],[4,'narrow',.04],[5,'narrow',-.02],[4,'exposed',.01],[4,'narrow',.02],[3,'narrow',-.03],[5,'long',-.02],[4,'narrow',0]]),
 short:make([
 [4,'recovery',0],[3,'green',.01],[5,'recovery',-.02],[4,'green',.03],[4,'recovery',-.01],[3,'recovery',.02],[4,'green',-.03],[4,'narrow',-.02],[5,'recovery',.02],
 [3,'green',-.02],[4,'recovery',.02],[5,'mixed',-.03],[4,'green',.04],[3,'recovery',.01],[5,'recovery',-.02],[4,'green',.01],[4,'narrow',-.01],[4,'recovery',0]]),
 links:make([
 [4,'exposed',.01],[5,'exposed',-.01],[3,'exposed',.02],[4,'recovery',-.02],[5,'long',0],[4,'exposed',.03],[4,'exposed',-.03],[3,'green',-.01],[4,'exposed',.01],
 [4,'exposed',-.02],[4,'exposed',.01],[5,'long',0],[3,'exposed',.03],[4,'exposed',.03],[5,'exposed',-.02],[4,'recovery',-.03],[3,'exposed',.01],[4,'exposed',-.01]]),
 balanced:make([
 [4,'mixed',0],[5,'long',.02],[3,'green',.01],[4,'narrow',-.02],[4,'recovery',.03],[3,'exposed',-.02],[5,'mixed',-.03],[4,'long',.02],[4,'narrow',0],
 [4,'recovery',-.02],[3,'green',.01],[5,'long',-.01],[4,'exposed',.04],[4,'narrow',.02],[5,'mixed',-.02],[3,'recovery',-.03],[4,'green',.01],[4,'mixed',0]])
});
export const COURSE_OBSERVATIONS=Object.freeze({
 long:'Long par 4s and four demanding par 5s dominate this layout. Several approaches leave little room for a short drive.',
 precision:'Most driving holes have narrow landing areas, with little room for missed fairways. Several par 3s have similarly tight targets.',
 short:'Small targets, difficult surrounds and demanding putting surfaces recur throughout both nines.',
 links:'Exposed terrain dominates both nines. Uneven lies and open fairways make ball control more demanding.',
 balanced:'The two nines mix long approaches, narrow landings, exposed terrain and demanding greens.'
});
