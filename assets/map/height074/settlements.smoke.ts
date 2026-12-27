import {expect,test} from 'bun:test';
import {stations} from '../../../src/ui/realm.ts';
import {kingdom,terrain} from '../../../src/ui/content.ts';
import {Realm,type Shape} from '../../../src/engine/realm.ts';
import {heights} from '../../../src/engine/landform/index.ts';
import {terraces,settlementHeight} from '../../../src/engine/landform/settlements.ts';
import shape from '../../../src/content/maps/kingdom-shape.json';

const {elevation,slope}=heights();

test('非塔陸上聚落都保留原入口，國一的三處也有可建屋的緩坡',()=>{
  const map=new Realm(kingdom,shape as unknown as Shape,terrain,stations).retreat(7);
  const towns=map.stops.filter(p=>!p.name.endsWith('塔') && !['長明城','晚鐘號','回頭礁'].includes(p.name));
  expect(terraces.map(t=>t.name).sort()).toEqual(towns.map(t=>t.name).sort());
  for(const {name,at} of towns){
    expect(terraces.find(t=>t.name===name)?.at,name).toEqual([at[0],at[1]]);
    expect(map.ground(...at),name).toBe('=');
    expect(slope(...at),name).toBeLessThan(.025);
  }
});

test('河道、湖岸與海岸保留原始高程，兩側各讓出 650 公尺',()=>{
  const map=new Realm(kingdom,shape as unknown as Shape,terrain);
  for(const path of [...map.rivers.lines,...map.coast.lines])
    expect(path.every(([x,y])=>settlementHeight(x,y,128)===128)).toBe(true);
  const paths=[...shape.rivers,...[shape.land,shape.lake].map(path=>[...path,path[0]!])];
  for(const line of paths) for(let i=1;i<line.length;i++){
    const [x,y]=line[i-1]! as [number,number],[a,b]=line[i]! as [number,number];
    const len=Math.hypot(a-x,b-y);
    if(!len)continue;
    for(const d of [-2.59,0,2.59]){
      const u=(x+a)/2-(b-y)*d/len,v=(y+b)/2+(a-x)*d/len;
      expect(settlementHeight(u,v,128)).toBe(128);
    }
  }
});

test('石磨鎮西岸有足夠落差，泉溝沿東北向西南遞降',()=>{
  const {ux,uy,at:[x,y]}=terraces.find(t=>t.name==='石磨鎮')!;
  const bed=(a:number)=>{
    const b=-6.5+1.1*Math.sin(a/6);
    return elevation(x+ux*a-uy*b,y+uy*a+ux*b);
  };
  expect(elevation(x,y)-bed(0)).toBeGreaterThan(10);
  for(let a=-18;a<=10;a++)expect(bed(a)).toBeGreaterThan(bed(a+1));
});

test('三燈港低埠通海，鏡湖沿岸的窯場與舊渡口東側的貨場高於水岸',()=>{
  expect(elevation(590,1105)).toBeLessThan(35);
  expect(elevation(590,1105)).toBeGreaterThan(elevation(593,1112));
  expect(elevation(330,1075)).toBeGreaterThan(38);
  expect(elevation(875,950)).toBeGreaterThan(elevation(868,950));
  expect(elevation(880,600)).toBeGreaterThan(2000);
});
