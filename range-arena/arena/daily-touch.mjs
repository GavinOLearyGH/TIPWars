// Only the normal player UI owns this producer. The engine and Lab stay pure.
import {arenaCompletion,createIndexedDBStore} from '../vendor/tipcore-0.8.0/daily-touch/1.2.0/index.mjs';
export const PRODUCT_ID='tipwars-arena';
export const RECEIPT_PREFIX=PRODUCT_ID+'.completion.v1.';
const validId=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
export function createCompletionTracker({crypto=globalThis.crypto,getStorage=()=>globalThis.localStorage,store=createIndexedDBStore(),clock=()=>Date.now()}={}){
 let id=null,participated=false,completion=null;
 try{id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')}catch{}
 async function record(){
  try{
   if(!completion)return {status:'invalid'};
   const {receipt,facts}=completion,key=RECEIPT_PREFIX+id,serialized=JSON.stringify(receipt),storage=getStorage();
   if(!storage)return {status:'unavailable'};
   const prior=storage.getItem(key);
   if(prior!==null&&prior!==serialized)return {status:'conflict'};
   if(prior===null)storage.setItem(key,serialized);
   if(storage.getItem(key)!==serialized)return {status:'unavailable'};
   const now=clock();
   const event=await arenaCompletion({...facts,persistedAndValidated:true},{now,crypto});
   if(!event)return {status:'invalid'};
   return await store.record(event,{now});
  }catch{return {status:'unavailable'}}
 }
 // Called immediately after the authoritative shoot returns. No board or
 // result copies are stored, and final reply is not itself completion.
 function accepted(previous,current,result,{directUserAction=false}={}){
  try{
   if(!validId(id)||!previous||!current||!result||previous.phase==='complete'||
      result.revision!==previous.revision+1||current.revision!==result.revision||
      result.phase!==current.phase||result.turn!==current.turn||result.outcome!==current.outcome||
      previous.format!==current.format)return;
   if(previous.turn==='player'&&directUserAction===true&&current.own.shots===previous.own.shots+1)participated=true;
   if(current.phase!=='complete'||!participated)return;
   if(completion)return record();
   const targets=current.format==='play-3'?9:current.format==='front-nine'?27:0;
   if(!targets||current.turn!==null||current.finalReply!==false||
      !['playing','final-reply'].includes(previous.phase)||
      !['player','tip','halved'].includes(current.outcome)||
      current.own.shots<1||current.own.shots!==current.opponent.shots||
      current.revision!==2*current.own.shots||
      ![current.own.found,current.opponent.found].every(n=>Number.isInteger(n)&&n>=0&&n<=targets&&n<=current.own.shots)||
      (current.outcome==='player'&&(current.own.found!==targets||current.opponent.found===targets))||
      (current.outcome==='tip'&&(current.opponent.found!==targets||current.own.found===targets))||
      (current.outcome==='halved'&&(current.own.found!==targets||current.opponent.found!==targets||previous.phase!=='final-reply')))return;
   const completedAt=new Date(clock()).toISOString();
   const receipt={schemaVersion:1,matchId:id,productId:PRODUCT_ID,format:current.format,completedAt,validation:'completed'};
   const facts={mode:'normal-match',format:current.format,normalExperience:true,directUserAction:true,newCompletion:true,restored:false,
    previousRevision:previous.revision,previousPhase:previous.phase,revision:current.revision,phase:current.phase,turn:current.turn,finalReply:current.finalReply,
    outcome:current.outcome,playerShots:current.own.shots,tipShots:current.opponent.shots,playerFound:current.own.found,tipFound:current.opponent.found,
    completionKey:id,completedAt};
   completion=Object.freeze({receipt:Object.freeze(receipt),facts:Object.freeze(facts)});
   return record();
  }catch{return undefined}
 }
 return Object.freeze({accepted});
}
