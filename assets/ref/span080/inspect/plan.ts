// 只在開發巡檢使用，世界像素與地圖格的換算集中在這裡。
import { HALF, SCALE as S, type Pt, type Realm } from '../../../../src/engine/realm.ts';
import { TILE } from '../../../../src/ui/world/land.ts';
import { roads } from '../plan082.ts';
import { forks080 } from '../../../map/span080/forks/sheet.ts';
export interface Line {id:string; pts:readonly Pt[]; half:number; trail:boolean}
export interface Point {id:string; x:number; y:number; km:number; half:number; nx:number; ny:number}
const {floor,ceil,hypot,atan2,abs,max}=Math;

export function paths(r:Realm, current:boolean):Line[] {
  const wide=roads.filter(s=>['大道','車路'].includes(s.level)&&s.openKey!=='NEVER').map(s=>s.id);
  const thin=[...forks080.filter(s=>s.mouth).map(s=>s.id),...roads.filter(s=>s.level==='小徑'&&s.openKey!=='NEVER')
    .flatMap(s=>(s.drawnParts??[s.pts]).map((_,i)=>s.id+(i?'@'+i:''))),'grey-in','grey-out'];
  if(!current && (wide.length!==r.roads.lines.length || thin.length!==r.trails.lines.length))throw Error('路線與地磚數量不同');
  return [r.roads,r.trails].flatMap((lines,k)=>lines.lines.map((pts,i)=>({
    id:current?(k?'trail-':'road-')+i:(k?thin:wide)[i]!,pts,half:S*(k?HALF.trail:HALF.road),trail:!!k,
  })));
}

export function directions(a:Pt,b:Pt,c:Pt){
  const p=atan2(b[1]-a[1],b[0]-a[0]), q=atan2(c[1]-b[1],c[0]-b[0]);
  return abs(atan2(Math.sin(q-p),Math.cos(q-p)))*180/Math.PI;
}
export function walk(lines:Line[], entries:readonly {x:number;y:number;doorX:number;doorY:number}[], tails:readonly {x:number;y:number}[] = []) {
  const tiles=new Map<string,{i:number;j:number;points:Point[]}>();
  const at=(i:number,j:number)=>{
    const key=i+'/'+j;
    if(!tiles.has(key))tiles.set(key,{i,j,points:[]});
    return tiles.get(key)!;
  };
  const bends:{id:string;turn:number;x:number;y:number;km:number}[]=[];
  for(const {id,pts,half} of lines){
    let route=0;
    for(let k=1;k<pts.length;k++){
      const p=pts[k-1]!,q=pts[k]!,dx=(q[0]-p[0])*S,dy=(q[1]-p[1])*S,len=hypot(dx,dy);
      if(!(len>0) || !Number.isFinite(len))throw Error('線段沒有長度 '+id+' '+k);
      if(k>1){
        const turn=directions(pts[k-2]!,p,q);
        bends.push({id,x:p[0]*S,y:p[1]*S,km:route/S*.25,turn});
      }
      const n=ceil(len/4);
      for(let t=k===1?0:1;t<=n;t++){
        const x=p[0]*S+dx*t/n,y=p[1]*S+dy*t/n;
        // 在每段的兩側也建磚，確保中心沒進入鄰磚時仍能檢查到路緣。
        const pad=half+36;
        for(let i=floor((x-pad)/TILE);i<=floor((x+pad)/TILE);i++)
          for(let j=floor((y-pad)/TILE);j<=floor((y+pad)/TILE);j++)
            at(i,j).points.push({id,x,y,km:(route+len*t/n)/S*.25,half,nx:-dy/len,ny:dx/len});
      }
      route+=len;
    }
  }
  const roadTiles=tiles.size;
  // 故事圈外的土路也可能跨地磚。按原圖腳引道留足轉彎和路肩範圍。
  for(const {x,y} of tails)
    for(let i=floor((x-72)/TILE);i<=floor((x+72)/TILE);i++)
      for(let j=floor((y-72)/TILE);j<=floor((y+72)/TILE);j++)at(i,j);
  // 城門引道和村外庭院有時超出路肩。沿門口和落腳點外圍再留半塊地磚。
  for(const {x,y,doorX,doorY} of entries)
    for(let i=floor((Math.min(x,doorX)-256)/TILE);i<=floor((Math.max(x,doorX)+256)/TILE);i++)
      for(let j=floor((Math.min(y,doorY)-256)/TILE);j<=floor((Math.max(y,doorY)+256)/TILE);j++)at(i,j);
  return {roadTiles,tiles:[...tiles.values()].sort((a,b)=>a.j-b.j||a.i-b.i),bends:bends.sort((a,b)=>b.turn-a.turn)};
}

// 比兩張地磚對相同世界座標的著色，不把路旁本來就有的直線算成接縫。
export function compare(a:Uint8Array,b:Uint8Array) {
  let run=0,longest=0,total=0,index=0,peak=0;
  for(let k=0;k<a.length;k+=3){
    const diff=max(abs(a[k]!-b[k]!),abs(a[k+1]!-b[k+1]!),abs(a[k+2]!-b[k+2]!));
    if(diff>=20){
      total++;run++;if(run>longest){longest=run;index=k/3-floor(run/2)}
    }else run=0;
    peak=max(peak,diff);
  }
  return {longest,total,index,peak};
}

// 天然分岔可以是銳角。找在十字路口以外、容易留下細長草尖的兩支路，留給實景判讀。
export function forks(lines:Line[]){
  const points=new Map<string,{x:number;y:number;arms:{id:string;a:number}[]}>();
  for(const {id,pts} of lines)for(const line of [pts,[...pts].reverse()]){
    const start=line[0]!;
    const tip=line.find(p=>hypot(p[0]-start[0],p[1]-start[1])*S>=80)??line.at(-1)!;
    const key=start.join('/');
    let item=points.get(key);
    if(!item)points.set(key,item={x:start[0]*S,y:start[1]*S,arms:[]});
    item.arms.push({id,a:atan2(tip[1]-start[1],tip[0]-start[0])});
  }
  const narrow=[];
  for(const {x,y,arms} of points.values())for(let i=0;i<arms.length;i++)for(let j=i+1;j<arms.length;j++){
    const a=arms[i]!,b=arms[j]!,d=a.a-b.a;
    const angle=abs(atan2(Math.sin(d),Math.cos(d)))*180/Math.PI;
    if(angle<35)narrow.push({x,y,a:a.id,b:b.id,angle});
  }
  return narrow.sort((a,b)=>a.angle-b.angle);
}
