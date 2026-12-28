/** 故事寫死的天氣有沒有寫對：劇本、段落、地點都找得到，原句還在。bun run content 會跑，tests/weather.smoke.ts 也會跑 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { storyWeatherFileSchema, storyWeatherSaidSchema, type StoryWeather } from '../src/content/schema.ts';

const root = resolve(import.meta.dir, '..');
const read = <T>(f: string): T => JSON.parse(readFileSync(`${root}/${f}`, 'utf8')) as T;
interface Script { chapterId?: string; questId?: string; taleId?: string; beats?: { objective: string }[]; nodes: Record<string, unknown> }
interface Map { id: string; story: string; ward?: string; beats: { objective: string }[] }

export const storyWeather = (): StoryWeather[] => storyWeatherFileSchema.parse(read('src/content/story-weather.json')).pins;

/** 一段原句在檔案裡的位置：劇本的節點、「beats 第 n 段 objective」，或一層一層的欄位「acts.<幕>.before」 */
function passage(file: string, spot: string): string | null {
  if (!existsSync(`${root}/${file}`)) return null;
  const data = read<Partial<Script> & Record<string, unknown>>(file), beat = /^beats 第 (\d+) 段 objective$/.exec(spot);
  const found = beat ? data.beats?.[Number(beat[1]) - 1]?.objective
    : data.nodes?.[spot] ?? spot.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], data);
  // 劇本裡換行分段的一句，登記時沒有換行；粗體記號也不算
  return found === undefined ? null : JSON.stringify(found).replace(/\\n/g, '');
}

/** 沒有問題就是空的；每一句說清楚是哪一筆、哪裡不對 */
export function weatherFaults(pins: readonly StoryWeather[] = storyWeather()): string[] {
  const bad: string[] = [], said = storyWeatherSaidSchema.parse(read('src/content/story-weather-said.json'));
  const jsons = <T>(dir: string) => readdirSync(`${root}/src/content/${dir}`).filter((f) => f.endsWith('.json') && !f.startsWith('kingdom')).map((f) => read<T>(`src/content/${dir}/${f}`));
  const maps = jsons<Map>('maps'), beats = new Map<string, number>();
  for (const s of ['story', 'quests', 'roads'].flatMap((d) => jsons<Script>(d))) {
    const id = s.chapterId ?? s.questId ?? s.taleId!;
    beats.set(id, (s.beats ?? maps.find((z) => z.story === id && !z.ward)?.beats)?.length ?? 1);
  }
  // 路邊故事的岔路口由地形算出來，在 tests/weather.smoke.ts 比
  const k = read<{ center: { id: string; at: number[] }; regions: { stops: { name: string; at: number[] }[] }[]; villages: { id: string; at: number[] }[]; later: { id: string; at: number[] }[]; finale: { id: string; at: number[] } }>('src/content/maps/kingdom.json');
  const names = new Map(k.regions.flatMap((r) => r.stops.map((s) => [s.name, s.at] as const)));
  const spots = new Map([k.center, ...k.villages, ...k.later, k.finale, ...read<{ stations: { id: string; at: number[] }[] }>('src/content/maps/kingdom-stations.json').stations].map((s) => [s.id, s.at] as const));
  for (const pin of pins) {
    const say = (what: string) => bad.push(`${pin.id}：${what}`), why = said[pin.id];
    for (const token of [...pin.from ?? [], ...pin.until ?? []].flat()) {
      const [kind, id, n] = token.split(':');
      if (kind === 'flag') continue;
      const count = beats.get(id!);
      if (count === undefined) say(`找不到劇本 ${id}`);
      else if (n !== undefined && (kind === 'open' ? Number(n) >= count : Number(n) < 1 || Number(n) > count)) say(`${id} 只有 ${count} 段，條件寫的是 ${token}`);
    }
    for (const { place, name, at } of pin.where) {
      if (!place || place.includes('#')) continue;
      const real = spots.get(place) ?? names.get(name);
      if (!real) say(`找不到地點 ${place}`);
      else if (real.join() !== at.join()) say(`${name}現在在 ${real.join('，')}，這裡寫 ${at.join('，')}`);
    }
    if (!why) { say('story-weather-said.json 沒有寫根據'); continue; }
    for (const [file, spot, quote] of why.cites) {
      const text = passage(file, spot);
      if (text === null) say(`找不到 ${file} 的 ${spot}`);
      else if (!text.includes(JSON.stringify(quote).slice(1, -1))) say(`${file} 的 ${spot} 改過了，原句「${quote}」不在了`);
    }
  }
  const ids = pins.map((p) => p.id);
  for (const id of new Set(ids.filter((x, i) => ids.indexOf(x) !== i))) bad.push(`${id}：代號重複`);
  for (const id of Object.keys(said)) if (!ids.includes(id)) bad.push(`${id}：有根據，沒有天氣`);
  return bad;
}
if (import.meta.main) { const bad = weatherFaults(); console.log(bad.length ? bad.join('\n') : '故事的天氣都對得上劇本'); if (bad.length) process.exit(1); }
