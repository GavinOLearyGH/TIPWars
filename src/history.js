// Local archive helper; never uploads campaign results.
// Use an attempt ID, not a seed, so identical replays remain separate runs.
export function updateHistory(history,record){
 const existing=history.find(r=>r.id===record.id);
 const list=existing?history.map(r=>r.id===record.id?{...r,...record,...(r.date?{date:r.date}:{})}:r):[record,...history].slice(0,20);
 const index=list.findIndex(r=>r.id===record.id);
 const prior=list.slice(index+1).filter(r=>r.seed===record.seed&&r.profile===record.profile&&(r.version??"0.5.0")===(record.version??"0.5.0")).sort((a,b)=>a.relative-b.relative)[0]||null;
 return {history:list,prior};
}

// Compare the previous completed attempt, regardless of seed, without treating
// different starting conditions or random draws as a controlled experiment.
export function previousCampaign(history,record){
 const index=history.findIndex(r=>r.id===record.id);
 if(index<0)return history[0]||null;
 return history[index+1]||null;
}
