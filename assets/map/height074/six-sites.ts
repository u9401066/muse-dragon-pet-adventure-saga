import { crater, rimRadius } from '../../../src/engine/landform/south.ts';
// 六處標記使用 1200 × 1680 的王國座標。由格心追到首條已知河道或海岸。
import { heights } from '../../../src/engine/landform/index.ts';
import { coastalRelief } from '../../../src/engine/landform/coastal-valleys.ts';
import type { FlowGrid } from './runoff.ts';

const sites = [
  [350.4,327.6,-1], [380.4,616.56,0], [777.6,628.32,2],
  [927.6,404.88,-1], [901.2,1147.44,-1], [146.4,732.48,-1],
  [797,610,1], // 風切分水嶺東坡對照
] as const;

export function sixSites(grid:FlowGrid,step:number) {
  const {w,levels,parent,owner}=grid;
  const h=heights().elevation;
  const xy=(k:number)=>[(k%w+.5)*step,(Math.floor(k/w)+.5)*step] as const;
  const outlets=sites.map(([x,y,river])=>{
    let k=Math.floor(y/step)*w+Math.floor(x/step);
    for(let n=0;parent[k]!==k;n++){
      if(n>=parent.length)throw Error('排水循環');
      k=parent[k]!;
    }
    const [u,v]=xy(k);
    if(owner[k]!==river || (river===-1 && (
      (x<200 && u>120) || (x>800 && y>1000 && u<1000) || (y<500 && v>=y)
    )))throw Error('流向改變 '+[x,y]+' → '+[u,v]);
    return [u,v];
  });
  // 只查修形帶。未變動的低地本來就有小窪地，填窪差不等於水深。
  let fill=0, worst=[0,0];
  for(const [a,b,c,d] of [[270,250,410,360],[300,570,375,645],[850,290,990,435],
    [845,1115,935,1195],[80,680,210,785]] as const){
    for(let j=b/step;j<d/step;j++)for(let i=a/step;i<c/step;i++){
      const k=j*w+i,[x,y]=xy(k);
      if(coastalRelief(x,y,100)===100)continue;
      const rise=levels[k]!/10-h(x,y);
      if(rise>fill){ fill=rise; worst=[x,y]; }
    }
  }
  if(fill>.1)throw Error('修形帶出現窪地 '+worst+' 回填 '+fill+' 公尺');
  return {outlets,fill,worst,school:schoolDrainage(grid,step)};
}

// 坑外集水沿外坡排走。坑內兩側的沖溝在南口匯合，操練草場不穿溪。
// 峰頂格有機會落到稜線另一面，外圍取距坑緣 1.25 公里以上再驗。
function schoolDrainage(g:FlowGrid,step:number) {
  const {parent,w,count,area,levels}=g;
  const [cx,cy]=crater.center;
  const n=40/step, size=2*n;
  const points=new Uint8Array(size*size);
  const offset=(x:number,y:number)=>Math.floor(x/step)+n+size*(Math.floor(y/step)+n);
  let closest=Infinity,west=false,east=false,exit=false;
  const h=heights().elevation;
  for(let j=-n;j<n;j++)for(let i=-n;i<n;i++){
    const x=(i+.5)*step,y=(j+.5)*step,r=Math.hypot(x,y);
    const k=(cy/step+j)*w+cx/step+i;
    const d=r-rimRadius(Math.atan2(y,x));
    points[offset(x,y)]=d<0?1:d>=5?2:0;
    if(r<16 && levels[k]!/10-h(cx+x,cy+y)>.11)throw Error('校場內坡積水 '+[x,y]);
    if(count[k]!*area<12)continue;
    closest=Math.min(closest,r);
    if(Math.abs(y)<1 && r<15){if(x<0)west=true;else east=true;}
    if(y>29 && y<31 && Math.abs(x)<3)exit=true;
  }
  for(let j=-n;j<n;j++)for(let i=-n;i<n;i++){
    if(points[i+n+size*(j+n)]!==2)continue;
    let k=(cy/step+j)*w+cx/step+i;
    for(let steps=0;steps<points.length;steps++){
      if(k===parent[k])break;
      k=parent[k]!;
      const x=(k%w+.5)*step-cx,y=(Math.floor(k/w)+.5)*step-cy;
      if(Math.max(Math.abs(x),Math.abs(y))>=40)break;
      if(points[offset(x,y)]===1)throw Error('外側水路越過坑緣 '+[i,j]);
    }
  }
  if(closest<8 || !west || !east || !exit)throw Error('校場排水路線改變');
  return {clearanceKm:closest*Math.sqrt(area)/step,west,east,exit};
}
