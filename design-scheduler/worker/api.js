import {today,nextSlot,weekday} from '../src/domain.js';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function api(request,env){
 const url=new URL(request.url), token=request.headers.get('x-requester-token');
 const validToken=token&&/^[a-zA-Z0-9-]{32,100}$/.test(token);
 const user=validToken?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join(''):null;
 if(request.method!=='GET'&&!user)return json({error:'请允许浏览器保存预约凭证后再提交。'},401);
 if(request.method!=='GET'&&request.headers.get('origin')&&request.headers.get('origin')!==url.origin)return json({error:'请求来源无效'},403);
 const db=env.DB;
 const isOwner=!!env.LOCAL||!!(env.OWNER_EMAIL&&request.headers.get('oai-authenticated-user-id')&&request.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.OWNER_EMAIL.toLowerCase());
 const present=r=>{const own=!!user&&r.user_id===user;const until=Date.parse(r.created_at.replace(' ','T')+'Z')+3600000;return {...r,user_id:undefined,client_id:undefined,isMine:own,canEdit:isOwner,canWithdraw:!isOwner&&r.source==='request'&&r.status!=='cancelled'&&own&&Date.now()<until,withdrawUntil:own?new Date(until).toISOString():null};};
 const validDate=date=>typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&!Number.isNaN(Date.parse(date))&&new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date&&date>=today();
 if(request.method==='GET'&&url.pathname==='/api/schedule'){
  const {results}=await db.prepare('SELECT * FROM requests ORDER BY date,slot,id').all();
  return json({rows:results.map(present),isOwner,today:today()});
 }
 if(request.method==='POST'&&url.pathname==='/api/requests'){
  if(isOwner)return json({error:'承接方只管理状态和排期，请让需求方通过预约链接提交。'},403);
  let b;try{b=await request.json();}catch{return json({error:'请检查提交内容'},400);}
  if(typeof b.title!=='string'||!b.title.trim()||b.title.length>80||typeof b.requester!=='string'||!b.requester.trim()||b.requester.length>40||typeof b.project!=='string'||!b.project.trim()||b.project.length>40||typeof b.description!=='string'||b.description.length>2000||typeof b.clientId!=='string'||b.clientId.length>80)return json({error:'请填写需求名称、申请人和所属项目，并检查文字长度。'},400);
  const existing=await db.prepare('SELECT * FROM requests WHERE client_id=? AND user_id=?').bind(b.clientId,user).first();if(existing)return json({row:present(existing)});
  // Partial unique index makes a day/slot reservation atomic, including concurrent clients.
  for(let attempt=0;attempt<12;attempt++){
   const {results}=await db.prepare("SELECT date,slot,status FROM requests WHERE date>=? AND status!='cancelled'").bind(today()).all();
   const slot=nextSlot(results);if(!slot)return json({error:'未来两年暂无空位，请联系排期负责人。'},409);
   try{
    const row=await db.prepare('INSERT INTO requests (client_id,user_id,title,requester,project,description,date,slot) VALUES (?,?,?,?,?,?,?,?) RETURNING *').bind(b.clientId,user,b.title.trim(),b.requester.trim(),b.project.trim(),b.description.trim(),slot.date,slot.slot).first();return json({row:present(row)},201);
   }catch(e){if(!/UNIQUE constraint/i.test(e.message))throw e;const same=await db.prepare('SELECT * FROM requests WHERE client_id=? AND user_id=?').bind(b.clientId,user).first();if(same)return json({row:present(same)});}
  }return json({error:'当前预约较多，请稍后重试。'},409);
 }
 if(request.method==='POST'&&url.pathname==='/api/tasks'){
  if(!isOwner)return json({error:'只有承接方可以直接添加任务。'},403);
  let b;try{b=await request.json();}catch{return json({error:'请求无效'},400);}
  if(!b||typeof b.title!=='string'||!b.title.trim()||b.title.length>80||typeof b.project!=='string'||!b.project.trim()||b.project.length>40||typeof b.description!=='string'||b.description.length>2000||typeof b.clientId!=='string'||!b.clientId||b.clientId.length>80||!validDate(b.date)||![undefined,0,1,2].includes(b.slot))return json({error:'请填写任务名称、项目，并选择今天或之后的日期（含周末）。'},400);
  const existing=await db.prepare('SELECT * FROM requests WHERE client_id=? AND user_id=?').bind(b.clientId,user).first();if(existing)return json({row:present(existing)});
  for(const position of (b.slot?[b.slot]:[1,2])){try{const row=await db.prepare("INSERT INTO requests (client_id,user_id,title,requester,project,description,date,slot,source) VALUES (?,?,?,'承接方',?,?,?,?,'owner') RETURNING *").bind(b.clientId,user,b.title.trim(),b.project.trim(),b.description.trim(),b.date,position).first();return json({row:present(row)},201);}catch(e){if(!/UNIQUE constraint/i.test(e.message))throw e;const same=await db.prepare('SELECT * FROM requests WHERE client_id=? AND user_id=?').bind(b.clientId,user).first();if(same)return json({row:present(same)});}}
  return json({error:'这一天的两个名额已满，请先调整排期或选择其他日期。'},409);
 }
 if(request.method==='PATCH'&&/^\/api\/requests\/\d+$/.test(url.pathname)){
  const id=Number(url.pathname.split('/').pop());const row=await db.prepare('SELECT * FROM requests WHERE id=?').bind(id).first();if(!row)return json({error:'需求不存在'},404);
  let b;try{b=await request.json();}catch{return json({error:'请求无效'},400);}
  if(!b||typeof b!=='object')return json({error:'请求无效'},400);
  if(isOwner&&b.status==='cancelled')return json({error:'承接方不能撤回需求，只有需求方在提交后 1 小时内可以撤回自己的需求。'},403);
  if(row.status==='cancelled')return json({error:'需求已撤回，不能再修改。'},409);
  if('title' in b||'project' in b||'description' in b){
   if(!isOwner||row.source!=='owner')return json({error:'只能由承接方编辑自己添加的任务内容。'},403);
   if(Object.keys(b).some(k=>!['title','project','description'].includes(k))||typeof b.title!=='string'||!b.title.trim()||b.title.length>80||typeof b.project!=='string'||!b.project.trim()||b.project.length>40||typeof b.description!=='string'||b.description.length>2000)return json({error:'请填写有效的任务名称和项目。'},400);
   const updated=await db.prepare('UPDATE requests SET title=?,project=?,description=? WHERE id=? RETURNING *').bind(b.title.trim(),b.project.trim(),b.description.trim(),id).first();return json({row:present(updated)});
  }
  if('date' in b){
   if(!isOwner)return json({error:'只有承接方可以调整排期。'},403);
   if(Object.keys(b).some(k=>!['date','slot'].includes(k)))return json({error:'排期调整不能同时修改其他字段。'},400);
   if(!validDate(b.date)||![undefined,0,1,2].includes(b.slot))return json({error:'请选择今天或之后的日期（含周末），以及第 1 或第 2 个需求位。'},400);
   for(const position of (b.slot?[b.slot]:[1,2])){
    try{const moved=await db.prepare("UPDATE requests SET date=?,slot=? WHERE id=? AND status!='cancelled' RETURNING *").bind(b.date,position,id).first();if(!moved)return json({error:'需求已被撤回，请刷新后查看。'},409);return json({row:present(moved)});}
    catch(e){if(!/UNIQUE constraint/i.test(e.message))throw e;}
   }return json({error:'所选日期或需求位已满，每天最多两个需求。请换一个空位。'},409);
  }
  if(Object.keys(b).some(k=>k!=='status'))return json({error:'不能修改需求内容或申请人。'},403);
  if(!isOwner){
   if(b.status!=='cancelled'||row.user_id!==user||row.source!=='request')return json({error:'需求方只能在 1 小时内撤回自己的需求，不能修改状态或别人的需求。'},403);
   const changed=await db.prepare("UPDATE requests SET status='cancelled' WHERE id=? AND user_id=? AND created_at > datetime('now','-1 hour') AND status!='cancelled' RETURNING id").bind(id,user).first();if(!changed)return json({error:'已超过提交后 1 小时的撤回期限，不能再撤回。'},403);
  }else{
   if(!['queued','doing','done'].includes(b.status))return json({error:'状态只能是没做、正在做或做完了。'},400);
   const changed=await db.prepare("UPDATE requests SET status=? WHERE id=? AND status!='cancelled' RETURNING id").bind(b.status,id).first();if(!changed)return json({error:'需求已被撤回，请刷新后查看。'},409);
  }return json({ok:true});
 }return json({error:'页面不存在'},404);
}
