import { expect, test } from 'bun:test';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import { paceOf, SCALE, STROLL, type Pt } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';

test('南原溪兩岸與讀檔落腳處都能沿路繞過溪源，接回王城河西岸大道',()=>{
  const world=realm(), stride=STROLL/SCALE/30;
  const path=brooks.find(b=>b.name==='南原溪')!.path;
  // 彎道、下游與匯流口。沿路走每隔一點取一個目標，照角色的實際步幅走。
  const starts:Pt[]=[];
  for(const i of [27,40,70]){
    const [x,y]=path[i]!;
    starts.push([x,y-1.5],[x,y+1.5],world.settle(x,y));
  }
  starts.push(world.settle(...path.at(-3)!));
  for(const start of starts){
    expect(paceOf(world.ground(...start))).toBeGreaterThan(0);
    let [x,y]=start;
    const route=world.route(start,[600,800]).filter((_,i)=>i%2===0);
    for(const [a,b] of route){
      for(let n=0;Math.hypot(x-a,y-b)>.55;n++){
        const t=stride/Math.hypot(x-a,y-b), next=world.step(x,y,(a-x)*t,(b-y)*t);
        if(n>2500 || (x===next.x && y===next.y)) throw Error(`從 ${start} 出發卡在 ${x},${y}`);
        x=next.x; y=next.y;
      }
      if(world.ground(a,b)==='=') break;
    }
    expect(world.verge(x,y),String(start)).toBeLessThan(.75);
    expect(x).toBeLessThan(path[0]![0]);
  }
});
