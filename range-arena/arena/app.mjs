import {createCompletionTracker} from './daily-touch.mjs';
import {wallTiming,flightTiming,describeImpact} from './war-wall.mjs';
import {createMatch} from '../src/match.mjs';
import {FORMATS,formatFor} from '../src/geometry.mjs';
import {chooseShot} from '../src/opponent.mjs';
import {shotSymbol} from '../src/symbols.mjs';
import {renderGolfSymbol} from '../vendor/tipcore-0.7.0/golf-symbols/1.0.0/index.mjs';
const $=id=>document.getElementById(id);
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const randomSeed=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');

const grid=$('board'),cells=[];
const routeFormat=new URLSearchParams(location.search).get('format');
const requested=routeFormat==='play-9'?'front-nine':routeFormat;
let format=Object.hasOwn(FORMATS,requested)?formatFor(requested):FORMATS['play-3'];
const formatName=()=>format.id==='front-nine'?'Play 9':'Play 3';
let completionTracker=null,completionWrite=null,returnPending=false;
let match=null,selected=null,busy=false,pace='normal',difficulty='club',policySeed='',lastTip=null,started=false,serial=0,courseView='target',flying=false,warPhase='idle',impact=null;
const text=(id,value)=>{$(id).textContent=value};
function labelCell(i){return String.fromCharCode(65+i%format.size)+(1+Math.floor(i/format.size))}
function description(s){if(!s)return '';if(s.kind==='target')return 'Hole '+s.hole+' · Par '+s.par+' · '+shotSymbol(s).label;return s.kind==='rough'?'A target is directly adjacent.':'No target is directly adjacent.'}
function feedback(title,detail){text('feedback-title',title);text('feedback-detail',detail)}
function buildBoard(){
 grid.replaceChildren();cells.length=0;grid.style.setProperty('--board-size',format.size);document.body.dataset.format=format.id;grid.setAttribute('aria-label','Target course, '+format.size+' by '+format.size+' grid');
 text('format-label',formatName().toUpperCase()+' · PAR '+format.par);for(const el of document.querySelectorAll('.target-total'))el.textContent='/ '+format.targets;
 text('format-description',format.id==='front-nine'?'Nine hidden holes. 27 targets. Beat TIP to the final green.':'Three hidden holes. Nine targets. Beat TIP to the final green.');
 for(let i=0;i<format.size*format.size;i++){
 const b=document.createElement('button');b.type='button';b.className='cell';b.dataset.cell=i;b.setAttribute('aria-label',labelCell(i)+', unplayed');b.disabled=true;b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>select(i));grid.append(b);cells.push(b);
 }
}
function select(i){
 if(!match||busy||courseView!=='target'||match.view('player').turn!=='player'||!match.legalShots('player').includes(i))return;
 selected=i;render();feedback('Target '+labelCell(i)+' selected','Confirm your shot.');
}
function createText(className,value){const el=document.createElement('span');el.className=className;el.textContent=value;return el}
function updateCard(v){
 const panel=$('scorecard');panel.replaceChildren();
 const pars=format.pars;
 if(format.id==='front-nine'){
  const table=document.createElement('table');table.className='nine-scorecard';table.setAttribute('aria-label','Play 9 course progress');
  const head=table.createTHead().insertRow();const corner=document.createElement('th');corner.scope='col';corner.textContent='Hole';head.append(corner);
  for(let i=0;i<pars.length;i++){const th=document.createElement('th');th.scope='col';th.textContent=i+1;head.append(th)}
  const body=table.createTBody();
  for(const [name,kind] of [['Par','par'],['You','own'],['TIP','opponent']]){const row=body.insertRow(),th=document.createElement('th');th.scope='row';th.textContent=name;row.append(th);for(let i=0;i<pars.length;i++){const td=row.insertCell();if(kind==='par'){td.textContent=pars[i];continue}const h=v?.[kind].holes[i],found=h?.found??0;td.textContent=found+'/'+(pars[i]-1);td.classList.toggle('hole-done',!!h?.complete);td.setAttribute('aria-label',name+' hole '+(i+1)+': '+found+' of '+(pars[i]-1)+(h?.complete?', complete':''))}}
  panel.append(table);return;
 }
 for(let i=0;i<pars.length;i++){
  const n=i+1,par=pars[i],mine=v?.own.holes[i],rival=v?.opponent.holes[i],hits=v?.shots.filter(s=>s.kind==='target'&&s.hole===n)??[];
  const card=document.createElement('div');card.className='hole-card'+(mine?.complete?' done':'');
  const heading=document.createElement('div');heading.className='hole-head';heading.append(createText('hole-name','Hole '+n),createText('hole-par','Par '+par));
  const line=document.createElement('div');line.className='mini-row';const roles=['tee',...Array(par-3).fill('fairway'),'green'];const available={tee:0,fairway:0,green:0};for(const h of hits)available[h.terrain]++;
  const glyph={tee:'⊤',fairway:'≋',green:'⚑'};
  for(const role of roles){const found=available[role]>0;if(found)available[role]--;const tile=createText('mini-tile'+(found?' found':''),found?glyph[role]:'·');tile.setAttribute('aria-label',role+(found?' found':' not found'));line.append(tile)}
  const progress=document.createElement('div');progress.className='hole-progress';const own=document.createElement('b');own.textContent=mine?.complete?'✓ Complete':(mine?.found??0)+'/'+(par-1);progress.append(own,createText('rival-progress','TIP '+(rival?.found??0)+'/'+(par-1)));card.append(heading,line,progress);panel.append(card);
 }
}
function render(){
 const v=match?.view('player'),defending=courseView==='own'&&!!v;
 grid.closest('.arena').dataset.warPhase=warPhase;
 grid.closest('.arena').dataset.pace=pace;
 const shots=new Map((defending?v.defense.shots:v?.shots??[]).map(s=>[s.cell,s]));
 const ownTiles=new Map((defending?v.defense.tiles:[]).map(t=>[t.cell,t]));
 const legal=new Set(v&&!busy&&!defending?match.legalShots('player'):[]);
 grid.setAttribute('aria-label',(defending?'Your course, read only':'Target course')+', '+format.size+' by '+format.size+' grid');
 grid.dataset.view=defending?'own':'target';
 for(const [id,view] of [['target-view','target'],['own-view','own']]){
  const button=$(id);button.disabled=!v||flying||warPhase!=='idle';button.setAttribute('aria-pressed',String(courseView===view));
 }
 for(let i=0;i<cells.length;i++){
  const b=cells[i],shot=shots.get(i),tile=ownTiles.get(i),shown=defending?(tile?{...tile,kind:'target'}:shot):shot;
  const complete=shown?.kind==='target'&&(defending?v.opponent:v.own).holes[shown.hole-1].complete;
  const hit=defending&&shot?.kind==='target',latest=defending&&v.defense.previousShot?.cell===i,chosen=!defending&&selected===i;
  const striking=defending&&impact?.cell===i&&warPhase==='impact';
  const holeFlash=defending&&warPhase==='impact'&&impact?.completedHole!=null&&tile?.hole===impact.completedHole;
  if(striking)b.dataset.impact=impact.kind;else delete b.dataset.impact;
  if(holeFlash)b.dataset.holeFlash='true';else delete b.dataset.holeFlash;
  b.className='cell'+(chosen?' selected':'')+(complete?' completed':'')+(hit?' defense-hit':'')+(latest?' latest-tip':'');b.disabled=!legal.has(i);b.setAttribute('aria-pressed',String(chosen));
  b.setAttribute('aria-label',labelCell(i)+', '+(shown?description(shown)+(complete?', hole complete':''):(defending?'empty':'unplayed'))+(defending?(shot?', TIP '+(hit?'hit':'missed'):', not played by TIP'):'')+(latest?', latest TIP shot':''));
  b.dataset.kind=shown?.kind??(defending?'empty':'hidden');
  if(defending&&shot)b.dataset.tipShot=shot.kind;else delete b.dataset.tipShot;
  b.replaceChildren();
  if(shown?.kind==='target'){b.append(createText('hole',String(shown.hole)),renderGolfSymbol(shown.terrain));if(hit)b.append(createText('hit-mark','✓'))}
  if(shown?.kind==='rough')b.append(renderGolfSymbol('rough'));
  if(shown?.kind==='clear'){const mark=document.createElement('span');mark.className='clear-result';mark.append(createText('clear-mark','×'),createText('clear-label','Clear'));b.append(mark)}
 }
 for(const [seat,key] of [['player','own'],['tip','opponent']]){const p=v?.[key];text(seat+'-found',p?.found??0);text(seat+'-shots',(p?.shots??0)+((p?.shots??0)===1?' shot':' shots'));text(seat+'-holes',(p?.completedHoles??0)+((p?.completedHoles??0)===1?' hole':' holes'))}
 text('state-label',flying?'SHOT AWAY':warPhase!=='idle'?'TIP SHOT':!v?formatName().toUpperCase():v.phase==='complete'?'COMPLETE':v.phase==='final-reply'?'FINAL REPLY':v.turn==='player'?'YOUR TURN':'TIP TURN');
 text('difficulty-label',difficulty.toUpperCase());updateCard(v);
 $('hit').disabled=!v||busy||defending||v.turn!=='player'||selected===null||!legal.has(selected);
 const complete=v?.phase==='complete'&&!busy;
 $('return-clubhouse').hidden=!complete;
 $('hit').closest('.actions').classList.toggle('match-complete',complete);
 if(complete){$('hit').disabled=false;text('hit','Play again')}else text('hit',busy?'In play…':defending?'View only':'Hit shot');
 $('new-match').disabled=busy;$('live-pace').disabled=busy;$('settings-toggle').disabled=busy;
}
function start(){
 if(busy)return;
 difficulty=$('difficulty').value;pace=$('pace').value;$('live-pace').value=pace;
 try{match=createMatch({format:format.id,seed:randomSeed(),opponentSeed:randomSeed()});policySeed=randomSeed()}catch{feedback('Unable to set up the course','Try starting another match.');return}
 completionTracker=createCompletionTracker();completionWrite=null;
 serial++;selected=null;busy=false;flying=false;warPhase='idle';impact=null;courseView='target';started=true;lastTip=null;$('setup').hidden=true;render();feedback('Your shot','Select a square on the target wall.');cells[0].focus({preventScroll:true});
}
function pause(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
async function animateFlight(cell){
 if(reduced())return;
 const b=cells[cell].getBoundingClientRect(),s=$('ball').getBoundingClientRect(),dot=document.createElement('span');dot.className='flight-ball';dot.setAttribute('aria-hidden','true');document.body.append(dot);
 const x=s.left+s.width/2-7,y=s.top+s.height/2-7,tx=b.left+b.width/2-7,ty=b.top+b.height/2-7;
 const a=dot.animate([{transform:'translate('+x+'px,'+y+'px) scale(1)'},{transform:'translate('+((x+tx)/2)+'px,'+((y+ty)/2-36)+'px) scale(.7)',offset:.52},{transform:'translate('+tx+'px,'+ty+'px) scale(.36)'}],{duration:flightTiming(pace,reduced()),easing:'cubic-bezier(.18,.52,.48,1)',fill:'forwards'});
 try{await a.finished}catch{}finally{dot.remove()}
}
function finish(v){
 const title=v.outcome==='halved'?'Match halved':v.outcome==='player'?'You win!':'TIP wins';
 feedback(title,format.targets+' targets to finish · '+v.own.shots+' shots each.');render();$('hit').focus({preventScroll:true})
}
async function fire(){
 if(!match||busy)return;
 const v=match.view('player');if(v.phase==='complete'){start();return}
 if(courseView!=='target'||selected===null||v.turn!=='player'||!match.legalShots('player').includes(selected))return;
 const cell=selected,round=serial;busy=true;flying=true;render();feedback('Shot away','Target '+labelCell(cell));
 try{
  await animateFlight(cell);if(round!==serial)return;
  flying=false;const before=match.view('player');const result=match.shoot({seat:'player',cell,expectedRevision:v.revision});
  completionWrite=completionTracker?.accepted(before,match.view('player'),result,{directUserAction:true});selected=null;
  feedback(result.shot.kind==='target'?'Target found!':result.shot.kind==='rough'?'Rough':'Clear',description(result.shot));render();
  if(result.phase==='complete'){busy=false;finish(match.view('player'));return}
  const timing=wallTiming(pace,reduced());
  await pause(timing.think);
  const after=match.view('player');
  if(after.turn==='tip'){
   const reply=chooseShot(match.knowledge('tip'),{difficulty,tieSeed:policySeed});
   // Keep a deliberate manual defensive view; otherwise briefly show the rear wall.
   const returnView=courseView;
   warPhase='incoming';courseView='own';render();
   feedback(after.phase==='final-reply'?'TIP’s final reply':'TIP is lining up','Watch your course.');
   await pause(timing.incoming);
   const beforeReply=match.view('player');const outcome=match.shoot({seat:'tip',cell:reply,expectedRevision:after.revision});
   completionWrite=completionTracker?.accepted(beforeReply,match.view('player'),outcome);lastTip=outcome.shot;
   impact=describeImpact(after,match.view('player'),outcome.shot);
   warPhase='impact';render();
   feedback(impact.title,labelCell(lastTip.cell)+' · '+description(lastTip));
   await pause(timing.impact);
   impact=null;warPhase='returning';courseView=returnView;render();
   await pause(timing.return);
   warPhase='idle';
  }
  busy=false;const current=match.view('player');render();
  if(current.phase==='complete')finish(current);
  else showViewFeedback(current);
 }catch(error){busy=false;flying=false;warPhase='idle';impact=null;courseView='target';render();feedback('Shot interrupted','Select an available target to continue.');console.error(error)}
}
function reset(){if(busy)return;match=null;completionTracker=null;completionWrite=null;selected=null;courseView='target';flying=false;warPhase='idle';impact=null;started=false;lastTip=null;$('setup').hidden=false;$('match-settings').hidden=true;$('settings-toggle').setAttribute('aria-expanded','false');render();feedback('Ready to play','Choose your format and opponent to begin.');$('difficulty').focus({preventScroll:true})}
function showViewFeedback(v){
 if(v.phase==='complete')return;
 if(courseView==='own'){
  const shot=v.defense.previousShot;
  feedback(busy?'TIP is in play':'Your Course',shot?'TIP '+(shot.kind==='target'?'hit':'missed')+' '+labelCell(shot.cell)+' · '+description(shot):'Your layout · TIP has not taken a shot.');
 }else if(busy){
  feedback(v.phase==='final-reply'?'TIP’s final reply':'TIP is lining up','Your last shot: '+description(v.shots.at(-1)));
 }else if(selected!==null){
  feedback('Target '+labelCell(selected)+' selected','Confirm your shot.');
 }else{
  const shot=v.shots.at(-1);
  feedback(v.phase==='final-reply'?'Your final reply':shot?'Your next shot':'Your shot',shot?'Last: '+description(shot)+' · TIP '+(lastTip?.kind==='target'?'hit a target':lastTip?.kind==='rough'?'found rough':'found clear')+'.':'Select a square on the target wall.');
 }
}
function switchView(view){if(!match||flying||warPhase!=='idle')return;courseView=view;render();showViewFeedback(match.view('player'))}
$('target-view').addEventListener('click',()=>switchView('target'));
$('own-view').addEventListener('click',()=>switchView('own'));
$('start').addEventListener('click',start);$('hit').addEventListener('click',fire);
$('help').addEventListener('click',()=>$('rules').showModal());$('setup-help').addEventListener('click',()=>$('rules').showModal());$('close-rules').addEventListener('click',()=>$('rules').close());
$('settings-toggle').addEventListener('click',()=>{const isOpen=$('match-settings').hidden;$('match-settings').hidden=!isOpen;$('settings-toggle').setAttribute('aria-expanded',String(isOpen))});
$('live-pace').addEventListener('change',()=>{pace=$('live-pace').value;$('pace').value=pace});
$('new-match').addEventListener('click',()=>{if(busy)return;if(started&&match?.view('player').phase!=='complete')$('restart').showModal();else reset()});
$('cancel-new').addEventListener('click',()=>$('restart').close());$('confirm-new').addEventListener('click',()=>{$('restart').close();reset()});
grid.addEventListener('keydown',e=>{const i=Number(e.target.dataset.cell);const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-format.size,ArrowDown:format.size}[e.key];if(!Number.isInteger(i)||d===undefined)return;e.preventDefault();for(let j=i+d;j>=0&&j<cells.length;j+=d){if(Math.abs(d)===1&&Math.floor(j/format.size)!==Math.floor(i/format.size))break;if(cells[j].disabled)continue;cells[j].focus();break}});
$('match-format').value=format.id;
function defaultPace(){pace=format.id==='front-nine'?'fast':'normal';$('pace').value=pace;$('live-pace').value=pace}
defaultPace();buildBoard();render();
$('match-format').addEventListener('change',()=>{if(match||busy)return;format=formatFor($('match-format').value);selected=null;defaultPace();buildBoard();render()});

$('arena-hub-link').addEventListener('click',e=>{if(busy){e.preventDefault();return}if(match&&match.view('player').phase!=='complete'&&!confirm('Leave this match? Your current match is not saved.'))e.preventDefault()});

// A completed match can return directly to Clubhouse without abandoning its
// in-flight Daily Touch write. Fail open for navigation if storage stalls.
$('return-clubhouse').addEventListener('click',async e=>{
 e.preventDefault();
 if(returnPending||busy||match?.view('player').phase!=='complete')return;
 const round=serial,link=e.currentTarget,destination=link.href;
 returnPending=true;link.setAttribute('aria-busy','true');
 try{await Promise.race([Promise.resolve(completionWrite).catch(()=>{}),pause(1500)])}
 finally{returnPending=false;link.removeAttribute('aria-busy')}
 if(round===serial&&!busy&&match?.view('player').phase==='complete')location.assign(destination);
});

// The setup control must not accept a click before the module is initialized.
$('start').disabled=false;
