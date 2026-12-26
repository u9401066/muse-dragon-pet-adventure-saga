import type { Sheet } from '../../../src/ui/world/props.ts';
import academy from './academy.webp';
import candles from './candles.webp';
import herbs from './herbs.webp';
import home from './home.webp';
import bakery from './bakery.webp';
import beacon from './dragon-tower.webp';
import palace from './castle-hall.webp';
import twin from './castle-twin.webp';
import ivy from './castle-ivy.webp';
import round from './ruin-tower.webp';
import roofless from './ruin-keep.webp';
import wall from './ruin-wall.webp';
import columns from './columns.webp';
import left from './arch-left.webp';
import right from './arch-right.webp';
import ship from './ship-base.webp';
import layer from './layer-wall.webp';
import throne from './throne.webp';
import door from './tower-door.webp';
import hall from './throne-hall.webp';
import paving from './paving.webp';

/** 建築用原來的腳點和格位。塔火在石龍左邊，燭鋪屋頂低於北邊的家門。 */
export const cityFiles = { academy, candles, herbs, home, bakery, beacon, palace, twin, ivy, round, roofless, wall, columns, hall, paving };
export const cityPoints: Partial<Record<keyof typeof cityFiles, Partial<Sheet>>> = {
  academy: { scale:.19, windows:[[-31,40],[31,40]] },
  candles: { scale:.237, windows:[[-31,36],[1,88]] },
  herbs: { scale:.28, windows:[[2,133]] },
  home: { scale:.28, windows:[[-36,50],[36,50]] },
  bakery: { scale:.28, windows:[[-34,55],[46,72]], chimney:[-34,181] },
  beacon: { scale:.39, fire:[-29,340,79] },
  palace: { scale:.337 },
  twin: { scale:.39, windows:[[-62,97],[65,97]] },
  ivy: { scale:.416, windows:[[-43,128],[43,128]] },
  round: { scale:.35 },
  roofless: { scale:.39 },
  wall: { scale:.387 },
  columns: { scale:.398 },
};

/** 線索保留劇本原本的 sprite。塔門只換這個代號，其他塔的同名物件不會跟著變。 */
export const cityClues: Record<string, Sheet> = {
  'arch-left': { url:left, scale:.373 },
  'arch-right': { url:right, scale:.373 },
  'ship-base': { url:ship, scale:.359 },
  'layer-wall': { url:layer, scale:.248 },
  throne: { url:throne, scale:.26 },
  'tower-door': { url:door, scale:.112 },
};
