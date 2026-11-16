// Adapt the existing, parameterized schedule queries to PostgreSQL.
// Query text is authored in worker/api.js; no user input becomes SQL text.
export function adapter(pool) {
 return {prepare(sql) {
  let args=[];
  let query=sql.replace("datetime('now','-1 hour')", "to_char((CURRENT_TIMESTAMP AT TIME ZONE 'UTC') - INTERVAL '1 hour','YYYY-MM-DD HH24:MI:SS')");
  let index=0; query=query.replace(/\?/g,()=>'$'+(++index));
  async function run(){try{return await pool.query(query,args);}catch(e){if(e.code==='23505'){const conflict=new Error('UNIQUE constraint failed');conflict.cause=e;throw conflict;}throw e;}}
  return {bind(...v){args=v;return this;},async first(){return (await run()).rows[0]||null;},async all(){return {results:(await run()).rows};},run};
 }};
}
