import {getDatabase} from '@netlify/database';
import {getUser} from '@netlify/identity';
import {api} from '../../worker/api.js';
import {adapter} from '../../worker/postgres.js';
import {isScheduleOwner} from '../../worker/auth.js';
export default async function handler(request) {
 try {
  const user=await getUser();
  const db=getDatabase();
  return await api(request,{DB:adapter(db.pool),IS_OWNER:isScheduleOwner(user)});
 } catch(e) {
  console.error('Schedule request failed',e.name);
  return Response.json({error:'暂时无法连接排期服务，请稍后重试。'},{status:503,headers:{'Cache-Control':'no-store'}});
 }
}
export const config={path:'/api/*'};
