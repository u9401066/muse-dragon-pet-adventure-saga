import { expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';

/** 標題、簡介與手札日記直接講人、地、事（docs/style.md「標題、副標與簡介」） */
const root = `${import.meta.dir}/../src/content`;
interface Script { id: string; title?: string; note?: string; quest?: { title?: string; note?: string }; nodes: Record<string, { type: string; title?: string; entry?: string }> }
const scripts = ['story', 'quests', 'roads'].flatMap((d) => readdirSync(`${root}/${d}`).filter((f) => f.endsWith('.json')).map((f) => ({ ...(JSON.parse(readFileSync(`${root}/${d}/${f}`, 'utf8')) as Script), id: f.slice(0, -5) })));
const endings = scripts.flatMap((s) => Object.entries(s.nodes).filter(([, n]) => n.type === 'ending').map(([k, n]) => ({ at: `${s.id}/${k}`, title: n.title ?? '', entry: n.entry ?? '' })));

test('每個結局都有自己的一段日記，不寫回四格標籤', () => {
  expect(endings.filter((e) => e.entry.length < 40).map((e) => e.at)).toEqual([]);
  expect(endings.filter((e) => /看見[：:]|先猜[：:]|可是[：:]|原來[：:]/.test(e.entry)).map((e) => e.at)).toEqual([]);
  const seen = new Map<string, string>();
  const same = endings.filter((e) => { const k = e.entry.slice(0, 12); const had = seen.has(k); seen.set(k, e.at); return had; });
  expect(same.map((e) => e.at)).toEqual([]);
});

test('日記不用同一套句型：「原來」和「不是……是……」只偶爾出現', () => {
  const share = (re: RegExp) => endings.filter((e) => re.test(e.entry)).length / endings.length;
  expect(share(/原來/)).toBeLessThan(0.1);
  expect(share(/不是[^。！？]{1,16}，(?:而)?是/)).toBeLessThan(0.08);
  expect(share(/可是/)).toBeLessThan(0.3);
});

test('結局名說得出發生了什麼事，不只是一樣東西或一個數字', () => {
  expect(endings.filter((e) => e.title.length < 4 || e.title.length > 20).map((e) => `${e.at} ${e.title}`)).toEqual([]);
});
