import test from 'node:test';
import assert from 'node:assert/strict';
import {SHOWCASE_SHOTS,SHOWCASE_REVEAL} from '../hub/showcase.mjs';
import {validateCourse,resolveShot} from '../range-arena/src/course.mjs';
// Reference illustration only, not a real or persisted match.
const course={version:'0.1.0',format:'play-3',size:7,holes:[{number:1,par:3,cells:[5,12]},{number:2,par:4,cells:[16,17,18]},{number:3,par:5,cells:[29,36,37,38]}]};
test('homepage showcase is a valid sample course with truthful clues and completed hole',()=>{
 assert.deepEqual(validateCourse(course),[]);
 assert.equal(new Set(SHOWCASE_SHOTS.map(s=>s.cell)).size,SHOWCASE_SHOTS.length);
 for(const shot of SHOWCASE_SHOTS){
  const result=resolveShot(course,shot.cell);
  assert.equal(shot.kind,result.kind);
  if(shot.kind==='target'){assert.equal(shot.hole,result.hole);assert.equal(shot.terrain,result.terrain);}
 }
 assert.equal(SHOWCASE_SHOTS.find(s=>s.cell===SHOWCASE_REVEAL).terrain,'green');
 const complete=SHOWCASE_SHOTS.filter(s=>s.complete);
 assert.deepEqual(complete.map(s=>s.cell),course.holes[1].cells);
});
