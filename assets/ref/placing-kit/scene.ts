import { preview,marks082 } from '../span080/preview.ts';
import { SCALE as S, Lines, paceOf } from '../../../src/engine/realm.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';
import { Survey,wayside,tallOf } from '../../../src/ui/world/survey.ts';
import { TILE } from '../../../src/ui/world/land.ts';
import { LandImages } from '../../../src/ui/world/district.ts';
import { roadFile } from '../../../src/ui/road/art.ts';
import { PER_METER } from '../../map/scale.ts';
import { habitatMix } from '../../map/road051/mix.ts';
import { sitesOf,relicsOf } from '../../map/road051/observations.ts';
import { gullies,reaches } from '../../map/span080/sheet.ts';
import { approach } from './approach.ts';
import { record } from './cards.ts';
import { arrange,inspect,type Terrain,type Guard,type XY } from './rules.ts';
import { paint, type Sprite } from './view.ts';

const read=async(url:string)=>{ const img=new Image();img.src=url;await img.decode();return img };
const world=preview(),land=new LandImages(k=>read(roadFile(k)));
const survey=new Survey(world,world.faded,land.art,0);
const marks=marks082(world),fixtures=[...survey.fixtures,...wayside(marks)];
const drains=gullies.map(g=>({path:new Lines([g.path]),half:g.half}));
const {floor,abs,hypot}=Math;
function water(x:number,y:number){
  // 超過 16 格只記下界。溪溝半寬含在內，涵洞不給新物件搶位。
  let lo=0,hi=16;
  for(let k=0;k<12;k++){
    const margin=(lo+hi)/2;
    if(!world.dryGround(x,y,margin)||world.isLake(x,y)||inCreek(x,y,margin)||
       drains.some(g=>g.path.near(x,y,g.half+margin)))hi=margin;
    else lo=margin;
  }
  return lo*S;
}
async function scene(key:string,manual:XY|null,block:boolean){
  const {card,site}=record(key);
  const [x,y]=manual??[site.x,site.y],cx=x*S,cy=y*S;
  const anchor:XY=[cx,cy],sprites:Sprite[]=[],guards:Guard[]=[];
  // 一次只建當地地磚與相鄰前景。長程世界的座標先轉世界像素，不把地理里程當作人物尺寸。
  await land.enter(world,[x,y]).all;
  for(let i=floor((cx-1080)/TILE);i<=floor((cx+1080)/TILE);i++)
    for(let j=floor((cy-980)/TILE);j<=floor((cy+1150)/TILE);j++){
      const tile=survey.relief.project(survey.ground.tile(i,j),i,j);
      sprites.push({image:tile,x:i*TILE,y:j*TILE,w:TILE,h:TILE,tile:true});
      for(const f of survey.sow(i+'/'+j,fixtures)){
        if(abs(f.x-cx)>1050||abs(f.y-cy)>1090)continue;
        const image=land.art[f.key];
        if(!image)continue;
        sprites.push({image,x:f.x,y:f.y-survey.relief.lift(f.x,f.y),w:f.w,h:f.h,flip:f.flip});
        if(f.h>38)guards.push({kind:'前景遮住',at:[f.x,f.y-f.h*.36],radius:Math.max(f.w*.33,f.h*.36)});
      }
    }
  for(const f of fixtures){
    if(f.gate)guards.push({at:[f.gate.at.x,f.gate.at.y],kind:'門口',radius:44});
    if(abs(f.x-cx)>960||abs(f.y-cy)>860)continue;
    guards.push({at:[f.x,f.y],kind:f.resident?'住民':'既有地物',radius:(f.width??68)/2});
    if(!f.url)continue;
    const image=await read(f.url),w=f.width??tallOf(f)*image.width/image.height;
    sprites.push({image,x:f.x,y:f.y,w,h:w*image.height/image.width});
  }
  for(const [u,v] of [...marks.map(a=>a.at),...sitesOf(world).map(a=>a.at),...relicsOf(world).map(a=>a.stop),
    ...world.spots.map(a=>a.at),...world.stations.map(a=>a.at),...world.stops.map(a=>a.at)]){
    guards.push({kind:'互動站位',at:[u*S,v*S],radius:34});
  }
  for(const f of reaches)if(f.build!=='slab')guards.push({kind:'橋頭',at:[f.at[0]*S,f.at[1]*S],radius:hypot(f.lane,f.beam)/2+58});
  if(block)guards.push({kind:'測試站位',at:[cx,cy+55],radius:24});
  const near=guards.filter(g=>hypot(g.at[0]-cx,g.at[1]-cy)<820+g.radius);
  // 第二次檢查主景的實際投影。地面腳點通過仍可能排在屋後。
  const masks=sprites.filter(s=>!s.tile&&s.h>=38).map(s=>{
    const c=document.createElement('canvas');c.width=Math.ceil(s.w);c.height=Math.ceil(s.h);
    const ctx=c.getContext('2d')!;
    if(s.flip){ctx.translate(c.width,0);ctx.scale(-1,1)}
    ctx.drawImage(s.image,0,0,c.width,c.height);
    const data=ctx.getImageData(0,0,c.width,c.height).data;
    // 積分圖讓沿路每一步都能一次查整個人物框。
    const pitch=c.width+1,sum=new Uint32Array(pitch*(c.height+1));
    for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){
      const k=pitch*(j+1)+i+1;
      sum[k]=sum[k-1]!+sum[k-pitch]!-sum[k-1-pitch]!+Number(data[(j*c.width+i)*4+3]!>63);
    }
    return (u:number,v:number,rx:number,ry:number)=>{
      const left=s.x-c.width/2,top=s.y-c.height;
      const a=Math.max(0,Math.floor(u-rx-left)),b=Math.max(0,Math.floor(v-ry-top));
      const z=Math.min(c.width,Math.ceil(u+rx-left)),t=Math.min(c.height,Math.ceil(v+ry-top));
      return a<z&&b<t&&sum[t*pitch+z]!+sum[b*pitch+a]!>sum[b*pitch+z]!+sum[t*pitch+a]!;
    };
  });
  const terrain:Terrain={
    guards:near,placed:[],metre:PER_METER,depthRatio:.55,space:'室外',
    region:hypot(x-site.x,y-site.y)<=12?card.region:'超出試放區',eras:['古文明'],
    test([a,b]){
      const u=a/S,v=b/S,m=habitatMix(world,u,v);
      return {habitat:m.weights,slopeDeg:Math.atan(m.slope)*180/Math.PI,
        water:water(u,v),road:S*world.verge(u,v,24),ground:['.','t'].includes(world.ground(u,v))};
    },
    approach:approach(world,survey.walls,near,([x,y])=>masks.some(hit=>hit(x,y-22,14,28))||drains.some(g=>g.path.near(x/S,y/S,g.half+.16))),
    visible([x,y],[a,b],w,d,h){
      return !masks.some(hit=>hit(x,y-h/2,w/2+8,(h+d)/2+8)||hit(a,b-22,18,36));
    },
    canStand([a,b]){return !!paceOf(world.ground(a/S,b/S))&&water(a/S,b/S)>13},
  };
  const original=inspect(card,anchor,terrain);
  const local=arrange(card,anchor,terrain,card.id==='door'?S*2:S*8,!!manual||block);
  const expand=card.id==='door'&&!!local.errors.length&&!manual&&!block;
  const result=expand?arrange(card,anchor,terrain,S*9):local;
  const area=terrain.test(result.at);
  const meta={outside:expand&&!result.errors.length,key:card.id,review:card.review,name:site.name,anchor:[x,y],
    chosen:result.at.map(n=>+(n/S).toFixed(4)),position:result,original,habitat:area.habitat,guards:near,
    testOnly:block,locked:!!manual||block};
  paint(card,meta,sprites,world,survey);
  return meta;
}
Object.assign(window,{scene});
