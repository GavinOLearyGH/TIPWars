import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium,webkit} from 'playwright';
const root=fileURLToPath(new URL('../',import.meta.url));
const mime={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.json':'application/json'};
const server=createServer(async(req,res)=>{try{
 if(req.url==='/clubhouse/'){res.setHeader('Content-Type','text/html');return res.end('<section id="daily-touch"><p id="daily-touch-status"></p><p id="daily-touch-streak"><span id="daily-touch-current"></span></p><ol id="daily-touch-week"></ol></section><script type="module">import {mountDailyTouch} from "/components/daily-touch.mjs";mountDailyTouch();</script>')}
 if(req.url==='/components/daily-touch.mjs'){res.setHeader('Content-Type','text/javascript');return res.end(await readFile(resolve(root,'tests/fixtures/clubhouse-v060-reader.mjs')))}
 let p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(resolve(root)+sep)&&p!==resolve(root))throw Error('path');if((await stat(p)).isDirectory())p=resolve(p,'index.html');res.setHeader('Content-Type',mime[extname(p)]??'application/octet-stream');res.end(await readFile(p))}catch{res.statusCode=404;res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const clubhouse='https://gavinolearygh.github.io/TIPClubhouse/';
const engines=process.env.ENGINE==='chromium'?[['chromium',chromium]]:process.env.ENGINE==='webkit'?[['webkit',webkit]]:[['chromium',chromium],['webkit',webkit]];
try{
 for(const [name,engine] of engines){
  const browser=await engine.launch({headless:true,...(name==='chromium'&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:name==='webkit'&&process.env.WEBKIT_PATH?{executablePath:process.env.WEBKIT_PATH}:{})});
  try{
   for(const format of ['play-3','front-nine'])for(const [width,height] of [[320,568],[375,812],[390,844],[1024,768]]){
    const front=format==='front-nine',size=front?9:7,total=size*size;
    const context=await browser.newContext({viewport:{width,height},isMobile:width<600,hasTouch:width<600,reducedMotion:width===320?'no-preference':'reduce'});
    if(front&&width===390)await context.addInitScript(()=>{
     // Delay the genuine event digest to exercise return while bookkeeping is pending.
     const digest=SubtleCrypto.prototype.digest;
     SubtleCrypto.prototype.digest=async function(...args){await new Promise(resolve=>setTimeout(resolve,900));return digest.apply(this,args)};
    });
    const page=await context.newPage(),errors=[],requests=[];page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>requests.push(r.url()));
    await page.goto(url+(front?'/?format='+ (width===320?'front-nine':'play-9'):''));await page.locator('#start').waitFor();await page.waitForFunction(count=>document.querySelectorAll('.cell').length===count,total);
    assert.equal(await page.locator('.cell').count(),total);assert.ok(await page.locator('#return-clubhouse').isHidden());
    assert.equal(await page.locator('#match-format').inputValue(),format);
    assert.equal(await page.locator('#pace').inputValue(),front?'fast':'normal');
    assert.equal(await page.locator('.target-total').first().textContent(),front?'/ 27':'/ 9');
    if(front)assert.equal(await page.locator('.nine-scorecard thead th').count(),10);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
    await page.locator('#setup-help').click();assert.ok(await page.locator('#rules').isVisible());await page.locator('#close-rules').click();
    await page.locator('#difficulty').selectOption(width===390?'tour':'club');await page.locator('#pace').selectOption('fast');await page.locator('#start').click();
    assert.ok(await page.locator('#setup').isHidden());assert.ok(await page.locator('#hit').isDisabled());
    assert.equal(await page.locator('.cell').last().getAttribute('aria-label'),(front?'I9':'G7')+', unplayed');
    await page.locator('#own-view').click();
    assert.equal(await page.locator('#board').getAttribute('data-view'),'own');
    const ownLayout=await page.locator('.cell[data-kind=target]').evaluateAll(es=>es.map(e=>[e.dataset.cell,e.textContent]));
    assert.equal(ownLayout.length,front?27:9);
    assert.equal(await page.locator('.cell:not([disabled])').count(),0);
    assert.equal(await page.locator('[data-tip-shot]').count(),0);
    assert.ok(await page.locator('#hit').isDisabled());
    await page.locator('#target-view').click();
    assert.equal(await page.locator('.cell[data-kind=hidden]').count(),total);
    await page.locator('[data-cell="0"]').focus();await page.keyboard.press('ArrowDown');assert.equal(await page.evaluate(()=>document.activeElement.dataset.cell),String(size));
    assert.equal(await page.locator('.cell[data-kind=hidden]').evaluateAll(es=>es.filter(e=>e.textContent.trim()||e.querySelector('[data-golf-symbol]')).length),0);
    assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.cell')].every(x=>x.getBoundingClientRect().width>=(document.body.dataset.format==='front-nine'?28:32))),'undersized tile');
    await page.locator('[data-cell="0"]').click();assert.equal(await page.locator('.cell[aria-pressed=true]').count(),1);
    await page.locator('#own-view').click();assert.ok(await page.locator('#hit').isDisabled());
    await page.locator('#target-view').click();assert.equal(await page.locator('.cell[aria-pressed=true]').count(),1);
    await page.evaluate(()=>{
     window.firstImpact=null;
     const board=document.querySelector('#board');
     const observer=new MutationObserver(()=>{
      const e=board.querySelector('[data-impact]');if(!e)return;
      window.firstImpact={view:board.dataset.view,count:board.querySelectorAll('[data-impact]').length,kind:e.dataset.impact,shot:e.dataset.tipShot,enabled:board.querySelectorAll('.cell:not([disabled])').length,hitDisabled:document.querySelector('#hit').disabled,viewDisabled:document.querySelector('#target-view').disabled,state:document.querySelector('#state-label').textContent,motion:getComputedStyle(e,'::after').animationName,duration:getComputedStyle(e,'::after').animationDuration};observer.disconnect();
     });observer.observe(board,{subtree:true,attributes:true,attributeFilter:['data-impact']});
    });
    await page.locator('#hit').click();assert.ok(await page.locator('#hit').isDisabled());assert.ok(await page.locator('#return-clubhouse').isHidden());
    await page.waitForFunction(()=>document.querySelector('#state-label').textContent==='YOUR TURN');
    const observed=await page.evaluate(()=>window.firstImpact);
    assert.ok(observed,JSON.stringify({errors,feedback:await page.locator('#feedback').textContent()}));
    assert.deepEqual(observed,{view:'own',count:1,kind:observed.shot,shot:observed.shot,enabled:0,hitDisabled:true,viewDisabled:true,state:'TIP SHOT',motion:width===320?'rear-impact':'none',duration:width===320?'0.74s':'0s'});
    assert.equal(await page.locator('#board').getAttribute('data-view'),'target');assert.equal(await page.locator('.cell[data-impact]').count(),0);assert.equal(await page.locator('#player-shots').textContent(),'1 shot');assert.equal(await page.locator('#tip-shots').textContent(),'1 shot');assert.ok(await page.locator('[data-cell="0"]').isDisabled());
    assert.equal(await page.locator('.cell[data-kind="hidden"]').count(),total-1);
    await page.locator('#own-view').click();
    assert.equal(await page.locator('[data-tip-shot]').count(),1);
    assert.equal(await page.locator('.latest-tip').count(),1);
    assert.deepEqual(await page.locator('.cell[data-kind=target]').evaluateAll(es=>es.map(e=>[e.dataset.cell,e.textContent.replace('✓','')])),ownLayout);
    assert.equal(await page.locator('.cell:not([disabled])').count(),0);
    assert.match(await page.locator('#feedback-detail').textContent(),/TIP (hit|missed)/);
    if(process.env.ARENA_SCREENSHOT&&width===390&&name==='chromium')await page.screenshot({path:process.env.ARENA_SCREENSHOT.replace('.png','-'+format+'-own.png'),fullPage:true});
    await page.locator('#target-view').click();
    assert.equal(await page.locator('[data-tip-shot]').count(),0);
    assert.equal(await page.locator('.cell[data-kind=hidden]').count(),total-1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(front){const own=await page.locator('.nine-scorecard tbody tr').nth(1).locator('td').allTextContents();const found=own.reduce((n,x)=>n+Number(x.split('/')[0]),0);assert.equal(found,Number(await page.locator('#player-found').textContent()));}
    if(process.env.ARENA_SCREENSHOT&&width===390&&name==='chromium')await page.screenshot({path:process.env.ARENA_SCREENSHOT.replace('.png','-'+format+'.png'),fullPage:true});
    if(width===390){
     assert.equal(await page.evaluate(()=>localStorage.length),0);
     // Observe all visible committed impacts, including a completed hole.
     await page.evaluate(()=>{
      window.impactEvidence=[];
      const board=document.querySelector('#board');
      new MutationObserver(()=>{
       const e=board.querySelector('[data-impact]');
       if(!e)return;
       const record={cell:e.dataset.cell,kind:e.dataset.impact,shot:e.dataset.tipShot,flashes:board.querySelectorAll('[data-hole-flash]').length,view:board.dataset.view};
       const last=window.impactEvidence.at(-1);
       if(!last||last.cell!==record.cell)window.impactEvidence.push(record);
      }).observe(board,{subtree:true,attributes:true,attributeFilter:['data-impact']});
     });
     // A complete human-vs-TIP match using visible legal cells only.
     for(let turn=0;turn<total&&await page.locator('#state-label').textContent()!=='COMPLETE';turn++){
      const target=page.locator('.cell:not([disabled])').first();await target.click();await page.locator('#hit').click();
      await page.waitForFunction(()=>['YOUR TURN','FINAL REPLY','COMPLETE'].includes(document.querySelector('#state-label').textContent)&&document.querySelector('#hit').textContent!=='In play…' );
     }
     assert.equal(await page.locator('#state-label').textContent(),'COMPLETE');
     const returnLink=page.getByRole('link',{name:'Return to TIPClubhouse'});
     assert.ok(await returnLink.isVisible());assert.equal(await returnLink.getAttribute('href'),clubhouse);
     assert.ok(await page.locator('#hit').isEnabled());
     const actions=await page.locator('.actions').evaluate(el=>{const a=el.querySelector('#hit').getBoundingClientRect(),b=el.querySelector('#return-clubhouse').getBoundingClientRect();return {a:a.height,b:b.height,sideBySide:a.right<=b.left,within:b.right<=innerWidth}});
     assert.ok(actions.a>=48&&actions.b>=48&&actions.sideBySide&&actions.within);
     await returnLink.focus();assert.ok(await returnLink.evaluate(el=>el===document.activeElement));
     const evidence=await page.evaluate(()=>window.impactEvidence);
     assert.equal(evidence.length,Number((await page.locator('#tip-shots').textContent()).split(' ')[0])-1);
     assert.ok(evidence.every(e=>e.kind===e.shot&&e.view==='own'));
     assert.ok(evidence.some(e=>e.kind==='target'));
     assert.ok(evidence.some(e=>e.kind==='rough'||e.kind==='clear'));
     assert.ok(evidence.some(e=>e.flashes>=2));
     console.log(name,format,'impact kinds',Array.from(new Set(evidence.map(e=>e.kind))).join(','),'completed holes',evidence.filter(e=>e.flashes).length);
     assert.equal(await page.locator('#player-shots').textContent(),await page.locator('#tip-shots').textContent());
     if(!front)await page.waitForFunction(async()=>{const {createIndexedDBStore}=await import('/vendor/tipcore-0.8.0/daily-touch/1.2.0/index.mjs');const r=await createIndexedDBStore().read();return r.summary?.today.activityCount===1});
     const receipt=await page.evaluate(()=>{const key=Object.keys(localStorage).find(k=>k.startsWith('tipwars-arena.completion.v1.'));return {key,record:JSON.parse(localStorage.getItem(key)),keys:Object.keys(localStorage)}});
     assert.equal(receipt.keys.length,1);assert.equal(receipt.record.format,format);assert.equal(receipt.record.productId,'tipwars-arena');assert.equal(receipt.key,'tipwars-arena.completion.v1.'+receipt.record.matchId);
     await page.locator('#own-view').click();assert.equal(await page.locator('.cell:not([disabled])').count(),0);assert.equal(await page.locator('#hit').textContent(),'Play again');
     assert.ok(await returnLink.isVisible());
     if(front){
      // The deployed href was asserted above. Use the same-origin reader fixture
      // rather than a cross-origin redirect, which WebKit cannot route.fulfill.
      await returnLink.evaluate((link,fixture)=>link.href=fixture,url+'/clubhouse/');
      await returnLink.click();await page.waitForURL(url+'/clubhouse/');await page.waitForFunction(()=>document.getElementById('daily-touch-status').textContent.includes("You've touched golf today."));
      assert.equal(await page.locator('#daily-touch-current').textContent(),'1');
      await page.goto(url+'/?format=play-9');await page.locator('#start').waitFor();await page.locator('#start').click();
     }else{
      await page.locator('#hit').click();assert.equal(await page.locator('#player-shots').textContent(),'0 shots');assert.equal(await page.locator('#board').getAttribute('data-view'),'target');
     }
     assert.ok(await page.locator('#return-clubhouse').isHidden());
    }
    if(width===375){await page.emulateMedia({reducedMotion:'no-preference'});await page.locator('#settings-toggle').click();await page.locator('#live-pace').selectOption('normal');await page.locator('#settings-toggle').click();await page.locator('.cell:not([disabled])').first().click();await page.locator('#hit').click();await page.locator('.flight-ball').waitFor({state:'visible'});assert.ok(await page.locator('#hit').isDisabled());assert.ok(await page.locator('#own-view').isDisabled());await page.locator('.flight-ball').waitFor({state:'detached'});await page.locator('#own-view').click();assert.ok(await page.locator('#hit').isDisabled());await page.locator('.cell[data-impact]').waitFor();assert.equal(await page.locator('.cell[data-impact]').evaluate(e=>getComputedStyle(e,'::after').animationName),'rear-impact');assert.equal(await page.locator('.cell[data-impact]').evaluate(e=>getComputedStyle(e,'::after').animationDuration),'1.6s');if(process.env.ARENA_SCREENSHOT&&name==='chromium')await page.screenshot({path:process.env.ARENA_SCREENSHOT.replace('.png','-'+format+'-impact.png'),fullPage:true});await page.waitForFunction(()=>document.querySelector('#state-label').textContent==='YOUR TURN');assert.equal(await page.locator('[data-tip-shot]').count(),2);await page.locator('#target-view').click();}
    await page.locator('#settings-toggle').click();await page.locator('#new-match').click();assert.ok(await page.locator('#restart').isVisible());await page.locator('#cancel-new').click();assert.ok(await page.locator('#setup').isHidden());await page.locator('#new-match').click();await page.locator('#confirm-new').click();assert.ok(await page.locator('#setup').isVisible());
    await page.locator('#match-format').selectOption(front?'play-3':'front-nine');assert.equal(await page.locator('.cell').count(),front?49:81);assert.equal(await page.locator('#pace').inputValue(),front?'normal':'fast');
    assert.deepEqual(errors,[]);assert.ok(requests.every(r=>r.startsWith(url)),'unexpected external requests');assert.equal(await page.evaluate(()=>localStorage.length),width===390?1:0);
    if(width===390){await page.reload();await page.locator('#start').waitFor();assert.equal(await page.evaluate(()=>localStorage.length),1);const summary=await page.evaluate(async()=>{const {createIndexedDBStore}=await import('/vendor/tipcore-0.8.0/daily-touch/1.2.0/index.mjs');return (await createIndexedDBStore().read()).summary});assert.equal(summary.totalActivities,1);
     await page.goto(url+'/clubhouse/');
     await page.waitForFunction(()=>document.getElementById('daily-touch-status').textContent.includes("You've touched golf today."));
     assert.equal(await page.locator('#daily-touch-current').textContent(),'1');
     const readerSummary=await page.evaluate(async()=>{const {createIndexedDBStore}=await import('/vendor/tipcore-0.8.0/daily-touch/1.2.0/index.mjs');return (await createIndexedDBStore().read()).summary});
     assert.equal(readerSummary.totalParticipationDays,1);assert.deepEqual(readerSummary.today.productIds,['tipwars-arena']);
     // Mixed contract versions use the same atomic ledger, not additional days.
     const mixed=await page.evaluate(async()=>{const {createEvent,createIndexedDBStore}=await import('/vendor/tipcore-0.8.0/daily-touch/1.2.0/index.mjs');const store=createIndexedDBStore(),now=Date.now();for(const [productId,activityType] of [['tipwars','campaign-day-completed'],['tipdots','hole-completed']]){const e=await createEvent({productId,activityType,completionKey:'synthetic-browser-'+productId,completedAt:new Date(now).toISOString()},{now});await store.record(e,{now})}return (await store.read({now})).summary});
     assert.equal(mixed.totalActivities,3);assert.equal(mixed.totalParticipationDays,1);assert.equal(mixed.invalidCount,0);await page.reload();await page.waitForFunction(()=>document.getElementById('daily-touch-current').textContent==='1');
     if(name==='chromium'){
      const event=await page.evaluate(async()=>{const {createEvent}=await import('/vendor/tipcore-0.8.0/daily-touch/1.2.0/index.mjs');const now=Date.now();return createEvent({productId:'tipdots',activityType:'hole-completed',completionKey:'synthetic-concurrent',completedAt:new Date(now).toISOString()},{now})});
      const other=await context.newPage();await other.goto(url+'/clubhouse/');
      const record=(tab)=>tab.evaluate(async e=>{const {createIndexedDBStore}=await import('/vendor/tipcore-0.8.0/daily-touch/1.2.0/index.mjs');return createIndexedDBStore().record(e)},event);
      const statuses=await Promise.all([record(page),record(other)]);assert.deepEqual(statuses.map(x=>x.status).sort(),['duplicate','recorded']);await other.close();
     }

    }
    console.log(name,format,width+'x'+height,'passed');await context.close();
    if(width===390){const separate=await browser.newContext();const empty=await separate.newPage();await empty.goto(url+'/clubhouse/');await empty.waitForFunction(()=>document.getElementById('daily-touch-status').textContent.includes('No local activity'));await separate.close()}
   }
  }finally{await browser.close()}
 }
}finally{server.close()}
