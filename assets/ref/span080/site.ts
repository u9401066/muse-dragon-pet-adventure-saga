// 開發預覽只開放本機和遊戲的圖檔。
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dir,'..','..');
const inspect=process.env.ROAD_INSPECT==="1";
const pack=await Bun.build({entrypoints:[import.meta.dir+(inspect?"/inspect/scan.ts":process.env.ROAD_WALK==="1"?"/inspect/ride.ts":"/probe.ts")],target:'browser',define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'art',setup(b){
 if(inspect)b.onLoad({filter:/src\/ui\/world\/land\.ts$/},async ({path})=>{
   const source=await Bun.file(path).text(),mark="for (const [p, w] of lanes) line(p, soil, w);";
   if(!source.includes(mark))throw Error("地磚繪法已變，請同步更新取樣位置");
   return {loader:"ts",contents:source.replace(mark,mark+"window.readRoad(g,lanes,path);")};
 });
 if(inspect)b.onLoad({filter:/banks054\/banks\.ts$/},async ({path})=>{
   const source=await Bun.file(path).text(),mark="g.fill(bed);";
   if(source.split(mark).length!==2)throw Error("故事路床繪法已變，請同步更新填色取樣位置");
   return {loader:"ts",contents:source.replace(mark,"window.readBed(g,id,path,bed,()=>g.fill(bed));")};
 });
 b.onLoad({filter:/\.(webp|mp3|png|svg|jpg|woff2|ttf|css)$/},({path})=>({loader:'js',contents:'export default '+JSON.stringify('/'+relative(root,path))}))
}}]});
if(!pack.success)throw new AggregateError(pack.logs);
const js=await pack.outputs[0]!.text();
Bun.serve({hostname:'127.0.0.1',port:Number(process.env.PORT||5086),fetch(request){
  const url=decodeURIComponent(new URL(request.url).pathname);
  if(url==='/')return new Response('<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><title>王國地磚巡檢</title><body style="margin:0"><script src="/game.js"></script>',{headers:{'Content-Type':'text/html'}});
  if(url==='/game.js')return new Response(js,{headers:{'Content-Type':'text/javascript'}});
  const p=resolve(root,'.'+url);
  if(!p.startsWith(root+'/')||!p.endsWith('.webp'))return new Response(null,{status:404});
  return new Response(Bun.file(p));
}});
