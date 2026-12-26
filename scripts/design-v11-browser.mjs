// Test-only browser dependency. Run npm install --no-save --package-lock=false playwright
// and npx playwright install chromium; then node scripts/design-v11-browser.mjs.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {newCampaign,endDay,performActivity,getActivity} from '../src/rules.js';
const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1'],{stdio:'ignore'});
const base='http://127.0.0.1:8765/legacy.html';
let browser;
try {
 for(let i=0;i<50;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 await mkdir('browser-evidence',{recursive:true});
 let complete=newCampaign('design-v11-fixture','balanced');for(let i=0;i<30;i++)complete=endDay(complete);
 complete.attemptId='design-v11-fixture';complete.uiReveal='final';
 const sizes=[[320,568],[375,667],[390,844],[430,932],[768,1024],[1363,936],[390,600],[667,375]];
 for(const [width,height] of sizes){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);await page.locator('#classic-entry').waitFor();
  const check=async screen=>{
   const m=await page.evaluate(()=>{const row=document.querySelector('.tip-app-header__row'),rect=s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return {width:r.width,height:r.height,x:r.x,y:r.y,font:getComputedStyle(e).fontSize,weight:getComputedStyle(e).fontWeight}};return {row:rect('.tip-app-header__row'),mark:rect('.tip-app-header__mark'),name:rect('.tip-app-header__name'),descriptor:rect('.tip-app-header__descriptor'),menu:rect('.tip-app-header__menu'),overflow:document.documentElement.scrollWidth>innerWidth}});
   assert.equal(m.row.height,64,screen);assert.equal(m.row.width,Math.min(width,560));assert.equal(m.mark.width,36);assert.equal(m.mark.height,36);assert.equal(m.name.font,'20px');assert.equal(m.name.weight,'800');assert.equal(m.descriptor.font,'12px');assert.equal(m.menu.width,48);assert.equal(m.menu.height,48);assert.equal(m.overflow,false,screen);
   await page.screenshot({path:'browser-evidence/'+width+'x'+height+'-'+screen+'.png'});
   console.log(width+'x'+height,screen,JSON.stringify(m));
  };
  await check('home');
  assert.match(await page.locator('#classic-entry').textContent(),/Classic Mode/);
  assert.equal(await page.locator('#classic-new, #classic-last').count(),0);
  assert.match(await page.locator('.home-format').textContent(),/30 virtual days · 36 holes · About 15 min/);
  const fit=await page.evaluate(()=>({height:innerHeight,content:Math.ceil(document.querySelector('.home-screen').getBoundingClientRect().bottom),classic:Math.ceil(document.querySelector('#classic-entry').getBoundingClientRect().bottom),weekly:Math.ceil(document.querySelector('#weekly-entry').getBoundingClientRect().bottom),help:Math.ceil(document.querySelector('#how-to-play').getBoundingClientRect().bottom)}));
  console.log('first-time landing fit',width+'x'+height,JSON.stringify(fit));
  if(height>=667)assert.ok(fit.content<=height,'First-time landing should fit '+width+'x'+height+'; '+JSON.stringify(fit));
  if(height>=568)assert.ok(fit.weekly<=height,'Both game modes should be visible '+width+'x'+height+'; '+JSON.stringify(fit));
  const layout=await page.evaluate(()=>({utilities:getComputedStyle(document.querySelector('.home-utilities')).gridTemplateColumns.split(' ').length,targets:['#classic-entry','#weekly-entry','#my-campaigns','#how-to-play'].map(s=>document.querySelector(s).getBoundingClientRect().height),padding:parseFloat(getComputedStyle(document.querySelector('.classic-card')).paddingTop)}));
  assert.ok(layout.targets.every(h=>h>=48),'48px touch targets');assert.equal(layout.utilities,2);assert.ok(layout.padding>=12);
  assert.match(await page.locator('.weekly-card').textContent(),/Compete against other players/);
  if(height>=568)assert.ok(fit.classic<=height,'Classic CTA visible');
  await page.locator('#tip-products-toggle').click();assert.equal(await page.locator('#tip-product-navigation').isVisible(),true);assert.equal(await page.locator('[aria-current="page"]').textContent(),'TIPWarsGolf Strategy SimulationCurrent · Playable Preview');
  await page.keyboard.press('Escape');assert.equal(await page.locator('#tip-product-navigation').isVisible(),false);
  assert.equal(await page.locator('#tip-products-toggle').evaluate(e=>e===document.activeElement),true);
  await page.locator('#classic-entry').click();await check('setup');await page.locator('#home-back').click();
  await page.locator('#how-to-play').click();await check('help');assert.equal(await page.locator('.help-quickstart li').count(),3);await page.locator('#home-back').click();
  await page.route('**/api/weekly**',route=>route.abort());
  await page.locator('#weekly-entry').click();await check('weekly');assert.match(await page.locator('.weekly-card').textContent(),/One championship. One starting point. Your strategy./);assert.equal(await page.locator('#weekly-practice').isVisible(),true);await page.locator('#home-back').click();
  await page.evaluate(g=>{localStorage.setItem('tipwars.v05.save',JSON.stringify(g));localStorage.setItem('tipwars.v11.view',JSON.stringify({mode:'classic'}))},complete);
  await page.reload();await page.locator('.completed-campaign').waitFor();await check('results');
  assert.equal(await page.locator('.golf-scorecard').count(),4);
  if(width===390&&height===844){
   await page.evaluate(()=>localStorage.setItem('tipwars.v11.view',JSON.stringify({mode:'home'})));
   await page.reload();await page.locator('#classic-entry').waitFor();
   assert.match(await page.locator('#classic-entry').textContent(),/Classic Mode/);
   assert.equal(await page.locator('.home-mode-progress').count(),0);
   assert.equal(await page.locator('#classic-last').count(),1);
   await page.screenshot({path:'browser-evidence/390x844-returning-home.png'});
   let active=newCampaign('first-time-resume-fixture','balanced');for(let i=0;i<7;i++)active=endDay(active);
   active.attemptId='first-time-resume-fixture';
   await page.evaluate(g=>localStorage.setItem('tipwars.v05.save',JSON.stringify(g)),active);
   await page.reload();await page.locator('#classic-entry').waitFor();
   assert.match(await page.locator('#classic-entry').textContent(),/Resume Classic/);
   assert.match(await page.locator('.classic-card .home-mode-detail').textContent(),/Day 8 of 30/);
   assert.equal(await page.locator('#classic-new').count(),1);
   await page.screenshot({path:'browser-evidence/390x844-resume-home.png'});
   await page.locator('#classic-entry').click();await page.locator('.play').waitFor();
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('tipwars.v05.save')));
   assert.equal(saved.day,8);assert.equal(saved.seed,active.seed);
   const fresh=newCampaign('feedback-test','balanced');fresh.attemptId='feedback-browser';
   await page.evaluate(g=>localStorage.setItem('tipwars.v05.save',JSON.stringify(g)),fresh);
   await page.reload();await page.locator('.play').waitFor();
   await page.locator('#tip-briefing-close').click();
   const gym=page.locator('[data-action="gym"]');
   assert.equal(await gym.textContent(),'SELECT');
   await gym.scrollIntoViewIfNeeded();
   const heightBefore=await gym.locator('xpath=ancestor::article').evaluate(e=>e.getBoundingClientRect().height);
   await gym.click();
   const expected=performActivity(fresh,'gym');
   const actual=await page.evaluate(()=>JSON.parse(localStorage.getItem('tipwars.v05.save')));
   assert.equal(actual.money,expected.money);assert.equal(actual.time,expected.time);assert.deepEqual(actual.stats,expected.stats);
   assert.equal(await gym.textContent(),'1 · ADD +');
   assert.equal(await gym.getAttribute('data-completed'),'1');
   assert.equal(await page.locator('.activity-receipt').count(),0);
   assert.equal(await gym.locator('xpath=ancestor::article').evaluate(e=>e.getBoundingClientRect().height),heightBefore);
   assert.match(await page.locator('.resources>div').first().textContent(),new RegExp('−\\$'+getActivity(fresh,'gym').cost));
   assert.ok(await page.locator('.golfer-tile .feedback-delta').count()>0);
   assert.equal(await page.locator('.tile-track').evaluateAll(es=>new Set(es.map(e=>e.getBoundingClientRect().y)).size),1);
   assert.match(await page.locator('.actionlog').textContent(),/Strength Training completed/);
   assert.doesNotMatch(await page.locator('.actionlog').textContent(),/Cash|Time|Energy/);
   await gym.scrollIntoViewIfNeeded();
   await page.screenshot({path:'browser-evidence/390x844-market-feedback.png'});
   await page.reload();await gym.waitFor();
   assert.equal(await gym.textContent(),'1 · ADD +');
   await gym.click();
   assert.match(await gym.textContent(),/✓ 2 DONE.*Fully booked/);
   assert.equal(await gym.isDisabled(),true);
   const second=performActivity(expected,'gym');
   const afterRepeat=await page.evaluate(()=>JSON.parse(localStorage.getItem('tipwars.v05.save')));
   assert.equal(afterRepeat.money,second.money);assert.equal(afterRepeat.time,second.time);assert.deepEqual(afterRepeat.stats,second.stats);
   await page.locator('.daily-feedback summary').click();
   assert.match(await page.locator('.daily-feedback').textContent(),/since this day opened/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await page.screenshot({path:'browser-evidence/390x844-daily-feedback.png'});
   await page.locator('#advance').click();
   assert.equal(await gym.getAttribute('data-completed'),'0');
   assert.match(await page.locator('.daily-feedback summary').textContent(),/0 changed/);
   assert.match(await page.locator('.actionlog').textContent(),/Day 2 opened/);
   console.log('V0.26.1 completion count, repeat, reload, daily reset and resource regression passed');

  }
  assert.deepEqual(errors,[]);await page.close();
 }
}finally{await browser?.close();server.kill()}

