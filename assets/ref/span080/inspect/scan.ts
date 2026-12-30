import { animalArt } from '../../../../src/ui/world/fauna.ts';
import { sitesOf,walkOf } from '../../../map/road051/observations.ts';
import { TownPaths } from '../../../../src/engine/walls.ts';
import { nearestPlace } from '../../../../src/engine/road-interactions.ts';
import { Survey, wayside } from '../../../../src/ui/world/survey.ts';
import { curvedPath } from '../../../map/road051/bends.ts';
import { landing } from '../../../map/crossings070/landing.ts';
import shape from '../../../../src/content/maps/kingdom-shape.json';
import { TILE } from '../../../../src/ui/world/land.ts';
import { SCALE as S, type Lines } from '../../../../src/engine/realm.ts';
import { realm, travelMarks, roadTraces } from '../../../../src/ui/realm.ts';
import { roadFile } from '../../../../src/ui/road/art.ts';
import { LandImages } from '../../../../src/ui/world/district.ts';
import { reaches } from '../../../map/span080/sheet.ts';
import { preview, marks082 } from '../preview.ts';
import { paths, walk, compare, directions, forks } from './plan.ts';

import { storyReview } from './stories.ts';

const current=location.search.includes('current');
const world=current?realm().retreat(99):preview();
const lanes=paths(world,current), junctions=forks(lanes);
const sailing='road-'+shape.roads.findIndex(s=>s.id==='three-lamps');

