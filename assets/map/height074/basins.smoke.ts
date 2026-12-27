import { bankRise } from '../../../src/engine/landform/townwater.ts';
import { expect, test } from 'bun:test';
import shape from '../../../src/content/maps/kingdom-shape.json';
import { Lines, type Pt } from '../../../src/engine/realm.ts';
import { lakeValley } from '../../../src/engine/landform/basins.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { reaches } from '../../../src/engine/landform/reaches.ts';
import { outletPath } from '../../../src/engine/landform/outlet.ts';
import { lakeLevel } from '../../../src/engine/landform/valleys.ts';
import { realm } from '../../../src/ui/realm.ts';
import { toCoast } from './runoff.ts';

const world = realm(), { elevation } = heights();

// 每 25 公尺以內取樣一次，不讓兩個控制點間的回升被漏掉。
function descend(path: readonly Pt[],ground=elevation) {
  let last = ground(...path[0]!);
  for (let i=1;i<path.length;i++) {
    const [x,y]=path[i-1]!, [u,v]=path[i]!;
    const n=Math.ceil(Math.hypot(u-x,v-y)*10);
    for (let k=1;k<=n;k++) {
      const a=x+(u-x)*k/n, b=y+(v-y)*k/n;
      const z=ground(a,b);
      if (z>last+.00001) throw Error(`(${a}, ${b}) 從 ${last} 回升至 ${z} 公尺`);
      last=z;
    }
  }
  return last;
}

test('兩版灰河故道在堆積前一路降至海面，今日僅西岸天然堤截斷故道，現河床不抬高',()=>{
  const old=(x:number,y:number)=>elevation(x,y)-bankRise(x,y);
  for(const path of [world.dry.lines[0]!,shape.oldRiver as [number,number][]]){
    expect(descend(path,old)).toBeCloseTo(0,5);
    // 現地需有一道可辨識的堤頂，不能讓舊河床直接連通。兩側仍逐段驗坡。
    const profile:number[]=[];
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1]!,[a,b]=path[i]!;
      const n=Math.ceil(Math.hypot(a-x,b-y)*10);
      for(let j=0;j<n;j++)profile.push(elevation(x+(a-x)*j/n,y+(b-y)*j/n));
    }
    const rises=profile.map((v,i)=>i>0&&v>profile[i-1]!+.00001);
    const first=rises.indexOf(true), last=rises.lastIndexOf(true);
    expect(first).toBeGreaterThan(0);
    expect(rises.slice(first,last+1).every(Boolean)).toBeTrue();
    expect(profile[last]!-profile[first-1]!).toBeGreaterThan(2.5);
  }
  expect(descend(toCoast(world.rivers.lines[1]!))).toBeCloseTo(0,5);
});

test('南嶺低地通往鏡湖，環形谷南口通海',()=>{
  expect(descend(lakeValley)).toBeCloseTo(lakeLevel,5);
  expect(world.isLake(...lakeValley.at(-1)!)).toBe(true);
  expect(descend([[818,1144],[818,1200]])).toBeCloseTo(0,5);
  expect(world.isLand(818,1200)).toBe(false);
});

test('鏡湖一般岸段往陸上每公里抬升約三公尺，入湖口和出湖口保留通水空間',()=>{
  const lake=world.rivers.lines.at(-1)!;
  const valleys=new Lines([lakeValley, outletPath, world.rivers.lines[3]!]);
  const glass=world.k.villages.find(v=>v.id==='glass-lake')!.at;
  let samples=0;
  for (let i=1;i<lake.length;i++) {
    const [x,y]=lake[i-1]!, [a,b]=lake[i]!, length=Math.hypot(a-x,b-y);
    const u=x+(b-y)*4/length,v=y-(a-x)*4/length;
    const edge=world.rivers.near(u,v,4.1);
    if (!edge || edge.line!==4 || edge.d<3.95 || world.isLake(u,v)) continue;
    // 河口、東岸排水谷及窯場台地各自有剖面，其餘岸段檢查實際水平岸距。
    if (valleys.near(u,v,15) || Math.hypot(u-glass[0],v-glass[1])<22) continue;
    expect(elevation(u,v)-lakeLevel).toBeCloseTo(.75*edge.d,4);
    samples++;
  }
  expect(samples).toBeGreaterThan(100);
});

test('七井南側的寬谷可排水，改變格距、取樣位置與高程精度仍流向墨水河',()=>{
  expect(elevation(395,631)).toBeLessThan(390);
  // 鞍部往四周兩公里也必須降低，避免只在格心之間留下一條狹縫。
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    expect(elevation(395+8*Math.cos(a),631+8*Math.sin(a))).toBeLessThan(406);
  }
  // 東西與南北各移八次，每次八分之一格，選最靠近分水點的格心。
  for (const step of [2,1,.5]) for (const round of [true,false])
  for (let i=0;i<8;i++) for (let j=0;j<8;j++) {
    const z=(x:number,y:number)=>round ? Math.round(elevation(x,y)*10) : elevation(x,y);
    const center=(n:number,k:number)=>(Math.round(n/step-k/8)+k/8)*step;
    let x=center(404,i), y=center(628,j), gap=Infinity;
    // 八鄰格取最大坡降，不以填窪代替下坡。
    for (let k=0;k<120 && !world.rivers.near(x,y,step*.75);k++) {
      let best=0, next:Pt=[x,y];
      const here=z(x,y);
      for (let u=-1;u<=1;u++) for (let v=-1;v<=1;v++) {
        if (!u && !v) continue;
        const p:Pt=[x+u*step,y+v*step];
        const slope=(here-z(...p))/Math.hypot(u,v);
        if (slope>best) { best=slope; next=p; }
      }
      if (!best) break;
      [x,y]=next;
      gap=Math.min(gap,Math.hypot(x-395,y-631));
    }
    const where=`格距 ${250*step} 公尺，偏移 (${i}/8, ${j}/8)，高程${round ? '取整' : '未取整'}`;
    expect(gap,where).toBeLessThan(8);
    expect(world.rivers.near(x,y,step*.75)?.line,where).toBe(0);
  }
});

test('三條主河的表列末段從陸地起算，計算剖面在海岸終止',()=>{
  for (const [i,path] of world.rivers.lines.slice(0,3).entries()) {
    const line=toCoast(path);
    expect(world.coast.near(...line.at(-1)!,1)?.d).toBeLessThan(.00001);
    expect(elevation(...line.at(-1)!)).toBeCloseTo(0,5);
    const [start,,fall]=reaches[i]!.at(-1)!;
    expect(start).toBeLessThan(line.length-1);
    expect(fall).toBeGreaterThan(0);
  }
});
