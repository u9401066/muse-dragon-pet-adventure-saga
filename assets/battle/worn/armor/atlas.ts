/** 每件一張透明圖，正面、斜面、側面和背面各佔一格。 */
import type { Adjustment } from './fitting.ts';
import leather from './oar-leather-vest.webp';
import linen from './laundry-day-vest.webp';
import fleece from './cliff-fleece-armor.webp';
import snow from './snowpass-coat.webp';
import plate from './too-heavy-armor.webp';
import bark from './crooked-bark-armor.webp';

export const armors: Readonly<Record<string, { url: string; width: number; hem: number; shoulder: number }>> = {
  'oar-leather-vest': { url: leather, width: .94, hem: .88, shoulder: 0 },
  'laundry-day-vest': { url: linen, width: .98, hem: .95, shoulder: 0 },
  'cliff-fleece-armor': { url: fleece, width: 1.1, hem: 1, shoulder: .22 },
  'snowpass-coat': { url: snow, width: 1.03, hem: 1.06, shoulder: .17 },
  'too-heavy-armor': { url: plate, width: 1.19, hem: .97, shoulder: .32 },
  'crooked-bark-armor': { url: bark, width: 1.08, hem: .98, shoulder: .18 },
};
export type Armor = { id: string; image: HTMLImageElement; adjustment?: Adjustment };
/** 網頁只取當前一件。缺圖時讓原有絎縫衣接手。 */
export async function armorFor(id: string | null | undefined, read: (src: string) => Promise<HTMLImageElement>): Promise<Armor | undefined> {
  if (!id || !armors[id]) return;
  try {
    const image = await read(armors[id].url);
    if (image.width === 768 && image.height === 244) return {id,image};
  } catch { /* 留下衣底，允許下一次穿戴再試。 */ }
}
