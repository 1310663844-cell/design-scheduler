import {slot,TODAY} from './model.mjs';
export const repo='https://github.com/1310663844-cell/design-scheduler';
const api='https://api.github.com/repos/1310663844-cell/design-scheduler';
const file=api+'/contents/docs/requests.json';
const branch='forma-pages';
async function readFile(token){
 const headers=token?{Authorization:'Bearer '+token}:{};
 const response=await fetch(file+'?ref='+branch,{headers,cache:'no-store'});
 if(!response.ok)throw new Error(response.status===401?'授权令牌无效或已过期':'无法读取排期，请稍后重试');
 const {sha,content}=await response.json();
 const bytes=Uint8Array.from(atob(content),c=>c.charCodeAt(0));
 return {sha,rows:JSON.parse(new TextDecoder().decode(bytes))};
}
export function draft(form){
 const params=new URLSearchParams({title:'[设计需求] '+form.title,body:'需求方：'+form.owner+'\n期望日期：'+form.wanted+'\n\n'+(form.note||'')});
 return repo+'/issues/new?'+params;
}
export async function schedule(){return mergeIssues((await readFile()).rows)}
async function mergeIssues(rows){
 const items=rows.filter(x=>!x.id.startsWith('issue-'));
 let url=api+'/issues?state=open&sort=created&direction=asc&per_page=100';
 while(url){
 const r=await fetch(url);
 if(!r.ok)throw Error();
 const issues=await r.json();
 for(const issue of issues){
 if(issue.pull_request||!issue.title.startsWith('[设计需求] '))continue;
 const match=/^需求方：([^\r\n]+)\r?\n期望日期：(\d{4}-\d{2}-\d{2})(?:\r?\n|$)/.exec(issue.body||'');
 if(!match||!Number.isFinite(Date.parse(match[2])))continue;
 const override=rows.find(x=>x.id==='issue-'+issue.number);
 if(override?.deleted)continue;
 const wanted=override?.wanted||match[2],day=slot(items,wanted);
 items.push({id:'issue-'+issue.number,title:issue.title.slice('[设计需求] '.length).trim(),owner:match[1],wanted,note:issue.body.slice(match[0].length).trim(),...override,day,link:issue.html_url});
 }
 url=r.headers.get('link')?.match(/<([^>]+)>; rel="next"/)?.[1];
 }
 return items;
}

export async function writeTask({form,original,deleting,token}){
 const {rows,sha}=await readFile(token);
 const current=await mergeIssues(rows);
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
 const result=await fetch(file,{method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({branch,sha,content,message:deleting?'Remove scheduled request':'Save scheduled request'})});
 if(!result.ok)throw Error(result.status===409?'排期刚刚发生变更，请重试':result.status===401||result.status===403||result.status===404?'请检查令牌有效期和此仓库的 Contents 读写权限':'保存失败，请重新查看排期后重试');
 return {items:await mergeIssues(remaining).catch(()=>deleting?current.filter(x=>x.id!==id):[...current.filter(x=>x.id!==id),saved]),id};
}
