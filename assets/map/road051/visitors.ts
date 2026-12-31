import { type Realm } from '../../../src/engine/realm.ts';
import type { Term, Weather } from '../../../src/engine/weather.ts';
import { sun } from '../daylight/sun.ts';
import { lyingOn, whiteOn } from '../daylight/weather.ts';
import { habitatMix, type HabitatMix } from './mix.ts';

// 原有河段、日夜與固定觀察點照舊。只在空出的動物候選點試著補一隻，
// 使用原有步距和亂數，換磚與折返不會重抽。低海岸要有水氣，林緣要有遮蔽。
export function edgeAffinity(mix: HabitatMix) {
  const {elevation:z, weights:w}=mix;
  const clamp=(n:number)=>Math.min(1,Math.max(0,n));
  const wet=Math.max(w.河口,w.溼地,w.海岸*(1-w.沙丘));
  const cover=Math.max(w.森林,w.霧林,w.冷杉林,mix.density);
  const shelter=Math.min(1,cover*1.5)*(1-Math.max(w.海岸,w.岩坡,w.溼地,w.雪地));
  return {
    egret: wet*clamp((100-z)/80)*clamp(1-mix.slope/.1)*(1-w.外海),
    muntjac: shelter*clamp((z-350)/350)*clamp((3000-z)/400),
  };
}

export function edgeAnimal(r: Realm,x:number,y:number,t:number) {
  if (t < .36 || t >= .65 || r.verge(x,y,4) >= 3 || !r.isLand(x,y) || r.isLake(x,y)) return;
  const a=edgeAffinity(habitatMix(r,x,y,whiteOn(sun),lyingOn(sun,x,y)));
  if(t-.36 < a.egret*.25)return 'egret';
  if(t-.36 < a.muntjac*.26)return 'muntjac';
}

// 地磚配置時取一次當地草木與水岸的權重。分數用來安排遊戲裡的覓食機會，並非野外調查的數量。
export function foodAt(mix:HabitatMix){
  const {plants:p,weights:w,lush}=mix;
  const shoots= Math.max(p.reed,p.fern,p.tea, mix.ground.grass)*lush;
  const shade= Math.max(w.森林,w.霧林,w.冷杉林,mix.density);
  const litter=shade*lush;
  const water= Math.max(w.河岸,w.溪谷,w.河口,w.溼地,w.湖泊);
  return {shoots,litter,water};
}
type Food=ReturnType<typeof foodAt>;
type Sky=Pick<Weather,'rain'|'fog'|'ground'>;
export function forage(key:string,food:Food,term:Term,sky:Sky) {
  const {shoots,litter,water}=food;
  const wet=sky.ground==='wet'||sky.rain>.05, snow=sky.ground==='snow';
  const leaves=shoots*(term==='winter'?.4:term==='first'?.8:1);
  // 林地落葉蔭溼，黑冠麻鷺到草地找蚯蚓。帝雉在雨後或霧起時較容易走到林緣。
  const worms=Math.min(1,(litter+leaves)*.65+(wet?.42:0));
  // 林緣的草籽、掩蔽和田鼠，入夜後會引來石虎。
  const mice=Math.min(1,leaves*.7+litter*.5+(term==='first'?.2:0));
  const downpour=sky.rain>.62;
  switch(key){
    // 林緣與田邊的花源隨草木、花期和天氣改變。保留原地的草木，訪花昆蟲會躲雨。
    case 'honeybees': case 'dwarf-crow': {
      if(snow||downpour||term==='winter')return 0;
      const nectar=Math.min(1,shoots+.3*litter+.16*water);
      const bloom=term==='second'?1:term==='summer'?.88:.68;
      return (.67+.33*nectar)*bloom*(wet?.6:1);
    }
    case 'muntjac': return snow?.3:.52+.48*leaves;
    case 'leopard-cat': return downpour||snow?.25:.53+.47*mice;
    case 'night-heron': return downpour||snow?0:.35+.65*worms;
    case 'mikado': return downpour||snow?0:Math.min(1,.5+.36*worms+(wet||sky.fog>.1?.28:0));
    case 'magpie': return downpour?0:.66+.34*Math.max(worms,mice);
    case 'kingfisher': case 'dipper': case 'egret':
      // 岸邊有淺水才好找吃的。大雨時離開裸露的灘地。
      return downpour?0:.65+.35*water;
    default: return 1;
  }
}
