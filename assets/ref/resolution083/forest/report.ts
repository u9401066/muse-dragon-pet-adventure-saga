/** 用最新的四季清冊產一份能離線查閱的網頁。原圖只嵌進開發報表，不隨遊戲下載。 */
import { readFileSync, writeFileSync } from 'node:fs';
import { roadFile } from '../../../../src/ui/road/art.ts';
import { seasons } from '../../../map/daylight/calendar.ts';
import {partsOf,shortlist,type Key} from './recipes.ts';
import { shapes } from '../../../maps/grounding/variants.ts';
import { forms } from '../../../maps/grounding/community.ts';

const out=process.argv[2];
if(!out)throw Error('請給輸出檔名，例如 /tmp/ecology.html');
const read=(file:string)=>readFileSync(import.meta.dir+'/'+file,'utf8');
const rows=(name:string)=>read(name+'.tsv').trimEnd().split('\n').slice(1).map(line=>line.split('\t'));
const trees=rows('trees'),habitats=rows('habitats');
const samples=Object.entries(seasons).map(([term,{name}])=>({
  name,road:rows('views-'+term),wild:rows('biomes-'+term),
}));
const keys=[...trees.flatMap(t=>[t[1]!,t[4]!].filter(a=>a!=='—')),...forms,'ground-litter'];
const pictures=Object.fromEntries(keys.map(k=>[k,'data:image/webp;base64,'+readFileSync(roadFile(k)).toString('base64')]));
// 原畫規格與清冊共用一份姿態表。欄數、禁配或名稱缺漏時，拒絕匯出錯誤的繪製指示。
const anatomy=read('anatomy.md').split(/^### /m);
const guides=Object.fromEntries(trees.map(([name,key])=>{
  const section=anatomy.find(s=>s.split('\n')[0]!.trim()===name+' '+key);
  if(!section)throw Error('找不到原畫規格 '+key);
  const note=section.match(/^禁配.+$/m)?.[0];
  const part=(label:string,count:number)=>{
    const line=section.split('\n').find(s=>s.startsWith('| '+label+' |'));
    const names=line?.split('|')[2]?.trim().split('、');
    if(!names||names.length!==count||names.some(n=>!n.trim()))throw Error(name+'的'+label+'需有 '+count+' 件');
    return names;
  };
  if(!note)throw Error(name+'缺禁配條件');
  return [key,{note,stem:part('幹根',6),top:part('頂冠',5),side:part('左／右側枝',5),front:part('前景枝層',6)}];
}));
const plan=rows('plan');
const drafts=Object.fromEntries(plan.map(([,id])=>[id,shortlist(id as Key).map(r=>partsOf(r).join(''))]));
const proof='data:image/webp;base64,'+readFileSync(import.meta.dir+'/../../../../docs/images/woodland.webp').toString('base64');
const data=JSON.stringify({trees,habitats,samples,pictures,proof,plan,drafts,guides,shapes}).replaceAll('<','\\u003c');
writeFileSync(out,read('report.html').replace('<!-- 清冊資料 -->',()=>data));
console.log('已匯出',out,trees.length,'種樹',habitats.length,'種棲地',samples.reduce((n,s)=>n+s.road.length+s.wild.length,0),'個取樣');
