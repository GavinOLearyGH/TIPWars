// Presentation only: never mutate the activity catalog or campaign state.
export function groupMarket(activities){
 const development=activities.filter(a=>a.cost>=0).sort((a,b)=>a.cost-b.cost||a.id.localeCompare(b.id));
 const work=activities.filter(a=>a.cost<0).sort((a,b)=>a.cost-b.cost||a.id.localeCompare(b.id));
 return {development,work};
}
