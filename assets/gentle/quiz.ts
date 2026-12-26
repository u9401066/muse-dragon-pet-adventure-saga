import { gentle } from './mode.ts';

// 有些題目只在選項、附圖的解析或聽力稿中提到。整題略過，別改題意、答案和錯題紀錄。
const sensitive = /蜘|蛛|spider|arachnid|tarantula|Where is the worm|那條吃字的蟲/i;
function mentions(value: unknown): boolean {
  if (typeof value === 'string') return sensitive.test(value);
  if (Array.isArray(value)) return value.some(mentions);
  return !!value && typeof value === 'object' && Object.values(value).some(mentions);
}
export const available = (item: unknown) => !gentle() || !mentions(item);

export function practiceSet<T>(items: T[]): T[] {
  return gentle() ? items.filter(available) : items;
}
