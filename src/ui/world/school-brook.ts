import { Lines, SCALE as S, sample, type Pt } from '../../engine/realm.ts';
import { schoolBeds, schoolRuns } from '../../engine/landform/school-wash.ts';
import { gravel } from './riverbed.ts';
import type { Term } from '../../../assets/map/daylight/calendar.ts';

// 水文測線是集水格的估計值。只在南口的平坦槽底微調左右岸，
// 避開西岸車道和東岸哨樓，匯流處與潛流的起訖點均固定。
const shifts=[0,-.16,.06,.26,.08,-.22,-.25,-.16,-.11,.08,.29,.1,-.13,0];
function trace(k:number) {
  const run=schoolRuns[k]!;
  return run.map(([x,y],i):Pt=>[x+(k===4 ? shifts[i]??0 : 0),y]);
}

type Cross={x:number;y:number;nx:number;ny:number;bed:number;wet:number;bend:number};
type Reach={id:number;rows:Cross[]};
let map:{lines:Lines;reaches:Reach[]}|undefined;

// 以三次曲線順過測點。乾溝與水面在同一條曲線上共用切線，
// 入滲前先收窄，逆坡處只留砂礫。所有取樣都從整段上游算起。
export function schoolBrook(){
  if(map)return map;
  const wet=schoolRuns.map((_,k)=>trace(k));
  const paths=[...wet,...schoolBeds.map(pair=>[...pair])];
  const reaches=paths.map((path,id)=>{
    const a=path[0]!,b=path.at(-1)!;
    const before=paths.find(p=>p.at(-1)![0]===a[0] && p.at(-1)![1]===a[1]);
    const after=paths.find(p=>p[0]![0]===b[0] && p[0]![1]===b[1]);
    const points:Pt[]=[];
    for(let i=1;i<path.length;i++){
      const u=path[i-1]!,v=path[i]!;
      const p=path[i-2]??before?.at(-2)??u,q=path[i+1]??after?.[1]??v;
      const steps=Math.ceil(Math.hypot(v[0]-u[0],v[1]-u[1])*S/5);
      for(let j=0;j<steps;j++){
        const t=j/steps,s=1-t;
        const at=(d:0|1)=>S*(u[d]+(v[d]-u[d])*t*t*(3-2*t)+.5*t*s*(s*(v[d]-p[d])-t*(q[d]-u[d])));
        points.push([at(0),at(1)]);
      }
    }
    points.push([b[0]*S,b[1]*S]);
    const rows=points.map(([x,y],i)=>{
      const p=points[i-1]??points[i]!,q=points[i+1]??points[i]!;
      const dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy);
      const width=id<3||id===wet.length?6:12;
      // 比較前後三列的轉向，外彎沖刷處的水色較深。取樣跨過數個小石塊，避免左右跳動。
      const l=points[Math.max(0,i-3)]!,r=points[Math.min(points.length-1,i+3)]!;
      const bend=Math.max(-1,Math.min(1,((l[0]+r[0]-2*x)*dy-(l[1]+r[1]-2*y)*dx)/(4*len)));
      const bed=width*(1+.18*Math.sin(i*.22+id)+.11*Math.cos(i*.43)+.17*(sample(i,id,43)-.5));
      const flow=id>=wet.length ? 0 : Math.min(1,before && wet.includes(before)?1:i/5,
        after && wet.includes(after)?1:(points.length-1-i)/5);
      return {x,y,nx:-dy/len,ny:dx/len,bed,bend,wet:flow*bed};
    });
    return {id,rows};
  });
  const lines=new Lines(reaches.map(r=>r.rows.map(({x,y}):Pt=>[x/S,y/S])));
  return map={reaches,lines};
}

export function onSchoolBrook(x:number,y:number,room:number){
  return x>758 && x<783 && y>1088 && y<1154 && !!schoolBrook().lines.near(x,y,room);
}

type Wash=(x:number,y:number,a:number,b:number,color:string,alpha:number)=>void;
type Stamp=(key:string,x:number,y:number,w:number,h:number,flip:boolean)=>void;

