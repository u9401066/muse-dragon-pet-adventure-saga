import type { Pt } from '../realm.ts';

// 每格 250 公尺，偏移以 1/64 格計。三個字元記錄兩軸各 9 位元的有號差。
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export function encodeSteps(path:readonly Pt[]) {
  let code='';
  for(let j=1;j<path.length;j++){
    const [a,b]=path[j-1]!,[x,y]=path[j]!,dx=(x-a)*64,dy=(y-b)*64;
    if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.max(Math.abs(dx),Math.abs(dy))>255)throw Error('河段超出精度');
    const n=(dx+256)*512+(dy+256);
    code+=alphabet[n>>12]!+alphabet[(n>>6)&63]!+alphabet[n&63]!;
  }
  return code;
}
export function decodeSteps(x:number,y:number,code:string):Pt[]{
  const path:Pt[]=[[x,y]];
  for(let i=0;i<code.length;i+=3){
    const n=alphabet.indexOf(code[i]!)*4096+alphabet.indexOf(code[i+1]!)*64+alphabet.indexOf(code[i+2]!);
    const dx=((n>>9)-256)/64,dy=((n&511)-256)/64;
    if(dx*dx+dy*dy>2)path.push([x+dx/2,y+dy/2]);
    x+=dx; y+=dy;
    path.push([x,y]);
  }
  return path;
}
