import { SCALE, sample, type Realm } from '../../../src/engine/realm.ts';
import type { Art, Growth } from '../../../src/ui/world/land.ts';
import { buried } from '../../../src/ui/world/vegetation.ts';
import { lowPlant, nativeSpan } from '../../maps/turns/roadside.ts';
import { habitatMix } from './mix.ts';

// 芒草、蕨草、山茶及兩種小石均已在常駐的地表圖中，腳點與地圖立牌相同。
// 花、樹、動物和巨木旁的指路石另有規則，這裡不把草叢換成石頭。
const herbs = ['reed', 'fern', 'tea'] as const;
const stones = ['rock-a', 'rock-b'] as const;

/**
 * 地磚配置完成避讓後才沿路調整低矮草石。結果和原配置一同快取，
 * 走回來或從相鄰地磚往外看，同一叢草仍在原地。
 */
export function routeFlora(
  realm: Realm, art: Art, plants: Growth[], props: readonly Growth[] = [],
): Growth[] {
  let result: Growth[] | undefined;
  for (const [i, item] of plants.entries()) {
    const { key, x, y, w, h } = item;
    if (h >= 42 || !lowPlant(key) || props.includes(item)) continue;

    // 在近路的草石間保留一部分原有的棲地特色，往外四格逐漸接回原有地景。
    const a = Math.floor(x), b = Math.floor(y);
    const chance = sample(a, b, 2091);
    if (chance >= .8) continue;
    const u = x / SCALE, v = y / SCALE, margin = realm.verge(u, v, 4);
    if (margin <= 0 || chance >= (4 - margin) * .52) continue;
    // 用無雪的棲地挑一次。雪埋住蕨類和山茶時，空出來的位置不補種芒草。
    const mix = habitatMix(realm, u, v, 'summer');
    const pool = key.startsWith('rock-') ? stones : herbs;

    // 草叢和露岩沿坡分群。用世界座標起伏，跨過地磚時不換整片的顏色。
    const patch = .54 * Math.sin(x / 141 + y / 211) + .46 * Math.cos(y / 97 - x / 286);
    let selected = key, total = 0;
    for (const [j, candidate] of pool.entries()) {
      const score = mix.plants[candidate] ?? 0;
      if (score < .1) continue;
      const image = art[candidate];
      if (!image?.naturalWidth || !image.naturalHeight) continue;
      const local = candidate === 'tea' ? 1 - Math.abs(patch) : (j ? -patch : patch);
      const weight = score * (1 + .68 * local);
      total += weight;
      if (sample(a, b, 2092 + j) * total < weight) selected = candidate;
    }
    if (selected === key) continue;
    // 只縮小，不移動根部。保持已通過路肩、石堆、田界和樹冠檢查的外框。
    const image = art[selected]!;
    const scale = Math.min(w / image.naturalWidth, nativeSpan(h, image.naturalHeight) / image.naturalHeight);
    result ??= plants.slice();
    result[i] = { ...item, key: selected, w: image.naturalWidth * scale, h: image.naturalHeight * scale };
  }
  return result ?? plants;
}

/** 道旁、林緣與岸邊都排好後才遮住嫩葉。雪埋的草仍占著原位，退雪就能在原處露出。 */
export function aboveSnow(plants:Growth[]) {
  return plants.filter(p=>!buried(p.key,p.x,p.y));
}
