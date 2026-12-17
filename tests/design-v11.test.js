import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {productHeader,bindProductNavigation} from '../src/product-shell.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
test('V1.1 header uses exact shared outline, grouped destinations and accessible current item',()=>{
 const h=productHeader();
 assert.match(h,/M3 2.5 Q7.5 5.2 12 2.5 Q16.5 5.2 21 2.5 V13 C21 17.8 18.3 20.2 12 24 C5.7 20.2 3 17.8 3 13 Z/);
 assert.match(h,/TIP<strong>Wars<\/strong>/);assert.match(h,/Golf Strategy Simulation/);
 assert.equal((h.match(/<rect /g)||[]).length,4);
 assert.equal((h.match(/aria-current="page"/g)||[]).length,1);
 assert.match(h,/aria-current="page"><span>TIPWars/);
 for(const name of ['The Irish Par','TIPDaily','TIPWars','TIPCoach','TIP7','TIP9'])assert.ok(h.includes(name));
 assert.equal((h.match(/data-tip-external/g)||[]).length,5);assert.doesNotMatch(h,/target="_blank"/);
 const css=read('src/tip-shell-v1.1.css');
 assert.equal(createHash('sha256').update(css).digest('hex'),'26cd2fe98722a7c3c1018743017346c052a2fe1326d81e5bcdae9bea9f5a7202');
});
test('disclosure opens, returns focus by Escape or Close, and prevents leaving a draft',()=>{
 const els={},link={};let home=0,allow=false,prevented=0;
 for(const id of ['tip-products-toggle','tip-product-navigation','tip-products-close','appHeader','tipHomeLink'])els[id]={hidden:false,focus(){this.focused=true},setAttribute(k,v){this[k]=v},querySelectorAll(){return [link]}};
 bindProductNavigation({getElementById:id=>els[id]},{home:()=>home++,mayLeave:()=>allow});
 const toggle=els['tip-products-toggle'],panel=els['tip-product-navigation'],close=els['tip-products-close'];
 assert.equal(panel.hidden,true);toggle.onclick();assert.equal(toggle['aria-expanded'],'true');assert.equal(panel.hidden,false);assert.equal(close.focused,true);
 els.appHeader.onkeydown({key:'Escape',preventDefault(){}});assert.equal(panel.hidden,true);assert.equal(toggle.focused,true);
 toggle.onclick();close.onclick();assert.equal(panel.hidden,true);
 const event={preventDefault(){prevented++}};link.onclick(event);els.tipHomeLink.onclick(event);assert.equal(home,0);assert.equal(prevented,2);
 allow=true;link.onclick(event);els.tipHomeLink.onclick(event);assert.equal(home,1);assert.equal(prevented,3);
});
test('approved browser crest assets and metadata are unchanged and local',()=>{
 const hashes={'apple-touch-icon.png':'40bfb30f3794e0fe8fca7046b4994733fb22447b8396be6ed1ca4916dd0bf1bc','favicon-32.png':'555a65fb961f5649ba11d61413bdfb350cba9089ac69ed501063a2380ae3b30b','favicon-48.png':'ca1e12a9a51992a9dcca671af5f7c498d6e2eeb2fb06cc10d1726f3fbecc2c0b','favicon.ico':'18aef2656c7efc22875b2d805b4e230921a3bba50f573c60ae354bdf6c9d5df7','master-crest.png':'6762ea33f9edc230c98ba3f7c2d002d1f4b2020bbe19546a6e77003feb7d57d9'};
 for(const [name,hash] of Object.entries(hashes))assert.equal(createHash('sha256').update(read('identity/'+name)).digest('hex'),hash);
 const html=read('index.html').toString();assert.match(html,/data-design-system="1.1.0"/);assert.match(html,/<title>TIPWars \| The Irish Par<\/title>/);assert.match(html,/theme-color" content="#181B1E"/);assert.match(html,/twitter:image/);assert.match(html,/Playable Preview/);
 const card=read('identity/tipwars-share.png');assert.equal(card.readUInt32BE(16),1200);assert.equal(card.readUInt32BE(20),630);
});

test('TIPDaily navigation uses preview URL exclusively on the GitHub Pages host',()=>{
 const live='https://www.theirishpar.com/DailyChallenge/',preview='https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/';
 for(const [hostname,expected] of [['gavinolearygh.github.io',preview],['www.theirishpar.com',live],['theirishpar.com',live],['localhost',live],['gavinolearygh.github.io.example.net',live]]){
  const menu=productHeader(hostname);
  assert.ok(menu.includes('href="'+expected+'" data-tip-external><span>TIPDaily'));
  assert.equal(menu,productHeader('www.theirishpar.com').replace(live,expected));
 }
});
