import {expect,test} from 'bun:test';
import {walk,follow} from '../../../src/engine/kingdom-walk.ts';
import {SCALE as S} from '../../../src/engine/realm.ts';
import {TownPaths} from '../../../src/engine/walls.ts';
import {TILE} from '../../../src/ui/world/land.ts';
import {inspect} from '../../ref/resolution083/wild/survey.ts';
import {blockedByFootprints,footprint} from './footprint.ts';
import {treeClearance} from './access.ts';
import {SceneryPassage} from './passage.ts';

test('實際道路旁繞幹，行走與跟隨可通過。不留缺圖、換磚與重建前的隱形障礙',()=>{
  const {world,plan,fixtures,marks}=inspect();
  const field=new SceneryPassage(TILE,world,marks);
  const walls=new TownPaths(world,field);
  for(const [gate,dx] of plan.walls)walls.add(gate,dx);
  let tested=0;
  for(const [u,v] of [[710,814],[416.5,769.34],[489,779],[586,798]] as const){
    const i=Math.floor(u*S/TILE),j=Math.floor(v*S/TILE);
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      const key=a+'/'+b;
      const plants=plan.sow(key,fixtures);
      for(const g of plants){
        const f=footprint(g);
        if(!f||!treeClearance(g,fixtures,world,marks))continue;
        const start={x:g.x-38,y:g.y},target={x:g.x+38,y:g.y};
        if([start,target].some(p=>!['.','t'].includes(world.ground(p.x/S,p.y/S))))continue;
        const safe=(x:number,y:number)=>!blockedByFootprints([f],start.x,start.y,x,y);
        field.register(key,[g],[true],fixtures);
        const companion={...target};
        follow(world,walls,start)(companion);
        expect(safe(companion.x,companion.y)).toBe(true);
        for(const guided of [true,false]){
          let p=start;
          for(let step=0;step<95&&p.x<target.x-4;step++){
            const heading=guided?Math.atan2(target.y-p.y,target.x-p.x):0;
            const t=walk(world,walls,p,2*Math.cos(heading)/S,2*Math.sin(heading)/S,()=>true);
            const next={x:t.x*S,y:t.y*S};
            expect(blockedByFootprints([f],p.x,p.y,next.x,next.y)).toBe(false);
            p=next;
          }
          expect(p.x).toBeGreaterThan(g.x+f.rx);
        }
        const saved=walk(world,walls,{x:g.x,y:g.y},2/S,0,()=>true);
        expect(saved.x*S).toBeGreaterThan(g.x);
        field.drop(key);
        expect(walls.avoidScenery(start,target)).toBe(target);
        field.register(key,[g],[true],fixtures);
        field.register(key,[g],[undefined],fixtures);
        expect(walls.avoidScenery(start,target)).toBe(target);
        tested++;
        break;
      }
    }
  }
  expect(tested).toBeGreaterThan(6);
});
