import { alpineLake } from '../../../src/engine/landform/alpine.ts';
// 離線分水。從海、湖與已知河道回填窪地，再往八鄰格中最陡的下坡排水。
import { outletPath } from '../../../src/engine/landform/outlet.ts';
import type { Pt } from '../../../src/engine/realm.ts';
import { climate } from '../../../src/engine/landform/climate.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { realm } from '../../../src/ui/realm.ts';
import { kingdom } from '../../../src/ui/content.ts';

const unit = kingdom.geo.kmPerUnit;
export const share = .2;
export const lakeEvaporation = 800; // 毫米／年，作為比較用的假設值

export type FlowGrid={
  order:number[]; w:number; area:number; owner:Int8Array; parent:Int32Array;
  runoff:Float64Array; count:Int32Array; offsets:number[];
};
/** 製圖用的折線會延伸到海中。河段統計只量到實際岸線，保留原河段起點序號。 */
export function toCoast(line: readonly Pt[]) {
  const world = realm();
  const i = line.findIndex(p => !world.isLand(...p));
  if (i < 0) return line;
  if (!i) throw Error('河源落在海上');
  let land = line[i-1]!, sea = line[i]!;
  for (let k=0;k<32;k++) {
    const mid:Pt=[(land[0]+sea[0])/2,(land[1]+sea[1])/2];
    if (world.isLand(...mid)) land=mid; else sea=mid;
  }
  return [...line.slice(0,i),land];
}
export function drainage(step = 1, inspect?:(grid:FlowGrid)=>void) {
  const world = realm(), { elevation } = heights();
  const [w,h] = kingdom.size.map(s => s / step) as [number,number];
  const size = w*h, area = (step*unit)**2;
  const lines = world.rivers.lines.slice(0,4).map(toCoast), fork = lines[0]!.indexOf(lines[3]![0]!);
  if (fork < 0) throw Error('分流點未接回主河');
  lines.push(outletPath);
  const source = new Int32Array(size).fill(-1), owner = new Int8Array(size).fill(-1);
  const local = lines.map((line,r) => {
    line.forEach(([x,y],i) => {
      const [a,b]=line[Math.max(0,i-1)]!;
      const n=Math.max(1,Math.ceil(Math.hypot(x-a,y-b)*4/step));
      for(let j=1;j<=n;j++) {
        const p=Math.floor((b+(y-b)*j/n)/step)*w+Math.floor((a+(x-a)*j/n)/step);
        if(owner[p]===-1) { owner[p]=r; source[p]=i; }
      }
    });
    return new Float64Array(line.length);
  });
  const water=local.map(a=>new Float64Array(a.length));
  const strongest = new Int32Array(size).fill(-1);
  const runoff = new Float64Array(size), rain = new Map<number,number>();
  const levels = new Int32Array(size), parent = new Int32Array(size).fill(-1);
  const order: number[] = [], queue: number[][] = [];
  const offsets = [-1,1,-w,w,-w-1,-w+1,w-1,w+1];
  let land=0, direct=0, totalWater=0, directWater=0, lakeLand=0, lakeWater=0, lakeRain=0, lakeArea=0;
  function put(p:number, from:number) {
    parent[p]=from;
    const z=levels[p]=Math.max(levels[p]!,levels[from]!);
    (queue[z] ??= []).push(p);
  }
  const count = new Int32Array(size);
  for (let p=0;p<size;p++) {
    const x=(p%w+.5)*step, y=(Math.floor(p/w)+.5)*step;
    const lake=world.isMirrorLake(x,y);
    const dry=world.isLand(x,y) && !lake;
    if(lake) { lakeArea+=area; lakeRain+=climate(heights(),x,y).rain*area; }
    if (dry) {
      count[p]=1; land+=area;
      // 一公里氣候格。地形格保持較細，水量以千立方公尺計。
      const i=Math.floor(x*unit), j=Math.floor(y*unit), id=j*kingdom.size[0]+i;
      if(!rain.has(id)) rain.set(id,climate(heights(),(i+.5)/unit,(j+.5)/unit).runoff);
      // 高山湖的融雪已在集水坡面計入，湖上只加淨降水，隨地形越過西岸岩檻。
      totalWater+=runoff[p]=(alpineLake(x,y) ? Math.max(0,climate(heights(),x,y).rain-500) : rain.get(id)!)*area;
    }
    else owner[p]=-1;
    levels[p]=Math.round(elevation(x,y)*10);
    if (!dry || owner[p]!>=0 || p<w || p>=size-w || !(p%w) || p%w===w-1) put(p,p);
  }
  // 水位以十分之一公尺分桶。平地沿首條回填路徑流出，避免水流兜圈。
  for (let z=0;z<queue.length;z++) {
    const bucket=queue[z];
    if (!bucket) continue;
    for (const p of bucket) {
      order.push(p);
      const x=p%w;
      for (const d of offsets) {
        const q=p+d;
        if (parent[q]===-1 && Math.abs(q%w-x)<=1) put(q,p);
      }
    }
  }
  for(let k=order.length-1;k>=0;k--) {
    const p=order[k]!, r=owner[p]!;
    if (parent[p]===p) {
      if(r>=0) {
        local[r]![source[p]!]!+=count[p]!*area;
        water[r]![source[p]!]!+=runoff[p]!;
      } else {
        if(world.isMirrorLake((p%w+.5)*step,(Math.floor(p/w)+.5)*step)) {
          lakeLand+=count[p]!*area; lakeWater+=runoff[p]!;
        } else {
          direct+=count[p]!*area; directWater+=runoff[p]!;
        }
      }
      continue;
    }
    let best=0, down=parent[p]!;
    for(let j=0;j<8;j++) {
      const q=p+offsets[j]!, fall=(levels[p]!-levels[q]!)/(j<4?1:Math.SQRT2);
      if(fall>best) { best=fall; down=q; }
    }
    parent[p]=down;
    count[down]!+=count[p]!;
    runoff[down]!+=runoff[p]!;
    const old=strongest[down]!;
    if(old<0 || runoff[old]!<runoff[p]!) strongest[down]=p;
  }

  inspect?.({order,w,area,owner,parent,runoff,count,offsets});

  // 從每個匯流口逆追流量最大的來水，標記填窪深度。需挖穿山脊的線留待人工審查。
  const tributaries=[];
  for(let p=0;p<size;p++) {
    const r=owner[p]!, mouth=strongest[p]!;
    if(r<0 || mouth<0 || count[mouth]!*area<100) continue;
    const path:[number,number][]=[lines[r]![source[p]!]!.slice() as [number,number]];
    let fill=0;
    for(let k=mouth;k>=0 && count[k]!*area>=12;k=strongest[k]!) {
      const x=(k%w+.5)*step, y=(Math.floor(k/w)+.5)*step;
      path.push([x,y]);
      fill=Math.max(fill,levels[k]!/10-elevation(x,y));
    }
    tributaries.push({r,area:count[mouth]!*area,flow:runoff[mouth]!/31557.6,fill,path:path.reverse()});
  }
  tributaries.sort((a,b)=>b.flow-a.flow);
  let diverted=0, transferred=0, outletLand=0, outletVolume=0;
  const stations=lines.map((line,r)=>{
    const distance=[0], bed=line.map(p=>elevation(...p));
    for(let i=1;i<line.length;i++) {
      const [x,y]=line[i]!, [a,b]=line[i-1]!;
      distance.push(distance[i-1]!+Math.hypot(x-a,y-b)*unit);
    }
    // 把每約五公里收到的水歸到同一段。分流前後分開計，沿程坡降用前後各五公里。
    const rows: [number,number,number,number][]=[];
    let basin=r===3 ? diverted : 0, volume=r===3 ? transferred : 0;
    if(r===4) { basin=outletLand; volume=outletVolume; }
    for(let start=0;start<line.length;) {
      let end=start;
      while(end+1<line.length && distance[end+1]!-distance[start]!<5 && !(r===0 && end===fork)) end++;
      if(r===0 && start===fork+1) { diverted=basin*share; basin-=diverted; transferred=volume*share; volume-=transferred; }
      for(let i=start;i<=end;i++) { basin+=local[r]![i]!; volume+=water[r]![i]!; }
      const mid=(start+end)>>1;
      let a=mid,b=mid;
      while(a>0 && distance[mid]!-distance[a]!<5) a--;
      while(b+1<line.length && distance[b]!-distance[mid]!<5) b++;
      const slope=(bed[a]!-bed[b]!)/(distance[b]!-distance[a]!);
      rows.push([start,+basin.toFixed(3),+slope.toFixed(5),+volume.toFixed(3)]);
      start=end+1;
    }
    // 分流水量只通過湖一次。其他流進湖裡的水與直接降水扣掉蒸發，交給西側出湖河。
    if(r===3) {
      outletLand=basin+lakeLand;
      outletVolume=volume+lakeWater+lakeRain-lakeArea*lakeEvaporation;
      if(outletVolume<=0) throw Error('鏡湖無足夠水量維持出流');
    }
    return rows;
  });
  return { stations, land, direct, fork, diverted, transferred, totalWater, directWater, lakeLand, lakeWater, lakeRain, lakeArea, outletVolume, outletLand, tributaries };
}

