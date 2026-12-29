import {files} from '../../../src/content/maps/index.ts';import {zoneSchema} from '../../../src/content/schema.ts';const zones=files.map(f=>zoneSchema.parse(f));
import '../../../src/ui/packs-all.ts';
import {World} from '../../../src/ui/world/index.ts';
import {activeTraces,leaveTraces} from '../../../src/engine/trace.ts';
import {spritesOf} from '../../../src/ui/sprites.ts';
import {dress} from '../../../src/engine/quest.ts';
import {foes,traceFiles,quests} from '../../../src/ui/content.ts';
import {bodyOf} from '../../../src/ui/world/props.ts';
import {gateOf} from '../../../src/ui/flow.ts';
import {objectsOf} from '../../../src/engine/map.ts';
import {sceneryKeys} from '../../../assets/map/millstone/scenery.ts';
const world=await World.boot(document.querySelector('.stage'));
window.zones=zones.map(z=>[z.id,z.rooms?.map(r=>r.id)]);
window.world=world;
window.show=async (id,room,at=null,restored=false,finished=null,endings={})=>{
 const base=present(zones.find(a=>a.id===id),restored);
 const completed=finished??(restored&&id==='tide-tower'?['m6-first-hello']:[]);
 const file=traceFiles.find(t=>t.zone===id);
 const story=Object.fromEntries(completed.map(q=>[q,{beat:1,at:null,ending:endings[q]??'end',turns:[]}]));
 const progress={story,flags:[],seen:{},wrongBook:[]};
 const town=finished?dress(base,quests.filter(q=>completed.includes(q.questId)),progress):base;
 const z=finished&&file?leaveTraces(town,activeTraces(file,progress,0)):town;
 await world.prepare(finished?spritesOf(base):[...sceneryKeys(id),...(z.ground?['ground-'+z.ground]:[]),...objectsOf(z).map(o=>bodyOf(o))],z);
 world.zone({zone:z,completed,foes,childGrade:4,restored,still:true,alone:false,unmet:false,gate:gateOf(base),dpr:1,calmed:[],opened:[],at,big:1,room,quiet:true});
}
import {present,TILE,routeTo,gatesOf,approach,reachable} from '../../../src/engine/map.ts';
import {streetOf} from '../../map/streets/index.ts';
import {kindOf} from '../../../src/engine/streets.ts';
import {drawn} from '../../map/streets/catalog.ts';
// 讀實際材質，包括已合成的背景街屋。審圖用，絕不在玩家裝置上讀取畫素。
function mask(img) {
  const f=img.frame,w=Math.ceil(img.displayWidth),h=Math.ceil(img.displayHeight);
  const el=document.createElement('canvas'); el.width=w; el.height=h;
  const g=el.getContext('2d');
  if(img.flipX){g.translate(w,0);g.scale(-1,1)}
  g.drawImage(f.source.image,f.cutX,f.cutY,f.cutWidth,f.cutHeight,0,0,w,h);
  const bytes=g.getImageData(0,0,w,h).data;
  const left=img.x-img.originX*w,top=img.y-img.originY*h;
  return (x,y)=>{
    const u=Math.floor(x-left),v=Math.floor(y-top);
    return u>=0&&u<w&&v>=0&&v<h&&bytes[(v*w+u)*4+3]>=128;
  };
}
window.inspectTown=()=>{
  const scene=world.zoneScene, z=scene.map, s=streetOf(z.id);
  const cells=[...reachable(z)].map(x=>x.split(',').map(Number));
  const routes=gatesOf(z,null).map(g=>{
    const {tile}=approach(z,g);
    const points=routeTo(z,(z.spawn[0]+.5)*TILE,(z.spawn[1]+.5)*TILE,[tile]);
    return {id:g.id,tile,steps:points.map(p=>p.map(x=>Math.floor(x/TILE)).join())};
  });
  const used=new Set(routes.flatMap(g=>g.steps)), rows=[], missing=[];
  function check(id,type,img,at,size,door=null,source=null){
    if(!img||img.texture.key==='__MISSING'){missing.push(id);return}
    const opaque=mask(img), risk=[], road=[], via=[];
    const width=Math.round(img.displayWidth),height=Math.round(img.displayHeight);
    for (const [c,r] of cells) {
      const x=(c+.5)*TILE, y=(r+.5)*TILE;
      if(y>=img.depth||Math.abs(x-img.x)>width/2+8||y<img.y-height)continue;
      let n=0;
      for(let dx=-8;dx<=8;dx+=4)for(let dy=1;dy<=51;dy+=5)if(opaque(x+dx,y-dy))n++;
      if(n<28)continue;
      const cell=[c,r].join();
      risk.push(cell);
      if('=:B'.includes(z.rows[r][c]))road.push(cell);
      if(used.has(cell))via.push(cell);
    }
    rows.push({id,type,key:img.texture.key,at,size,door,source,width,height,risk,road,via});
  }
  for(const o of z.objects) {
    if(o.kind==='building'||scene.bodies.has(o.id))check(o.id,o.kind,scene.bodies.get(o.id),o.at,o.size??[1,1],o.door?.at);
  }
  for(const [i,h] of s.houses.entries()){
    const {size:[w,d],tall}=kindOf(h.art);
    const img=scene.tinted.find(a=>a.texture.key.startsWith('street-'+h.art)&&a.x===(h.at[0]+w/2)*TILE&&a.y===(h.at[1]+d)*TILE);
    check('street-'+i,tall?'street':'field',img,h.at,[w,d],null,drawn[h.art]?'原畫':'借圖');
  }
  return {id:z.id,name:z.name,cells:cells.length,missing,routes,rows};
};
