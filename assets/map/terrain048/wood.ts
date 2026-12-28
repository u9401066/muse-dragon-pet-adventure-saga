import { vessel } from './hull.ts';
import { TILE as T } from '../../../src/engine/map.ts';
import type { Zone } from '../../../src/content/schema.ts';
import type { Tile } from '../../../src/ui/world/ground.ts';
import { texture } from './terrain.ts';

type Paint = CanvasRenderingContext2D;
type Cells = (c:number,r:number) => string;
/** 繫纜樁只設在臨水外緣。兩格之間若是通道或接上陸地，都不加欄杆。 */
export function deckEdges(c:number, r:number, cell:Cells) {
  return [cell(c,r-1), cell(c+1,r), cell(c,r+1), cell(c-1,r)].map(s=>s==='~');
}

/** 臺灣溪谷的潮溼木棧和沿海曬白的船板。全橋共用木紋原點，樑下留一截陰面。 */
export function deck(g: Paint, zone: Zone, rows: number, cell: Cells, wood: Tile) {
  const sea=zone.water==='sea', snow=zone.ground==='snow', ship=zone.id==='evening-bell';
  if (ship && vessel(g,zone,wood)) return;
  const quay=zone.id==='three-lamps-harbor'||zone.id==='millstone';
  const floor=new Path2D(), posts=new Set<number>(), cols=zone.rows[0]!.length;
  const spans=[];
  let left=cols,top=rows,right=0,bottom=0;
  for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
    // 晚鐘號的船艙被甲板圍著，屋腳下延續木紋，岸上倉庫仍鋪石板。
    const cabin=ship && cell(c,r)==='H' && ([[1,0],[-1,0],[0,1],[0,-1]] as const).some(([dx,dy])=>cell(c+dx,r+dy)==='B');
    if(cell(c,r)!=='B' && !cabin) continue;
    const x=c*T,y=r*T;
    floor.rect(x,y,T,T);
    left=Math.min(left,c); right=Math.max(right,c+1); top=Math.min(top,r); bottom=Math.max(bottom,r+1);
    if (!cabin) spans.push({x,y,edges:deckEdges(c,r,cell)});
  }
  if (!spans.length) return;
  g.save();
  for (const {x,y,edges:[n,e,s,w]} of spans) {
    if(n) { g.fillStyle='#08232c87';g.fillRect(x,y-3,T,3); }
    const shade=(u:number,v:number,dx:number,dy:number)=>{
      const cast=g.createLinearGradient(u,v,u+dx,v+dy);
      cast.addColorStop(0,'#130f0dee');cast.addColorStop(.41,'#1324278b');cast.addColorStop(1,'#10314200');
      g.fillStyle=cast;g.fillRect(u,v,dx||T,dy||T);
    };
    if(s) shade(x,y+T,0,ship?26:19);
    if(e) shade(x+T,y,ship?17:12,0);
    if(w) shade(x,y,-8,0);
  }
  const boards=texture(g,wood,1.44,.75);
  g.fillStyle=boards;
  g.fill(floor);
  g.save();g.clip(floor);
  // 連續曬痕與板縫跨過格線。每片木板九像素，統一對到原圖的十一道板。
  const tone=g.createLinearGradient(left*T,top*T,right*T,bottom*T);
  tone.addColorStop(0,sea?'#bac3b775':'#bba87d4e');
  tone.addColorStop(.38,snow?'#d6e1ed48':'#f2d28c22');
  tone.addColorStop(.74,'#432f1e34');
  tone.addColorStop(1,'#19232175');
  g.fillStyle=tone;g.fillRect(left*T,top*T,(right-left)*T,(bottom-top)*T);
  seams(g,wood,left,top,right,bottom);
  g.restore();
  for (const {x,y,edges:[n,e,s,w]} of spans) {
    if (s) {
      g.fillStyle='#30251e'; g.fillRect(x,y+T-2,T,ship?13:9);
      g.fillStyle=boards;g.fillRect(x,y+T,T,ship?10:6);
      g.fillStyle='#251d18a3';g.fillRect(x,y+T,T,ship?10:6);
      g.fillStyle='#d8bb8c';g.fillRect(x,y+T-3,T,1.4);
    }
    if (n) {
      g.fillStyle='#3c3026';g.fillRect(x,y,T,5);
      g.fillStyle='#dfb982';g.fillRect(x,y,T,1.8);
    }
    for(const d of [-1,1]) {
      if (!(d===1?e:w)) continue;
      const u=x+(d===1?T-4:0);
      g.fillStyle='#39291f';g.fillRect(u,y,5,T);
      g.fillStyle='#cba370';g.fillRect(u+.6,y,1.6,T);
      if (quay) continue; // 石磨鎮與三燈港另有專屬橋面與木樁
      const key=u+2;
      if(n || (y/T)%2===0) posts.add(y*65536+key);
      if(s) posts.add((y+T)*65536+key);
    }
  }
  for(const p of posts) {
    const x=p%65536,y=Math.floor(p/65536);
    g.fillStyle='#291a158a';g.beginPath();g.ellipse(x+5,y+4,11,4,.35,0,Math.PI*2);g.fill();
    const trunk=g.createLinearGradient(x-5,y,x+5,y);
    trunk.addColorStop(0,'#42281b');trunk.addColorStop(.29,'#93643e');trunk.addColorStop(1,'#261f1a');
    g.fillStyle=trunk;g.fillRect(x-5,y-13,10,19);
    for(const v of [-9,-7]) {g.fillStyle='#c29662';g.fillRect(x-5.5,y+v,11,1.2);}
    g.beginPath();g.ellipse(x,y-13,5,3,0,0,Math.PI*2);g.fillStyle='#c5a16e';g.fill();
    g.lineWidth=1;g.strokeStyle='#38291c';g.stroke();
    g.beginPath();g.ellipse(x,y-13,3,1.5,0,0,Math.PI*2);g.strokeStyle='#6d492a';g.stroke();
  }
  g.restore();
}

