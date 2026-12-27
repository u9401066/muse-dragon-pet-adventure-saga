/** Smoke：真的有這種事（docs/truth.md） */
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ENTRIES, graph, reach } from '../scripts/modules.ts';
import sitesJson from '../src/content/sites.json';
import truthJson from '../src/content/truth.json';
import { siteFileSchema, truthFileSchema } from '../src/content/truth.ts';
import { booksFor, shelf, siteOf, tails } from '../src/engine/truth.ts';
import '../src/ui/packs-all.ts';
import { kingdom, readings, scripts, stones, zones } from '../src/ui/content.ts';
import Book from '../src/ui/truth/Book.tsx';
import { places, slipsAt } from '../src/ui/truth/slips.ts';

const { truths } = truthFileSchema.parse(truthJson), { sites } = siteFileSchema.parse(sitesJson);
const idOf = (s: (typeof scripts)[number]) => ('chapterId' in s ? s.chapterId : 'questId' in s ? s.questId : s.taleId);
const gradeOf = new Map(scripts.map((s) => [idOf(s), 'grade' in s ? s.grade : zones.find((z) => z.story === s.chapterId)?.grade]));
for (const r of readings) gradeOf.set(r.readingId, r.grade);
for (const s of stones) gradeOf.set(`stone:${s.id}`, zones.find((z) => z.id === s.zone)?.grade);
/** 讀到 ids 這幾篇：劇本走完、短文每題都答過、名字石排好 */
const told = (...ids: string[]) => ({ story: Object.fromEntries(ids.map((id) => [id, { ending: 'x' }])), flags: ids.filter((id) => id.startsWith('stone:')), wrongBook: [],
  seen: Object.fromEntries(readings.filter((r) => ids.includes(r.readingId)).flatMap((r) => r.questions.map((q) => [q.id, 1]))) });

test('每一條都等得到：要讀完的那一篇真的有，而且是同一個年級', () => {
  expect(truths.filter((t) => !gradeOf.has(t.after)).map((t) => t.id)).toEqual([]);
  expect(truths.filter((t) => Math.max(3, gradeOf.get(t.after)!) !== t.grade).map((t) => t.id)).toEqual([]);
});
test('還沒讀到的只說有幾條，不說標題', () => {
  const none = renderToStaticMarkup(h(Book, { save: null, who: 'child', onClose: () => undefined }));
  expect(truths.filter((t) => none.includes(t.what)).map((t) => t.id)).toEqual([]);
  for (const after of new Set(truths.map((t) => t.after))) {
    const one = shelf(truths, told(after), false, readings);
    expect(one.flatMap((r) => r.list).map((t) => t.id)).toEqual(truths.filter((t) => t.after === after).map((t) => t.id));
    expect(one.reduce((n, r) => n + r.list.length + r.left, 0)).toBe(truths.length);
  }
});
test('書庫的短文要每一題都答過才算讀完；沒翻開過的不必下載', () => {
  const all = told('r5-006'), { 'read-r5-006-1': _, ...some } = all.seen, ink = truths.filter((t) => t.after === 'r5-006');
  const left = (seen: Record<string, number>) => shelf(ink, { ...all, seen }, false, readings).flatMap((r) => r.list).length;
  expect([left(all.seen), left(some), left({})]).toEqual([1, 0, 0]);
  expect(booksFor(truths, { ...all, seen: some })).toEqual([5]);
  expect(booksFor(truths, told('ch-g5-missing-word'))).toEqual([]);
});
test('寫到故事裡的人，在要讀完的那一篇裡都出現過；地方要是那一篇發生的地方', () => {
  const people = new Set([...scripts.flatMap((s) => Object.values(s.cast ?? {})), '失名者', '爵士', '瑪格']), places = [...zones, ...kingdom.regions].map((z) => z.name);
  const text = new Map<string, string>([...scripts.map((s) => [idOf(s), s] as const), ...readings.map((r) => [r.readingId, r] as const), ...stones.map((s) => [`stone:${s.id}`, s] as const)]
    .map(([id, s]) => [id, JSON.stringify(s) + ('zone' in s ? zones.find((z) => z.id === s.zone)?.name : 'region' in s ? kingdom.regions.find((r) => r.id === s.region)?.name : zones.find((z) => 'chapterId' in s && z.story === s.chapterId)?.name)]));
  const early = truths.flatMap((t) => [...people, ...places].filter((n) => n.length > 1 && `${t.what}${t.adapted ?? ''}${t.made}`.includes(n) && !text.get(t.after)!.includes(n)).map((n) => `${t.id}：${n}`));
  expect(early).toEqual([]);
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
  // 同一個網站有兩種語言，照路徑分
  expect([siteOf('https://www.hko.gov.hk/en/a.html', sites)?.lang, siteOf('https://www.hko.gov.hk/tc/a.html', sites)?.lang]).toEqual(['英文', undefined]);
});
test('同一張小註裡，沒有兩顆看起來一樣的來源', () => {
  const twins = places.flatMap((p) => slipsAt(p, null)).filter((n) => { const more = tails(n.sources, sites), seen = n.sources.map((u, i) => { const s = siteOf(u, sites)!; return `${s.name}${more[i]}${s.lang}`; }); return new Set(seen).size !== seen.length; });
  expect(twins.map((n) => n.id)).toEqual([]);
});
test('有來源的小註都排得進去，一張不少、也不重複', () => {
  const all = places.flatMap((p) => slipsAt(p, null)), ids = all.map((n) => n.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(scripts.filter((s) => s.remark && !ids.includes(idOf(s))).map(idOf)).toEqual([]);
  expect(readings.filter((r) => r.remark && !ids.includes(r.readingId)).map((r) => r.readingId)).toEqual([]);
  expect(places.filter((p) => !slipsAt(p, null).length).map((p) => p.id)).toEqual([]);
  // 照故事自己的年級排，不照地圖的
  expect(places.flatMap((p) => slipsAt(p, null).filter((n) => (gradeOf.get(n.id) ?? gradeOf.get(`stone:${n.id}`)) !== p.grade)).map((n) => n.id)).toEqual([]);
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
