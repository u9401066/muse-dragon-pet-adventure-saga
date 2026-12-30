/** 離線重建正式路網，使用 WebP 檔頭取寬高，不必解碼整本圖庫。 */
import { readFileSync } from 'node:fs';
import { dimensions } from '../../../../scripts/webp.ts';
import { realm, travelMarks, roadTraces } from '../../../../src/ui/realm.ts';
import { bodyOf } from '../../../../src/ui/world/props.ts';
import { roadFile } from '../../../../src/ui/road/art.ts';
import { LAND_ART } from '../../../../src/ui/world/land-art.ts';
import { Survey, wayside } from '../../../../src/ui/world/survey.ts';
import type { Art } from '../../../../src/ui/world/land.ts';

export function size(file: string) {
  const shape = dimensions(readFileSync(file));
  if (!shape) throw Error('讀不到原圖尺寸 ' + file);
  return shape;
}
export function inspect(mist=4) {
  const world = realm().retreat(mist);
  const art = Object.fromEntries(LAND_ART.map(key => {
    const [width, height] = size(roadFile(key));
    return [key, { width, height, naturalWidth: width, naturalHeight: height }];
  })) as unknown as Art;
  // Ground 在建構時建立兩張空白暫存畫布。這裡只勘地，沒有繪圖。
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
  if (!descriptor) Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => ({}) } });
  try {
    const plan = new Survey(world, world.faded, art, 0);
    const marks = travelMarks(world, roadTraces, bodyOf);
    return { world, plan, marks, fixtures: [...plan.fixtures, ...wayside(marks)] };
  } finally {
    if (!descriptor) Reflect.deleteProperty(globalThis, 'document');
  }
}
