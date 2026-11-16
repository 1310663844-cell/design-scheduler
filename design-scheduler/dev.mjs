import {DatabaseSync} from 'node:sqlite';import {readFileSync,mkdirSync} from 'node:fs';import {createServer} from 'node:http';
import worker from './dist/server/index.js';
mkdirSync('.local',{recursive:true});const sqlite=new DatabaseSync('.local/schedule.sqlite');
if(!sqlite.prepare("SELECT name FROM sqlite_master WHERE name='requests'").get())sqlite.exec(readFileSync('drizzle/0000_schedule.sql','utf8'));
if(!sqlite.prepare('PRAGMA table_info(requests)').all().some(c=>c.name==='source'))sqlite.exec(readFileSync('drizzle/0001_task_origin.sql','utf8'));
export function adapter(sqlite){return {prepare(sql){let args=[];return {bind(...v){args=v;return this;},async first(){return sqlite.prepare(sql).get(...args)||null;},async all(){return {results:sqlite.prepare(sql).all(...args)};},async run(){return sqlite.prepare(sql).run(...args);}};}};}
function start(port,owner){createServer(async(req,res)=>{try{let chunks=[];for await(const c of req)chunks.push(c);const request=new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})});const r=await worker.fetch(request,{DB:adapter(sqlite),LOCAL:owner});res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));}catch(e){res.writeHead(500);res.end('Local server error');console.error(e);}}).listen(port,'0.0.0.0',()=>console.log('Local '+(owner?'承接方':'需求方')+': http://localhost:'+port));}
start(62729,true);start(62730,false);
