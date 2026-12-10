import {slot,TODAY} from './model.mjs';
export const repo='https://github.com/1310663844-cell/design-scheduler';
const api='https://api.github.com/repos/1310663844-cell/design-scheduler';
const file=api+'/contents/docs/requests.json';
const branch='forma-pages';
async function githubRequest(url,options={}){
 let response;
 try{response=await fetch(url,{...options,signal:AbortSignal.timeout(20000)})}
 catch{throw Error(options.method==='PUT'?'连接中断，请刷新排期核对结果后再重试。':'连接 GitHub 超时，请检查网络后再试。')}
 if(response.ok)return response;
 if(response.status===401)throw Error('GitHub 未接受这个令牌（401）。请重新生成并复制完整令牌。');
 if(response.headers.get('x-ratelimit-remaining')==='0')throw Error('GitHub 请求次数已达上限，请稍后重试。');
 if(response.status===403||response.status===404)throw Error('GitHub 拒绝访问（'+response.status+'）。请确认令牌选择了 design-scheduler 仓库，并授予 Contents 读写权限。');
 if(response.status===409)throw Error('排期刚刚发生变化，请刷新后再试。');
 throw Error('GitHub 返回 '+response.status+'，请刷新排期后再试。');
}
async function readFile(token){
 const headers=token?{Authorization:'Bearer '+token}:{};
 const response=await githubRequest(file+'?ref='+branch,{headers,cache:'no-store'});
 if(!response.ok)throw new Error(response.status===401?'授权令牌无效或已过期':'无法读取排期，请稍后重试');
 const {sha,content}=await response.json();
 const bytes=Uint8Array.from(atob(content),c=>c.charCodeAt(0));
 return {sha,rows:JSON.parse(new TextDecoder().decode(bytes))};
}
export function draft(form){
 const params=new URLSearchParams({title:'[设计需求] '+form.title,body:'需求方：'+form.owner+'\n期望日期：'+form.wanted+'\n\n'+(form.note||'')});
 return repo+'/issues/new?'+params;
}
const issueCacheKey='forma-schedule-public-issues-v1';
let cachedIssues=[];
try{
 const stored=JSON.parse(localStorage.getItem(issueCacheKey));
 if(Array.isArray(stored))cachedIssues=stored;
}catch{}
export async function schedule(token,publish){
 let rows;
 if(token){
  rows=(await readFile(token)).rows;
 }else{
  const response=await fetch('./requests.json',{cache:'no-cache',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('已发布的排期文件读取失败');
  rows=await response.json();
 }
 publish(combine(rows,cachedIssues));
 const issues=await loadIssues(token);
 cachedIssues=issues;
 try{localStorage.setItem(issueCacheKey,JSON.stringify(issues))}catch{}
 return combine(rows,issues);
}
async function loadIssues(token){
 const requests=[];
 let url=api+'/issues?state=open&sort=created&direction=asc&per_page=100';
 while(url){
 const r=await githubRequest(url,{headers:token&&new URL(url).origin==='https://api.github.com'?{Authorization:'Bearer '+token}:{}});
 if(!r.ok)throw Error();
 const issues=await r.json();
 for(const issue of issues){
 if(issue.pull_request||!issue.title.startsWith('[设计需求] '))continue;
 const match=/^需求方：([^\r\n]+)\r?\n期望日期：(\d{4}-\d{2}-\d{2})(?:\r?\n|$)/.exec(issue.body||'');
 if(!match||!Number.isFinite(Date.parse(match[2])))continue;
 requests.push({id:'issue-'+issue.number,title:issue.title.slice('[设计需求] '.length).trim(),owner:match[1],wanted:match[2],note:issue.body.slice(match[0].length).trim(),link:issue.html_url});
 }
 url=r.headers.get('link')?.match(/<([^>]+)>; rel="next"/)?.[1];
 }
 return requests;
}
function combine(rows,issues){
 const items=rows.filter(x=>!x.id.startsWith('issue-'));
 for(const issue of issues){
  const override=rows.find(x=>x.id===issue.id);
  if(override?.deleted)continue;
  const task={...issue,...override};
  items.push({...task,day:slot(items,task.wanted)});
 }
 return items;
}

export async function writeTask({form,original,deleting,token}){
 const {rows,sha}=await readFile(token);
 const directDelete=deleting&&!original.id.startsWith('issue-');
 const current=directDelete?rows:combine(rows,await loadIssues(token));
 const existing=original&&current.find(x=>x.id===original.id);
 if(original&&(!existing||['title','owner','wanted','note','day'].some(k=>existing[k]!==original[k])))throw Error('此需求已变更，请关闭窗口并重新打开');
 const id=original?.id||crypto.randomUUID();
 const remaining=rows.filter(x=>x.id!==id);
 let saved;
 if(deleting){
   if(id.startsWith('issue-'))remaining.push({id,deleted:true});
 }else{
   const day=existing?.wanted===form.wanted?existing.day:slot(current,form.wanted,id);
   saved={id,title:form.title.trim(),owner:form.owner.trim(),note:form.note,wanted:form.wanted,day};
   if(!saved.title||!saved.owner)throw Error('请填写需求名称和需求方');
   remaining.push(saved);
 }
 const bytes=new TextEncoder().encode(JSON.stringify(remaining,null,2));
 const content=btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''));
 await githubRequest(file,{method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({branch,sha,content,message:deleting?'Remove scheduled request':'Save scheduled request'})});
 if(directDelete)return {removed:id,id};
 return {items:await loadIssues(token).then(issues=>combine(remaining,issues)).catch(()=>deleting?current.filter(x=>x.id!==id):[...current.filter(x=>x.id!==id),saved]),id};
}
