/** 讀四季場景實際配置，產出分件製作建議。可另匯出第一批候選，不將未審的圖寫入主冊。 */
import { readFileSync,writeFileSync } from 'node:fs';
import { seasons } from '../../../map/daylight/calendar.ts';
import { kit,partsOf,proposals,shortlist,signature,type Key } from './recipes.ts';

const path=import.meta.dir+'/';
const rows=(file:string)=>readFileSync(path+file+'.tsv','utf8').trimEnd().split('\n').slice(1).map(line=>line.split('\t'));
const lines=(table:unknown[][])=>table.map(row=>row.join('\t')).join('\n')+'\n';
const seasonsUsed=Object.keys(seasons).map(term=>rows('usage-'+term));
const production:unknown[][]=[['樹種','樹鍵','目前完整樹形','單季最多陸路視窗','單季最多補樣視窗','同框九成值','同框最高','先做幾種主輪廓','尚缺主輪廓','四季同種近鄰','其中同形','規則通過候選','千株計畫已驗收','現用整樹組合']];
const draft:unknown[][]=[['樹種','配方代碼',...kit,'狀態']];
for(const [name,id,combinations,,,,,art] of rows('trees')){
  const key=id as Key;
  const samples=seasonsUsed.map(t=>t.find(r=>r[1]===id)!);
  if(samples.some(r=>!r))throw Error('缺少樹種取樣 '+name);
  const peak=(col:number)=>Math.max(...samples.map(s=>Number(s[col])));
  const total=(col:number)=>samples.reduce((sum,s)=>sum+Number(s[col]),0);
  const rate=Math.max(...samples.map(s=>Number(s[2])/Number(s[11])));
  // 有該樹種的視窗中，取各季九成分位數的最大值。常見物種再預留一到兩個可輪換的主輪廓。
  const target=Math.min(6,Math.max(2,peak(4)+(rate>=.20?2:rate>=.05?1:0)));
  const pool=proposals(key);
  if(pool.length!==new Set(pool.map(signature)).size)throw Error('重複配方 '+name);
  production.push([name,id,art,peak(2),peak(3),peak(4),peak(5),target,Math.max(0,target-Number(art)),total(6),total(7),pool.length,0,combinations]);
  for(const r of shortlist(key)){
    const parts=partsOf(r);
    draft.push([name,key+'-'+parts.join('-'),...parts,'待分件與實景驗收']);
  }
}
writeFileSync(path+'plan.tsv',lines(production));
if(process.argv[2])writeFileSync(process.argv[2],lines(draft));
console.log('清冊樹種',production.length-1,'首批候選',draft.length-1,'未作成品驗收');
