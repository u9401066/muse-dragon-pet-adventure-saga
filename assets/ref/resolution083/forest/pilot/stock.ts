import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {layers,parts,type Recipe} from './tree.ts';

const sheet=readFileSync(import.meta.dir+'/stock.tsv','utf8');
const hash=createHash('sha256').update(sheet).update(JSON.stringify(parts));
for(const {file} of parts)hash.update(readFileSync(import.meta.dir+'/art/'+file));
export const version=hash.digest('hex');
export const nearest:[number,number][]=[];
export const stock=sheet.trim().split('\n').slice(1).map((line,index):Recipe=>{
  const fields=line.split('\t').map(Number);
  if(fields.length!==8||fields[0]!==index+1||fields.some(v=>!Number.isFinite(v)))throw Error('配方編號錯誤 '+line);
  const [,s,t,l,r,a,close,iou]=fields;
  const recipe:Recipe=[s!,t!,l!,r!,a!];
  if(l===r||layers(recipe).some(([p])=>!p))throw Error('缺件或兩側枝相同 '+line);
  nearest.push([close!-1,iou!]);
  return recipe;
});
if(nearest.some(([id,iou],i)=>!stock[id]||id===i||iou<0||iou>1))throw Error('近似樹形資料錯誤');
