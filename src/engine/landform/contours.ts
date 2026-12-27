import type { Field } from './index.ts';

export interface Contour { meters:number; path:string }
const levels = [500,1000,1500,2000,2500,3000,3500,4000,4500,5000,5500,6000] as const;

/** 等高線沿相鄰格子共用的邊內插。回傳王國座標，SVG 及 Canvas Path2D 都能直接描線。 */
export function contours(field:Field, width:number, height:number, step=12,
    meters:readonly number[]=levels): Contour[] {
  if (![width,height,step].every(n=>Number.isFinite(n) && n>0)) throw new RangeError('地圖尺寸及取樣間隔須為正數');
  const cols=Math.ceil(width/step), rows=Math.ceil(height/step);
  if ((cols+1)*(rows+1)>1_000_000) throw new RangeError('請加大等高線取樣間隔');
  const result=meters.map(n=>({meters:n,path:''}));
  let top = new Float32Array(cols+1), bottom = new Float32Array(cols+1);
  const pos=(x:number,y:number)=>Math.round(x*10)/10+' '+Math.round(y*10)/10;
  for(let j=0;j<=rows;j++){
    const y0=(j-1)*step,y1=Math.min(height,j*step);
    for(let i=0;i<=cols;i++) bottom[i]=field.elevation(Math.min(width,i*step),y1);
    if(j) for(let i=1;i<=cols;i++){
      const x0=(i-1)*step, x1=Math.min(width,i*step);
      const a=top[i-1]!,b=top[i]!,c=bottom[i]!,d=bottom[i-1]!;
      const low=Math.min(a,b,c,d), high=Math.max(a,b,c,d);
      if (low===high) continue;
      for(const line of result){
        const z=line.meters;
        if (z<=low || z>high) continue;
        const cross:string[]=[];
        if((a<z)!==(b<z)) cross.push(pos(x0+(x1-x0)*(z-a)/(b-a),y0));
        if((b<z)!==(c<z)) cross.push(pos(x1,y0+(y1-y0)*(z-b)/(c-b)));
        if((d<z)!==(c<z)) cross.push(pos(x0+(x1-x0)*(z-d)/(c-d),y1));
        if((a<z)!==(d<z)) cross.push(pos(x0,y0+(y1-y0)*(z-a)/(d-a)));
        // 鞍部四邊都有交點，依雙線性插值判定跨格的對角，不能把兩條稜線接成十字。
        if(cross.length===4 && (a-z)*(c-z)<(b-z)*(d-z)) cross.push(cross.shift()!);
        for(let k=0;k<cross.length;k+=2) {
          if(cross[k]!==cross[k+1]) line.path+='M'+cross[k]+'L'+cross[k+1];
        }
      }
    }
    [top,bottom]=[bottom,top];
  }
  return result;
}
