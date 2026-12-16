// Local archive helper; never uploads campaign results.
// Use an attempt ID, not a seed, so identical replays remain separate runs.
export function updateHistory(history,record){
 const existing=history.find(r=>r.id===record.id);
 const list=existing?history:[record,...history].slice(0,20);
 const index=list.findIndex(r=>r.id===record.id);
 const prior=list.slice(index+1).filter(r=>r.seed===record.seed&&r.profile===record.profile).sort((a,b)=>a.relative-b.relative)[0]||null;
 return {history:list,prior};
}
