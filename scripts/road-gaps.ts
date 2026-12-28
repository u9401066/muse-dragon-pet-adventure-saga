#!/usr/bin/env bun
/**
 * 故事裡綁死的公里數和天數，和現在的路差多少：bun scripts/road-gaps.ts。後面加 3 到 7，只算讀完那一卷時已經打開的路。約一秒，印出一張 Markdown 表，只量不改。
 * 要守的事在 docs/road-contract.md；地形或路改了就重跑，把表貼回 docs/release-0.8.md〈里程與天數的差距〉，再改 road-contract.md「現在的路」那一欄。
 */
import '../src/ui/packs-all.ts';
import { channels, feeders } from '../src/engine/landform/streams.ts';
import { length, type Pt } from '../src/engine/realm.ts';
import { shutAfter } from '../src/engine/openings.ts';
import { openings, realm } from '../src/ui/realm.ts';

/** 從、到、故事要的最短與最長（沒寫最長就只看直線）、0.7.0 量到幾公里、為什麼 */
export const ROWS: readonly (readonly [from: string, to: string, low: number, high: number | null, was: number, why: string])[] = [
  ['灰渡', '長明城', 0, null, 129.4, '題目：113，走直線'], ['梨坡關', '晚梨村', 7.9, 8.1, 8.1, '題目：8'], ['梨坡關', '灰渡', 31, 32, 31.4, '題目：31'], ['晚梨村', '灰渡', 23, 24, 23.4, '題目：23，兩天'],
  ['東境哨站', '長明城', 50.9, 52, 51.6, '題目：51，三天'], ['石磨鎮', '七井礦場', 42, 45, 43.6, '題目：42，三天'], ['東境哨站', '路塔', 140, 148, 115.9, '題目：144'], ['雷痕崖', '星塔', 41.3, 43, 42.3, '題目：40，兩天'],
  ['北倉鎮', '無聲穀窖', 45, 60, 32.1, '題目：十二個彎，四天'], ['梨坡關', '三燈港', 76, 80, 175.1, '題目：76，可以當直線'], ['舊渡口', '石磨鎮', 108.1, 140, 133.1, '題目：圖上 110，六、七天'],
  ['長明城', '石磨鎮', 42.5, 50, 48.0, '一天一夜'], ['長明城', '衡塔', 125, 140, 191.3, '125，八天'], ['衡塔', '星塔', 115.6, 130, 356.3, '116，雪地八天'], ['長明城', '書塔', 118, 130, 150.9, '走完 118，八天'],
  ['七井礦場', '衡塔', 61, 70, 100.2, '61，三天多'], ['岔路旅店', '梨坡關', 120, 125, 139.2, '五天'], ['岔路旅店', '三燈港', 90.6, 120, 118.2, '六天'], ['岔路旅店', '七井礦場', 63.8, 75, 132.6, '路標第四號'],
  ['岔路旅店', '石磨鎮', 49, 60, 89.1, '路標第二號'], ['風鈴哨塔', '東境哨站', 38, 45, 102.0, '運炭車一整天'], ['羊皮紙坊', '石磨鎮', 61.7, 90, 125.0, '四天多'], ['石磨鎮', '雲上牧場', 76.7, 80, 135.9, '四天'],
  ['雲上牧場', '舊渡口', 87.6, 100, 173.1, '五天'], ['七井礦場', '長明城', 79.4, 100, 91.7, '五天'], ['七井礦場', '三燈港', 150.4, 180, 168.8, '九天'], ['三燈港', '羊皮紙坊', 121.8, 160, 154.0, '七、八天'],
  ['石磨鎮', '三燈港', 118, 140, 125.1, '七天'], ['無聲穀窖', '雷痕崖', 97.5, 140, 270.4, '六天'], ['雷痕崖', '封印書庫', 201.9, 240, 237.9, '十二天'], ['封印書庫', '回頭礁', 159.5, 180, 276.8, '到西岸九天'],
  ['三燈港', '東橋遺址', 72.8, 80, 194.8, '四天'], ['長明城', '三燈港', 76, 80, 77.1, '四天'], ['潮塔', '三燈港', 102.2, 120, 135.8, '陸路六天'], ['路塔', '三燈港', 104.8, 130, 244.6, '海岸路'], ['梨坡關', '長明城', 80, 100, 98.1, '四天'],
];

export interface Gap { from: string; to: string; low: number; high: number | null; line: number; was: number; now: number; gap: number; why: string }
/** volume：讀完第幾卷時的路網；不給就是所有的路都打開 */
export function gaps(volume = 7): Gap[] {
  const r = realm().without(shutAfter(openings, volume)).retreat(4), at = new Map(r.stops.map((s) => [s.name, s.at]));
  return ROWS.map(([from, to, low, high, was, why]) => {
    const a = at.get(from)!, b = at.get(to)!, now = length([a, ...r.route(a, b)]) / 4;
    return { from, to, low, high, line: Math.hypot(a[0] - b[0], a[1] - b[1]) / 4, was, now, gap: high === null ? 0 : now < low - 0.05 ? now - low : now > high + 0.05 ? now - high : 0, why };
  });
}
/** 離有水的地方幾公里：大河，和小溪（含支流） */
export function waterOf([x, y]: Pt): { river: number; creek: number } {
  const from = (...lines: { near: (x: number, y: number, reach: number) => { d: number } | null }[]) => {
    for (const reach of [8, 40, 160, 640]) { const hits = lines.flatMap((l) => l.near(x, y, reach)?.d ?? []); if (hits.length) return Math.min(...hits) / 4; }
    return Infinity;
  };
  return { river: from(realm().rivers), creek: from(channels, feeders) };
}
/** 長明城到石磨鎮要沿著河走：路點離水 2 公里以內的占幾成 */
export function riverside(): number {
  const r = realm(), at = (name: string) => r.stops.find((s) => s.name === name)!.at, way = r.route(at('長明城'), at('石磨鎮'));
  return way.filter((p) => { const w = waterOf(p); return Math.min(w.river, w.creek) <= 2; }).length / way.length;
}

if (import.meta.main) {
  const n = (v: number) => v.toFixed(1), volume = Number(process.argv[2] ?? 7), rows = gaps(volume);
  if (volume < 7) console.log(`只算讀完第 ${volume} 卷時開了的路。`);
  console.log('| 從 | 到 | 故事 | 要幾公里 | 直線 | 0.7.0 | 現在 | 差多少 |\n|---|---|---|---|---:|---:|---:|---|');
  for (const g of rows) console.log(`| ${g.from} | ${g.to} | ${g.why} | ${g.high === null ? '只看直線' : `${g.low}–${g.high}`} | ${n(g.line)} | ${n(g.was)} | ${n(g.now)} | ${g.gap ? `**${g.gap > 0 ? '長' : '短'} ${n(Math.abs(g.gap))}**` : '合'} |`);
  console.log(`\n${rows.length} 段裡 ${rows.filter((g) => g.gap).length} 段不合。長明城到石磨鎮，路離水 2 公里以內的占 ${Math.round(riverside() * 100)}%。`);
  for (const name of ['長明城', '石磨鎮', '東境哨站', '七井礦場', '東橋遺址', '灰渡']) { const w = waterOf(realm().stops.find((s) => s.name === name)!.at); console.log(`- ${name}離大河 ${n(w.river)}、離小溪 ${n(w.creek)} 公里`); }
}
