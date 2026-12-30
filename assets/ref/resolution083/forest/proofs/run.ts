/** 開發用。從專案根目錄執行，第一個參數指向普查檔所在的目錄。 */
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {roadFile} from '../../../../../src/ui/road/art.ts';
import {landmarkSeed} from '../../../../maps/grounding/nursery.ts';
import {crowns,formRoot,species} from '../../../../maps/grounding/community.ts';
import {giants} from '../../../../../src/ui/world/exploration.ts';
import {SCALE} from '../../../../../src/engine/realm.ts';
import {inspect} from '../../wild/survey.ts';
import {stock} from '../pilot/stock.ts';
import {parts} from '../pilot/tree.ts';
const dir=process.argv[2];
if(!dir)throw Error('請指定普查檔所在的目錄');
const read=(name:string)=>JSON.parse(readFileSync(resolve(dir,name+'.json'),'utf8'));
const wild=read('census-art') as [number,string,string|number][];
const town=read('town-art') as [number,string,string,number,number][];
if(!wild.length||!town.length)throw Error('需同時提供野外和城鎮清單');
// 清單漏列時，即使剩餘圖片都不重複也不能通過。
const rows=(name:string)=>readFileSync(import.meta.dir+'/../'+name+'.tsv','utf8')
  .trim().split('\n').slice(1).map(line=>line.split('\t'));
const expected=rows('census');
for(const [name,key,,,,,count] of expected)
  if(wild.filter(t=>t[1]===key).length!==Number(count))throw Error('野外樹位數量不符 '+name);
if(wild.length!==expected.reduce((n,r)=>n+Number(r[6]),0))throw Error('野外樹位總數不符');
if(town.length!==rows('towns').filter(r=>r[0]===(process.argv.includes('--snow')?'全雪':'無雪')).reduce((n,r)=>n+Number(r.at(-1)),0))
  throw Error('城鎮樹位總數不符');
const src:Record<string,string>={};
const image=(file:string)=>'data:image/webp;base64,'+readFileSync(file).toString('base64');
for(const [,kind,key] of wild){
  if(typeof key==='string')src[key]??=image(roadFile(key));
  else if(kind!=='banyan'||!stock[key])throw Error('找不到榕樹配方 '+key);
}
for(const [,,file] of town){
  if(!/^assets\/[\w/-]+\.webp$/.test(file))throw Error('樹圖應在 assets 目錄內 '+file);
  src[file]??=image(file);
}
for(const part of parts)src[part.file]=image(resolve(import.meta.dir,'../pilot/art',part.file));
// 城鎮內外有獨立的樹位，王國野外另有固定地標。
const {fixtures}=inspect();
const landmarks=fixtures.filter(f=>crowns[species(f.key)]).map(f=>{
  const {x,y,key}=f;
  src[key]??=image(roadFile(key));
  return [landmarkSeed(x,y),species(key),key,formRoot(key)?.[1]??.5,f.way?.foot??.97] as const;
});
for(const {key,root:[x,y]} of giants){
  if(!landmarks.some(t=>t[0]===landmarkSeed(x*SCALE,y*SCALE)&&t[1]===key))throw Error('固定巨木未列入 '+key);
}
console.log('固定樹位',landmarks);
const bundle=await Bun.build({entrypoints:[import.meta.dir+'/pixel.ts'],target:'browser'});
if(!bundle.success)throw Error(bundle.logs.join('\n'));
const script=await bundle.outputs[0]!.text();
const report=resolve(dir,'tree-pixels.json');
const job=spawnSync('node',[import.meta.dir+'/browser.cjs',report],{
  input:JSON.stringify({script,images:{wild,town,landmarks,src,recipes:stock}}),
  stdio:['pipe','inherit','inherit'],
});
if(job.error)throw job.error;
if(job.status!==0)throw Error('像素複驗未通過 '+report);
