/** 大道旁的觀察牌：讀得到、不擋路、不和小站與故事搶位置（docs/world-map.md） */
import { expect, test } from 'bun:test';
import '../src/ui/packs-all.ts';
import { existsSync } from 'node:fs';
import { artPacks } from '../scripts/art-packs.ts';
import { paceOf } from '../src/engine/realm.ts';
import { WAYSIDE } from '../src/ui/art-list.ts';
import { kingdom } from '../src/ui/content.ts';
import { realm, roadTraces, waysides } from '../src/ui/realm.ts';

const r = realm(), far = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);

test('二十處各有圖，每區四處：三處給三年級，一處給五年級，並跟著那一區的圖包下載', () => {
  expect(new Set(waysides.map((w) => w.id)).size).toBe(20);
  const packs = artPacks();
  for (const q of kingdom.regions) {
    const here = waysides.filter((w) => w.region === q.id);
    expect(here.map((w) => w.grade).sort(), q.name).toEqual([3, 3, 3, 5]);
    expect(packs[`wayside-${q.id}`]).toHaveLength(4);
  }
  for (const w of waysides) expect(existsSync(WAYSIDE[w.id]!), w.id).toBe(true);
});
test('讀的位置在大道上，圖在路外的乾地，走到路上就搆得到', () => {
  for (const w of waysides) {
    expect(r.ground(...w.at), w.name).toBe('='); expect(paceOf(r.ground(...w.at))).toBeGreaterThan(0);
    const tall = (w.tall ?? 1.9) * 32 / 48, half = tall * 0.6;
    for (const dx of [-half, 0, half]) for (const dy of [0, -tall / 2, -tall]) {
      const x = w.art[0] + dx, y = w.art[1] + dy;
      expect(r.verge(x, y, 3), `${w.name} 壓到路`).toBeGreaterThan(0.05); expect(r.dryLand(x, y, 0.3), `${w.name} 泡在水裡`).toBe(true);
    }
    expect(far(w.at, w.art)).toBeLessThan(3.5);
  }
});
test('離城鎮、小站、路口故事與任務痕跡夠遠，畫面上只會出現一個按鈕，也不蓋住地名', () => {
  for (const w of waysides) {
    for (const s of r.stops) expect(far(w.at, s.at), `${w.name}與${s.name}`).toBeGreaterThan(9);
    for (const s of r.stations) expect(far(w.at, s.at), `${w.name}與${s.name}`).toBeGreaterThan(9);
    for (const s of r.spots) { expect(far(w.at, s.at), `${w.name}與${s.region}/${s.fork}`).toBeGreaterThan(5); expect(far(w.at, s.mouth)).toBeGreaterThan(4); }
    for (const o of waysides) if (o !== w) expect(far(w.at, o.at), `${w.name}與${o.name}`).toBeGreaterThan(9);
    for (const t of roadTraces) expect(far(w.at, t.at), `${w.name}與${t.name}`).toBeGreaterThan(5);
  }
});
test('牌子上不寫臺灣的真實地名，留給手札小註', () => {
  for (const w of waysides) { expect(w.look + w.name).not.toMatch(/臺灣|玉山|高雄|茂林|嘉義|雲林|臺南|宜蘭|龜山|新竹|淡水/); expect(w.note).not.toBe(''); }
  // 看到的東西一半以上講得出臺灣真的有什麼，其餘是路上用得到的小知識
  expect(waysides.filter((w) => /臺灣|玉山|宜蘭|南亞夜鷹/.test(w.note)).length).toBeGreaterThanOrEqual(14);
});
