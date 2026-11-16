import {build} from 'esbuild';
import {mkdir,writeFile,readFile,cp} from 'node:fs/promises';
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
const b=await build({entryPoints:['src/App.jsx'],bundle:true,minify:true,write:false,outdir:'build',define:{'process.env.NODE_ENV':'"production"'}});
const js=b.outputFiles.find(f=>f.path.endsWith('.js')).text,css=b.outputFiles.find(f=>f.path.endsWith('.css')).text;
const html='<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="theme-color" content="#7760df"/><meta name="description" content="公开设计排期，预约工作日空位。每天两个需求，让协作更从容。"/><title>设计日程 · 每天两件事</title><style>'+css+'</style></head><body><div id="root"></div><script>'+js.replaceAll('</script','<\\/script')+'</script></body></html>';
await writeFile('dist/index.html',html);
await build({stdin:{contents:'import {api} from "./worker/api.js";const html='+JSON.stringify(html)+';export default {async fetch(request,env){try{if(new URL(request.url).pathname.startsWith("/api/"))return await api(request,env);return new Response(html,{headers:{"Content-Type":"text/html;charset=utf-8","Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"}});}catch(e){console.error(e);return Response.json({error:"服务暂时不可用，请稍后重试。"},{status:500});}}};',resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',outfile:'dist/server/index.js',minify:true});
await cp('.openai/hosting.json','dist/.openai/hosting.json');console.log('React + API build complete');
