/** 將缺圖、碰撞、可選取與視覺遮擋分開驗。從專案根目錄執行。 */
import { strict as assert } from 'node:assert';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { approach, gatesOf, nearest, present, reachable, routeTo, safePosition, TILE } from '../../../src/engine/map.ts';
import { besideChest } from '../../maps/turns/step.ts';
import { footings } from '../../map/millstone/footings.ts';
import { sceneryKeys } from '../../map/millstone/scenery.ts';
import { detailOf } from '../../map/details.ts';
import { streetOf } from '../../map/streets/index.ts';
import { cellsOf } from '../../../src/engine/streets.ts';

const locations = new Map(files.map(f=>{const z=zoneSchema.parse(f);return [z.id,z]}));
const tasks: [string,string,number,number][]=[
  ['silent-granary','grain-chute',3,14],['turnback-reef','loose-anchor',23,31],['thunder-cliff','corner-stone',18,18]
];
for(const solved of [false,true]){
  let count=0,wings=0,streets=0;
  for(const raw of locations.values()){
    const z=present(raw,solved),open=reachable(z),gates=gatesOf(z,null);
    const [x,y]=safePosition(z);
    for(const g of gates){
      const path=routeTo(z,x,y,[approach(z,g).tile]);
      assert(path.length>0,z.id+' 無法抵達 '+g.id);
      count++;
    }
    for(const h of streetOf(z.id).houses){
      for(const cell of cellsOf(h))assert(!open.has(cell.join()),z.id+' 街景侵入可走格 '+cell.join());
      streets++;
    }
    for(const court of footings(z)){
      assert(sceneryKeys(z.id).includes('stone-wall'));
      assert(court.width-2*court.wing>=TILE*2);
      wings++;
    }
    if(z.id==='tower-square')assert.equal(detailOf(z.objects.find(o=>o.id==='stone-measure')!),'measure-box');
    if(!process.argv.includes('--patched'))continue;
    for(const o of z.objects.filter(o=>o.kind==='building'&&o.size&&o.size[0]>1)){
      // 市集城門和魚市通廊的中央兩格本來就要穿過去。
      const [w,h]=o.size!;
      for(let i=0;i<w;i++)for(let j=0;j<h;j++) {
        if((o.id==='great-gate'||o.id==='fish-hall')&&(i===3||i===4))continue;
        const cell=[o.at[0]+i,o.at[1]+j];
        assert(!open.has(cell.join()),z.id+' 穿入 '+o.id+' '+cell.join());
        assert.notDeepEqual(safePosition(z,[(cell[0]!+.5)*TILE,(cell[1]!+.5)*TILE]),[(cell[0]!+.5)*TILE,(cell[1]!+.5)*TILE]);
      }
    }
    for(const [id,item,c,r] of tasks)if(id===z.id){
      assert(open.has([c,r].join()),item+' 旁邊不能站');
      const u=(c+.5)*TILE,v=(r+.5)*TILE,priority=new Set<string>();
      const pick=nearest(z.objects,gates,u,v,priority);
      assert.equal(besideChest(pick,z,u,v,priority,[])?.id,item);
    }
  }
  assert.equal(wings,14);
  console.log(solved?'任務後':'任務前',locations.size,'區',count,'處出入口',wings,'座石砌院落',streets,'組街景含田地');
}
