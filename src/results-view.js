// Read-only formatting of completed campaign data.
const safe=txt=>String(txt).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const relative=n=>n===0?'E':n>0?'+'+n:String(n);
const sum=(holes,key)=>holes.reduce((n,h)=>n+h[key],0);
const totals=holes=>({score:sum(holes,'score'),par:sum(holes,'par'),putts:sum(holes,'putts'),penalties:sum(holes,'penalties'),greens:holes.filter(h=>h.green).length,scrambles:holes.filter(h=>h.scramble).length,missed:holes.filter(h=>!h.green).length});
export function scorecardRounds(holes){
 return [0,18].map((start,i)=>{
  const hs=holes.slice(start,start+18);
  return {round:i+1,...totals(hs),nines:[0,9].map((offset,j)=>{
   const nine=hs.slice(offset,offset+9);
   return {label:j===0?'OUT':'IN',holes:nine.map((h,k)=>({...h,number:offset+k+1})),...totals(nine)};
  })};
 });
}
export function scoreMark(delta){
 if(delta<=-2)return 'eagle';
 if(delta===-1)return 'birdie';
 if(delta===1)return 'bogey';
 if(delta>=2)return 'double';
 return 'par';
}
function scoringCell(h){
 const delta=h.score-h.par;
 return '<span class="score-mark '+scoreMark(delta)+'" aria-label="'+h.score+' strokes, '+(delta===0?'level par':Math.abs(delta)+(delta<0?' under par':' over par'))+'">'+h.score+'</span>';
}
const check=(yes,label)=>yes?'<span class="card-check" aria-label="'+label+'">✓</span>':'<span class="card-dash" aria-label="No">–</span>';
function nineMarkup(nine,round){
 const rows=[
  ['Par',h=>h.par,nine.par],
  ['Score',scoringCell,nine.score,'card-score-row'],
  ['Putts',h=>h.putts>=3?'<span class="card-three-putt">'+h.putts+'</span>':h.putts,nine.putts],
  ['GIR',h=>check(h.green,'Green in regulation'),nine.greens],
  ['Scr.',h=>h.green?'<span class="card-dash" aria-label="Not applicable">–</span>':check(h.scramble,'Successful scramble'),nine.missed?nine.scrambles+'/'+nine.missed:'–'],
  ['Pen.',h=>h.penalties||'–',nine.penalties]
 ];
 return '<div class="card-nine"><table class="golf-scorecard" aria-label="Round '+round+' '+(nine.label==='OUT'?'front nine':'back nine')+'"><thead><tr><th scope="col">Hole</th>'+nine.holes.map(h=>'<th scope="col">'+h.number+'</th>').join('')+'<th scope="col">'+nine.label+'</th></tr></thead><tbody>'+rows.map(([label,cell,total,cls])=>'<tr'+(cls?' class="'+cls+'"':'')+'><th scope="row">'+label+'</th>'+nine.holes.map(h=>'<td>'+cell(h)+'</td>').join('')+'<td class="card-total">'+total+'</td></tr>').join('')+'</tbody></table></div>';
}
export function scorecardMarkup(holes){
 const rounds=scorecardRounds(holes);
 return '<div class="championship-scorecard"><div class="card-legend">'+[['eagle','Eagle or better'],['birdie','Birdie'],['par','Par'],['bogey','Bogey'],['double','Double or worse']].map(([cls,label])=>'<span><i class="score-mark '+cls+'" aria-hidden="true"></i>'+label+'</span>').join('')+'</div>'+rounds.map(r=>'<section class="card-round"><div class="card-round-heading"><h3>Round '+r.round+'</h3><strong>'+r.score+' <small>('+relative(r.score-r.par)+')</small></strong></div>'+r.nines.map(n=>nineMarkup(n,r.round)).join('')+'<p class="card-round-summary">Par '+r.par+' · '+r.putts+' putts · GIR '+r.greens+'/18 · Scrambling '+(r.missed?r.scrambles+'/'+r.missed:'–')+' · Penalties '+r.penalties+'</p></section>').join('')+'<p class="card-footnote">GIR = green in regulation · Scr. = scrambling · Pen. = penalty strokes. Three or more putts are highlighted.</p></div>';
}
export function decisionTimeline(decisions=[],opportunities=[],consequences=[]){
 const entries=decisions.map(d=>({day:d.day,type:'decision',decision:d,announced:opportunities.some(n=>n.kind==='competition'&&n.day===d.day&&d.id==='competition')}));
 for(const n of opportunities){
  if(n.kind==='competition'&&decisions.some(d=>d.day===n.day&&d.id==='competition'))continue;
  entries.push({day:n.day,type:'opportunity',opportunity:n});
 }
 for(const c of consequences)entries.push({day:c.day,type:'consequence',consequence:c});
 return entries.sort((a,b)=>a.day-b.day);
}
export function decisionTimelineMarkup(decisions,opportunities,consequences){
 const money=n=>'$'+n.toLocaleString('en-US');
 const entries=decisionTimeline(decisions,opportunities,consequences);
 if(!entries.length)return '<p>No decisions or consequences recorded.</p>';
 return '<div class="decision-history">'+entries.map(e=>{
  let line;
  if(e.type==='decision'){
   const d=e.decision;
   line=safe(d.title)+' — '+safe(d.label)+(d.result?' · '+d.result.score+' ('+relative(d.result.relative)+') · Prize '+money(d.result.prize):'')+(e.announced?' · Announced opportunity':'');
  }else if(e.type==='opportunity'){
   const n=e.opportunity;
   line=safe(n.name)+' — '+(n.kind==='referral'?'Sponsor follow-up':n.kind==='invite'?'Earned invitation':'Announced opportunity')+' · '+(n.used?'Taken':'Passed / missed');
  }else{
   const c=e.consequence;line=safe(c.title)+' — '+c.duration+' days of reduced time';
  }
  return '<p><b>Day '+e.day+'</b> · '+line+'</p>';
 }).join('')+'</div>';
}
