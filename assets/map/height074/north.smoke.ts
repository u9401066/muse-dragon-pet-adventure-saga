import { expect, test } from 'bun:test';
import { heights } from '../../../src/engine/landform/index.ts';
import { northDetour, northValley } from '../../../src/engine/landform/north.ts';
import { realm } from '../../../src/ui/realm.ts';
import type { Pt } from '../../../src/engine/realm.ts';

const world=realm(), field=heights(), h=field.elevation, unit=world.k.geo.kmPerUnit*1000;
const town:Pt=[587,337], granary:Pt=[655,440];

function downhill(path:Pt[]) {
  let prior=h(...path[0]!);
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1]!,[a,b]=path[i]!;
    const n=Math.ceil(4*Math.hypot(a-x,b-y));
    for(let j=1;j<=n;j++){
      const z=h(x+(a-x)*j/n,y+(b-y)*j/n);
      expect(z,`${x},${y} 到 ${a},${b} 的第 ${j} 點`).toBeLessThanOrEqual(prior+.00001);
      prior=z;
    }
  }
}

test('銀脊主峰、四座次峰與兩處臨海坡地',()=>{
  expect(h(465,375)).toBeCloseTo(6150,1);
  for(const p of [[405,435],[575,425],[685,295],[805,365]] as Pt[]){
    expect(h(...p)).toBeGreaterThan(4500);
    expect(h(...p)).toBeLessThan(5200);
  }
  expect(h(345,305)).toBeLessThan(2725);
  expect(h(575,215)).toBeLessThan(2670);
});

test('北倉與穀窖分向北海和王城河排水，運糧車道從低處上山',()=>{
  expect(h(...town)).toBeWithin(1100,1200);
  expect(h(...granary)).toBeWithin(1650,1750);
  expect(h(560,300)).toBeGreaterThan(h(...town));
  downhill(northValley);
  expect(h(...northValley.at(-1)!)).toBe(0);
  expect(world.isLand(...northValley.at(-1)!)).toBeFalse();
  const mouth=world.rivers.near(626,480,3)!;
  expect(mouth.line).toBe(2);
  downhill([granary,[655,462],mouth.at]);
  const road=world.route(town,granary);
  expect(road.length).toBeGreaterThan(1);
  for(let i=1;i<road.length;i++){
    const a=road[i-1]!,b=road[i]!;
    const distance=unit*Math.hypot(a[0]-b[0],a[1]-b[1]);
    expect(Math.abs(h(...a)-h(...b))).toBeLessThanOrEqual(.1*distance);
  }
});

test('兩處雪坡有連續的起滑段，四二八年雪坡向車道，繞山側較緩',()=>{
  // 每格實量高差，確認起滑段到山腳沒有逆坡。只檢查地形條件，未推演積雪量與堆積範圍。
  function snowline(point:(d:number)=>Pt,top:number,toe:number,lo:number,hi:number){
    downhill([point(top),point(toe)]);
    for(let d=lo;d<hi;d++){
      const a=point(d),b=point(d+1);
      const grade=(h(...b)-h(...a))/(unit*Math.hypot(b[0]-a[0],b[1]-a[1]));
      expect(Math.atan(grade)*180/Math.PI).toBeWithin(30,45);
    }
  }
  const old=(d:number):Pt=>[521-.96*d,271+.28*d];
  snowline(old,16,1.5,7,12);
  expect(field.slope(...old(1.5))).toBeLessThan(.05);
  const pass=(d:number):Pt=>[638.6+.8*d,405.8-.6*d];
  snowline(pass,20,1.6,8,17);
  expect(world.ground(...pass(1.6))).toBe('=');
  expect(h(...pass(1.6))).toBeLessThan(h(...granary));
  // 繞山的小路只勘查坡勢，不新增玩家可走的道路。
  expect(northDetour[0]).toEqual(town);
  expect(northDetour.at(-1)).toEqual(granary);
  let steep=0,climb=0,km=0;
  for(let i=1;i<northDetour.length;i++){
    const [x,y]=northDetour[i-1]!,[a,b]=northDetour[i]!;
    const kmStep=Math.hypot(a-x,b-y)*unit/1000;
    km+=kmStep;
    const n=Math.ceil(kmStep*16);
    let prev=h(x,y);
    for(let j=0;j<=n;j++){
      const u=x+(a-x)*j/n,v=y+(b-y)*j/n;
      const rise=h(u,v)-prev;
      climb+=Math.max(0,rise);
      steep=Math.max(steep,Math.abs(rise)*n/(kmStep*1000));
      prev=h(u,v);
      // 只供步行的舊徑避開雪崩坡，允許局部坡度超過車道標準。
      expect(field.slope(u,v)).toBeLessThan(.15);
      expect(world.ground(u,v)).toMatch(/^[.t=]$/);
    }
  }
  expect(km).toBeGreaterThan(35);
  expect(steep).toBeGreaterThan(.1);
  expect(climb).toBeGreaterThan(850);
  // 取雪坡正下方的橫斷面。兩條路之間有深谷，谷底向北倉一側逐漸降。
  expect(h(...pass(1.6))-h(...pass(-5))).toBeGreaterThan(200);
  expect(h(...pass(-12))-h(...pass(-5))).toBeGreaterThan(500);
  let last=0;
  for(let t=10;t<=104;t+=.25){
    const u=Math.max(0,Math.min(1,(t-62)/14)),s=-5.5+.9*Math.sin(t/8)+1.4*u*u*(3-2*u);
    const floor=h(587+.6*t+.8*s,337+.8*t-.6*s);
    expect(floor).toBeGreaterThan(last);
    last=floor;
  }
});

