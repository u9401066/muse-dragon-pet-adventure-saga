// 單獨在各溪四周取地形，僅以外框排水，不能拿溪心當作格網的排水邊界。
import { heights } from '../../../src/engine/landform/index.ts';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import { Lines, type Pt } from '../../../src/engine/realm.ts';
import kingdom from '../../../src/content/maps/kingdom.json';
const unit=kingdom.geo.kmPerUnit;
const distance=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function released(path:Pt[],step:number,shift:number){
  const xs=path.map(p=>p[0]),ys=path.map(p=>p[1]);
  const margin=5/unit, start=(v:number[])=>Math.floor((Math.min(...v)-margin)/step)*step+step*shift;
  const x0=start(xs), y0=start(ys);
  const w=Math.ceil((Math.max(...xs)+margin-x0)/step)+1,h=Math.ceil((Math.max(...ys)+margin-y0)/step)+1;
  const at=(i:number):Pt=>[x0+(i%w)*step,y0+Math.floor(i/w)*step];
  const index=(p:Pt)=>Math.round((p[0]-x0)/step)+w*Math.round((p[1]-y0)/step);
  const z=heights().elevation, levels=new Int32Array(w*h), next=new Int32Array(w*h).fill(-1);
  const buckets:number[][]=[];
  const offsets=[1,-1,w,-w,w+1,-w-1,w-1,1-w];
  function add(i:number,parent:number){
    next[i]=parent;
    const level=levels[i]=Math.max(levels[parent]!,levels[i]!);
    (buckets[level]??=[]).push(i);
  }
  for(let i=0;i<w*h;i++){
    levels[i]=Math.round(z(...at(i))*10);
    if(i<w || i>=w*(h-1) || i%w===0 || i%w===w-1)add(i,i);
  }
  for(let k=0;k<buckets.length;k++){
    if(!buckets[k])continue;
    for(const i of buckets[k]!)for(const d of offsets)if(next[i+d]===-1)add(i+d,i);
  }
  // 同高時沿回填次序出流，否則往八鄰格最陡的下降方向。
  function down(i:number){
    let best=0, target=next[i]!;
    for(const d of offsets){
      const fall=(levels[i]!-levels[i+d]!)/(Math.abs(d)===1||Math.abs(d)===w?1:Math.SQRT2);
      if(fall>best){best=fall;target=i+d;}
    }
    return target;
  }
  const line=new Lines([path]);
  let length=0, n=0, escaped=0, worst=0;
  // 不取匯流前最後三公里，避免把自然流入主河當成偏離溪床。
  for(let j=path.length-2;j>=0;j--){
    length+=distance(path[j]!,path[j+1]!)*unit;
    if(length<3)continue;
    n++;
    let p=index(path[j]!), km=0;
    while(km<3){
      const q=down(p);
      if(q===p)throw Error('取樣範圍不足');
      km+=distance(at(p),at(q))*unit;
      p=q;
    }
    const d=(line.near(...at(p),5/unit)?.d??Infinity)*unit;
    if(d>.5)escaped++;
    worst=Math.max(worst,d);
  }
  return {n,escaped,worst};
}

export function verifyBrooks(step:number,shift=.5){
  return brooks.map(({name,path})=>({name,...released(path,step,shift)}));
}
if(import.meta.main){
  // 格心與平移半格的格點都要檢查，避免水流剛好沿著網格線。
  for(const step of [1,.5])for(const shift of [.5,0]){
    for(const b of verifyBrooks(step,shift)){
      console.log(`${step*unit*1000} 公尺${shift?'格心':'格點'}　${b.name}　偏離 ${b.escaped}/${b.n}（${(b.escaped/b.n*100).toFixed(2)}%），最遠 ${Math.round(b.worst*1000)} 公尺`);
      if(!b.n || b.escaped/b.n>=.05)process.exitCode=1;
    }
  }
}
