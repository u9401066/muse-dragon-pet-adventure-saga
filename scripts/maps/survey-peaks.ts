import { heights } from '../../src/engine/landform/index.ts';
import { beacon } from '../../src/engine/landform/towers.ts';
import kingdom from '../../src/content/maps/kingdom.json';
import type { Pt } from '../../src/engine/realm.ts';

/** 從高到低把山頭併在一起。某峰第一次與更高峰相連處就是關鍵鞍部。離線計算，不在手機排序整張地圖。 */
export function surveyPeaks(){
  const [width,height]=kingdom.size as [number,number], size=width*height;
  const field=heights(), z=new Float64Array(size), parent=new Int32Array(size).fill(-1), order:number[]=[];
  const site=(i:number):Pt=>[i%width,Math.floor(i/width)];
  const light=Math.round(beacon[1])*width+Math.round(beacon[0]);
  for(let i=0;i<size;i++){
    // 七層石塔的島頂不在格點上，保留實際測點。
    z[i]=field.elevation(...(i===light ? beacon : site(i)));
    if(z[i]!>0)order.push(i);
  }
  order.sort((a,b)=>z[b]!-z[a]!);
  function root(i:number){
    while(i!==parent[i]){parent[i]=parent[parent[i]!]!;i=parent[i]!;}
    return i;
  }
  const peaks: {at:Pt; saddle:Pt|null; higher:Pt|null}[]=[];
  function save(peak:number,saddle:number|null,higher:number|null=null){
    if(z[peak]!-(saddle===null?0:z[saddle]!)>=20)
      peaks.push({at:peak===light ? beacon : site(peak),saddle:saddle===null?null:site(saddle),higher:higher===null?null:higher===light?beacon:site(higher)});
  }
  const offsets=[-1,1,width,width-1,width+1,-width,-width-1,-width+1];
  for(const i of order){
    parent[i]=i;
    for(const d of offsets){
      const j=i+d;
      if(j<0 || j>=size || parent[j]!<0 || Math.abs(i%width-j%width)>1)continue;
      let a=root(i),b=root(j);
      if(a===b)continue;
      if(z[b]!>z[a]!) [a,b]=[b,a];
      save(b,i,a);parent[b]=a;
    }
  }
  for(const i of order) if(i===parent[i]) save(i,null);
  return peaks.sort((a,b)=>field.elevation(...b.at)-field.elevation(...a.at));
}
if(import.meta.main){
  const peaks=surveyPeaks();
  console.log('全境地形高點',peaks.length);
  if(process.argv.includes('--write')) await Bun.write('src/engine/landform/summits.json',JSON.stringify(peaks,null,0)+'\n');
}
