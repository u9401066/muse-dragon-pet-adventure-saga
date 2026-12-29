// 在相同的退霧世界查一次路線、手札、優先互動與資料來源。計入任務後才出現的痕跡。
import { roads } from '../plan082.ts';
import { strict as assert } from 'node:assert';
import { existsSync,readFileSync,writeFileSync } from 'node:fs';
import { nearestMark, nearestSpot, nearestPlace } from '../../../../src/engine/road-interactions.ts';
import { roadTraces, travelMarks,realm } from '../../../../src/ui/realm.ts';
import { fieldNote } from '../../../../src/ui/nature/field-notes.ts';
import { fieldAt } from '../../../../src/ui/world/exploration.ts';
import { tidalStrips } from '../../../../src/ui/world/tides.ts';
import { sites,sitesOf,phases,siteId,siteIds,selectSites,observationAt } from '../../../map/road051/observations.ts';
import { SCALE } from '../../../../src/engine/realm.ts';
import { inCreek } from '../../../../src/engine/landform/streams.ts';
import { preview, marks082 } from '../preview.ts';

const plan=preview(), table=['路段,地圖x,地圖y,路邊物件,圖鑑對照,手札,參考來源'];
const plates=new Set<string>();
assert.equal(sitesOf(plan).length,sites.length);
assert.equal(new Set(siteIds).size,sites.length*4);
for(const w of [plan,realm().retreat(99)]) {
  const marks=w===plan?marks082(w):travelMarks(w,roadTraces,()=>''), places=[...w.stops,...w.stations];
  for(const s of sitesOf(w)){
    const [x,y]=s.at, tag=s.road;
    const strips=tidalStrips(w,{x:x*SCALE-195,y:y*SCALE-422,right:x*SCALE+195,bottom:y*SCALE+422});
    const id=fieldAt(w,x,y,strips);
    assert(id && phases(s).some(t=>id===siteId(s,t)),tag+' 的觀察被取代 '+id);
    assert(!nearestMark(marks,x,y) && nearestSpot(w.spots,x,y)===-1 && !nearestPlace(places,x,y),tag+' 被其他互動擋住');
    assert(!inCreek(...s.mark,.6) && w.dryLand(...s.mark,.65) && w.verge(...s.mark)>=1,tag);
    assert(Math.hypot(s.mark[0]-x,s.mark[1]-y)*SCALE<176);
    for(const t of phases(s)){
      const page=fieldNote(w,siteId(s,t));
      assert(page?.url && existsSync(page.url) && page.remark?.sources?.length && page.look && page.note,tag);
      assert.equal(new URL(page.remark.sources[0]!).protocol,'https:');
      plates.add(page.url);
      if(w===plan)table.push([tag,x,y,s.key,s.ref,page.name,page.remark.sources[0]].join(','));
    }
  }
  console.log(w===plan?'試接':'既有','可讀點',sitesOf(w).length);
}
const file=import.meta.dir+'/observations.csv',csv='\uFEFF'+table.join('\n')+'\n';
if(process.argv.includes('--write'))writeFileSync(file,csv);
else assert(csv===readFileSync(file,'utf8'),'觀察位置或來源有變，核對後再用 --write 製表');
console.log('時節或潮況記錄',table.length-1,'參考圖',plates.size);

const guests=new Set(readFileSync(import.meta.dir+'/../paths/visitors.csv','utf8').trim().split('\n').slice(1).map(s=>s.split(',')[0]));
const notes=new Set(sitesOf(plan).map(s=>s.road));
const routes=roads.filter(r=>r.openKey!=='NEVER'&&r.level!=='水路');
assert.deepEqual(routes.filter(r=>!guests.has(r.id)&&!notes.has(r.id)).map(r=>r.id),[],'舊表和觀察點都未涵蓋該路段，需補做動物巡檢');
console.log('陸路',routes.length,'0.8.1 舊表有動物落點，尚待新路覆測',guests.size,'有小註',notes.size);

// 在同一個世界退霧，驗證手札可回讀、封閉的路不隨霧消失而開放。
const sample=preview(), end=sample.faded;
const open=new Set(routes.map(r=>r.id).filter(id=>id!=='pier-lane'));
selectSites(sample.retreat(0),open);
for(const s of sitesOf(sample)) if(sample.fade(...s.mark))assert(!observationAt(sample,...s.at,'first',()=> 'low'));
sample.retreat(end);
assert.deepEqual(sitesOf(sample).map(s=>s.road),sites.filter(s=>open.has(s.road)).map(s=>s.road));
assert(!fieldNote(sample,'field-verge-pier-lane-winter'));
