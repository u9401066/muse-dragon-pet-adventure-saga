import { drainage } from './runoff.ts';
import { alphabet, incision } from '../../../src/engine/landform/incision.ts';
import { realm } from '../../../src/ui/realm.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { channels, feeders } from '../../../src/engine/landform/streams.ts';

// 離線以原坡面的最陡下降方向找支溝，谷頭窄，坡腳漸寬。只存相對下切量。
// 兩個採樣點相隔 500 公尺。坡底、湖岸與已有測量剖面的地點保持原高。
const world=realm(), height=heights(undefined,'beforeSpurs').elevation;
const cols=600, n=cols*840;
const z=new Float32Array(n), cut=new Float32Array(n);
const ease=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v);
for(let i=0;i<n;i++)z[i]=height(i%cols*2, Math.floor(i/cols)*2);

function gradient(p:number){
  const a=z[p+1]!-z[p-1]!, b=z[p+cols]!-z[p-cols]!;
  return [a,b,Math.hypot(a,b)] as const;
}
// 山麓與原測點交疊處，保留峰頂、運糧古道兩側的稜肩。
const crests=[[913,475],[1041,470],[579,395],[265,475],[705,423],[626,409],[485,1095],[315,1195]] as const;
function protect(x:number,y:number){
  if(y>1260 || (x>714 && x<825 && y>1044 && y<1156))return 0;
  const buffer=(d:number)=>ease((d-5)/7);
  let keep=1;
  for(const [a,b] of crests)keep*=buffer(Math.hypot(x-a,y-b));
  return keep*buffer(world.verge(x,y,13))*buffer(world.rivers.near(x,y,13)?.d??13)
    *buffer(channels.near(x,y,13)?.d??13)*buffer(feeders.near(x,y,13)?.d??13)
    *buffer(world.coast.near(x,y,13)?.d??13)
    *buffer(Math.hypot(x-768,y-378)-10)*buffer(Math.hypot(x-405,y-1150)-5)
    *buffer(Math.hypot(x-512,y-274)-9)*buffer(Math.hypot(x-645,y-400)-12) // 兩處雪崩起滑面
    *buffer(Math.hypot(x-655,y-452)-12)*buffer(Math.hypot(x-640,y-471)-18) // 穀窖往王城河的排水谷
    *buffer(Math.hypot(x-582,y-543)-12) // 石磨舊村的雪槽與坡腳緩臺
    *buffer(Math.hypot(x-1055,y-555)-5);
}

// 分散取樣谷頭。種子只決定從哪裡開始找，河谷朝向完全由高程決定。
let seed=3347;
function pick(){seed=Math.imul(1664525,seed)+1013904223>>>0;return seed/4294967296;}
for(let pass=0;pass<2;pass++){
  for(let v=50;v<630;v+=9)for(let u=30;u<560;u+=9){
    let x=u+pick()*9,y=v+pick()*9;
    const length=9+pick()*22, strength=.62+.38*pick();
    for(let d=0;d<length;d++){
      const p=Math.round(y)*cols+Math.round(x);
      if(z[p]!<180 || z[p]!>4600)break;
      const [a,b,slope]=gradient(p);
      if(slope<12)break;
      const t=d/length, width=1.5+2.6*t;
      const depth=strength*ease(d/4)*ease((length-d)/6);
      for(let j=Math.floor(y-width);j<=y+width;j++)for(let i=Math.floor(x-width);i<=x+width;i++){
        const k=j*cols+i,r=Math.hypot(i-x,j-y)/width;
        if(r<1)cut[k]=Math.max(cut[k]!,depth*(1-r)**1.6);
      }
      x-=a/slope;y-=b/slope;
    }
  }
}

