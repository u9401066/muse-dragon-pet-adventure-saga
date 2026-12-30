// 用已複算的地圖與原始畫單產生正式版圖冊，不帶入試走頁和開發資料。
import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {parts,shape} from './tree.ts';
import {stock,version} from './stock.ts';

const dir=process.argv[2];
if(!dir)throw Error('請指定 survey.ts 的輸出目錄');
const routes=JSON.parse(readFileSync(resolve(dir,'routes.json'),'utf8')) as {
  version:string; assignment:[number,number][]; rows:{selected:number[]}[];
};
if(routes.version!==version)throw Error('請先重跑 survey.ts');
const assigned=new Map(routes.assignment);
if(!assigned.size || assigned.size!==routes.assignment.length || stock.length!==1000 ||
   routes.assignment.some(([id,index])=>!Number.isSafeInteger(id)||!stock[index]))throw Error('樹位或配方不完整');
for(const {selected} of routes.rows) {
  if(new Set(selected.map(i=>shape(stock[i]!))).size!==selected.length)throw Error('沿路榕樹冠枝重複');
}
const folder=resolve(import.meta.dir,'../../../../maps/banyan');
const world=resolve(import.meta.dir,'../../../../../src/ui/world');
const note='// 由 assets/ref/resolution083/forest/pilot/publish.ts 產生，請從分件表及勘地資料重建。\n';
mkdirSync(folder,{recursive:true});
for(const p of parts)copyFileSync(import.meta.dir+'/art/'+p.file,folder+'/'+p.file);
const urls=parts.map((p,i)=>"import piece"+i+" from './"+p.file+"';").join('\n');
const keys=parts.map((p,i)=>"  '"+p.file+"':piece"+i+",").join('\n');
writeFileSync(folder+'/sheet.ts',note+urls+'\nexport const urls:Readonly<Record<string,string>>={\n'+keys+'\n};\n'+readFileSync(import.meta.dir+'/parts.ts','utf8'));
function table(rows:readonly unknown[]){
  const lines=[];
  for(let i=0;i<rows.length;i+=8)lines.push('  '+JSON.stringify(rows.slice(i,i+8)).slice(1,-1)+',');
  return lines.join('\n');
}
writeFileSync(world+'/banyan-stock.ts',note+
  'export type BanyanRecipe=readonly [stem:number,top:number,left:number,right:number,front:number];\n'+
  'export const stock:readonly BanyanRecipe[]=[\n'+table(stock)+'\n];\n'+
  'export const positions:ReadonlyMap<number,number>=new Map([\n'+table([...assigned].sort(([a],[b])=>a-b))+'\n]);\n');
console.log('已匯出榕樹',stock.length,'株配方，',assigned.size,'個樹位，',parts.length,'件原畫');