test('連接山脊後，銀脊八處谷底能在原水位流到海岸',()=>{
  // 獨立從谷底沿等高或更低的格點找海岸，不拿已畫的河心充當出口。
  const [w,height]=world.k.size, size=w*height;
  const z=new Float32Array(size).fill(-1);
  for(const [x,y] of [[355,405],[725,355],[295,465],[340,415],[565,265],[355,485],[565,475],[522,413]] as const){
    const limit=h(x,y), stack=[y*w+x],seen=new Uint8Array(size);
    let reached=false;
    while(stack.length){
      const p=stack.pop()!;
      if(seen[p])continue;
      seen[p]=1;
      if(z[p]!<0)z[p]=h(p%w,Math.floor(p/w));
      if(z[p]!>limit+.001)continue;
      if(z[p]===0 && !world.isLand(p%w,Math.floor(p/w))){reached=true;break;}
      for(const d of [-1,1,w,w-1,w+1,-w,-w-1,-w+1]){
        const q=p+d;
        if(q>=0 && q<size && !seen[q] && Math.abs(p%w-q%w)<=1)stack.push(q);
      }
    }
    expect(reached,x+','+y).toBeTrue();
  }
},30000);

test('糧車沿實際路線到衡塔，每段細分後仍可行，兩座高峰的側稜與谷頭有落差',()=>{
  for(const [x,y] of [[465,375],[685,295]] as const){
    const ring=Array.from({length:360},(_,i)=>{
      const a=i*Math.PI/180;
      return h(x+15*Math.cos(a),y+15*Math.sin(a));
    });
    // 舊版圓頂在距峰心 3.75 公里處只差一百多公尺。
    expect(Math.max(...ring)-Math.min(...ring)).toBeGreaterThan(500);
  }
  for(const road of [world.route(granary,town),world.route(town,[560,300])]){
    expect(road.length).toBeGreaterThan(1);
    let prior=h(...road[0]!);
    for(let i=1;i<road.length;i++){
      const [x,y]=road[i-1]!,[a,b]=road[i]!;
      const meters=unit*Math.hypot(a-x,b-y),n=Math.ceil(meters/62.5);
      for(let k=1;k<=n;k++){
        const z=h(x+(a-x)*k/n,y+(b-y)*k/n);
        expect(Math.abs(z-prior)).toBeLessThanOrEqual(.10*meters/n);
        prior=z;
      }
    }
  }
  // 分水稜下方的谷頭轉向西岸，原有低線與新谷底都要能向北排水。
  let last=-Infinity;
  for(let t=10;t<=104;t+=.25){
    const ease=(v:number)=>v<0?0:v>1?1:v*v*(3-2*v);
    const s=-5.5+.9*Math.sin(t/8)+1.4*ease((t-62)/14)-3.2*ease((t-88)/17);
    const z=h(587+.6*t+.8*s,337+.8*t-.6*s);
    expect(z).toBeGreaterThan(last);
    last=z;
  }
});
