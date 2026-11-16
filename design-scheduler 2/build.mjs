import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
const b=await build({entryPoints:['src/App.jsx'],bundle:true,minify:true,write:false,outdir:'build',define:{'process.env.NODE_ENV':'"production"'}});
const js=b.outputFiles.find(f=>f.path.endsWith('.js')).text,css=b.outputFiles.find(f=>f.path.endsWith('.css')).text;
const html='<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="theme-color" content="#2b2c34"/><meta name="description" content="查看设计排期，预约工作日空位。每天两个需求，让协作更从容。"/><title>设计日程 · 每天两件事</title><style>'+css+'</style></head><body><div id="root"></div><script>'+js.replaceAll('</script','<\\/script')+'</script></body></html>';
await writeFile('dist/index.html',html);console.log('React build complete');
