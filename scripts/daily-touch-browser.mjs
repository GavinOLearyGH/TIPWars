// Real application handlers with synthetic saves and intercepted service; no live scores.
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {newCampaign,endDay,performActivity} from '../src/rules.js';
import {weeklyDefinition,createWeeklyRun,applyWeeklyCommand,WEEKLY_PREFIX} from '../src/weekly.js';
const base='https://gavinolearygh.github.io/TIPWars/legacy.html',hub='https://gavinolearygh.github.io/TIPClubhouse/';
const clock=new Date('2026-12-26T14:00:00Z'),current=weeklyDefinition(clock),root=resolve('.');
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const advanceRun=(run,c)=>applyWeeklyCommand(run,c,clock);
const summary=page=>page.evaluate(async()=>{
 const {createIndexedDBStore}=await import('/TIPWars/vendor/tipcore-0.6.0/daily-touch/1.1.0/index.mjs');
 return (await createIndexedDBStore().read()).summary;
});
const waitCount=async(page,n)=>{for(let i=0;i<80;i++){if((await summary(page))?.totalActivities===n)return;await page.waitForTimeout(50)}assert.equal((await summary(page))?.totalActivities,n)};
async function context({official, reject=false, disabled=false}={}){
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 let accepted=official;
 await ctx.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.hostname==='theirishpar.com'&&u.pathname==='/TIPWars/api/weekly'){
   const headers={'access-control-allow-origin':'https://gavinolearygh.github.io','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS'};
   if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
   const body=route.request().method()==='POST'?route.request().postDataJSON():null;
   if(body?.action==='command'){
    assert.equal(body.attemptId,accepted.id);assert.equal(body.revision,accepted.commands.length);
    if(reject)return route.fulfill({status:409,headers,contentType:'application/json',body:JSON.stringify({error:'Synthetic rejection'})});
    accepted=advanceRun(accepted,body.command);
   }
   return route.fulfill({status:200,headers,contentType:'application/json',body:JSON.stringify({current,definition:current,entries:[],attempt:accepted?{run:accepted,revision:accepted.commands.length}:null})});
  }
  if(u.hostname!=='gavinolearygh.github.io')return route.abort();
  if(u.pathname==='/TIPClubhouse/')return route.fulfill({contentType:'text/html',body:'<section id="daily-touch"><p id="daily-touch-status"></p><p id="daily-touch-streak"><span id="daily-touch-current"></span></p><ol id="daily-touch-week"></ol></section><script type="module">import {mountDailyTouch} from "./components/daily-touch.mjs";mountDailyTouch();</script>'});
  if(u.pathname==='/TIPClubhouse/components/daily-touch.mjs')return route.fulfill({contentType:'text/javascript',body:readFileSync('tests/fixtures/clubhouse-v052-reader.mjs')});
  const rel=u.pathname.replace(/^\/TIP(?:Wars|Clubhouse)\//,'');let path=resolve(root,rel);
  if(path!==root&&!path.startsWith(root+sep))return route.abort();
  try{if(statSync(path).isDirectory())path=resolve(path,'index.html');return route.fulfill({contentType:mime[extname(path)]||'application/octet-stream',body:readFileSync(path)})}catch{return route.fulfill({status:404,body:'not found'})}
 });
 if(disabled)await ctx.addInitScript(()=>Object.defineProperty(window,'indexedDB',{get(){throw Error('unavailable')}}));
 const page=await ctx.newPage();page.on('dialog',d=>d.dismiss());await page.clock.setFixedTime(clock);await page.goto(base);await page.locator('#classic-entry').waitFor();
 return {ctx,page};
}
async function fixture(page,key,value,view){
 await page.evaluate(({key,value,view})=>{localStorage.setItem(key,JSON.stringify(value));localStorage.setItem('tipwars.v11.view',JSON.stringify(view))},{key,value,view});
 await page.reload();
 await page.locator('#advance').waitFor();
 if(await page.locator('#tip-briefing-close').isVisible())await page.locator('#tip-briefing-close').click();
}
function day30(game){while(game.day<30)game=endDay(game);return game}
try{
 let {ctx,page}=await context();
 const g={...endDay(newCampaign('browser-touch','balanced')),attemptId:'browser-classic'};
 await fixture(page,'tipwars.v05.save',g,{mode:'classic'});await waitCount(page,0);
 await page.locator('[data-action="rest"]').click();await waitCount(page,0);
 await page.locator('#advance').click();await waitCount(page,1);
 assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('tipwars.v05.save')))).day,3);
 await page.reload();await waitCount(page,1);
 await page.locator('#advance').click();await waitCount(page,1);
 await fixture(page,'tipwars.v05.save',performActivity(day30(g),'rest'),{mode:'classic'});
 await page.locator('#advance').click();await waitCount(page,2);
 assert.equal((await summary(page)).totalParticipationDays,1);
 await page.goto(hub);await page.waitForFunction(()=>document.getElementById('daily-touch-status').textContent.includes("You've touched golf today."));assert.equal(await page.locator('#daily-touch-current').textContent(),'1');
 const separate=await context();await waitCount(separate.page,0);await separate.ctx.close();await ctx.close();
 console.log('PASS Classic activity, restore, empty day, final day, Clubhouse V0.5.2 reader, independent partition');
 ({ctx,page}=await context());let p=createWeeklyRun(current.week,'practice','browser-practice',clock);
 for(let i=0;i<29;i++)p=advanceRun(p,{type:'end'});p=advanceRun(p,{type:'activity',id:'rest'});
 await fixture(page,WEEKLY_PREFIX+current.week,{week:current.week,practice:p,official:null,practiceBest:null},{mode:'weekly',week:current.week,kind:'practice'});await waitCount(page,0);
 await page.locator('#advance').click();await waitCount(page,1);await page.reload();await waitCount(page,1);await ctx.close();
 console.log('PASS practice final day and reload');
 let o=createWeeklyRun(current.week,'official','browser-official',clock);
 for(let i=0;i<29;i++)o=advanceRun(o,{type:'end'});o=advanceRun(o,{type:'activity',id:'rest'});
 for(const reject of [true,false]){
  ({ctx,page}=await context({official:o,reject}));
  await page.locator('#weekly-entry').click();await page.locator('#weekly-official').click();await page.locator('#advance').waitFor();await waitCount(page,0);
  await page.locator('#advance').click();
  if(reject)await page.locator('#weekly-date').waitFor();
  await waitCount(page,reject?0:1);await ctx.close();
 }
 console.log('PASS official rejected end and accepted final day (mock service)');
 ({ctx,page}=await context({disabled:true}));
 await fixture(page,'tipwars.v05.save',performActivity(g,'rest'),{mode:'classic'});
 await page.locator('#advance').click();assert.equal((await page.evaluate(()=>JSON.parse(localStorage.getItem('tipwars.v05.save')))).day,3);await ctx.close();
 console.log('PASS unavailable IndexedDB does not affect advancement');
}finally{await browser.close()}
