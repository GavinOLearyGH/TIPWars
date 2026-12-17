import {createServer} from 'node:http';
import {createHash,randomUUID} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,renameSync} from 'node:fs';
import {dirname} from 'node:path';
import {weeklyDefinition,definitionFor,createWeeklyRun,applyWeeklyCommand,officialEligible} from '../src/weekly.js';

const fail=(status,message)=>Object.assign(new Error(message),{status});
const hash=value=>createHash('sha256').update(value).digest('hex');
const validName=name=>typeof name==='string'&&/^[\p{L}\p{N} ._'’-]{2,24}$/u.test(name.trim());
const commandValid=c=>c&&typeof c==='object'&&!Array.isArray(c)&&(
 c.type==='end'&&Object.keys(c).length===1||
 ['activity','decision'].includes(c.type)&&Object.keys(c).length===2&&typeof c.id==='string'&&c.id.length<=80);
export function createWeeklyApi({storeFile,now=()=>new Date(),origins=['https://gavinolearygh.github.io','https://theirishpar.com','https://www.theirishpar.com']}){
 mkdirSync(dirname(storeFile),{recursive:true,mode:0o700});
 let db={attempts:{}};
 try{db=JSON.parse(readFileSync(storeFile,'utf8'));if(!db.attempts)throw Error('Invalid store')}catch(e){if(e.code!=='ENOENT')throw e}
 function persist(key,attempt){
  const next={attempts:{...db.attempts,[key]:attempt}};
  const tmp=storeFile+'.tmp';writeFileSync(tmp,JSON.stringify(next),{mode:0o600});renameSync(tmp,storeFile);db=next;
 }
 const snapshot=a=>a?{name:a.name,revision:a.run.commands.length,run:a.run}:null;
 function board(week){
  const rows=Object.values(db.attempts).filter(a=>a.run.week===week&&officialEligible(a.run)).map(a=>({name:a.name,score:a.run.game.tournament.score,relative:a.run.game.tournament.relative}));
  rows.sort((a,b)=>a.score-b.score||a.name.localeCompare(b.name));
  return rows.map((r,i)=>({...r,rank:i&&rows[i-1].score===r.score?undefined:i+1})).reduce((arr,r)=>{arr.push({...r,rank:r.rank??arr.at(-1).rank});return arr},[]);
 }
 return createServer(async(req,res)=>{
  const origin=req.headers.origin;
  const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin',...(origins.includes(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type, Authorization','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}:{})});res.end(JSON.stringify(data))};
  try{
   if(origin&&!origins.includes(origin))throw fail(403,'Origin not permitted');
   if(req.method==='OPTIONS')return send(204,null);
   const url=new URL(req.url,'http://localhost');
   if(!['/','/weekly','/api/weekly','/TIPWars/api/weekly','/TIPWars/api/weekly/'].includes(url.pathname))throw fail(404,'Not found');
   if(req.method==='GET'){
    const current=weeklyDefinition(now()),week=url.searchParams.get('week')||current.week;
    let definition;try{definition=definitionFor(week)}catch{throw fail(400,'Invalid week')}
    if(week>current.week)throw fail(400,'Week is not open');
    return send(200,{current,definition,entries:board(week)});
   }
   if(req.method!=='POST')throw fail(405,'Method not allowed');
   const token=req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
   if(!token)throw fail(401,'Browser identity required');
   let body='';for await(const chunk of req){body+=chunk;if(body.length>4096)throw fail(413,'Request too large')}
   let data;try{data=JSON.parse(body)}catch{throw fail(400,'Invalid JSON')}
   if(!data||typeof data!=='object')throw fail(400,'Invalid request');
   const clock=now(),current=weeklyDefinition(clock),week=data.week;
   try{definitionFor(week)}catch{throw fail(400,'Invalid week')}
   if(week>current.week)throw fail(400,'Week is not open');
   const version=definitionFor(week).version;
   const key=week+(version==='0.10.0'?'':':'+version)+':'+hash(token),old=db.attempts[key];
   if(data.action==='resume')return send(200,{attempt:snapshot(old),current});
   if(week!==current.week)throw fail(409,'This challenge has closed');
   if(data.action==='start'){
    if(old)return send(200,{attempt:snapshot(old),current});
    if(!validName(data.name))throw fail(400,'Enter a name of 2–24 letters, numbers or common name punctuation');
    const a={name:data.name.trim(),run:createWeeklyRun(week,'official',randomUUID(),clock),lastRequest:null};
    persist(key,a);return send(201,{attempt:snapshot(a),current});
   }
   if(data.action==='command'){
    if(!old||old.run.id!==data.attemptId)throw fail(404,'Official attempt not found');
    if(typeof data.requestId!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(data.requestId)||!commandValid(data.command))throw fail(400,'Invalid command');
    if(old.lastRequest===data.requestId)return send(200,{attempt:snapshot(old),current});
    if(data.revision!==old.run.commands.length)throw fail(409,'Attempt updated elsewhere; resume it before continuing');
    if(old.run.commands.length>=500)throw fail(409,'Command limit reached');
    let run;try{run=applyWeeklyCommand(old.run,data.command,clock)}catch(e){throw fail(409,e.message)}
    const a={...old,run,lastRequest:data.requestId};persist(key,a);return send(200,{attempt:snapshot(a),current});
   }
   throw fail(400,'Unknown action');
  }catch(e){if(!e.status)console.error(e);send(e.status||500,{error:e.status?e.message:'Weekly service unavailable'})}
 });
}