export function paintSchoolBrook(g:CanvasRenderingContext2D,X:number,Y:number,tile:number,
  term:Term|undefined,wash:Wash,stamp:Stamp){
  const stage=term==='winter'?.4:term==='summer'?.96:.77;
  // 留出石塊和筆觸的外緣。跨磚沿用同一列前後的法線，沒有逐磚重算的圓筆端。
  const near=({x,y}:Cross)=>x>=X-54 && x<=X+tile+54 && y>=Y-54 && y<=Y+tile+54;
  const local=schoolBrook().reaches.filter(r=>r.rows.some(near));
  if(!local.length)return;
  g.save();
  function ribbon(rows:Cross[],ink:string,width:(p:Cross,i:number,side:number)=>number){
    g.beginPath();
    for(const side of [1,-1]){
      for(let i=side===1?0:rows.length-1;i>=0 && i<rows.length;i+=side){
        const p=rows[i]!,w=side*width(p,i,side);
        const x=p.x+p.nx*w,y=p.y+p.ny*w;
        if(!i && side===1)g.moveTo(x,y);else g.lineTo(x,y);
      }
    }
    g.closePath();g.fillStyle=ink;g.fill();
  }
  // 先畫所有溝底，讓匯流處的水蓋過兩岸。深水向外彎偏移，內彎露出淺灘。
  for(const {rows} of local){
    ribbon(rows,'#372b2270',(p,i,s)=>p.bed+4+2*Math.sin(i*.53+s));
    ribbon(rows,'#a48e68a6',p=>p.bed+1);
    ribbon(rows,'#534633ad',p=>p.bed*.84);
    for(let i=0;i<rows.length;i+=3){
      const p=rows[i]!;
      if(!near(p))continue;
      // 復用河岸的礫石筆觸。先鋪兩岸，再讓當季水面蓋住浸水的部分。
      g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(-p.nx,p.ny));
      const w=p.bed+9;
      g.drawImage(gravel(i%8),-w,-w,2*w,2*w);g.restore();
    }
  }
  for(const {rows,id} of local){
    if(id>=schoolRuns.length)continue;
    ribbon(rows,'#90b7a1',p=>p.wet*stage);
    ribbon(rows,'#39767cda',(p,i,s)=>p.wet*stage*(.79+s*(.12*p.bend+.06*Math.sin(i*.34))));
    ribbon(rows,'#1f455c90',(p,i,s)=>p.wet*stage*(.47+s*(.26*p.bend+.09*Math.sin(i*.34))+.12*Math.sin(i*.6)));
  }
  for(const {rows,id} of local)for(let i=0;i<rows.length;i++){
    const p=rows[i]!;
    if(!near(p))continue;
    const {x,y,nx,ny,bed}=p,w=p.wet*stage;
    const t=(j:number)=>sample(i,id,603+j);
    const side=t(1)<.5?-1:1;
    const dist=side*(w+(bed+5-w)*t(2));
    const u=x+nx*dist,v=y+ny*dist;
    // 濕泥壓在石腳下。外沿交替露出帶苔的土岸與小片碎石。
    wash(u,v,13,12,t(3)<.48?'#271f16':'#6c7339',.68);
    if(w>2){
      if(i%3===0)wash(x,y,w*1.6,w*1.4,t(4)<.54?'#123244':'#c1ece4',.35);
      // 溪面短波和零碎反光，越貼近水邊越短。
      const offset=w*(t(5)-.5)*1.4,len=w*(.19+.57*t(6));
      const a=x+offset*nx,b=y+offset*ny;
      g.strokeStyle=t(7)<.25?'#0f354c94':t(8)<.27?'#fffdebd6':'#d9f8f099';
      g.lineWidth=.6+1.1*t(9);
      g.beginPath();g.moveTo(a,b);
      g.quadraticCurveTo(a+ny*len*.5+nx,b-nx*len*.5+ny,a+ny*len,b-nx*len);g.stroke();
    }
    const rock=t(10)<(w>2?.39:.58);
    const size=rock?9+15*t(11):3+4*t(12);
    wash(u+1,v+1,size*.73,size*.46,'#201e18',.84);
    stamp(t(13)<.5?'rock-a':'rock-b',u,v+size*.22,size,size*.68,t(14)<.5);
    if(rock && w>4 && Math.abs(dist)-w<size*.32){
      // 貼水的石頭在迎水面留亮邊，沿下游拖出幾點白沫。
      const a=x+nx*side*w*.36,b=y+ny*side*w*.36;
      g.save();g.translate(a,b);g.transform(ny,-nx,nx*side,ny*side,0,0);
      g.beginPath();g.moveTo(-4,w*.33);
      g.quadraticCurveTo(0,-w*.42,7,-w*.18);
      g.strokeStyle='#e5fffbcb';g.lineWidth=1.3;g.stroke();
      g.fillStyle='#f2fff0cb';
      for(let k=0;k<8;k++){
        g.fillRect(t(15+k)*13-2,(t(25+k)-.6)*w*.65,1+t(36+k)*2,1);
      }
      g.restore();
    }
    if(t(45)<.18){
      const a=x+side*nx*(bed+9),b=y+side*ny*(bed+9);
      wash(a,b,15,9,'#2d351e',.78);
      stamp(t(46)<.45?'fern':'reed',a,b+4,23,15+t(47)*9,side>0);
    }
  }
  g.restore();
}
