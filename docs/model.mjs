export const TODAY=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());
export const add=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
export function slot(items,start,id){let day=start;while(items.filter(x=>x.id!==id&&x.day===day).length>=2)day=add(day,1);return day}
const sample=[[1,'品牌视觉规范','品牌组'],[2,'官网首页改版','产品组'],[3,'社媒内容模板','运营组'],[4,'活动主视觉','市场组'],[7,'冬季上新海报','市场组'],[7,'产品详情页','电商组'],[8,'品牌手册排版','品牌组'],[9,'会员中心界面','产品组'],[10,'官网视觉升级','产品组'],[10,'冬季活动主视觉','市场组'],[11,'社交媒体封面','运营组'],[14,'品牌图标设计','品牌组'],[15,'新品发布海报','市场组'],[17,'移动端界面优化','产品组'],[21,'年终总结长图','运营组'],[24,'节日主题插画','品牌组']];
export const seed=sample.map(([d,title,owner],i)=>({id:String(i+1),title,owner,day:'2026-12-'+String(d).padStart(2,'0'),wanted:'2026-12-'+String(d).padStart(2,'0'),note:''}));
