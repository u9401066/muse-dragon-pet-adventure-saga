// 離線盤點匯流口。只印結果，確認採用後才在 runoff.ts 選線並重建點列。
import { HALF, Lines, length, type Pt } from '../../../src/engine/realm.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { brooks } from '../../../src/engine/landform/brooks.ts';
import { outletHalf, outletPath } from '../../../src/engine/landform/outlet.ts';
import { southRidge } from '../../../src/engine/landform/south.ts';
import { spurs } from '../../../src/engine/landform/spurs.ts';
import { realm } from '../../../src/ui/realm.ts';
import { drainage, meander, share } from './runoff.ts';

type Basin = ReturnType<typeof drainage>;
type Inlet = Basin['tributaries'][number];
const world=realm(), km=world.k.geo.kmPerUnit, {elevation}=heights();
const rivers=[...world.rivers.lines.slice(0,4),outletPath];
const ridges=new Lines([southRidge,...spurs.map(line=>line.map(([x,y]):Pt=>[x,y]))]);
const sites=[...world.stops,...world.stations,...(world.k.later??[]),world.k.finale];
const mouth=(t:Inlet)=>t.path.at(-1)!;
const distance=([x,y]:Pt,[a,b]:Pt)=>Math.hypot(x-a,y-b);
const point=(p:Pt)=>p.map(Math.round).join(',');
const show=(n:number)=>n.toFixed(2);

function turn(a:Pt,b:Pt,c:Pt){
  const x=b[0]-a[0], y=b[1]-a[1], u=c[0]-b[0], v=c[1]-b[1];
  return Math.atan2(Math.abs(x*v-y*u),x*u+y*v)*180/Math.PI;
}

function inspect(t:Inlet){
  const selected=brooks.find(b=>b.r===t.r && !distance(b.path.at(-1)!,mouth(t)));
  // 已畫的用實際折線（湖西溪截掉了源頭窪地）。擬線失敗時仍逐段量原格網路徑。
  let path=t.path;
  if(selected) path=selected.path;
  else try { path=meander(t.path); }
  catch(error) {
    if(!(error instanceof Error) || error.message!=='支流向上爬，請核對河床') throw error;
  }
  const river=rivers[t.r]!, center=new Lines([river]), half=t.r===4 ? outletHalf : HALF.river;
  const end=river.findIndex(p=>!distance(p,mouth(t)));
  if(end<0) throw Error('匯流口已離開原河心');
  const next=river[end+1];
  let road=50, town=Infinity, name='', overlap=0, rise=0, fog=false, crest=false, reverse=false;
  const source=elevation(...path[0]!);
  let last=source;
  for(const [i,[x,y]] of path.entries()){
    const [a,b]=path[Math.max(0,i-1)]!;
    const after=path[i+1]??next;
    if(i && after && turn([a,b],[x,y],after)>=179.99) reverse=true;
    const step=Math.hypot(x-a,y-b)/8;
    for(let j=i?1:8;j<=8;j++){
      const u=a+(x-a)*j/8,v=b+(y-b)*j/8,z=elevation(u,v);
      if(z>last+.00001) rise+=z-last;
      last=z;
      road=Math.min(road,world.verge(u,v,Math.max(1,road)));
      for(const s of sites){
        const d=Math.hypot(s.at[0]-u,s.at[1]-v);
        if(d<town) { town=d; name=s.name; }
      }
      if(world.fade(u,v)>0) fog=true;
      if(center.near(u,v,half)) overlap+=step;
      // 最近的取樣點與真正交叉點相距至多半步。靠稜線者另看高程剖面。
      if(ridges.near(u,v,step/2+.00001)) crest=true;
    }
  }
  const len=length(path)*km, drop=source-last;
  const warnings=[rise && '逆坡',road<=3 && '近路',town<=8 && '近聚落',fog && '白霧',
    crest && '近稜線',reverse && '折返',overlap*km>len/4 && '貼河'].filter(Boolean);
  const angle=next ? Math.round(turn(path.at(-2)!,mouth(t),next)) : '—';
  console.log([t.r, point(mouth(t)),selected?.name??'待審',show(t.area),show(t.flow),show(t.fill),
    show(len),show(drop),show(drop/len),show(rise),road===50?'≥50':show(road),name+show(town),
    show(overlap*km),angle,warnings.join('、')||'—'].join(' | '));
}

// 不同格距可能把相鄰的兩支併成一支。源頭、匯流口各限五公里，同河再比總位移。
function match(t:Inlet,data:Basin){
  let best:Inlet|undefined, cost=Infinity;
  for(const a of data.tributaries){
    if(t.r!==a.r) continue;
    const up=distance(t.path[0]!,a.path[0]!)*km, down=distance(mouth(t),mouth(a))*km;
    if(Math.max(up,down)<=5 && up+down<cost) { best=a; cost=up+down; }
  }
  return best ? [point(mouth(best)),show(best.area),show(best.flow)].join('／') : '—';
}

function summary(step:number,d:Basin){
  const outlets=d.tributaries.filter(t=>t.r===4).map(t=>point(mouth(t)));
  console.log(step*km*1000+' 公尺，共 '+d.tributaries.length+' 處，出湖河 '+outlets.join('、')+
    '。墨水河分岔前集水 '+show(d.diverted/share)+' 平方公里，分流 '+show(d.transferred/31557.6)+
    '，出湖 '+show(d.outletVolume/31557.6)+' 立方公尺／秒。');
}

if(import.meta.main){
  const base=drainage();
  summary(1,base);
  console.log('河序 | 匯流口 | 溪名 | 面積 | 流量 | 填窪 | 長度 | 落差 | 坡降 | 累積逆升 | 路肩 | 最近地點 | 幹流內長度 | 夾角 | 提醒');
  base.tributaries.forEach(inspect);
  if(process.argv.includes('--grids')){
    const fine=drainage(.5), coarse=drainage(2);
    summary(.5,fine);
    summary(2,coarse);
    console.log('河序 | 250 公尺匯流口 | 125 公尺匯流口／面積／流量 | 500 公尺匯流口／面積／流量');
    for(const t of base.tributaries) console.log([t.r,point(mouth(t)),match(t,fine),match(t,coarse)].join(' | '));
  }
}
