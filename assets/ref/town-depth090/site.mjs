import {join} from 'node:path';
const root=process.cwd();
const built=await Bun.build({entrypoints:[join(root,'assets/ref/town-depth090/probe.js')],target:'browser',define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'assets',setup(b){
 b.onLoad({filter:/world\/index\.ts$/},async({path})=>({loader:"ts",contents:(await Bun.file(path).text()).replace("type: Phaser.AUTO","type: Phaser.CANVAS")}));
 b.onLoad({filter:/\.(webp|mp3|png|svg|jpg)$/},({path})=>({loader:'js',contents:'export default '+JSON.stringify('/'+path.slice(root.length+1))}))
}}]})
if(!built.success){console.error(built.logs);process.exit(1)}
const js=await built.outputs[0].text();
const server=Bun.serve({hostname:'127.0.0.1',port:4976,fetch(r){
let url=new URL(r.url).pathname
if(url==='/favicon.ico')return new Response(null,{status:204});if(url==='/')return new Response('<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/ui/game.css"><link rel="stylesheet" href="/src/ui/pack.css"><link rel="stylesheet" href="/src/ui/battle.css"><link rel="stylesheet" href="/assets/ui/kit.css"><body><main class="phone"><div class="stage"></div><section style="display:contents"></section></main><script type="module" src="/test.js"></script>',{headers:{'Content-Type':'text/html'}})
if(url==='/test.js')return new Response(js,{headers:{'Content-Type':'text/javascript'}})
if(url.startsWith('/assets/')||url.startsWith('/src/ui/'))return new Response(Bun.file(join(root,url)))
return new Response('',{status:404})}})
console.log('ready')
