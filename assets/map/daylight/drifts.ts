import { sample } from '../../../src/engine/realm.ts';
import { driftAt } from '../road051/transition.ts';

const { floor, sin } = Math;

/** 把地磚原有的積雪取樣細分。只在融雪帶增加露草與殘雪之間的反差。
 * 每磚往外多畫兩格，雜訊與風向依世界座標取樣，跨磚、折返都不換位置。 */
export function drifts(mask:HTMLCanvasElement, h:CanvasRenderingContext2D, X:number,Y:number,
  tile:number, near:readonly number[][]) {
  const unit=4, n=tile/unit+4, step=tile/8;
  mask.width=mask.height=n;
  const m=mask.getContext('2d')!, d=m.createImageData(n,n);
  for(let j=0;j<n;j++){
    const v=(j-1.5)*unit, y=Y+v, iy=floor(v/step+.5), b=v/step+.5-iy;
    for(let i=0;i<n;i++){
      const u=(i-1.5)*unit, x=X+u, ix=floor(u/step+.5), a=u/step+.5-ix;
      const at=iy*10+ix;
      const top=near[at]![0]!*(1-a)+near[at+1]![0]!*a;
      const bottom=near[at+10]![0]!*(1-a)+near[at+11]![0]!*a;
      const s=top*(1-b)+bottom*b;
      if(s<=0)continue;
      if(s>=1){ d.data[4*(j*n+i)+3]=255; continue; }
      // 背風長草先攔住雪，向陽草尖連片露出。風痕從草坡延伸到路肩，
      // 小顆粒只用來打散邊緣，避免半雪帶整面像撒了一層鹽。
      const lee=2.6*(driftAt(x,y)-.5);
      const tuft=.46*sin(x/10+y/9)+1.12*(sample(x,y,92)-.5);
      d.data[4*(j*n+i)+3]=255*(s+1.76*s*(1-s)*(lee+tuft));
    }
  }
  m.putImageData(d,0,0);
  h.imageSmoothingEnabled=true;
  h.imageSmoothingQuality='high';
  h.drawImage(mask,X-2*unit,Y-2*unit,n*unit,n*unit);
}
