/** 試鋪後用完整遊戲資料核對新橋雙向喚名、踏石通行與沿路故事，不改玩家存檔。 */
import '../../../src/ui/packs-all.ts';
import { strict as assert } from 'node:assert';
import { realm, openings } from '../../../src/ui/realm.ts';
import { spans, walking } from '../../../src/engine/bridges.ts';
import { flagOf, bridgeFlags } from '../../../src/content/crossings.ts';
import { shutAfter } from '../../../src/engine/openings.ts';
import { dressRoads } from '../../map/crossings070/works.ts';
import { walkOf, sitesOf, relicsOf } from '../../map/road051/observations.ts';
import { bridges } from './plan082.ts';

const all = realm();
assert(all.laid?.roads.some(r => r.sections?.includes('pass-spur')), '請先用 prepare082 和 lay-roads 試鋪梨坡關引道');
const crossings = new Map(bridges.map(b => [b.id,b]));
const named = new Set<string>(), steps = new Set<string>();
for (const grade of [2,3,4,5,6,7]) {
  const r = dressRoads(all.without(shutAfter(openings,grade)).retreat(grade < 7 ? 0 : 4));
  const visible = walkOf(r).stops;
  console.log(grade === 2 ? '開場' : '讀完第'+grade+'年', '故事',visible.length,'觀察點',sitesOf(r).length,'遺跡',relicsOf(r).length);
  if (grade === 7) assert.equal(visible.length,117);
  for (const b of spans(r)) {
    const {gate} = b, plan = crossings.get(gate.id);
    assert(plan, '規劃表沒有 '+gate.id);
    const ford = plan.build === 'ford';
    assert.equal(!!gate.verse, !ford, gate.id);
    assert.equal(bridgeFlags.has(flagOf(gate)), !ford, gate.id);
    if (!ford) assert.equal([...gate.name].length,3,gate.id);
    for (const sign of [1,-1]) {
      const at = (offset:number) => ({x:b.x+b.c*sign*offset,y:b.y+b.s*sign*offset});
      const cross = (remembered:string) => walking(r,at(b.span/2+5),at(b.span*.4),g=>flagOf(g)===remembered);
      assert.equal(cross(''),ford,gate.id+' 初次過橋');
      assert(cross(flagOf(gate)),gate.id+' 喚名後');
    }
    (ford ? steps : named).add(gate.id);
  }
}
assert.equal(named.size+steps.size,all.laid!.bridges.length,'地形上的過水點要能在遊戲裡找到');
console.log('已驗兩岸進入、首次喚名與再次放行。橋梁',named.size,'踏石',steps.size);