export function table(rows:ReturnType<typeof drainage>['stations']) {
  return '// 由 assets/map/height074/runoff.ts 產生。起點序號、等效集水面積（平方公里）、每公里落差（公尺）、年水量（千立方公尺）。\n'+
    'export const reaches: [number,number,number,number][][] = [\n'+rows.map(line=>'  '+JSON.stringify(line)+',').join('\n')+'\n];\n';
}
/** 先磨掉八方向格網的折角。河彎若使局部水流倒轉，收回偏移量再驗。 */
export function meander(path:[number,number][]) {
  const h=heights().elevation;
  const base=path.flatMap(([x,y],i):[number,number][]=>{
    if(!i) return [[x,y]];
    const [a,b]=path[i-1]!;
    return [[(a+x)/2,(b+y)/2],[x,y]];
  });
  let smooth=base;
  for(let k=0;k<10;k++) {
    const last=smooth;
    smooth=last.map(([x,y],i)=>{
      const a=last[i-1], b=last[i+1];
      return a && b ? [(a[0]+2*x+b[0])/4,(a[1]+2*y+b[1])/4] : [x,y];
    });
  }
  const bend=smooth.map(([x,y],i):[number,number]=>{
    const a=smooth[i-1],b=smooth[i+1];
    if(!a || !b)return [x,y];
    const w=.25*Math.sin(i/5)+.12*Math.sin(i/2.3);
    return [x+w*(b[1]-a[1]),y-w*(b[0]-a[0])];
  });
  for(const t of [1,.75,.5,.25,0]){
    const trail=base.map(([x,y],i):[number,number]=>i===base.length-1 ? [x,y] :
      [+(x+t*(bend[i]![0]-x)).toFixed(3),+(y+t*(bend[i]![1]-y)).toFixed(3)]);
    let prior=h(...trail[0]!);
    if(trail.every(([x,y],i)=>{
      if(!i)return true;
      const [a,b]=trail[i-1]!;
      for(let n=1;n<=8;n++){
        const z=h(a+(x-a)*n/8,b+(y-b)*n/8);
        if(z>prior+.00001) return false;
        prior=z;
      }
      return true;
    })) return trail;
  }
  throw Error('支流向上爬，請核對河床');
}

