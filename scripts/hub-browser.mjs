// Synthetic same-origin Pages routing; no live competition calls or user records.
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {newCampaign,endDay} from '../src/rules.js';
import {syncWars,CLASSIC} from '../src/activity-resume.js';
const base='https://gavinolearygh.github.io/TIPWars/',root=resolve('.');
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.ico':'image/x-icon'};
const fixture=endDay(newCampaign('hub-preservation-check','balanced'));fixture.attemptId='hub-preservation-check';
const values=new Map([[CLASSIC,JSON.stringify(fixture)]]);
const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
assert.equal(syncWars(storage,'classic')?.resumeId,'classic');
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const path=name==='chromium'?process.env.CHROMIUM_PATH:process.env.WEBKIT_PATH;
 const browser=await engine.launch({headless:true,...(path?{executablePath:path}:{})});
 try{for(const width of [320,390,1024]){
  const ctx=await browser.newContext({viewport:{width,height:width===320?568:width===390?700:844},isMobile:width<600,hasTouch:width<600,reducedMotion:width===390?'no-preference':'reduce',serviceWorkers:'block'});
  await ctx.route('**/*',async route=>{const u=new URL(route.request().url());if(!route.request().url().startsWith(base)||route.request().method()!=='GET')return route.abort();try{let p=resolve(root,decodeURIComponent(u.pathname.slice('/TIPWars/'.length)));if(p!==root&&!p.startsWith(root+sep))throw Error('bad path');if(statSync(p).isDirectory())p=resolve(p,'index.html');await route.fulfill({status:200,contentType:mime[extname(p)]??'application/octet-stream',body:readFileSync(p)})}catch{await route.fulfill({status:404,body:'Not found'})}});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));await page.goto(base);await page.locator('#arena-entry').waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.equal(await page.locator('#legacy-entry').count(),0);assert.doesNotMatch(await page.locator('main').textContent(),/Classic|Weekly/);assert.equal(await page.locator('#arena-entry').getAttribute('href'),'./range-arena/');assert.equal(await page.locator('#front-nine-entry').getAttribute('href'),'./range-arena/?format=play-9');
  await page.waitForFunction(()=>document.querySelectorAll('#showcase-wall .preview-cell').length===49);
  assert.equal(await page.locator('#showcase-wall [data-kind=target]').count(),7);
  assert.equal(await page.locator('#showcase-wall [data-golf-symbol]').count(),10);
  assert.equal(await page.locator('#showcase-wall [data-kind=clear]').count(),2);
  const rects=await page.evaluate(()=>{const wall=document.querySelector('#showcase-wall').getBoundingClientRect(),cell=document.querySelector('.preview-cell').getBoundingClientRect(),cta=document.querySelector('#arena-entry').getBoundingClientRect();return {wall:wall.width,height:wall.height,cellWidth:cell.width,cellHeight:cell.height,ctaBottom:cta.bottom,viewport:innerHeight}});
  assert.ok(Math.abs(rects.wall-rects.height)<=1,'wall must be square');
  assert.ok(Math.abs(rects.cellWidth-rects.cellHeight)<=1,'cells must be square');
  assert.ok(rects.wall>=220,'wall must not be a miniature banner');
  if(process.env.HUB_SCREENSHOT)await page.screenshot({path:process.env.HUB_SCREENSHOT.replace('.png','-initial-'+name+'-'+width+'.png'),fullPage:true});assert.ok(rects.ctaBottom<=rects.viewport,'Play controls should fit on tested screen: '+JSON.stringify(rects));
  if(width===390){
   assert.equal(await page.locator('.arena-preview').getAttribute('data-showcase'),'flight');
   await page.waitForFunction(()=>document.querySelector('.arena-preview').dataset.showcase==='impact');
   assert.equal(await page.locator('[data-reveal] [data-golf-symbol=green]').count(),1);
   await page.waitForFunction(()=>document.querySelector('.arena-preview').dataset.showcase==='settled');
   assert.equal(await page.locator('.showcase-flight').count(),0);
  }else{
   assert.equal(await page.locator('.arena-preview').getAttribute('data-showcase'),'static');
   assert.equal(await page.locator('.showcase-flight').count(),0);
  }
  if(process.env.HUB_SCREENSHOT)await page.screenshot({path:process.env.HUB_SCREENSHOT.replace('.png','-'+name+'-'+width+'.png'),fullPage:true});
  await page.locator('#tip-products-toggle').click();await page.locator('[data-tip-clubhouse]').waitFor();assert.equal(await page.locator('#appHeader').getAttribute('data-product-id'),'tipwars-arena');assert.equal(await page.locator('[aria-current=page]').textContent(),'TIPWarsThe Range ArenaCurrent · Playable Preview');assert.equal(await page.locator('[data-tip-clubhouse]').getAttribute('href'),'https://gavinolearygh.github.io/TIPClubhouse/');assert.doesNotMatch(await page.locator('#tip-product-navigation').textContent(),/Golf Strategy Simulation|TIPTour/);await page.keyboard.press('Escape');assert.ok(await page.locator('#tip-product-navigation').isHidden());assert.ok(await page.locator('#tip-products-toggle').evaluate(e=>e===document.activeElement));
  await page.evaluate(entries=>{for(const [key,value] of entries)localStorage.setItem(key,value)},[...values]);
  const before=await page.evaluate(()=>({...localStorage}));
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#arena-entry').click();await page.locator('#start').waitFor();await page.locator('#pace').selectOption('fast');await page.locator('#start').click();
  await page.locator('[data-cell="0"]').click();await page.locator('#hit').click();await page.waitForFunction(()=>document.querySelector('#state-label').textContent==='YOUR TURN');
  assert.deepEqual(await page.evaluate(()=>({...localStorage})),before);
  page.once('dialog',d=>d.accept());await page.locator('#arena-hub-link').click();await page.locator('#arena-entry').waitFor();
  assert.match(await page.locator('#front-nine-entry').textContent(),/Play 9/);await page.locator('#front-nine-entry').click();await page.locator('#start').waitFor();await page.waitForFunction(()=>document.querySelectorAll('.cell').length===81);assert.equal(await page.locator('.cell').count(),81);assert.match(await page.locator('#format-label').textContent(),/PLAY 9/);assert.equal(await page.locator('#pace').inputValue(),'fast');await page.locator('#start').click();await page.locator('[data-cell="80"]').click();await page.locator('#hit').click();await page.waitForFunction(()=>document.querySelector('#state-label').textContent==='YOUR TURN');assert.deepEqual(await page.evaluate(()=>({...localStorage})),before);page.once('dialog',d=>d.accept());await page.locator('#arena-hub-link').click();await page.locator('#arena-entry').waitFor();
  assert.equal(await page.locator('a[href*="legacy.html"]').count(),0);assert.equal(await page.locator('.legacy-card').count(),0);await page.goto(base+'legacy.html');await page.locator('#classic-entry').waitFor();assert.match(await page.locator('#classic-entry').textContent(),/Resume Classic/);
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),CLASSIC),values.get(CLASSIC));
  // Preserve the original Clubhouse deep-link parameters, not redirect to Arena.
  await page.goto(base+'?resume=1&activity=classic&source='+encodeURIComponent(CLASSIC));await page.locator('.play').waitFor();assert.ok(page.url().includes('/TIPWars/legacy.html'));assert.equal(await page.evaluate(k=>localStorage.getItem(k),CLASSIC),values.get(CLASSIC));
  await page.goto(base+'?home=1');await page.locator('#classic-entry').waitFor();assert.ok(page.url().includes('/TIPWars/legacy.html'));
  assert.deepEqual(errors,[]);console.log(name,width,'hub, both formats, storage isolation, classic and original Resume/home routes passed');await ctx.close();
 }}finally{await browser.close()}
}
