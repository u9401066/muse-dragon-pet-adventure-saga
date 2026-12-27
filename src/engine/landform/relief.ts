import type { Pt } from '../realm.ts';
import { crater, saddle as pass, southRidge, rimRadius } from './south.ts';

const [cx,cy]=crater.center;
// 只把稜線的岩面視為絕壁。中段埡口沿山脊的法線跨越，兩側仍然有山腳。
const walls=[
  [...southRidge.slice(0,3),[pass[0]-6,pass[1]+4.5] as Pt],
  [[pass[0]+6,pass[1]-4.5] as Pt,...southRidge.slice(3)],
].flatMap(path=>path.slice(1).map(([x,y],i)=>{
  const [a,b]=path[i]!,dx=x-a,dy=y-b;
  return {a,b,dx,dy,scale:1/(dx*dx+dy*dy),left:a-8,right:x+8};
}));

/** 同時給地色、峭壁物件及腳點。0.3 起有岩地，超過 0.5 為岩壁。 */
export function rockFace(x:number,y:number){
  if(y<1087 || y>1203) return 0;
  if(x>=317 && x<=493){
    let best=64;
    for(const s of walls){
      if(x<s.left || x>s.right) continue;
      const u=x-s.a,v=y-s.b;
      const t=Math.min(1,Math.max(0,(u*s.dx+v*s.dy)*s.scale));
      best=Math.min(best,(u-t*s.dx)**2+(v-t*s.dy)**2);
    }
    return 1-Math.sqrt(best)/8;
  }
  const dx=x-cx,dy=y-cy;
  if(Math.abs(dx)>40 || Math.abs(dy)>40) return 0;
  const r=Math.sqrt(dx*dx+dy*dy);
  if(r<20 || r>40) return 0;
  const rim=rimRadius(Math.atan2(dy,dx));
  const mouth=dy>0 ? Math.min(1,Math.max(0,(Math.abs(dx)-4)/5)) : 1;
  return mouth*Math.max(0,1-Math.abs(r-rim)/7);
}

/** 舊存檔的腳點若落在新岩面，先就近找山腳，避免跨幾十公里移回大道。 */
export function nearbyFoot(x:number,y:number):[number,number]|null {
  if(rockFace(x,y)<=.5) return null;
  for(let r=.5;r<=8;r+=.5) for(let n=0;n<16;n++){
    const u=x+r*Math.cos(n*Math.PI/8),v=y+r*Math.sin(n*Math.PI/8);
    if(rockFace(u,v)<.32) return [u,v];
  }
  return null;
}

// 第一段接回大路時才用。中繼點不是遊戲中的新路，不能算作驛馬或任務進度。
const valley:Pt[]=[crater.center,[cx,cy+18],[cx,cy+43],
  ...Array.from({length:8},(_,i):Pt=>[cx+45*Math.cos(i*Math.PI/4),cy+45*Math.sin(i*Math.PI/4)])];
const ridgeTurns:Pt[]=[[374,1066],[340,1095],[308,1104],pass,[390,1130],[420,1170],[316,1194],[339,1164],[341,1197],
  [379,1153],[390,1178],[450,1136],[434,1111],[485,1080],[500,1100]];

type Water=(x:number,y:number)=>boolean;

/** 在鏡湖南側下山時，從岸上接回棧道。直接投影到最近的路點常會落在湖中央。 */
export function shoreEntry(from:Pt,stop:Pt,water:Water){
  const [x,y]=from;
  if(x<255 || x>475 || y<1040 || y>1175 || stop[1]>1160 || water(x,y)) return;
  const dx=stop[0]-x,dy=stop[1]-y,n=Math.ceil(2*Math.hypot(dx,dy));
  if(n<3) return;
  for(let i=1;i<=n;i++){
    if(water(x+dx*i/n,y+dy*i/n)) return (x<326?[284,1099]:x<372?[342,1066]:[384,1028]) as Pt;
  }
}

function open(a:Pt,b:Pt,water:Water){
  const x=b[0]-a[0],y=b[1]-a[1],n=Math.ceil(Math.hypot(x,y)*2);
  // 轉彎前人物會略過腳邊的路點，替內切留出一格餘裕。起步貼岩時可往外走。
  for(let i=1;i<n;i++){
    const u=a[0]+x*i/n,v=a[1]+y*i/n;
    if((u<385 && v<1160 && water(u,v)) || rockFace(u,v)>.5-.12*Math.min(1,i/4)) return false;
  }
  return true;
}

/** 只在按「沿路走」且第一段會撞到新地形時，求可看見的下一個山口。 */
export function approachByPass(from:Pt,road:Pt[],water:Water):Pt[]{
  const first=road[0]!;
  if(from[1]<1020 || from[1]>1260 || Math.hypot(from[0]-first[0],from[1]-first[1])<3) return road;
  const via=from[0]<580 ? ridgeTurns : valley;
  if(open(from,first,water)) return road;
  const nodes=[from,first,...via],dist=nodes.map(()=>Infinity),prev=nodes.map(()=>-1);
  const pending=new Set(nodes.keys());
  dist[0]=0;
  while(pending.size){
    let i=-1;
    for(const j of pending) if(dist[j]!<(dist[i]??Infinity)) i=j;
    if(i<0) return [];
    if(i===1) break;
    pending.delete(i);
    const a=nodes[i]!;
    for(const j of pending){
      const b=nodes[j]!,d=dist[i]!+Math.hypot(a[0]-b[0],a[1]-b[1]);
      if(d<dist[j]! && open(a,b,water)){dist[j]=d;prev[j]=i;}
    }
  }
  // 手機沿路走每兩點取一點。把每一段等分，讓轉角在偶數索引上。
  const viaPoints:Pt[]=[];
  for(let i=prev[1]!;i>0;i=prev[i]!) viaPoints.push(nodes[i]!);
  const entry:Pt[]=[];
  viaPoints.reverse();
  for(const [i,p] of viaPoints.entries()){
    const b=viaPoints[i+1]??first;
    entry.push(p,[(p[0]+b[0])/2,(p[1]+b[1])/2]);
  }
  return entry.concat(road);
}