// 依匯流口認河。鏡湖西北的平坦窪地到坡降穩定處才開始畫溪。
export function tributaryTable(data:ReturnType<typeof drainage>) {
  const selections:[string,number,number,number,number][]=[
    ['銀脊南溪',0,377,626,0],['西稜溪',0,358,663,0],['北鞍溪',2,656,553,0],
    ['風切山溪',2,669,703,0],['東丘溪',1,869,923,0],['湖西溪',3,313,921,16],['南原溪',2,664,968,0],['西谷溪',4,124,1008,0],
  ];
  const rows=selections.map(([name,r,x,y,start])=>{
    const t=data.tributaries.find(t=>t.r===r && Math.hypot(t.path.at(-1)![0]-x,t.path.at(-1)![1]-y)<1);
    if(!t)throw Error(name+'的匯流口已變，請重新核對');
    return {name,r,area:+t.area.toFixed(2),flow:+t.flow.toFixed(2),path:meander(t.path.slice(start))};
  });
  return '// 由 assets/map/height074/runoff.ts 產生。流量為匯流前的年平均推估。\n'+
    'export const brooks: {name:string;r:number;area:number;flow:number;path:[number,number][]}[] = [\n'+
    rows.map(t=>'  '+JSON.stringify(t)+',').join('\n')+'\n];\n';
}
if(import.meta.main) {
  const data=drainage();
  console.log({ ...data, tributaries:data.tributaries.length, stations:data.stations.map(l=>[l.length,l[0],l.at(-1)]) });
  if(process.argv.includes('--write')) {
    const creeks=tributaryTable(data);
    await Bun.write('src/engine/landform/reaches.ts',table(data.stations));
    await Bun.write('src/engine/landform/brooks.ts',creeks);
  }
}
