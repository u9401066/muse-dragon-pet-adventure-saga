/** 與正式遊戲隔離的試接路網。地磚與生物巡檢使用同一份支路、渡口與避讓範圍。 */
import { Lines } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { roads } from '../../../docs/roads080/routes.json';
import { installSpans } from '../../map/crossings070/works.ts';
import { forks080 } from '../../map/span080/forks/sheet.ts';
export function preview() {
  const r=Object.create(realm().retreat(99)) as ReturnType<typeof realm>;
  const lines=(p:number[][][])=>new Lines(p as [number,number][][]);
  const forks=forks080.filter(s=>s.mouth);
  const water=roads.find(s=>s.id==='grey-ferry')!;
  const stations=forks080.filter(x=>!x.mouth);
  Object.assign(r,{
    roads:lines(roads.filter(s=>['大道','車路'].includes(s.level)&&s.openKey!=='NEVER').map(s=>s.pts)),
    trails:new Lines([...forks.map(s=>[s.mouth!,s.at]),...roads.filter(s=>s.level==='小徑'&&s.openKey!=='NEVER').flatMap(s=>(s.drawnParts??[s.pts]) as [number,number][][]),[...water.pts.slice(0,7),[1006.2599,1006.5551]] as [number,number][],[[1007.6065,1007.5451],...water.pts.slice(7)] as [number,number][]]),
    bridges:[],spots:forks,stations:stations.map(s=>({...s,isle:null})),
  });
  const active=new Set(roads.filter(s=>s.openKey!=='NEVER'||s.id==='old-straight-1').map(s=>s.id));
  installSpans(r,active,new Set(forks080.map(f=>f.id)));
  return r;
}