const turns=lanes.flatMap(l=>{const path=curvedPath(l.pts,l.half/S);return path.slice(1,-1).map((p,i)=>directions(path[i]!,p,path[i+2]!))});
const sharp=turns.filter(n=>n>=30).length, strongest=Math.max(...turns);
const images=new LandImages(async key=>{
  const img=new Image(); img.src=roadFile(key); await img.decode(); return img;
});
const survey=new Survey(world,world.faded,images.art,0);
const ground=survey.ground;
const fixtures=[...survey.fixtures,...wayside(current?travelMarks(world,roadTraces,()=>''):marks082(world))];
const scatter=(i:number,j:number)=>survey.sow(i+'/'+j,fixtures);
const blocked:{key:string;x:number;y:number;intrusion:number}[]=[];
let scannedProps=0;
function checkProps(i:number,j:number){
  for(const g of scatter(i,j)){
    if(g.h<42)continue;
    scannedProps++;
    // 從下緣到樹冠在實際通行帶檢查前景，保留自然垂到路肩的葉緣。
    let gap=Infinity;
    for(let v=0;v>=-.9;v-=.15)for(const u of [-.32,0,.32]){
      gap=Math.min(gap,world.verge((g.x+u*g.w)/S,(g.y+v*g.h)/S,1));
    }
    if(gap<-.12)blocked.push({key:g.key,x:g.x,y:g.y,intrusion:-gap*S});
  }
}
const stories=storyReview(world,current);
const {tiles,bends,roadTiles}=walk(lanes,ground.entries,stories.sites.flatMap(q=>q.path));
const pad=2, full=TILE+pad*2;
const {floor,round,abs,hypot}=Math;
let ink:Uint8ClampedArray|undefined;
// 將遊戲本身畫路用的 Path2D 重描到當下同一張已裁切的畫布，讀完立即還原。
// 只有巡檢傳入這組取樣器，記下實際送給 strokes 的支路。
const probe={readRoad,beforeBed:stories.beforeBed};
function readRoad(g:CanvasRenderingContext2D, lines:readonly (readonly [Path2D,number])[],path:Lines){
  const original=g.getImageData(0,0,full,full);
  g.save(); g.strokeStyle='#ff00ff';
  for(const [p,width] of lines){g.lineWidth=width;g.stroke(p)}
  g.restore();
  ink=g.getImageData(0,0,full,full).data;
  g.putImageData(original,0,0);
  const m=g.getTransform();
  stories.road(path.lines,pad-m.e,pad-m.f,painted);
}
function painted(x:number,y:number){
  const k=((y+pad)*full+x+pad)*4;
  return !!ink && ink[k]!>210&&ink[k+1]!<45&&ink[k+2]!>210;
}
const seen=new Map<string,Uint8Array>();
function strip(pixels:Uint8ClampedArray,vertical:boolean,offset:number){
  const row=new Uint8Array(3*TILE);
  for(let a=0;a<TILE;a++){
    const u=vertical?offset:a+pad,v=vertical?a+pad:offset;
    const k=4*(v*full+u);
    for(let n=0;n<3;n++)row[3*a+n]=pixels[k+n]!;
  }
  return row;
}
const seams:any[]=[], holes:any[]=[], failed:any[]=[];
let water=0, dock=0, tested=0, masked=0, joins=0, checks=0, extra=0;
const inside=(t:number)=>t>=0&&t<TILE;
async function tile(t:number){
  const {i,j,points}=tiles[t]!,X=i*TILE,Y=j*TILE;
  const scene=images.enter(world,[(X+TILE/2)/S,(Y+TILE/2)/S]);
  await scene.all;
  checkProps(i,j);
  ink=undefined;
  const el=survey.relief.project(ground.tile(i,j,probe),i,j);
  const data=el.getContext('2d')!.getImageData(0,0,full,full).data;
  let blank=true,black=0;
  for(let k=0;k<data.length;k+=128){
    if(data[k]!+data[k+1]!+data[k+2]!<6)black++;
    if(data[k]!==data[0]||data[k+1]!==data[1]||data[k+2]!==data[2])blank=false;
  }
  if(blank || black>80)failed.push({i,j,blank,black});
  for(const vertical of [true,false]){
    const label=(a:number,b:number)=>a+'/'+b+'/'+vertical;
    const k=label(i,j), last=seen.get(k);
    if(last){
      joins++;seen.delete(k);
      const diff=compare(last,strip(data,vertical,pad));
      if(diff.longest>=10 || diff.total>=45){
        const x=X+(vertical?0:diff.index),y=Y+(vertical?diff.index:0);
        const hit=[world.roads.near(x/S,y/S,30),world.trails.near(x/S,y/S,30)]
          .map((a,n)=>a&&{d:a.d,line:a.line+(n?world.roads.lines.length:0)})
          .filter(a=>!!a).sort((a,b)=>a.d-b.d)[0];
        seams.push({x,y,vertical,...diff,id:hit?lanes[hit.line]!.id:'-',distance:hit?round(hit.d*S):-1});
      }
    }
    seen.set(label(i+Number(vertical),j+Number(!vertical)),strip(data,vertical,pad+TILE));
  }
  const decks=current?ground.crossings.map(b=>({x:b.x,y:b.y,w:b.span*.5+95})):
    reaches.filter(b=>b.drain===undefined).map(b=>({x:b.at[0]*S,y:b.at[1]*S,w:b.beam*.5+85}));
  const nearby=decks.filter(b=>abs(b.x-X-256)<256+b.w&&abs(b.y-Y-256)<256+b.w);
  for(const p of points){
    if(inside(p.x-X)&&inside(p.y-Y))tested++;
    for(const off of [-.8,-.4,0,.4,.8,-1.32,1.32]){
      const x=floor(p.x+off*p.nx*p.half)-X,y=floor(p.y+off*p.ny*p.half)-Y;
      if(!inside(x)||!inside(y))continue;
      // 舊港口路線包含航線。只略過海上的樣點與海岸抗鋸齒的半個像素。
      if(current && p.id===sailing){
        const u=(x+X+.5)/S,v=(y+Y+.5)/S;
        if(!world.isLand(u,v)||world.coast.near(u,v,.5/S)){water++;continue}
      }
      if(nearby.some(b=>hypot(p.x-b.x,p.y-b.y)<b.w)){masked++;continue}
      const o=((y+pad)*full+x+pad)*4;
      // 原路寬和外突門檻照舊。只在原支路內側接上同一條、實際有填色的故事路床。
      const colored=painted(x,y) || (current && abs(off)<1 && p.id.startsWith('trail-') &&
        stories.covered(Number(p.id.slice(6)),x+X,y+Y));
      checks++;
      if(!current && p.id==="pier-lane" && !colored && abs(off)<1){
        const u=x+X-landing.x,v=y+Y-landing.y,c=Math.cos(landing.angle),s=Math.sin(landing.angle);
        if(abs(u*c+v*s+22)<68 && abs(-u*s+v*c+4)<30 && images.art["span-wood"]?.naturalWidth && data[o]!>data[o+2]!+22){dock++;continue}
      }
      if(abs(off)>1){
        if(!colored||world.verge((x+X)/S,(y+Y)/S,2)*S<7)continue;
        extra++;
      }else if(colored)continue;
      holes.push({id:p.id,km:p.km,x:x+X,y:y+Y,off});
    }
  }
}
async function batch(start:number,n:number){
  for(let t=start;t<Math.min(tiles.length,start+n);t++){
    try{await tile(t)}catch(err){failed.push({i:tiles[t]!.i,j:tiles[t]!.j,error:String(err)})}
  }
}
function result(){return {stories:stories.report(),walks:walkOf(world).stops.map(s=>s.id),fields:sitesOf(world).map(s=>s.road),blocked,scannedProps,junctions,roadTiles,doors:ground.entries.length,dock,water,sharp,strongest,tiles:tiles.length,lines:lanes.length,joins,tested,masked,checks,extra,failed,holes,seams,bends}}
async function photo(x:number,y:number,w=390,h=390,field?:string){
  const site=field ? sitesOf(world).find(s=>s.road===field)??walkOf(world).stops.find(s=>s.id===field) : undefined;
  if(field && !site)throw Error('沒有觀察位置 '+field);
  if(site) {
    x=site.at[0]*S;y=site.at[1]*S;
    const paths=new TownPaths(world);
    for(const [gate,dx] of survey.walls)paths.add(gate,dx);
    if(nearestPlace([...world.stops,...world.stations],...site.at,paths))throw Error('城門擋住觀察 '+field);
  }
  const growth:ReturnType<typeof ground.scatter>=[];
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const g=canvas.getContext('2d')!,ox=round(x-w/2),oy=round(y-h/2);
  await images.enter(world,[x/S,y/S]).all;
  for(let i=floor(ox/TILE);i*TILE<ox+w;i++)for(let j=floor(oy/TILE);j*TILE<oy+h;j++){
    growth.push(...scatter(i,j));
    const el=survey.relief.project(ground.tile(i,j),i,j);g.drawImage(el,pad,pad,TILE,TILE,i*TILE-ox,j*TILE-oy,TILE,TILE);
  }
  if(site) {
    const item=growth.find(a=>a.key===site.key && hypot(a.x-site.mark[0]*S,a.y-site.mark[1]*S)<1);
    if(!item)throw Error('未繪出路邊景物 '+field);
  }
  for(const a of growth.sort((a,b)=>a.y-b.y)){
      let art=images.art[a.key];
      if(animalArt[a.key]){art=new Image();art.src=animalArt[a.key]!;await art.decode()}
      if(!art?.naturalWidth)throw Error('缺圖 '+a.key);
      const Y=survey.relief.lift(a.x,a.y);
      g.save();g.translate(a.x-ox,a.y-oy-Y);
      if(a.flip)g.scale(-1,1);
      g.drawImage(art,-a.w/2,-a.h*(a.key==='magpie'?.67:.97),a.w,a.h);g.restore();
  }
  return canvas.toDataURL('image/jpeg',.94).split(',')[1];
}
Object.assign(window,{batch,result,photo});
