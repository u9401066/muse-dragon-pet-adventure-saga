// 從坡面離線計算的支溝深度。三次 B 樣條的權重非負，內插不會在溝邊冒出新山頭。
import rows from './spur-depths.json';

export const alphabet='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const grid=new Uint8Array(600*640);
for(const [j,i,line] of rows as [number,number,string][]){
  for(let k=0;k<line.length;k++)grid[j*600+i+k]=alphabet.indexOf(line[k]!)*3;
}
function blend(grid:Uint8Array,p:number,t:number,s:number){
  return (grid[p-1]!*s*s*s+grid[p]!*(4-6*t*t+3*t*t*t)+
    grid[p+1]!*(4-6*s*s+3*s*s*s)+grid[p+2]!*t*t*t)/6;
}
export function incision(x:number,y:number,source=grid){
  if(y<90||y>=1276||x<4||x>=1196)return 0;
  const i=Math.floor(x/2),j=Math.floor(y/2),u=x/2-i,v=y/2-j,w=1-v,p=j*600+i;
  return (blend(source,p-600,u,1-u)*w*w*w+blend(source,p,u,1-u)*(4-6*v*v+3*v*v*v)
    +blend(source,p+600,u,1-u)*(4-6*w*w+3*w*w*w)+blend(source,p+1200,u,1-u)*v*v*v)/6;
}
