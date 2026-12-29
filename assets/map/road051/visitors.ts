import { type Realm } from '../../../src/engine/realm.ts';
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
  const a=edgeAffinity(habitatMix(r,x,y,'first'));
  if(t-.36 < a.egret*.25)return 'egret';
  if(t-.36 < a.muntjac*.26)return 'muntjac';
}
