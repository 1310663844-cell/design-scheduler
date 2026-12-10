import React,{useState,useEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {CalendarDays,Layers2,ChevronDown,ChevronLeft,ChevronRight,Plus,ArrowUpRight,List,LayoutGrid,Info,Pencil,Trash2,X,UserRound,Clock3,Check,Search,Fingerprint,SlidersHorizontal} from 'lucide-react';
import {draft,schedule,writeTask} from './github.mjs';
import {TODAY,add,slot} from './model.mjs';
function taskColors(items){
 const byDay=new Map(),colors=new Map();
 for(const task of [...items].sort((a,b)=>a.id.localeCompare(b.id))){
  let hash=0;
  for(const char of task.id)hash=(Math.imul(31,hash)+char.charCodeAt(0))>>>0;
  let hue=hash*137.508%360;
  const previous=byDay.get(task.day);
  if(previous!==undefined&&Math.abs((hue-previous+540)%360-180)<55)hue=(hue+137.508)%360;
  byDay.set(task.day,hue);
  colors.set(task.id,{'--task-hue':Math.round(hue)});
 }
 return colors;
}
const weekdays=['一','二','三','四','五','六','日'];
const short=d=>Number(d.slice(5,7))+'月'+Number(d.slice(8))+'日';
const weekday=d=>'星期'+weekdays[(new Date(d+'T12:00Z').getUTCDay()+6)%7];
function Sculpture(){const ref=useRef(null);useEffect(()=>{const c=ref.current,ctx=c.getContext('2d');c.width=800;c.height=320;ctx.scale(2,2);ctx.translate(202,82);ctx.rotate(-.13);
const rings=[];for(let i=0;i<128;i++){const a=2*Math.PI*i/128;const ring=[];for(let j=0;j<=64;j++){const b=2*Math.PI*j/64;const r=87+26*Math.cos(b)+12*Math.sin(2*a+b);const x=r*Math.cos(a),y=r*Math.sin(a),z=23*Math.sin(b)+24*Math.sin(2*a+.5);ring.push([x*1.45, y*.45-z*.92])}rings.push({depth:Math.sin(a),ring})}rings.sort((a,b)=>a.depth-b.depth).forEach(({ring})=>{ctx.beginPath();ring.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle='#efefeb';ctx.fill();ctx.strokeStyle='#8c8d86';ctx.lineWidth=.72;ctx.stroke()})},[]);return <canvas ref={ref} className="sculpture" aria-hidden="true"/>}
function App(){const [items,setItems]=useState([]),[selected,select]=useState(TODAY),[month,setMonth]=useState(TODAY.slice(0,7)),[view,setView]=useState('calendar'),[role,setRole]=useState('需求方'),[menu,toggle]=useState(false),[form,edit]=useState(null),[deleting,del]=useState(null),[busy,lock]=useState(false),[message,msg]=useState(''),[search,query]=useState('');
const inputToken=useRef(null),token=useRef(''),original=useRef(null),version=useRef(0);
const [authorized,authorize]=useState(false),[error,setError]=useState('');
function credential(){return role==='设计师'&&!authorized&&<label>设计师授权令牌<input ref={inputToken} type="password" autoComplete="off" placeholder="粘贴完整的 github_pat_… 令牌" onChange={e=>{token.current=e.target.value.trim()}}/><small>请选择 design-scheduler 仓库，生成令牌后复制完整字符，粘贴到这里再点确认。 <a href="https://github.com/settings/personal-access-tokens/new?name=Forma-Schedule&target_name=1310663844-cell&contents=write" target="_blank" rel="noreferrer">创建令牌</a></small></label>}
const pending=useRef(false),lastRefresh=useRef(0),[syncWarning,setSyncWarning]=useState('');
async function refresh(){
 if(pending.current)return;
 const seq=++version.current;
 pending.current=true;lastRefresh.current=Date.now();
 let loaded=false;
 try{
  const data=await schedule(token.current,rows=>{
   loaded=true;if(seq===version.current)setItems(rows);
  });
  if(seq===version.current){setItems(data);setSyncWarning('')}
 }catch{
  if(seq===version.current)setSyncWarning(loaded?'排期已加载，GitHub 提交的需求可能尚未更新。':'排期未能更新，请检查网络后重试。');
 }finally{pending.current=false}
}
useEffect(()=>{
 refresh();
 const onFocus=()=>{if(Date.now()-lastRefresh.current>30000)refresh()};
 const t=setInterval(refresh,180000);
 window.addEventListener('focus',onFocus);
 return()=>{clearInterval(t);window.removeEventListener('focus',onFocus)};
},[]);
useEffect(()=>{if(!message)return;const t=setTimeout(()=>msg(''),3500);return()=>clearTimeout(t)},[message]);
useEffect(()=>{const f=e=>{if(e.key==='Escape'&&!busy){edit(null);del(null);toggle(false)}};window.addEventListener('keydown',f);return()=>window.removeEventListener('keydown',f)},[busy]);
function choose(d){select(d);setMonth(d.slice(0,7))}
function move(n){let d=new Date(month+'-01T12:00Z');d.setUTCMonth(d.getUTCMonth()+n);choose(d.toISOString().slice(0,10))}
const colors=React.useMemo(()=>taskColors(items),[items]);
const daily=items.filter(x=>x.day===selected),monthly=items.filter(x=>x.day.startsWith(month)),shifted=items.filter(x=>x.wanted!==x.day);
const start=month+'-01',offset=(new Date(start+'T12:00Z').getUTCDay()+6)%7,first=add(start,-offset),last=new Date(Number(month.slice(0,4)),Number(month.slice(5)),0).getDate(),cells=Array.from({length:7*Math.ceil((last+offset)/7)},(_,i)=>add(first,i));
const actual=form?.wanted?(form.id&&items.find(x=>x.id===form.id)?.wanted===form.wanted?items.find(x=>x.id===form.id).day:slot(items,form.wanted,form.id)):null;
function create(){original.current=null;setError('');edit({title:'',owner:'',wanted:role==='需求方'&&selected<TODAY?TODAY:selected,note:''})}
async function save(e){
 e.preventDefault();if(busy)return;
 if(role!=='设计师'){window.open(draft(form),'_blank','noopener,noreferrer');edit(null);msg('请在 GitHub 确认提交，返回后将同步排期');return}
 if(inputToken.current)token.current=inputToken.current.value.trim();
 if(!token.current){setError('请先填写设计师授权令牌');return}
 if(!/^(github_pat_|ghp_)[A-Za-z0-9_]+$/.test(token.current)){setError('请粘贴 GitHub 生成的完整令牌。Forma-Schedule 是名称；完整令牌以 github_pat_ 开头。');return}
 lock(true);setError('');
 try{
  const result=await writeTask({form,original:original.current,deleting:!!deleting,token:token.current});
  version.current++;if(result.removed){setItems(list=>list.filter(x=>x.id!==result.removed));refresh()}else setItems(result.items);authorize(true);
  const task=result.items?.find(x=>x.id===result.id);if(task)choose(task.day);
  edit(null);del(null);msg(deleting?'已删除需求':'已保存到公开排期');
 }catch(err){setError(err.message);authorize(false)}finally{lock(false)}
}
function manage(x,remove){original.current={...x};setError('');if(remove)del(x);else edit({...x})}
function actions(x){return role==='设计师'&&<span className="actions"><button title="编辑需求" onClick={()=>manage(x,false)}><Pencil size={14}/></button><button title="删除需求" onClick={()=>manage(x,true)}><Trash2 size={14}/></button></span>}
return <><header><div className="brand"><span className="brandmark"><i/><i/><i/></span>Forma Studio</div><span className="divider"/><span className="work">设计工作台</span><div className="rolebox"><button className="role" onClick={()=>toggle(!menu)}><span className="avatar"><UserRound size={14}/></span>{role}视图<ChevronDown size={13}/></button>{menu&&<div className="dropdown">{['设计师','需求方'].map(x=><button key={x} onClick={()=>{setRole(x);toggle(false);if(x!==role){token.current='';authorize(false)}}}>{x}视图 {role===x&&<Check size={14}/>}</button>)}</div>}</div></header>
<main><section className="hero"><div><div className="eyebrow"><b/> DESIGN SCHEDULE</div><h1>设计排期工作台</h1><p>查看设计排期、管理需求，让每一个项目有序进行。</p></div><Sculpture/></section>
<div className="toolbar"><div className="switch">{[['calendar',CalendarDays,'排期日历'],['list',List,'需求列表']].map(([k,I,t])=><button key={k} className={view===k?'active':''} onClick={()=>setView(k)}><I size={16}/>{t}</button>)}</div><button className="black" onClick={create}><Plus size={17}/>添加需求</button></div>
{syncWarning&&<div role="status" className="sync-warning">{syncWarning}<button onClick={refresh}>重试同步</button></div>}<div className="layout"><section className="panel calendar"><div className="calhead"><div className="month"><h2>{month.slice(0,4)}年{Number(month.slice(5))}月</h2><small>{new Date(start+'T12:00Z').toLocaleDateString('en-US',{month:'long'}).toUpperCase()}</small></div><div className="nav"><button aria-label="上个月" onClick={()=>move(-1)}><ChevronLeft size={16}/></button><button onClick={()=>choose(TODAY)}>今天</button><button aria-label="下个月" onClick={()=>move(1)}><ChevronRight size={16}/></button></div></div>
{view==='calendar'?<><div className="week">{weekdays.map(d=><span key={d}>周{d}</span>)}</div><div className="grid">{cells.map(d=>{const entries=items.filter(x=>x.day===d);return <button key={d} onClick={()=>choose(d)} className={'cell '+(d===selected?'selected ':'')+(d.slice(0,7)!==month?'muted ':'')+(d===TODAY?'today':'')}><div className="date"><b>{Number(d.slice(8))}</b>{d===TODAY&&<em>今天</em>}</div>{entries.map(x=><span className="chip" style={colors.get(x.id)} key={x.id}><i/>{x.title}</span>)}</button>})}</div></>:<div className="listview"><label className="search"><Search size={16}/><input placeholder="搜索本月需求或需求方" value={search} onChange={e=>query(e.target.value)}/></label>{monthly.filter(x=>(x.title+x.owner).includes(search)).sort((a,b)=>a.day.localeCompare(b.day)).map(x=><div className="listrow" style={colors.get(x.id)} key={x.id}><button onClick={()=>choose(x.day)}>{x.title}<small>{short(x.day)} · {x.owner}</small></button>{actions(x)}</div>)}{!monthly.some(x=>(x.title+x.owner).includes(search))&&<p>暂无匹配需求</p>}</div>}
<div className="calfoot"><span><i className="dot"/>已排期</span><span><i className="emptydot"/>空闲</span><span className="total">本月共 {monthly.length} 项需求</span></div></section>
<aside><section className="panel detail"><div className="sidehead"><CalendarDays size={17}/><strong>当日排期</strong><small>DAILY</small></div><div className="daytitle">{short(selected)}<span>{weekday(selected)}</span></div><div className="capacity"><span>席位占用</span><b>{daily.length} <em>/ 2</em></b></div><div className="bars">{[0,1].map(n=><i key={n} className={daily.length>n?'on':''}/>)}</div><div className="cards">{daily.map((x,i)=><article style={colors.get(x.id)} key={x.id}><div className="cardtop"><span>席位 0{i+1}</span>{actions(x)}</div><h3>{x.title}</h3><div className="owner"><UserRound size={12}/>{x.owner}</div>{x.note&&<p>{x.note}</p>}</article>)}{!daily.length&&<p className="empty">当日暂无需求，可预约 2 个席位。</p>}</div></section>
<section className="panel rule"><div className="sidehead"><Layers2 size={17}/><strong>排期规则</strong></div><p>每日开放 <b>2 个</b>设计席位。席位已满时，新增需求将按提交顺序顺延至下一个有空位的日期。</p></section></aside></div><footer>Forma Studio <span>/</span> 设计排期工作台</footer></main>
{(form||deleting)&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy){edit(null);del(null)}}}><section className="modal" role="dialog" aria-modal="true" aria-label={deleting?'删除需求':'需求表单'}><div className="modalhead"><h2>{deleting?'删除需求':form.id?'编辑需求':'添加需求'}</h2><button disabled={busy} aria-label="关闭" onClick={()=>{edit(null);del(null)}}><X size={19}/></button></div>{deleting?<><p>确定删除「{deleting.title}」吗？删除后将释放该席位。</p>{credential()}{error&&<p role="alert">{error}</p>}<div className="modalfoot"><button disabled={busy} onClick={()=>del(null)}>取消</button><button className="black" disabled={busy} onClick={save}>{busy?'正在删除…':'确认删除'}</button></div></>:<form onSubmit={save}>{[['title','需求名称','例如：官网首页视觉设计'],['owner','需求方','填写姓名或团队']].map(([k,l,p])=><label key={k}>{l}<input autoFocus={k==='title'} required maxLength={80} placeholder={p} value={form[k]} onChange={e=>edit({...form,[k]:e.target.value})}/></label>)}<label>期望日期<input type="date" required min={role==='设计师'?undefined:TODAY} value={form.wanted} onChange={e=>edit({...form,wanted:e.target.value})}/></label>{role==='需求方'&&<p>需求将公开显示。下一步在 GitHub 登录并确认提交。</p>}<label>需求说明（选填）<textarea value={form.note} maxLength={1500} onChange={e=>edit({...form,note:e.target.value})}/></label>{credential()}{error&&<p role="alert">{error}</p>}{actual&&<div className="notice"><Clock3 size={16}/>{actual===form.wanted?'预计排期：':'所选日期已满，顺延至 '}{short(actual)}</div>}<div className="modalfoot"><button type="button" disabled={busy} onClick={()=>edit(null)}>取消</button><button className="black" disabled={busy}>{busy?'保存中…':role==='设计师'?'保存需求':'前往 GitHub 提交'}</button></div></form>}</section></div>}{message&&<div className="toast" role="status">{message}</div>}</>}
createRoot(document.getElementById('root')).render(<App/>);
