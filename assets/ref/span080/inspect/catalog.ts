/** 以實際繪製項目核對每景。保留前一版的圖冊和六份離線表，避免套到新版道路。 */
import { strict as assert } from 'node:assert';
import { readFileSync,writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { bridges,roads,forks,stations } from '../plan082.ts';
import { reaches } from '../../../map/span080/sheet.ts';
import { forks080 } from '../../../map/span080/forks/sheet.ts';
import { keysFor } from '../../../map/crossings070/works.ts';
import { forkKeys080 } from '../../../map/span080/forks/sheet.ts';
const [, ,dir,out]=process.argv;
assert(dir&&out,'請傳入實景資料夾和圖冊輸出位置');
const items=[...reaches,...forks080];
const data: {id:string;keys:string[];packs:string[]}[]=JSON.parse(readFileSync(dir+'/result.json','utf8'));
assert.deepEqual(data.map(s=>s.id),items.map(s=>s.id));
assert.equal(new Set(data.map(s=>s.id)).size,data.length);
const rows=['代號,種類,道路,地點,座標X,座標Y,圖鍵,區域額外預載,實景 SHA256,淨景 SHA256'];
const group={span:'橋梁',ford:'踏石',broken:'斷橋',ferry:'渡口',culvert:'涵洞',slab:'路肩石板'};
const shots=items.map((s,i)=>{
  const rec=data[i]!,id=s.id,art='key' in s;
  const type=art?s.mouth?'路口':'小站':group[s.build];
  const keys=art?forkKeys080(s.id):keysFor(s);
  assert.deepEqual(rec.keys,keys);
  for(const k of keys)assert(rec.packs.includes(k),id+' 未預載 '+k);
  const road=roads.find(r=>r.id===s.road)!;
  const label=bridges.find(t=>t.id===id)?.name??forks.find(t=>t.id===id)?.title??
    stations.find(t=>t.id===id)?.name??'C'+id.slice(-2)+'・'+road.name;
  const image=(prefix='')=>{
    const buf=readFileSync(dir+'/'+prefix+id+'.jpg');
    assert(buf[0]===255&&buf[1]===216&&buf.at(-1)===217);
    return {sha:createHash('sha256').update(buf).digest('hex'),src:buf.toString('base64')};
  };
  const frame=image(),clear=id.startsWith('drain-')?image('empty-'):undefined;
  const figs=art?[s.key,...keys]:keys;
  rows.push([id,type,s.road,label,...s.at,figs.join(' '),rec.packs.length,frame.sha,clear?.sha].join(','));
  return {id,type,label,way:road.from+' → '+road.to+' · '+s.road,at:s.at.join('，'),src:frame.src,bare:clear?.src};
});
const file=import.meta.dir+'/../scenes082.csv',text='\uFEFF'+rows.join('\n')+'\n';
if(process.argv.includes('--write'))writeFileSync(file,text);
else assert(text===readFileSync(file,'utf8'),'截圖或圖鍵有變，請逐點覆核');
const html=readFileSync(import.meta.dir+'/catalog.html','utf8');
const csv=(name:string)=>readFileSync(import.meta.dir+'/'+name+'.csv','utf8').trim().split('\n').slice(1).map(r=>r.split(','));
const routes=csv('interval'),points=csv('proposed');
for(const p of points)assert(p.length===16&&p.slice(7).every(z=>Number.isFinite(+z)));
for(const r of routes)assert.equal(points.filter(p=>p[0]===r[0]).length,Number(r[9]));
const app=html.replace('/*CANDIDATES*/',()=>JSON.stringify({routes,points}).replaceAll('<','\\u003c'));
writeFileSync(out,app.replace('/*DATA*/',()=>JSON.stringify(shots).replaceAll('<','\\u003c')));
console.log('場景',shots.length,'淨景',shots.filter(s=>s.bare).length,'本景另載的圖最多',Math.max(...data.map(s=>s.packs.length)));
