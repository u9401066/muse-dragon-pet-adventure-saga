import { radius, type Wrist } from './grip.ts';
import { inherits, templates } from './templates.ts';
import type { Mount } from './placement.ts';

// 以商品圖的 512 × 512 參考座標記下劍鍔中心、劍尖。
const blades: Readonly<Record<string, [number, number, number, number]>> = {
  'ember-poker-blade': [181, 331, 465, 30],
  'melon-vine-blade': [206, 339, 446, 29],
  'hollow-bamboo-sword': [171, 345, 456, 37],
  'green-pencil-sword': [188, 314, 453, 29],
  'breakwater-blade': [144, 363, 476, 32],
  'mill-blade': [151, 363, 470, 32],
  'mill-watch-blade': [145, 356, 479, 28],
  'ridge-sword': [145, 361, 476, 32],
  'debt-sword': [188, 307, 497, 21],
  'granary-watch-blade': [146, 354, 493, 13],
};
export function bladeOf(id: string) {
  const parent = inherits(id);
  return templates[id]?.blade ?? blades[id] ?? (parent ? templates[parent]?.blade ?? blades[parent] : undefined);
}

/** 座標在劍鍔中央。width 是劍鍔到劍尖的長度，angle 是揮劍方向。 */
export function fitBlade(id: string, mount: Mount): Mount {
  // 商品圖上劍身朝右上方，旋轉後讓劍鍔到劍尖對準底圖。
  const [gx, gy, tx, ty] = bladeOf(id) ?? [145, 361, 476, 32];
  const dx = tx - gx, dy = ty - gy;
  return {
    ...mount, originX: gx / 512, originY: gy / 512,
    angle: mount.angle - Math.atan2(dy, dx), width: mount.width * 512 / Math.hypot(dx, dy),
  };
}

/** 512 方圖上的握點、盾面長徑與傾斜修正。提把、羽毛、燈鉤不算盾面。 */
type Boss = readonly [x: number, y: number, span: number, turn: number];
export const shields: Readonly<Record<string, Boss>> = {
  'door-shield':          [256, 234, 448, 0],
  'weir-shield':          [256, 248, 448, 0],
  'lobster-shield':       [256, 256, 448, 0],
  'pot-lid-shield':       [256, 256, 455, 0],
  'mill-watch-shield':    [256, 256, 454, 0],
  'ship-bell-shield':     [256, 256, 478, 0],
  'drying-frame-shield':  [256, 256, 478, 0],
  'blocks-all-shield':    [212, 335, 338, -.46],
  'granary-watch-shield': [256, 232, 487, 0],
  'hatch-shield':         [256, 251, 455, 0],
  'old-pan-shield':       [230, 258, 444, 0],
  'book-carry-board':     [256, 282, 446, -.18],
  'lamp-hook-shield':     [256, 275, 412, 0],
  'cleanest-shield':      [256, 256, 442, 0],
  'three-scratch-shield': [256, 256, 456, 0],
};

/** 手臂位置固定，隨商品原圖的留白、偏心與傾角校正。 */
export function fitShield(id: string, mount: Mount): Mount {
  const base = shields[id] ?? shields[inherits(id) ?? ''];
  if (!base) return mount;
  const [x, y, span, turn] = base;
  return { ...mount, originX: x / 512, originY: y / 512,
    angle: mount.angle + turn, width: mount.width * 512 / span };
}

/** 原畫已經握著劍。只收掉伸出輪廓的銀刃，保留手指、劍鍔、髮尾與靴尖。
 * 格擋時銀刃跨過胸甲，僅裁掉伸出肩膀的劍尖。座標沿用 1200 × 1024 原畫。 */
export function bodyOutline(key: string, booted = false, wrist?: Wrist): [number, number][] | undefined {
  const h = booted ? 942 : 1024;
  const match = /^(sylvie|road-3(?:-coat|-helm)?)-(idle|windup|attack|guard|hurt)$/.exec(key);
  if (!match) return;
  // 有轉腕時由共用手部圖塊補回這一格，不能在下方再露出原來的手。
  if (wrist) {
    const l=wrist.x-radius, r=wrist.x+radius, t=wrist.y-radius, b=wrist.y+radius;
    if (match[2]==='windup') return [[l,0],[1200,0],[1200,h],[0,h],[0,448],[l,b],[r,b],[r,t],[l,t]];
    if (match[2]==='attack') return [[0,0],[r,0],[r,t],[l,t],[l,b],[810,b],[810,791],[927,931],[1200,931],[1200,h],[0,h]];
    if (match[2]==='hurt') return [[0,0],[687,0],[687,t],[l,t],[l,b],[687,b],[687,h],[0,h]];
    return [[0,0],[1200,0],[1200,t],[l,t],[l,b],[630,b],[630,710],[1200,710],[1200,h],[0,h]];
  }
  switch (match[2]) {
    case 'idle': return [[0,0],[1200,0],[1200,430],[630,430],[630,710],[1200,710],[1200,h],[0,h]];
    case 'windup': return [[397,0],[1200,0],[1200,h],[0,h],[0,448],[397,207]];
    case 'attack': return [[0,0],[810,0],[810,791],[927,931],[1200,931],[1200,h],[0,h]];
    case 'guard': return [[0,0],[620,0],[620,318],[1200,318],[1200,h],[0,h]];
    case 'hurt': return [[0,0],[687,0],[687,h],[0,h]];
  }
}
