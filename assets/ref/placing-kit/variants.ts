/** 把每個任務留到最後做，記錄每件添置物和痕跡真正出現的第一個進度。 */
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {loadWorld} from '../../../scripts/check-quests.ts';
import {gatesOf,roomZone} from '../../../src/engine/map.ts';
import {inspect} from '../../map/aisles/check.ts';
import {scenes} from '../roomqa069/scenes.ts';
import {artOf} from '../../../src/engine/trace.ts';
import type {ZoneObject,Trace} from '../../../src/content/schema.ts';

const dir=process.argv[2];
if(!dir)throw Error('請指定清冊目錄');
const world=loadWorld(),rows:string[][]=[],issues=new Set<string>();
let runs=0,layouts=0;
function appears(t:Trace,o:ZoneObject){
  if(o.left?.some(a=>a.id===t.id))return true;
  if(t.on)return false;
  if(t.kind==='swap')return o.id===t.replaces && (!t.sprite||o.sprite===artOf(t));
  return o.id===(t.kind==='move'?t.replaces:t.id)&&o.at.join()===t.at?.join();
}
for(const z of world.zones){
  const adds=world.quests.filter(q=>q.zone===z.id).flatMap(q=>q.adds?.map(o=>({q:q.questId,o}))??[]);
  const traces=world.traces?.filter(p=>p.zone===z.id).flatMap(p=>p.traces)??[];
  const found=new Map<object,string>(),checked=new Set<string>();
  for(const s of scenes(world,z,true)){
    runs++;
    const town=s.zone;
    for(const room of [null,...(town.rooms??[]).map(r=>r.id)]){
      if(room&&!s.open.has(room))continue;
      const map=room?roomZone(town,room):town,gates=gatesOf(town,room);
      for(const a of adds){
        const o=a.o;
        if(found.has(a)||(o.room??null)!==room||o.when&&(o.when==='after')!==s.done.has(a.q))continue;
        if(map.objects.some(p=>p.id===o.id&&p.at.join()===o.at.join()&&p.sprite===o.sprite))found.set(a,s.label);
      }
      for(const t of traces){
        if(found.has(t)||(t.room??null)!==room||!s.traces.some(a=>a.id===t.id))continue;
        if(map.objects.some(o=>appears(t,o)))found.set(t,s.label);
      }
      const sig=JSON.stringify([room,map.rows,map.spawn,gates,map.objects.map(o=>[o.id,o.kind,o.at,o.size,o.path,o.buried,o.door])]);
      if(checked.has(sig))continue;
      checked.add(sig);layouts++;
      for(const p of inspect(map,gates))issues.add([z.id,room??'@',p.object,p.kind,p.what].join(' / '));
    }
  }
  for(const a of adds)rows.push([z.id,a.o.room??'戶外',a.q,a.o.id,'添置',found.get(a)??'']);
  for(const t of traces)rows.push([z.id,t.room??'戶外',t.from,t.id,t.kind,found.get(t)??'']);
}
const all=[['區域','房間','任務','物件','類型','首次驗到的進度'],...rows];
writeFileSync(join(dir,'witnesses.csv'),'\uFEFF'+all.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n');
const unseen=rows.filter(r=>!r[5]);
console.log({runs,layouts,variants:rows.length,unseen:unseen.length,issues:issues.size});
writeFileSync(join(dir,'warnings.txt'),[...issues].join('\n'));
if(issues.size||unseen.length)process.exitCode=1;
