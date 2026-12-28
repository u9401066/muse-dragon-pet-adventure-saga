import { schoolFace, school, schoolGate } from './school.ts';
import type { Pt } from '../realm.ts';
import { crater, saddle as pass, southRidge, rimRadius } from './south.ts';
import { outletPath } from './outlet.ts';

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
  if(x>762 && x<778 && y>1092 && y<1108) return schoolFace(x,y);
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
const schoolTurns:Pt[]=[school,schoolGate,[769,1092],[769.6,1097.5],
  ...Array.from({length:12},(_,i):Pt=>[school[0]+8*Math.cos(i*Math.PI/6),school[1]+8*Math.sin(i*Math.PI/6)])];
const ridgeTurns:Pt[]=[[374,1066],[340,1095],[308,1104],pass,[390,1130],[420,1170],[316,1194],[339,1164],[341,1197],
  [379,1153],[390,1178],[450,1136],[434,1111],[485,1080],[500,1100]];

type Water=(x:number,y:number)=>boolean;

// 南原溪向東匯入王城河。只處理王城河西岸，南北兩側都能從溪源西邊繞回大道。
const southPlain=(x:number,y:number)=>x>=610 && x<=663.4 && y>=955 && y<=980;
const plainTurns:Pt[]=[[620,960],[620,970],[640,960],[640,970],[660,960],[660,970]];

// 出湖河道由東往西，兩岸沒有橋。北岸接書塔，南岸接海岸大道。
function westBank([x,y]:Pt) {
  if(x<95 || x>285 || y<920 || y>1120) return;
  const i=outletPath.findIndex(([u])=>u<=x);
  if(i<0) return 'north';
  const [a,b]=outletPath[Math.max(i-1,0)]!,[u,v]=outletPath[i]!;
  return y<(i ? b+(v-b)*(x-a)/(u-a) : b) ? 'north' : 'south';
}
const westTurns:Record<'north'|'south',Pt[]>={
  // 西谷溪由北方流入。東岸從溪源上方繞回書塔。
  north:[[170,920],[151,927],[116,975],[150,978],[180,996],[222,1010],[271,992]],
  south:[[140,1021],[165,1030],[190,1041],[217,1048],[237,1078],[246,1096]],
};

/** 在鏡湖南側下山時，從岸上接回棧道。直接投影到最近的路點常會落在湖中央。 */
export function shoreEntry(from:Pt,stop:Pt,water:Water){
  const [x,y]=from;
  // 近匯流口時，直線最近的路點可能在王城河對面。
  if(southPlain(x,y) && stop[0]>664) return [588,964] as Pt;
  const bank=westBank(from);
  if((!bank && (x<255 || x>475 || y<1040 || y>1175 || stop[1]>1160)) || water(x,y)) return;
  const dx=stop[0]-x,dy=stop[1]-y,n=Math.ceil(2*Math.hypot(dx,dy));
  if(n<3) return;
  for(let i=1;i<=n;i++){
    if(!water(x+dx*i/n,y+dy*i/n)) continue;
    if(bank) return (bank==='north' ? [140,905] : [265,1118]) as Pt;
    return (x<326?[284,1099]:x<372?[342,1066]:[384,1028]) as Pt;
  }
}

function open(a:Pt,b:Pt,water:Water){
  const x=b[0]-a[0],y=b[1]-a[1],n=Math.ceil(Math.hypot(x,y)*2);
  // 轉彎前人物會略過腳邊的路點，替內切留出一格餘裕。起步貼岩時可往外走。
  for(let i=1;i<n;i++){
    const u=a[0]+x*i/n,v=a[1]+y*i/n;
    if((u<385 && v<1160 && water(u,v)) || rockFace(u,v)>.5-.12*Math.min(1,i/4)) return false;
    // 近乎平行溪岸的路段留半步餘裕，避免取樣間擦過彎曲的溪頭。
    if(southPlain(u,v) && (water(u,v) || (i>1 && (water(u,v-.25) || water(u,v+.25))))) return false;
  }
  return true;
}

/** 只在按「沿路走」且第一段會撞到新地形時，求可看見的下一個山口。 */
export function approachByPass(from:Pt,road:Pt[],water:Water):Pt[]{
  if(!road.length) return road;
  const first=road[0]!;
  const bank=westBank(from), plain=southPlain(...from);
  const campus=Math.hypot(from[0]-school[0],from[1]-school[1])<34 || Math.hypot(first[0]-school[0],first[1]-school[1])<9;
  if(!campus && ((!plain && !bank && (from[1]<1020 || from[1]>1260)) || Math.hypot(from[0]-first[0],from[1]-first[1])<3)) return road;
  const via=campus ? [...schoolTurns,...valley] : plain ? plainTurns : bank ? westTurns[bank] : from[0]<580 ? ridgeTurns : valley;
  if(open(from,first,water)) return road;
  const nodes=[from,first,...via],dist=nodes.map(()=>Infinity),prev=nodes.map(()=>-1);
  const pending=new Set(nodes.keys());
  dist[0]=0;
  while(pending.size){
    let i=-1;
    for(const j of pending) if(dist[j]!<(dist[i]??Infinity)) i=j;
    if(i<0) return road;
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
