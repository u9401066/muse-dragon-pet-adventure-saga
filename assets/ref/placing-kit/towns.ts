/** 取既有的場景清冊逐處走，簽章不同時拒絕沿用舊位置。只列疑點，不能替人簽實景通過。 */
import {strict as assert} from 'node:assert';
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {files} from '../../../src/content/maps/index.ts';
import {zoneSchema} from '../../../src/content/schema.ts';
import {TILE,present,roomZone,standTiles,reachable,gatesOf,nearest,approach} from '../../../src/engine/map.ts';
import {dimensions} from '../../../scripts/webp.ts';
import {digest,inspect,ruler,texture,engineSignature} from '../scene-check071/contract.ts';
import type {XY} from './rules.ts';

type Scene=ReturnType<typeof inspect>&{id:string};
type Prop=Scene['places'][number];
const dir=process.argv[2];
if(!dir)throw Error('請指定 scene-check071 掃描結果的目錄');
const data=JSON.parse(readFileSync(join(dir,'scenes.json'),'utf8')) as {cases:Scene[];ruler:typeof ruler};
assert.deepEqual(data.ruler,ruler);
const maps=files.map(f=>zoneSchema.parse(f));
const index=new Map(maps.map(z=>[z.id,z]));
const pending=new Set(maps.flatMap(z=>['@',...z.rooms?.map(r=>r.id)??[]].flatMap(r=>['before','after'].map(t=>[z.id,r,t].join('/')))));
const engine=engineSignature();
const art=new Map<string,{sha:string,dim?:number[]}>();
const masks=new Map<string,Buffer>();
// 依地面錨點和實際縮放計算。透明邊、窗洞和拱門不能當成實牆。
function opacity(p:Prop,x:number,y:number){
  const b=p.rect;
  if(!b||!p.file||!p.sha)return 0;
  const w=Math.round(b.width),h=Math.round(b.height),col=Math.floor(x-b.left),row=Math.floor(y-b.top);
  if(col<0||row<0||col>=w||row>=h)return 0;
  const key=[p.sha,w,h].join('/');
  let mask=masks.get(key);
  if(!mask){
    mask=execFileSync('magick',[p.file,'-resize',w+'x'+h+'!','-alpha','extract','-depth','8','GRAY:-']);
    assert.equal(mask.length,w*h);
    masks.set(key,mask);
  }
  return mask[row*w+col]!/255;
}
function obscured(props:Prop[],[x,y]:XY){
  let total=0,n=0;
  const layers=props.filter(p=>p.rect&&p.depth!==null&&p.depth>y&&p.rect.top<y&&p.rect.top+p.rect.height>y-52&&
    p.rect.left<x+10&&p.rect.left+p.rect.width>x-10);
  if(!layers.length)return 0;
  // 小隊腳下至頭頂。先篩出靜態原圖的遮擋，遊戲內的淡出與分層留給實景核對。
  for(let j=3;j<ruler.adult*ruler.metre;j+=4)for(let i=-8;i<=8;i+=4){
    let clear=1;
    for(const p of layers)clear*=1-opacity(p,x+i,y-j);
    total+=1-clear;n++;
  }
  return Math.round(100*total/n);
}
const report=[['場景與狀態','場景名','類別','物件','名稱','建議站位像素','可達格','任務可選格','一般可選格','原站位遮蔽百分比','最佳遮蔽百分比','待查','場景版本']];
let doors=0,objects=0,blocked=0,hard=0,hidden=0,choices=0;
for(const s of data.cases){
  assert(pending.delete(s.id),s.id);
  const [zone,key,phase]=s.id.split('/'),z=present(index.get(zone!)!,phase==='after');
  const room=key==='@'?null:key!,map=room?roomZone(z,room):z,access=reachable(map),gates=gatesOf(z,room);
  for(const obj of map.objects){
    const {file}=texture(obj,z.id,!room);
    if(!file||art.has(file))continue;
    const bytes=readFileSync(file),dim=dimensions(bytes);
    art.set(file,{sha:digest(bytes),...(dim?{dim}:{})});
  }
  const now=inspect(z,room,art);
  assert.equal(digest(engine+s.id+now.signature),s.signature,'請重新掃描 '+s.id);
  assert.equal(JSON.stringify(now.places),JSON.stringify(s.places),'清冊內容與實際配置不同 '+s.id);
  assert.equal(map.objects.length,s.places.length,s.id);
  assert.equal(gates.length,s.gates.length,s.id);
  for(const g of gates){
    const {tile,end}=approach(map,g),ok=access.has(tile.join());
    const entry=s.gates.find(p=>p.id===g.id);
    assert.deepEqual(entry?.at,tile);
    assert.equal(entry?.reachable,ok);
    doors++;
    if(!ok)blocked++;
    const risk=obscured(s.places,end);
    report.push([s.id,s.name,'出入口',g.id,'',end.join('/'),ok?'1':'0','','',String(risk),'',!ok?'無路':risk>=50?'門前遮擋':'',s.signature]);
  }
  for(const [i,p] of s.places.entries()){
    const o=map.objects[i]!,targets=new Set([p.id]);
    assert.equal(o.id,p.id);
    assert.deepEqual(o.at,p.at);
    const stands=standTiles(o).filter(tile=>access.has(tile.join())).map(([c,r])=>{
      const at:XY=[(c+.5)*TILE,(r+.5)*TILE];
      return {at,amount:obscured(s.places,at),quest:nearest(map.objects,gates,...at,targets)===o,
        free:nearest(map.objects,gates,...at,new Set())===o};
    });
    const usable=stands.filter(q=>q.quest),free=stands.filter(q=>q.free);
    const best=(free.length?free:usable.length?usable:stands).slice().sort((a,b)=>a.amount-b.amount)[0];
    const cover=p.stand?obscured(s.places,p.stand):0;
    const reason=!best?'無路':!usable.length?'格心選不到':best.amount>=50?'所有優先站位遮擋':cover>=50?'可換站位':!free.length?'一般格心有其他目標':'';
    if(!best)blocked++;
    else if(!usable.length)hard++;
    else if(best.amount>=50)hidden++;
    else if(cover>=50)choices++;
    objects++;
    report.push([s.id,s.name,p.kind,p.id,p.name,best?.at.join('/')??'',String(stands.length),String(usable.length),String(free.length),String(cover),String(best?.amount??''),reason,s.signature]);
  }
}
assert.equal(pending.size,0);
const csv=report.map(row=>row.map(v=>'"'+(/^[=+@-]/.test(v)?"'":'')+v.replaceAll('"','""')+'"').join(',')).join('\r\n');
writeFileSync(join(dir,'stands.csv'),'\uFEFF'+csv+'\r\n');
console.log({states:data.cases.length,objects,doors,blocked,hard,hidden,choices,masks:masks.size});
assert.equal(blocked,0,'出入口或互動位置沒有通路');
