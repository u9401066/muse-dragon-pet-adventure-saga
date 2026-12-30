/** 合併三方巡檢。只讀過檔頭的圖必須和實際排版量過的分開。 */
import {readFileSync,writeFileSync} from 'node:fs';
import {relative} from 'node:path';
import {artPacks} from '../../../scripts/art-packs.ts';
import {dimensions} from '../../../scripts/webp.ts';
const root=import.meta.dir;
type Item={ visits:number; modes:Set<string>; peak:number};
const sources=new Map<string,Item>();
function entry(file:string){
  let it=sources.get(file);
  if(!it)sources.set(file,it={visits:0,modes:new Set(),peak:0});
  return it;
}
const packs=new Map<string,string[]>();
for(const [name,files] of Object.entries(artPacks()))for(const p of files){
  const file=relative('assets',p);
  if(!file.endsWith('.webp'))continue;
  if(!packs.has(file))packs.set(file,[]);
  packs.get(file)!.push(name);
  if(/^(maps?|ref\/expedition)\//.test(file))entry(file);
}
function join(name:string,kind:string,column:number,...ratios:number[]){
  const rows=readFileSync(root+'/'+name+'.tsv','utf8').trimEnd().split('\n').slice(1);
  for(const line of rows){
    const row=line.split('\t'),file=row[column]!.replace(/^assets\//,'');
    if(!file.endsWith('.webp'))continue;
    const item=entry(file);
    item.modes.add(kind);item.visits++;
    for(const col of ratios){
      const ratio=Number(row[col]);
      if(Number.isFinite(ratio))item.peak=Math.max(item.peak,ratio);
    }
  }
}
join('actors/actors','角色',2,7);
join('town/town','城鎮',1,5);
join('town/layout','底層',3,6);
join('wild/wild','野外',2,9,12);
const rows=[['檔案','寬','高','位元組','用途','巡檢列數','最高需求比','分包']];
let used=0,excess=0;
for(const file of [...sources.keys()].sort()){
  const {modes,visits,peak}=sources.get(file)!;
  const data=readFileSync('assets/'+file),size=dimensions(data);
  if(!size)throw Error(file+' 圖檔無法辨識');
  if(visits)used++;
  if(peak>1)excess++;
  rows.push([file,...size.map(String),String(data.length),[...modes].join('、')||'只核檔頭',String(visits),
    peak?peak.toFixed(4):'—',[...new Set(packs.get(file))].sort().join('、')||'另行載入']);
}
const body=rows.map(r=>r.join('\t')).join('\n')+'\n';
const out=root+'/sources.tsv';
if(process.argv.includes('--check')){
  if(readFileSync(out,'utf8')!==body)throw Error('來源清冊需更新');
}else writeFileSync(out,body);
console.log('來源',sources.size,'量過用法',used,'只核檔頭',sources.size-used,'需求比超過一',excess);
