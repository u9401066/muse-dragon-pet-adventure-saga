import type { Habitat } from '../../engine/landform/ecology.ts';
import type { Term, Weather } from '../../engine/weather.ts';

type Belt = Habitat['id'];
type Air = Pick<Weather,'ground'|'snow'|'rain'|'fog'|'wind'|'water'|'still'>;
// 濕度、庇蔭、迎風程度、春夏秋冬可覓食的相對機會，都是遊戲參數。實際出沒仍看落腳點和物種作息。
type HabitatRule = readonly [number,number,number,readonly [number,number,number,number]];
const rules = {
  sea:     [1,0,1,[.70,.94,.84,.54]],
  shore:   [.48,.16,.94,[.69,.82,.76,.48]],
  stream:  [.58,.44,.53,[.93,.79,.85,.54]],
  ravine:  [.67,.61,.46,[.84,.68,.90,.50]],
  marsh:   [.77,.32,.68,[.93,.95,.78,.70]],
  mudflat: [.60,.06,.83,[.73,.66,.82,.95]],
  silt:    [.25,.14,.73,[.71,.93,.64,.30]],
  badland: [.06,.05,.83,[.38,.46,.28,.18]],
  dune:    [.09,.08,1,[.48,.54,.41,.23]],
  scrub:   [.34,.42,.87,[.62,.78,.75,.23]],
  alpine:  [.17,.08,1,[.38,.78,.43,.12]],
  frost:   [.07,0,1,[.06,.13,.05,0]],
  fir:     [.39,.79,.44,[.56,.76,.86,.39]],
  cloud:   [.65,.87,.31,[.94,.83,.98,.52]],
  pasture: [.27,.12,.96,[.79,.98,.66,.27]],
  dry:     [.09,.19,.82,[.58,.64,.40,.23]],
  grove:   [.52,.94,.22,[.97,.89,.98,.62]],
  meadow:  [.24,.31,.59,[.98,.85,.77,.38]],
} as const satisfies Record<Belt,HabitatRule>;
const quarter={second:0,summer:1,first:2,winter:3} as const;
const unit=(n:number)=>Math.min(1,Math.max(0,n));

/** 天候、田埂、潮位共用同一個時鐘。地面溼度沿用降雨過後的殘留時間。 */
export function cycleAt(id:Belt,term:Term,hour:number,sky:Air,tide:number){
  const [moist,shade,exposure,season]=rules[id];
  const shores=id==='mudflat'||id==='shore';
  const stream=id==='ravine'||id==='stream'||id==='marsh'||id==='silt';
  const level=sky.water==='tide'?1:tide;
  const flood=stream && (sky.water==='rise'||sky.water==='upstream'||sky.water==='bed');
  const low=stream && sky.water==='low';
  const fog=sky.fog*shade;
  const wet=unit((low?moist*.44:moist)+fog*.42+(sky.ground==='wet'?.42:0)+sky.rain*.61+
    (shores?(level-.5)*.72:flood?.72:0));
  const snow=sky.ground==='snow'?1:unit(sky.snow*1.4);
  const wind=sky.still?0:sky.wind.force*exposure;
  const dusk=unit(1-Math.abs(Math.abs(hour-12)-6)/2.5);
  const shelter=unit(shade+.14*wet-.28*wind);
  // 大水蓋過淺灘，退潮才露出泥灘。溪水暴漲不把鳥引到岸邊。
  const access=shores?1-level*.87:flood?.15:low?.58:1;
  const forage=unit(season[quarter[term]]*(.72+.35*wet+.18*dusk)*(1-.72*snow)*(1-.6*sky.rain)*access);
  return {wet,snow,wind,shelter,forage,access,level,dusk};
}
export type Cycle = ReturnType<typeof cycleAt>;
