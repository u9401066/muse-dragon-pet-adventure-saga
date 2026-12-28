import type { Pt, Shape } from '../realm.ts';

const { hypot, min, max, sin } = Math;
const clamp = (n:number, a=0, b=1) => min(b,max(a,n));
const smooth = (n:number) => { const t=clamp(n); return t*t*(3-2*t); };

/** 把粗折線補成平滑的彎路：Catmull-Rom 取樣，再加一點蜿蜒；靠近 still 的地方不晃，站口才對得準 */
export function wind(line: readonly Pt[], seed: number, amp: number, still: readonly Pt[], closed = false): Pt[] {
  // 先抽稀：原圖每 10 單位一點，直接放大會看到折角
  const src: Pt[] = [line[0]!];
  for (const p of line) { const q = src.at(-1)!; if (hypot(p[0] - q[0], p[1] - q[1]) > 9) src.push(p); }
  if (!closed) { if (src.length > 1) src.pop(); src.push(line.at(-1)!); }
  const n = src.length, at = (i: number) => (closed ? src[(i + n) % n]! : src[clamp(i, 0, n - 1)]!), out: Pt[] = [];
  let gone = 0;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], len = hypot(c[0] - b[0], c[1] - b[1]) || 1, steps = Math.ceil(len / 1.1);
    for (let j = 0; j < steps; j++) {
      const t = j / steps, q = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      const x = q(0), y = q(1), s = gone + len * t, near = still.length ? min(...still.map((p) => hypot(p[0] - x, p[1] - y))) : 99;
      const off = amp * smooth(near / 9) * (1.5 * sin(s / 13 + seed) + 0.8 * sin(s / 5.3 + seed * 2.7));
      out.push([x - ((c[1] - b[1]) / len) * off, y + ((c[0] - b[0]) / len) * off]);
    }
    gone += len;
  }
  if (!closed) out.push(src.at(-1)!);
  return out;
}

/** 高程、行走與橋位共用同一條河心和湖岸，避免原圖與實景的彎道錯位。 */
export function watercourses(shape:Shape) {
  const lake=wind(shape.lake,5,.35,[],true);
  const rivers=shape.rivers.map((r,i)=>wind(r,i*3.1+2,.8,[]));
  // 原圖的分流點在墨水河上。兩條水道各自蜿蜒後，用主流最近的河心接回，不移動橋位。
  const branch=rivers[3], main=rivers[0];
  if(branch && main){
    const [x,y]=branch[0]!;
    let join=branch[0]!, gap=Infinity;
    for(const p of main) {
      const d=(x-p[0])**2+(y-p[1])**2;
      if(d<gap){ gap=d; join=p; }
    }
    if(gap>0) branch.unshift(join);
    // 入湖分流要朝下游漸次分開。第一格不能先橫過河岸再直角向南。
    if(gap>0 && branch.length>=6){
      const [a,b]=join,[u,v]=branch[4]!,[c,d]=branch[1]!;
      for(let j=1;j<4;j++){
        const t=j/4,s=1-t;
        const q=(x:number,y:number,z:number)=>x*s*s+y*t*t+2*z*s*t;
        branch[j]=[q(a,u,c),q(b,v,d)];
      }
    }
  }
  // 四段近直河谷各試 120 條候選，比較刻槽前坡面與近直長度。
  // 坐標鎖定試算時的上下游，若底圖改線不將舊偏移量套到別處。
  const reaches=[
    [254.194,812.182,229.054,836.506,.9],
    [1020.340,1048.638,1046.245,1043.476,.9],
    [667.478,567.369,679.606,596.779,.9],
    [329.437,865.312,325.632,891.885,-.9],
  ] as const;
  reaches.forEach(([ax,ay,bx,by,shift],n)=>{
    const line=rivers[n];
    if(!line)return;
    const at=(x:number,y:number)=>line.findIndex(([u,v])=>hypot(x-u,y-v)<.01);
    const a=at(ax,ay),b=at(bx,by);
    if(a<1 || b<=a+1 || b+1>=line.length)return;
    const old=line.slice();
    for(let i=a+1;i<b;i++){
      const [x,y]=old[i]!,[u,v]=old[i-2]!,[w,t]=old[i+2]!;
      const len=hypot(w-u,t-v);
      if(!len)continue;
      const f=(i-a)/(b-a), k=shift*16*f*f*(1-f)*(1-f)/len;
      line[i]=[x+(t-v)*k,y-(w-u)*k];
    }
  });
  return {lake,rivers};
}
