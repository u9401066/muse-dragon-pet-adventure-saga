/** 圖以腳下中央定位。tiles 為格數，size 為兩倍圖尺寸。
 * windows 沿用街景原點的右、上地圖像素。lane 為左起第 0 欄起算的南北通道。
 * aim 為魚市收窄後的通行中心，從圖左緣算地圖像素。door 量前排右門。門洞不可整面鋪 H。 */
import gate from './great-gate.webp';
import market from './market-hall.webp';
import quay from './quay-wall.webp';
import fish from './fish-hall.webp';
import stairs from './stair-street.webp';
import ship from './ship-a.webp';

export const landmark = [
  { id:'great-gate', url:gate, tiles:[8,5], size:[768,631], foot:1, scale:.5, windows:[[-117,191],[-117,115],[121,150],[121,92]], lane:[3,4] },
  { id:'market-hall', url:market, tiles:[9,4], size:[864,296], foot:1, scale:.5, windows:[], lane:[4] },
  { id:'quay-wall', url:quay, tiles:[8,2], size:[768,143], foot:1, scale:.5, windows:[], lane:[3,4] },
  { id:'fish-hall', url:fish, tiles:[8,4], size:[768,291], foot:1, scale:.5, windows:[], lane:[3,4], aim:[184,200] },
  { id:'stair-street', url:stairs, tiles:[5,6], size:[480,628], foot:1, scale:.5, windows:[[-80,150],[-51,218],[60,190],[82,122],[55,277]], lane:[2], door:[476,598] },
  { id:'ship-a', url:ship, tiles:[6,5], size:[576,371], foot:1, scale:.5, windows:[], lane:[] },
] as const;
