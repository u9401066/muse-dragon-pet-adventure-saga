import { vegetationAt } from '../../../src/ui/world/vegetation.ts';
import { inCreek } from '../../../src/engine/landform/streams.ts';
import { HALF, SCALE, sample, type Realm } from '../../../src/engine/realm.ts';
import { route, routeWeight } from '../../maps/route-land/route.ts';
import type { Look } from '../../../src/ui/world/land-art.ts';

// 圖塊中心距示範路段超過衰減半徑加圖塊半對角，就略過整批取樣。
export function nearRoute(realm: Realm, x: number, y: number, tile: number, pad: number) {
  return !!route(realm).near((x + tile/2) / SCALE, (y + tile/2) / SCALE, 13 + Math.SQRT2 * (tile/2 + pad) / SCALE);
}

type Wash = (x: number, y: number, w: number, h: number, color: string, alpha: number) => void;

function smooth(n: number) {
  const t = Math.max(0,Math.min(1,n));
  return t*t*(3-2*t);
}

// 原來每 182 像素整塊草叢一起出現或消失。改成以四個鄰近的密度混合出林隙。
function patch(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x-i), v = smooth(y-j);
  const row = (b:number) => (1-u)*sample(i,b,511)+u*sample(i+1,b,511);
  return (1-v)*row(j) + v*row(j+1);
}

// 地表的向陽面和背光面錯開，讓緩坡的芒草和蕨類有明暗變化。
export function hill(realm: Realm, x: number, y: number, look: Look, wash: Wash) {
  const w = routeWeight(realm, x, y);
  if (!w) return;
  const u = x / SCALE, v = y / SCALE;
  const distance = realm.verge(u, v, 6);
  if (distance < 1.1 || distance > 5.6 || !realm.dryLand(u, v, .85)) return;
  const bank = (realm.rivers.near(u,v,HALF.river+2)?.d ?? HALF.river+2) - HALF.river;
  const shore = realm.coast.near(u,v,2)?.d ?? 2;
  const weight = w * smooth(distance-1.1) * smooth((5.6-distance)/1.6)
    * smooth((Math.min(bank,shore)-.85)/1.15);
  const t = (k: number) => sample(Math.floor(x), Math.floor(y), k);
  const rx = 65 + t(12) * 76, ry = 35 + t(13) * 45;
  wash(x + 9, y + 13, rx, ry, look.shade, .55 * weight);
  wash(x - 12, y - 10, rx, ry * .9, look.light, .47 * weight);
  wash(x - 9, y - 24, rx * .6, ry * .45, look.dust, .21 * weight);
}

export function cluster(realm: Realm, x: number, y: number, aspect: (key: string) => number) {
  const u = x / SCALE, v = y / SCALE;
  const t = (k: number) => sample(Math.floor(x), Math.floor(y), k);
  const margin = realm.verge(u, v, 3.3);
  if (margin < .86 || margin > 3.2) return;
  const seed = patch(x/182,y/182);
  const draw = t(1), chance = smooth((seed-.1)/.48)*smooth((3.2-margin)/.5);
  if (draw >= chance || inCreek(u,v,.75)) return;
  const look = vegetationAt(realm,u,v,t(22));
  if (draw >= chance*look.lush) return;
  const ground = realm.ground(u, v);
  if ((ground !== '.' && ground !== 't') || !realm.dryLand(u, v, .75)) return;
  const palette = look.low.filter(key => key !== 'lily' && !key.startsWith('rock'));
  if (!palette.length) return;
  const key = palette[Math.floor((t(5) < .55 ? seed : t(6)) * palette.length)]!;
  const size = (key === 'tea' ? 29 : 21) + t(8) * 20;
  const ratio = aspect(key);
  if (!ratio || margin * SCALE < 16 + Math.hypot(size, size * ratio / 2)) return;
  return { key, size, flip: t(4) > .5 };
}
