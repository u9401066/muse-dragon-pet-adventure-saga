import { Lines,length,type Pt } from '../../../../src/engine/realm.ts';
import { world,write,distance,unit,z } from './routes.ts';
import { courses,courseNames,surveyStreams } from '../../../../src/engine/landform/hydrograph.ts';
import { townStreams } from '../../../../src/engine/landform/townwater.ts';
import { brooks } from '../../../../src/engine/landform/brooks.ts';
import { inferredStreams } from '../../../../src/engine/landform/network.ts';

export const goals=[
 ['梨坡關','晚梨村','留','8','石橋木板面，梨坡側三柏，過橋長下坡'],
 ['晚梨村','灰渡','留','23.4','向東'],
 ['梨坡關','灰渡','留','31.4','經晚梨村，不另加灰渡路'],
 ['東境哨站','長明城','留','51','三段 18、17、16'],
 ['石磨鎮','七井礦場','留','42–45','運糧收糧站'],
 ['雷痕崖','星塔','留','42.3','20 公里山屋，末彎見塔'],
 ['長明城','三燈港','留','77.1','保留海陸接點'],
 ['長明城','衡塔','新鋪','125–140','經石磨附近，直達線不能取代收糧線'],
 ['長明城','書塔','拉直','118–130','保留原路服務聚落'],
 ['衡塔','星塔','新鋪','116–130','柴車雪道與小屋'],
 ['七井礦場','衡塔','新鋪','≤70','直達線另留經北倉的運糧線'],
 ['岔路旅店','梨坡關','新鋪','120–125','第五號路，東南出發經換馬亭，74 公里過夜，兩座殘墩，國一開'],
 ['岔路旅店','七井礦場','新鋪','75','至少三橋'],
 ['岔路旅店','三燈港','留','120','至少兩橋'],
 ['岔路旅店','石磨鎮','留','56.6','沿山腳運糧道'],
 ['石磨鎮','羊皮紙坊','拉直','90','西行'],
 ['石磨鎮','雲上牧場','新鋪','80','東行'],
 ['風鈴哨塔','東境哨站','新鋪','45','過一溪'],
 ['雲上牧場','舊渡口','新鋪','100','需實測河階'],
 ['無聲穀窖','雷痕崖','新鋪','140','北境橫越'],
 ['封印書庫','回頭礁','新鋪','180','經西岸，海段另計船程'],
 ['三燈港','東橋遺址','新鋪','80','後段伴乾河'],
 ['路塔','三燈港','新鋪','130','海在南，山坡在北'],
 ['三燈港','梨坡關','新鋪','80','與東行海岸線共用出城段'],
 ['東境哨站','路塔','改線','140–148','題目 144，保留舊河原地點'],
 ['長明城','梨坡關','留','98','東門外 6–8 公里大橡樹'],
 ['長明城','梨坡關','新鋪','未定','北路共用大橡樹岔口'],
 ['東橋遺址','北岸','改線','24','北岸約在 874、983'],
 ['北岸','灰渡','新鋪','48','北岸暫取故事參考座標'],
 ['石磨鎮','三燈港','新鋪','未定','繞行長明城，不進城'],
 ['北倉鎮','無聲穀窖','改線','45–60','十二彎後過雪坡，三四落石，四九十一背陽，十二空石頭'],
 ['北倉鎮','無聲穀窖','封閉舊路','30–35','北側林帶，小路避雪坡'],
 ['七井礦場','北倉鎮','改線','未定','運糧車必經'],
 ['北倉鎮','衡塔','改線','未定','運糧車過秤後再上塔'],
] as const;
export function point(name:string):Pt {
  if(name==='北岸')return [874,983];
  return world.stops.find(s=>s.name===name)!.at;
}

if(import.meta.main){
  const rows=goals.map(([a,b,how,target,note],i)=>{
    const p=point(a),q=point(b),route=world.route(p,q);
    if(!route.length)throw Error(a+b);
    const direct=distance(p,q)*unit, actual=length(route)*unit;
    return [i+1,a,b,direct.toFixed(2),actual.toFixed(2),target,how,note];
  });
  write('story','序,起點,終點,直線公里,現有導航公里,故事目標公里,草案,限制',rows);
  const rivers=courses(world), visible=surveyStreams.filter(s=>s.name!=='石磨溪');
  const maps=[new Lines(rivers),new Lines([...brooks,...visible,...townStreams.slice(0,1)].map(s=>s.path)),new Lines(inferredStreams().map(s=>s.path))];
  const names=[courseNames,[...brooks,...visible,...townStreams.slice(0,1)].map(s=>s.name)];
  const entries=[...world.stops,...world.stations,...world.spots.map(({at,region,fork})=>({at,name:world.k.regions[region]!.name+'路口'+(fork+1)}))];
  write('places','地點,X,Y,高程公尺,最近幹流,距幹流公里,溪谷或測線,距測線公里,距推估溪公里,距海岸公里,林內',
   entries.map(({name,at})=>{
    const hit=maps.map(m=>m.near(...at,600)), coast=world.coast.near(...at,600);
    return [name,...at.map(v=>v.toFixed(2)),z(...at).toFixed(1),...hit.flatMap((h,i)=>[...(i<2?[h?names[i]![h.line]!:'—']:[]),h?(h.d*unit).toFixed(2):'≥150']),coast?(coast.d*unit).toFixed(2):'≥150',world.isWoods(...at)?'是':'否'];
   }));
}
