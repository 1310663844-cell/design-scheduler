import {slot,TODAY} from './model.mjs';
export const repo='https://github.com/1310663844-cell/design-scheduler';
const api='https://api.github.com/repos/1310663844-cell/design-scheduler';
export const snapshotEditor=repo+'/edit/forma-pages/docs/requests.json';
export function draft(form){
 const params=new URLSearchParams({title:'[设计需求] '+form.title,body:'需求方：'+form.owner+'\n期望日期：'+form.wanted+'\n\n'+(form.note||'')});
 return repo+'/issues/new?'+params;
}
export async function schedule(){
 const response=await fetch('./requests.json',{cache:'no-cache'});
 if(!response.ok)throw Error();
 const items=await response.json();
 let url=api+'/issues?state=open&sort=created&direction=asc&per_page=100';
 while(url){
 const r=await fetch(url);
 if(!r.ok)throw Error();
 const issues=await r.json();
 for(const issue of issues){
 if(issue.pull_request||!issue.title.startsWith('[设计需求] '))continue;
 const match=/^需求方：([^\r\n]+)\r?\n期望日期：(\d{4}-\d{2}-\d{2})(?:\r?\n|$)/.exec(issue.body||'');
 if(!match||!Number.isFinite(Date.parse(match[2])))continue;
 const wanted=match[2],day=slot(items,wanted);
 items.push({id:'issue-'+issue.number,title:issue.title.slice('[设计需求] '.length).trim(),owner:match[1],wanted,day,note:issue.body.slice(match[0].length).trim(),link:issue.html_url});
 }
 url=r.headers.get('link')?.match(/<([^>]+)>; rel="next"/)?.[1];
 }
 return items;
}
