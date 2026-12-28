/** 離線複算。預設 250 公尺，另加 --fine 比較 125 公尺。只輸出，不搬動路網。 */
import { tarnCenter } from '../../../../src/engine/landform/alpine.ts';
import { section } from '../../../../src/engine/landform/river.ts';
import { length, type Pt } from '../../../../src/engine/realm.ts';
import { drainage } from '../../height074/runoff.ts';
import { world, z, unit } from './routes.ts';

const step=process.argv.includes('--fine') ? .5 : 1;
drainage(step,({w,count,area,runoff,parent,levels,offsets})=>{
  const index=([x,y]:Pt)=>Math.floor(y/step)*w+Math.floor(x/step);
  const point=(i:number):Pt=>[(i%w+.5)*step,(Math.floor(i/w)+.5)*step];
  const path:Pt[]=[], shared:Pt[]=[];
  let deepest=0, at:Pt|undefined;
  for(let p=index(tarnCenter);;p=parent[p]!) {
    const q=point(p);
    path.push(q);
    if(world.verge(...q,2)<0)shared.push(q);
    const fill=levels[p]!/10-z(...q);
    if(fill>deepest){deepest=fill;at=q;}
    if(parent[p]===p)break;
  }
  console.log('湖心到終點',{km:length(path)*unit,end:path.at(-1),deepest,at,shared});

  // 沿原試線橫切的緯度，找出附近流量最大的格。取上下游各六格或十二格估河坡。
  for(const [x,y] of [[883.5,1128.5],[884.5,1135.3],[892.5,1171.5]] as const){
    const center=index([x,y]);
    let p=center;
    for(let j=-2/step;j<=2/step;j++)if(runoff[center+j]!>runoff[p]!)p=center+j;
    const rows=[point(p)];
    let upstream=p,downstream=p;
    for(let i=0;i<6/step;i++){
      const a=offsets.map(d=>upstream+d).filter(q=>parent[q]===upstream)
        .sort((u,v)=>runoff[v]!-runoff[u]!)[0];
      if(a===undefined||parent[downstream]===downstream)throw Error('測段長度不足');
      upstream=a;downstream=parent[downstream]!;
      rows.unshift(point(upstream));rows.push(point(downstream));
    }
    const fall=(levels[upstream]!-levels[downstream]!)/10/(length(rows)*unit);
    if(fall<=0)throw Error('河段過平，須另量水位');
    console.log('候選過水位置',{center:point(p),from:rows[0],to:rows.at(-1),
      ...section(count[p]!*area,fall,runoff[p]!)});
  }
});
