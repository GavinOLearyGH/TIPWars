// Presentation only: never mutate the activity catalog or campaign state.
export function groupMarket(activities){
 const development=activities.filter(a=>a.cost>=0).sort((a,b)=>a.cost-b.cost||a.id.localeCompare(b.id));
 const work=activities.filter(a=>a.cost<0).sort((a,b)=>a.cost-b.cost||a.id.localeCompare(b.id));
 return {development,work};
}

// Completed sessions, never queued purchases; derive from the authoritative action log.
export function completedSessions(g,id,focus){
 return g.actions.filter(a=>a.day===g.day&&a.id===id&&(focus===undefined||a.focus===focus)).length;
}
