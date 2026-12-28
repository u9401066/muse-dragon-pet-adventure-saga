import type { Pt } from '../realm.ts';

// 空車在風切河與風切山溪之間。最近的大道在對岸，回程要往上游繞過溪頭。
// 末點是調查處；淺灘沒有橋，不延伸道路碰撞。
export const windBank:Pt[]=[[780,679],[775,646],[774,646],[763,657],[735,671],[704.25,688.5],[691.75,693.25],[674,696]];

export function backFromCart(from:Pt,wet:(x:number,y:number)=>boolean):Pt[]{
  const [x,y]=from;
  if (x<672 || x>782 || y<644 || y>698) return [];
  for(let i=1;i<windBank.length;i++){
    const a=windBank[i-1]!,b=windBank[i]!,dx=b[0]-a[0],dy=b[1]-a[1];
    const t=Math.min(1,Math.max(0,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));
    const foot:Pt=[a[0]+dx*t,a[1]+dy*t];
    if (Math.hypot(x-foot[0],y-foot[1])>1.8)continue;
    for(let j=1;j<=12;j++)if(wet(x+(foot[0]-x)*j/12,y+(foot[1]-y)*j/12))return [];
    const path=[foot,...windBank.slice(0,i).reverse()];
    // 手機隔點取樣，保留每個轉彎。
    return path.flatMap((p,n)=>{
      const next=path[n+1]??p;
      return [p,[(p[0]+next[0])/2,(p[1]+next[1])/2] as Pt];
    });
  }
  return [];
}
