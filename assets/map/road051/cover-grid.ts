/** 地表遮罩每磚八格，四邊各多取一格。草葉、暈色、落葉與水色共用格心，
 * 伸入鄰磚的樹影照原座標取樣，不能夾到本磚邊界。所有座標都是世界像素。 */
export function coverGrid(X:number,Y:number,tile:number,cover:(x:number,y:number)=>number[]) {
  const step=tile/8, N=10, near:number[][]=[], outer=new Map<number,number[]>();
  const read=(i:number,j:number)=>cover(X+(i-.5)*step,Y+(j-.5)*step);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)near.push(read(i,j));
  const node=(i:number,j:number)=>{
    if(i>=0 && i<N && j>=0 && j<N)return near[j*N+i]!;
    const key=j*65536+i;
    let value=outer.get(key);
    if(!value)outer.set(key,value=read(i,j));
    return value;
  };
  const at=(x:number,y:number)=>{
    const u=(x-X)/step+.5, v=(y-Y)/step+.5, i=Math.floor(u), j=Math.floor(v);
    const a=u-i,b=v-j, nw=node(i,j),ne=node(i+1,j),sw=node(i,j+1),se=node(i+1,j+1);
    const mix:number[]=[];
    for(let k=0;k<nw.length;k++)mix.push((nw[k]!*(1-a)+ne[k]!*a)*(1-b)+(sw[k]!*(1-a)+se[k]!*a)*b);
    return mix;
  };
  return {step,N,near,at};
}
