/** Smoke：真的有這種事（docs/truth.md） */
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ENTRIES, graph, reach } from '../scripts/modules.ts';
import sitesJson from '../src/content/sites.json';
import truthJson from '../src/content/truth.json';
import { siteFileSchema, truthFileSchema } from '../src/content/schema.ts';
import { shelf, siteOf } from '../src/engine/truth.ts';
import '../src/ui/packs-all.ts';
import { readings, scripts, zones } from '../src/ui/content.ts';
import Book from '../src/ui/truth/Book.tsx';
import { places, slipsAt } from '../src/ui/truth/slips.ts';

const { truths } = truthFileSchema.parse(truthJson), { sites } = siteFileSchema.parse(sitesJson);
const idOf = (s: (typeof scripts)[number]) => ('chapterId' in s ? s.chapterId : 'questId' in s ? s.questId : s.taleId);
const gradeOf = new Map(scripts.map((s) => [idOf(s), 'grade' in s ? s.grade : zones.find((z) => z.story === s.chapterId)?.grade]));
const told = (...ids: string[]) => ({ story: Object.fromEntries(ids.map((id) => [id, { ending: 'x' }])) });

test('每一條都等得到：要讀完的那一段真的有，而且是同一個年級', () => {
  expect(truths.filter((t) => !gradeOf.has(t.after)).map((t) => t.id)).toEqual([]);
  expect(truths.filter((t) => Math.max(3, gradeOf.get(t.after)!) !== t.grade).map((t) => t.id)).toEqual([]);
});
test('還沒讀到的只說有幾條，不說標題', () => {
  const none = renderToStaticMarkup(h(Book, { save: null, who: 'child', onClose: () => undefined }));
  expect(truths.filter((t) => none.includes(t.what)).map((t) => t.id)).toEqual([]);
  const one = shelf(truths, told(truths[0]!.after), false);
  expect(one.flatMap((r) => r.list).every((t) => t.after === truths[0]!.after)).toBe(true);
  expect(one.reduce((n, r) => n + r.list.length + r.left, 0)).toBe(truths.length);
});
test('家長要先按過才看得到全部', () => {
  const ask = renderToStaticMarkup(h(Book, { save: null, who: 'parent', onClose: () => undefined }));
  expect(ask).toContain('會提到後面的劇情');
  expect(truths.filter((t) => ask.includes(t.what)).map((t) => t.id)).toEqual([]);
});
test('每個來源的網站都有看得懂的名字（src/content/sites.json）', () => {
  const urls = places.flatMap((p) => slipsAt(p, null)).flatMap((n) => n.sources);
  expect(urls.length).toBeGreaterThan(1000);
  expect([...new Set(urls.filter((u) => !siteOf(u, sites)).map((u) => new URL(u).hostname))]).toEqual([]);
  expect(siteOf('https://www.nps.gov/a', sites)?.lang).toBe('英文');
});
test('有來源的小註都排得進去，一張不少、也不重複', () => {
  const all = places.flatMap((p) => slipsAt(p, null)), ids = all.map((n) => n.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(scripts.filter((s) => s.remark && !ids.includes(idOf(s))).map(idOf)).toEqual([]);
  expect(readings.filter((r) => r.remark && !ids.includes(r.readingId)).map((r) => r.readingId)).toEqual([]);
  expect(places.filter((p) => !slipsAt(p, null).length).map((p) => p.id)).toEqual([]);
});
test('連到外面的網站都開新的分頁，不把遊戲交出去', () => {
  const page = readFileSync('src/ui/truth/Sources.tsx', 'utf-8');
  expect(page.match(/<a /g)).toHaveLength(1);
  expect(page).toContain('target="_blank" rel="noopener noreferrer"');
});
test('首頁不必等：頁面、網站名字和條目都是按了才下載', () => {
  const doors = readFileSync('src/ui/truth/doors.tsx', 'utf-8');
  expect(doors.match(/^import (?!type).*(Book|Sources)/gm)).toBeNull();
  // 把門口後面的拿掉，首頁就碰不到了；別的檔案也不可以直接引用
  const all = new Map(graph()); all.set('src/ui/truth/doors.tsx', []);
  expect([...reach(all, ENTRIES)].filter((f) => /truth\/(Book|Sources|slips)/.test(f))).toEqual([]);
  expect([...all.keys()].filter((f) => f.startsWith('src/') && /(truth|sites)\.json'/.test(readFileSync(f, 'utf-8'))).sort()).toEqual(['src/ui/truth/Book.tsx', 'src/ui/truth/Sources.tsx']);
});
