// 用 Bun 打包獨立讀圖檔。資料與圖稿不匯入遊戲，手機開場不會載入。
import { heights,contours } from '../../../../src/engine/landform/index.ts';
import { courses,surveyStreams } from '../../../../src/engine/landform/hydrograph.ts';
import { brooks } from '../../../../src/engine/landform/brooks.ts';
import { inferredStreams } from '../../../../src/engine/landform/network.ts';
import { realm } from '../../../../src/ui/realm.ts';
import { toCoast } from '../runoff.ts';
import { survey } from './survey.ts';
import { plates } from './plates.ts';

const dir=process.argv[2]!,r=realm(),t=heights();
const terrain=plates.map(({view,interval})=>{
  if(!interval)return [];
  const [a,b,w]=view,scale=w/1200;
  const field={...t,elevation:(x:number,y:number)=>t.elevation(a+x*scale,b+y*scale)};
  const levels=w===1200?[100,250,500,750,1000,1250,1500,1750,2000,2250,2500,2750,3000,3500,4000,4500,5000,5500,6000]:
    Array.from({length:Math.floor(6200/interval)},(_,i)=>(i+1)*interval).filter(z=>w>=200 || (z>=400&&z<=2200));
  return contours(field,1200,1680,w===1200?2:4,levels).filter(l=>l.path);
});
const data={...survey,terrain,coast:r.coast.lines,roads:r.roads.lines,
  rivers:courses(r).map((p,i)=>i<4?toCoast(p):p),
  minor:brooks.map(b=>b.path),study:surveyStreams.map(s=>s.path),inferred:inferredStreams().map(s=>s.path)};
const bytes:Record<string,string>={};
for(const key of ['z','basin','cover','weather']){
  const f=Bun.file(dir+'/'+key);
  if(f.size!==({z:4032000,basin:2016000,cover:2016000,weather:1764000} as Record<string,number>)[key])throw Error(key);
  bytes[key]=Buffer.from(await f.arrayBuffer()).toString('base64');
}
const app=await Bun.build({entrypoints:[import.meta.dir+'/reader.ts'],target:'browser',minify:true});
if(!app.success)throw new Error(String(app.logs));
const html=await Bun.file(import.meta.dir+'/reader.htm').text();
await Bun.write(dir+'/atlas.html',html.replace('<!--資料-->',()=>'<script>const atlas='+JSON.stringify({...data,bytes})+'</script>')+
  '<script>'+await app.outputs[0]!.text()+'</script></body></html>');
export type Data=typeof data&{bytes:Record<string,string>};
