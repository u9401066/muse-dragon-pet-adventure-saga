import { selectSites } from '../road051/observations.ts';
import { landDeck, landing } from './landing.ts';
import { SCALE, type Realm } from '../../../src/engine/realm.ts';
import { reaches, type Reach } from '../span080/sheet.ts';
import { bridgeKeys } from '../span080/bridge-art/sheet.ts';
import { forks080, forkKeys080, paintForks080 } from '../span080/forks/sheet.ts';
import { drawDrain, drainKeys } from './drain.ts';
import { cutDeck, drawSpan, frame, swale } from './span.ts';
import { crossingLayers, type CrossingLayer } from './layer.ts';

export const keysFor=(b:Reach)=>b.drain===undefined?bridgeKeys(b):drainKeys(b.drain);

/** 在該次路網建好、開始預載區域前呼叫。roads 包括故事已開放的渡口段，封路只能顯示遺跡。
 * 這裡不決定開路、不碰通行或存檔。船正在行進時 caller 另掛船身，渡頭只保留繩索。 */
export function installSpans(r:Realm,roads:ReadonlySet<string>,spots:ReadonlySet<string>, options:{movingFerry?:boolean;cartWidth?:number}={}) {
  selectSites(r,roads);
  const pier=roads.has('pier-lane');
  const active=reaches.filter(b=>roads.has(b.road));
  const ids=forks080.filter(s=>spots.has(s.id)&&s.backdrop).map(s=>s.id);
  // 限制樹冠和大型岩石的投影，保留矮草、護岸及前後景。只在建立地磚時篩一次。
  const clearings:{x:number;y:number;w:number;h:number}[]=[];
  for(const b of active) {
    const w=b.lane+24,h=b.beam+22,c=Math.abs(Math.cos(b.angle)),s=Math.abs(Math.sin(b.angle));
    clearings.push({x:b.at[0]*SCALE,y:b.at[1]*SCALE-9,w:(h*c+w*s)/2,h:(w*c+h*s)/2+17});
  }
  for(const f of forks080)if(spots.has(f.id)){
    const x=f.at[0]*SCALE,y=f.at[1]*SCALE;
    clearings.push({x,y:y-22,w:44,h:53});
    for(const [dx,dy,w] of f.backdrop?[f.art,f.backdrop.art]:[f.art]){
      const h=w*(f.mouth?.85:1.14);
      clearings.push({x:x+dx,y:y+dy-h/2,w:w*.48,h:h/2});
    }
  }
  const cache=new Map<string,Reach[]>();
  const tile=(x:number,y:number,size:number)=>{
    const k=x+'/'+y+'/'+size;
    let list=cache.get(k);
    if(!list) {
      list=active.filter(b=>{
        const pad=b.bend?500:220;
        return Math.abs(b.at[0]*SCALE-x-size/2)<=size/2+pad && Math.abs(b.at[1]*SCALE-y-size/2)<=size/2+pad;
      });
      if(cache.size>=128)cache.clear();
      cache.set(k,list);
    }
    return list;
  };
  const layer:CrossingLayer={
    clearance(X,Y,size) {
      const near=clearings.filter(b=>b.x+b.w>=X-320 && b.x-b.w<=X+size+320 && b.y+b.h>=Y-512 && b.y-b.h<=Y+size+24);
      if(!near.length)return;
      return p=>p.h<35 || !near.some(b=>Math.abs(p.x-b.x)<p.w*.4+b.w && p.y>=b.y-b.h && p.y-p.h<b.y+b.h);
    },
    nearby(x,y) {
      const keys=new Set<string>();
      if(pier && Math.hypot(x-landing.x/SCALE,y-landing.y/SCALE)<50){keys.add('span-wood');keys.add('span-pile')}
      for(const b of active)if(Math.hypot(b.at[0]-x,b.at[1]-y)<50)
        for(const k of keysFor(b))keys.add(k);
      for(const s of forks080)if(ids.includes(s.id)&&Math.hypot(s.at[0]-x,s.at[1]-y)<50)
        for(const k of forkKeys080(s.id))keys.add(k);
      return [...keys];
    },
    water(g,a,x,y,size) {
      for(const b of tile(x,y,size)) swale(g,b,a);
    },
    mask(g,x,y,size) {
      for(const b of tile(x,y,size)) cutDeck(g,b);
    },
    finish(g,a,x,y,size) {
      paintForks080(g,a,x,y,size,ids);
      if(pier)landDeck(g,a,x,y,size);
      for(const b of tile(x,y,size)){
        if(b.drain===undefined)drawSpan(g,b,a,options.movingFerry?-1:0);
        else {
          g.save();frame(g,b);
          // 目前地磚把車路和大道都畫成 79 px，待三種路面接上再指定 63。
          const width=b.road==='grey-ferry'?48:b.lane===63?(options.cartWidth??79):b.lane;
          drawDrain(g,b.drain,a,width,b.width,b.flow-b.angle);
          g.restore();
        }
      }
    },
  };
  crossingLayers.set(r,layer);
  return layer;
}
