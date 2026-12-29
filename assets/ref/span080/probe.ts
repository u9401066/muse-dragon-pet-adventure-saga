/** 在真正的 Ground 地磚上檢查定案路線。只在開發環境注入待 Claude 接入的路線，不修改遊戲存檔。 */
import { Lines, SCALE as S, type Pt } from '../../../src/engine/realm.ts';
import { realm } from '../../../src/ui/realm.ts';
import { Ground, TILE } from '../../../src/ui/world/land.ts';
import { LandImages, localArt } from '../../../src/ui/world/district.ts';
import { roadFile } from '../../../src/ui/road/art.ts';
import { STATION } from '../../../src/ui/art-list.ts';
import { reaches } from '../../map/span080/sheet.ts';
import { installSpans, keysFor } from '../../map/crossings070/works.ts';
import { forks080, forkKeys080 } from '../../map/span080/forks/sheet.ts';
import { roads } from '../../../docs/roads080/routes.json';
import boat from '../../maps/life/boat-front.webp';
import child from '../../map/party/frames/road-3/road-3-front.webp';
import syl from '../../map/party/frames/sylvie/sylvie-front.webp';
import pet from '../../map/party/frames/dragon/dragon-front.webp';

async function load(url:string) {
  if (!url) throw Error('未登記的圖檔');
  const img=new Image();img.src=url;await img.decode();return img;
}
const r=Object.create(realm().retreat(99)) as ReturnType<typeof realm>;
const lines=(p:number[][][])=>new Lines(p as [number,number][][]);
const forks=forks080.filter(s=>s.mouth);
const water=roads.find(s=>s.id==='grey-ferry')!;
const stations=forks080.filter(x=>!x.mouth);
Object.assign(r,{
  roads:lines(roads.filter(s=>['大道','車路'].includes(s.level)&&s.openKey!=='NEVER').map(s=>s.pts)),
  trails:new Lines([...forks.map(s=>[s.mouth!,s.at]),...roads.filter(s=>s.level==='小徑'&&s.openKey!=='NEVER').flatMap(s=>(s.drawnParts??[s.pts]) as [number,number][][]),[...water.pts.slice(0,7),[1006.2599,1006.5551]] as [number,number][],[[1007.6065,1007.5451],...water.pts.slice(7)] as [number,number][]]),
  bridges:[],spots:forks,stations:stations.map(s=>({...s,isle:null})),
});
const active=new Set(roads.filter(s=>s.openKey!=='NEVER'||s.id==='old-straight-1').map(s=>s.id));
installSpans(r,active,new Set(forks080.map(f=>f.id)));
const seen=new Set<string>();
const land=new LandImages(async k=>{const im=await load(roadFile(k));seen.add(k);return im});
const ground=new Ground(r,land.art);
const line=[...reaches,...forks080];
const hull=load(boat);
const cast=Promise.all([child,syl,pet].map(load));
const board=document.createElement('canvas');
board.width=390;board.height=620;document.body.appendChild(board);
const g=board.getContext('2d')!;
async function shoot(id:string) {
  const b=line.find(s=>s.id===id)!;
  const [x,y]=b.at, px=x*S,py=y*S;
  const staging='key' in b?b:undefined;
  const keys=staging?forkKeys080(id):keysFor(b as typeof reaches[number]);
  const pack=localArt(r,x,y);
  if(!keys.every(k=>pack.includes(k)))throw Error('未預取 '+id);
  const scene=land.enter(r,b.at);
  await scene.all;
  for(const k of keys)if(!scene.art[k])throw Error('缺 '+k);
  const z=staging?(staging.road.startsWith('lane-')?.61:.81):1;
  const centerX=px+(staging?staging.art[0]*.42:0),centerY=py-(staging?(staging.road.startsWith('lane-')?251:79):24);
  const x0=Math.floor(centerX-195/z), y0=Math.floor(centerY-310/z);
  const extras=[]; const times=[];
  g.save();g.scale(z,z);g.translate(-x0,-y0);g.imageSmoothingQuality='high';
  for(let i=Math.floor(x0/TILE);i*TILE<x0+390/z;i++)for(let j=Math.floor(y0/TILE);j*TILE<y0+620/z;j++){
    const start=performance.now(),tile=ground.tile(i,j);times.push(performance.now()-start);
    g.drawImage(tile,2,2,TILE,TILE,i*TILE,j*TILE,TILE,TILE);
    for(const item of ground.scatter(i,j)) {
      const image=land.art[item.key];
      if(!image)continue;
      extras.push({...item,image});
    }
  }
  if(staging){
    const [dx,dy,w]=staging.art;
    const image=await load(staging.mouth?roadFile(staging.key):STATION[staging.id]!);
    extras.push({image,x:px+dx,y:py+dy,w,h:w*image.height/image.width,flip:false});
  }
  const unoccupied='kind' in b&&b.kind==='drain'?board.toDataURL('image/jpeg',.89):undefined;
  const group=await cast;
  for(const [index,image] of group.entries()){
    if(id==='grey-rope'&&index>0)continue;
    if(staging&&index>0)continue;
    const w=[65,67,76][index]!;
    let dx=[0,-42,35][index]!,dy=[0,-58,48][index]!;
    if ('kind' in b) {
      const start=b.kind==='ferry'?-19:index===0?0:index===1?-51:39;
      const x0=px+start*Math.cos(b.angle),y0=py+start*Math.sin(b.angle);
      const way=roads.find(q=>q.id===b.road)!;
      const trail=new Lines([way.pts as [number,number][]]).near(x0/S,y0/S,2);
      dx=trail?trail.at[0]*S-px:x0-px;dy=trail?trail.at[1]*S-py:y0-py;
    }
    extras.push({image,x:px+dx,y:py+dy,w,h:w,flip:false,actor:true});
  }
  for(const item of extras.sort((a,b)=>a.y-b.y)){
    g.save();g.translate(item.x,item.y);if(item.flip)g.scale(-1,1);
    const {image,w,h}=item;
    if('actor'in item&&staging?.road.startsWith('lane-')){
      const ship=await hull;
      g.drawImage(ship,-52,-79,104,104);
      g.drawImage(image,0,0,256,150,-w/2,-12-h*147/256,w,h*150/256);
      g.drawImage(ship,0,248,384,136,-52,-12,104,104*136/384);
    }else if('actor'in item){
      g.fillStyle='#22180d6e';g.beginPath();g.ellipse(0,-1,13,4,0,0,7);g.fill();
      g.drawImage(image,0,0,256,256,-w/2,-h*226/256,w,h);
    }else g.drawImage(image,-w/2,-h,w,h);
    g.restore();
  }
  g.restore();
  return {id,keys,times,unoccupied,packs:pack.filter(k=>/^(span|fork080|drain)-/.test(k)),seen:seen.size,src:board.toDataURL('image/jpeg',.92)};
}
Object.assign(window,{shoot,points:line.map(b=>b.id)});