// 以局部落差限制刻深，平地不造溝。格值每級 3 公尺。連續空格省略。
const depths=new Uint8Array(640*cols);
for(let j=0;j<640;j++){

  for(let i=0;i<cols;i++){
    const p=j*cols+i, h=z[p]!, slope=gradient(p)[2];
    const weight=ease((h-230)/340)*ease((3900-h)/1100)*ease((slope-18)/42);
    const depth=weight && cut[p] ? Math.min(184,1.96*slope)*weight*cut[p]!*protect(i*2,j*2) : 0;
    depths[p]=Math.round(depth/3)*3;
  }
}
function reduceDepth(p:number,w:number){
  const center=Math.floor(p/(2*w))*cols+Math.floor(p%w/2);
  for(let j=-1;j<=2;j++)for(let i=-1;i<=2;i++){
    const k=center+j*cols+i;
    depths[k]=Math.floor(depths[k]!*.22)*3;
  }
}
// 每格 250 公尺及其錯開半格的格點各驗一次。溝尾若成了新的窪地，
// 在附近四個內插格的範圍內縮短切深，再檢查上游是否仍有出口。
for(const offset of [.5,0]){
  const initial=new Float32Array(n*4), active:number[]=[];
  for(let y=90;y<1276;y++)for(let x=5;x<1195;x++){
    if(!incision(x+offset,y+offset,depths))continue;
    const p=y*1200+x;
    initial[p]=height(x+offset,y+offset);
    active.push(p);
  }
  const neighbours=[1,-1,1199,-1199,1200,-1200,1201,-1201];
  for(const p of active)for(const d of neighbours)if(!initial[p+d]){
    initial[p+d]=height((p+d)%1200+offset,Math.floor((p+d)/1200)+offset);
  }
  const surface=initial.slice();
  for(let pass=0;pass<30;pass++){
    let count=0;
    for(const p of active){
      const h=initial[p]!;
      surface[p]=h-incision(p%1200+offset,Math.floor(p/1200)+offset,depths)*ease((h-180)/220)*ease((4100-h)/300);
    }
    for(const p of active){
      if(surface[p]===initial[p])continue;
      if(neighbours.some(d=>surface[p+d]!<surface[p]!-.1))continue;
      count++;
      reduceDepth(p,1200);
    }
    if(!count)break;
    if(pass===29)throw Error('尚有未排出的沖溝 '+count);
  }
}
// 坡腳接到既有窪地時，低鄰格未必能排走水。保留原來的溢流高度，
// 只讓有一條連續下坡到海、湖或既有水道的格子下切。
drainage(1,({levels,w})=>{
  const active:number[]=[],start=new Float64Array(levels.length);
  for(let p=0;p<levels.length;p++){
    const x=p%w+.5,y=Math.floor(p/w)+.5;
    if(!incision(x,y,depths))continue;
    start[p]=height(x,y);active.push(p);
  }
  const surface=levels.slice(), offsets=[1,-1,w-1,w,w+1,-w+1,-w,-w-1];
  for(let pass=0;pass<40;pass++){
    let count=0;
    for(const p of active){
      const h=start[p]!,cut=incision(p%w+.5,Math.floor(p/w)+.5,depths)*ease((h-180)/220)*ease((4100-h)/300);
      surface[p]=cut ? Math.round(10*(h-cut)) : levels[p]!;
    }
    for(const p of active){
      if(surface[p]!>=levels[p]!)continue;
      const lower=offsets.some(d=>surface[p+d]!<surface[p]!);
      if(lower && Math.round(start[p]!*10)===levels[p])continue;
      count++;
      reduceDepth(p,w);
    }
    if(!count)break;
    if(pass===39)throw Error('未能維持原溢流高度');
  }
},0,'beforeSpurs');
const rows:[number,number,string][]=[];
for(let j=0;j<640;j++){
  let first=0,line='';
  for(let i=0;i<cols;i++){
    const value=depths[j*cols+i]!/3;
    if(!value && !line)continue;
    if(!line)first=i;
    line+=alphabet[value]!;
    if(line.endsWith('000000') || i===cols-1){
      rows.push([j,first,line.replace(/0+$/,'')]);line='';
    }
  }
}
await Bun.write('src/engine/landform/spur-depths.json',JSON.stringify(rows)+'\n');
