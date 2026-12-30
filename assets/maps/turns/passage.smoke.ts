import {expect,test} from 'bun:test';
import {walk,follow,finalRadius} from '../../../src/engine/kingdom-walk.ts';
import {nearestMark} from '../../../src/engine/road-interactions.ts';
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

test('遠方目標隔著一排密樹，帶路能從兩側繞出，不會在樹縫反覆滑動',()=>{
  const {world}=inspect();
  const field=new SceneryPassage(TILE,world,[]);
  const paths=new TownPaths(world,field);
  const x=510*S,y=709*S,key=Math.floor(x/TILE)+'/'+Math.floor(y/TILE);
  const trees=[-32,-16,0,16,32].map(d=>({key:'banyan',x,y:y+d,w:170,h:152,flip:false}));
  const feet=trees.map(g=>footprint(g)!);
  for(const g of trees)expect(treeClearance(g,[],world)).toBeTrue();
  field.register(key,trees,trees,[]);
  for(const dir of [1,-1])for(const stride of [1.1,3.3]){
    const target=[(x+dir*320)/S,y/S] as const;
    let p={x:x-dir*320,y},wide=0;
    paths.release();
    for(let n=0;n<900&&Math.hypot(target[0]*S-p.x,y-p.y)>26;n++){
      const [ax,ay]=paths.ahead([p.x/S,p.y/S],target);
      const angle=Math.atan2(ay*S-p.y,ax*S-p.x);
      const t=walk(world,paths,p,Math.cos(angle)*stride/S,Math.sin(angle)*stride/S,()=>true);
      const q={x:t.x*S,y:t.y*S};
      expect(blockedByFootprints(feet,p.x,p.y,q.x,q.y)).toBeFalse();
      p=q;
      wide=Math.max(wide,Math.abs(p.y-y));
    }
    expect(wide).toBeGreaterThan(41);
    expect(Math.hypot(target[0]*S-p.x,y-p.y)).toBeLessThanOrEqual(26);
  }
  const to=[(x+160)/S,y/S] as const, near=[(x-64)/S,y/S] as const;
  expect(paths.ahead(near,to)).not.toBe(to);
  field.drop(key);
  expect(paths.ahead(near,to)).toBe(to);
});

test('野地帶路的最後半步要走進見聞範圍，其他目的地仍可停在原來的距離',()=>{
  const {world,marks}=inspect();
  const mark=marks.find(m=>m.id==='bank-ink-scar')!;
  const end=[442.73586120478467,450.1823764391281] as const;
  const start=[443.08607913034103,449.8012479300576] as const;
  expect(nearestMark([mark],...start)).toBeUndefined();
  const paths=new TownPaths(world);
  const radius=finalRadius(mark.at,end,marks);
  let at:readonly [number,number]=start;
  for(let n=0;n<20;n++){
    const dx=end[0]-at[0],dy=end[1]-at[1],d=Math.hypot(dx,dy);
    if(d<radius)break;
    const p=walk(world,paths,{x:at[0]*S,y:at[1]*S},dx/d/S,dy/d/S,()=>true);
    at=[p.x,p.y];
  }
  expect(nearestMark([mark],...at)).toBe(mark);
  expect(finalRadius(mark.at,end,[])).toBe(.55);
});