/** 木紋原圖高 512 像素，有十一片板，第一道縫從 23 像素處開始。 */
function seams(g:Paint, wood:Tile, left:number, top:number, right:number, bottom:number) {
  if (wood.unit !== 4) return; // 備援圖有自己的板縫
  const h=96/11;
  for (let y=(Math.floor(top*T/h)-.5)*h,i=0; y<bottom*T; y+=h,i++) {
    const length=132+17*Math.sin(i*43);
    for(let x=left*T+(i*63%length);x<right*T;x+=length) {
      g.fillStyle='#33241976';g.fillRect(x,y,.95,h);
      g.fillStyle='#ecce9d58';g.fillRect(x+1,y,.85,h-.4);
      for(const u of [-3.5,3]) {
        g.fillStyle='#34272599';g.fillRect(x+u,y+h*.43,1.45,1.55);
        g.fillStyle='#ffe9b15f';g.fillRect(x+u,y+h*.43-.2,1,.74);
      }
    }
  }
}

/** 迎風鹽霧使船板泛白，雪線的地窖偏冷，爐邊與麵包坊保留木脂的琥珀色。 */
function patina(zone:Zone) {
  if (/麵包|廚房|灶|爐/.test(zone.name)) return ['#fbc57f2e','#6c2f0c40'] as const;
  if (zone.water==='sea') return ['#dce5d96e','#1e405057'] as const;
  if (zone.ground==='snow') return ['#839abc6a','#27334e52'] as const;
  if (zone.id==='sealed-library'||zone.id==='book-tower') return ['#88382842','#34142058'] as const;
  if (zone.water==='mist') return ['#c5c2b841','#47575d49'] as const;
  if (zone.id==='seven-wells') return ['#83482241','#19212962'] as const;
  return ['#deb9691c','#43261b2e'] as const;
}

/** 室內沿用同一把尺，以修補的板縫和磨亮的中央通道打散重複紋理。 */
export function interior(g:Paint,zone:Zone,wood:Tile,stone:Tile,heel=0) {
  const cols=zone.rows[0]!.length,rows=zone.rows.length,w=cols*T,h=rows*T;
  const oak=new Path2D(), flag=new Path2D(), full=new Path2D();
  let planks=false;
  for (let r=0;r<rows;r++) for(let c=0;c<cols;c++) {
    const cell=zone.rows[r]![c]!;
    if (!'_:D'.includes(cell)) continue;
    if (cell==='_') planks=true;
    (cell==='_'?oak:flag).rect(c*T,r*T,T,T);
    full.rect(c*T,r*T,T,T);
  }
  g.fillStyle=texture(g,stone,1,.84);g.fill(flag);
  if (planks) {
    g.save();g.clip(oak);
    // 擱淺船艙只傾斜木板與釘縫，仍以原始格線裁切，門檻及碰撞不動。
    const extra = Math.ceil(Math.max(cols,rows)*Math.abs(heel));
    g.rotate(heel);
    g.fillStyle=texture(g,wood,1.44,.75);
    g.fillRect(-extra*T,-extra*T,w+2*extra*T,h+2*extra*T);
    seams(g,wood,-extra,-extra,cols+extra,rows+extra);
    g.restore();
  }
  g.save();g.clip(full);
  const top=zone.rows.findIndex(row=>row.includes('_')||row.includes(':'))*T;
  const [sky,shade]=patina(zone);
  const worn=g.createLinearGradient(0,top,w,h);
  worn.addColorStop(0,sky);worn.addColorStop(1,shade);
  g.fillStyle=worn;g.fillRect(0,top,w,h-top);
  const path=g.createRadialGradient(w*.5,h*.58,0,w*.5,h*.58,w*.58);
  path.addColorStop(0,planks?'#f1cb833e':'#ead19e29');
  path.addColorStop(.47,'#71483212');path.addColorStop(1,'#180f0a96');
  g.fillStyle=path;g.fillRect(0,top,w,h-top);
  g.restore();
  return full;
}

/** 斜射天光沿窗框分格。只落在地板，避開內凹的牆面。 */
export function daylight(g:Paint, full:Path2D, cx:number, wall:number, cold:boolean, lean=.31) {
  g.save();g.clip(full);g.translate(cx,wall);
  g.transform(1,0,lean,1,0,0);
  const sun=g.createLinearGradient(0,0,0,109);
  sun.addColorStop(0,'#fff5cf00');sun.addColorStop(.23,cold?'#e3f0ff6a':'#ffe6a861');
  sun.addColorStop(.76,cold?'#e3f0ff38':'#ffeeb944');sun.addColorStop(1,'#ffedbb00');
  g.fillStyle=sun;
  g.beginPath();g.moveTo(-15,0);g.lineTo(15,0);g.lineTo(23,104);g.lineTo(-23,104);g.closePath();g.clip();
  g.fillRect(-24,0,48,104);
  g.lineWidth=1.3;g.strokeStyle='#35251324';g.beginPath();
  for(let i=-8;i<=8;i++){
    g.moveTo(i*11,0);g.lineTo(i*11+68,104);
    g.moveTo(i*11,0);g.lineTo(i*11-68,104);
  }
  g.stroke();g.restore();
}
