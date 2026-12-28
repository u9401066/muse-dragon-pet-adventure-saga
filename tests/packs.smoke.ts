/** Smoke：分包下載的內容要和全部一起載入時一樣 */
import { patience, steadyJson } from '../assets/runtime/steady.ts';
import { afterEach, describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { catalogIndex, packsOf } from '../scripts/list-content.ts';
import { defaultSave } from '../src/save/types.ts';
import { foes, lookup, quests, scripts, zones } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';
import { artPacks } from '../scripts/art-packs.ts';
import { COMPANIONS } from '../src/ui/avatars.ts';
import { urlNow, urlOf } from '../src/ui/bundle.ts';
import { needPacks, packsFrom, savePacks, zonePacks } from '../src/ui/packs.ts';
import { questZones, roadTales } from '../src/content/catalog.ts';
import { giveBack, lend } from './kit/borrow.ts';
import { later, passed, start, stop, through } from './kit/clock.ts';

afterEach(() => { start(); giveBack(); });

const packs = packsOf();
describe('分包下載', () => {
  test('目錄是最新的（過期時執行 bun run content）', () => {
    expect(readFileSync(`${import.meta.dir}/../src/content/catalog.ts`, 'utf-8')).toBe(catalogIndex());
    expect(quests.map((q) => q.questId).sort()).toEqual(questZones.map((q) => q.id).sort());
  });
  test('每個地區都有自己的包，合起來就是全部劇本', () => {
    for (const z of zones) for (const id of zonePacks(z.id)) expect(packs[id]).toBeDefined();
    expect(Object.values(packs).reduce((n, p) => n + p.stories.length + p.quests.length + p.tales.length, 0)).toBe(scripts.length);
    for (const f of foes) expect(packs[`grade-${f.level}`]?.banks.length).toBeGreaterThan(0);
  });
  test('翻開存檔會帶上自己年級、走過的地區與錯題本的題庫', () => {
    const save = defaultSave('小騎士', 3);
    // 新書的題摻一點四年級
    expect(savePacks(save)).toEqual(['notes', 'grade-3', 'grade-4']);
    save.progress.story['q5-miras-lamp'] = { beat: 1, at: null, ending: null, turns: [] };
    save.progress.wrongBook = ['math-g4-teb-001'];
    expect(savePacks(save).sort()).toEqual(['grade-3', 'grade-4', 'grade-5', 'notes', 'silent-granary']);
  });
  test('不管哪一題答錯、讀過哪一份故事，開書時要抓的包都真的存在', () => {
    // 0.4.5 以前：序章的題號 read-g0- 被當成「零年級」，答錯的孩子再也打不開那一本
    const ids = new Set<string>(), walk = (o: unknown): void => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { const { questions } = o as { questions?: { id?: string }[] }; if (Array.isArray(questions)) for (const q of questions) if (q?.id) ids.add(q.id); Object.values(o).forEach(walk); } };
    walk(packs); expect(ids.size).toBeGreaterThan(8000); expect([...ids].some((id) => id.startsWith('read-g0-'))).toBe(true);
    const save = defaultSave('小騎士', 3);
    save.progress.wrongBook = [...ids]; save.progress.review = Object.fromEntries([...ids].map((id) => [id, { step: 0, due: '2026-12-26' }])) as typeof save.progress.review;
    for (const id of [...zones.map((z) => z.story), ...questZones.map((q) => q.id), ...roadTales.map((t) => t.id)]) save.progress.story[id] = { beat: 1, at: null, ending: null, turns: [] };
    expect(savePacks(save).filter((id) => !packs[id])).toEqual([]);
  });
  test('同一包只下載一次；失敗後可以再試，重複加入不會變兩份', async () => {
    let calls = 0; const before = scripts.length;
    packsFrom(async (id) => { if (++calls === 1) throw new Error('斷線'); return packs[id]!; });
    await expect(needPacks(['millstone'])).rejects.toThrow('斷線');
    await Promise.all([needPacks(['millstone']), needPacks(['millstone', 'grade-3'])]);
    expect(calls).toBe(3); expect(scripts.length).toBe(before); expect(lookup('math-g3-cc1-01') ?? lookup('math-g3-hub-001')).toBeDefined();
    packsFrom(null);
  });
});

describe('圖包與聲音包', () => {
  const art = artPacks(), all = Object.values(art).flat();
  test('一個檔案只在一包，包裡檔名不重複', () => {
    expect(new Set(all).size).toBe(all.length);
    for (const files of Object.values(art)) expect(new Set(files.map((f) => f.split('/').at(-1))).size).toBe(files.length);
  });
  test('也當頭像的圖沒有被收進包裡，畫面才能直接用', () => {
    for (const f of Object.values(COMPANIONS)) expect(all).not.toContain(resolve(f));
  });
  // 主要版本是 GitHub 頁面，整站上限 1 GB（docs/platform.md）。ref 是參考圖，maps/stamps 已經畫進大地圖，都不會上傳
  test('圖與聲音加起來離整站上限 1 GB 還有餘裕', () => {
    const files = [...new Bun.Glob('**/*.{webp,mp3}').scanSync(`${import.meta.dir}/../assets`)].filter((f) => !/^(ref|maps\/stamps)\//.test(f));
    expect(files.reduce((n, f) => n + Bun.file(`${import.meta.dir}/../assets/${f}`).size, 0)).toBeLessThan(850 * 1024 * 1024);
  });
  test('普通網址原樣使用；包裡的圖只下載一次，失敗後可以再試', async () => {
    expect(await urlOf('./a.webp')).toBe('./a.webp');
    let calls = 0; const tries = patience.tries; patience.tries = 1;
    lend('fetch', async () => { if (++calls === 1) throw new Error('斷線'); return Response.json({ 'a.webp': 'QQ==', 'b.mp3': 'Qg==' }); });
    try {
      expect(urlNow('pack:t/a.webp')).toBeUndefined();
      await expect(urlOf('pack:t/a.webp')).rejects.toThrow('斷線');
      expect(await Promise.all([urlOf('pack:t/a.webp'), urlOf('pack:t/b.mp3')])).toEqual(['data:image/webp;base64,QQ==', 'data:audio/mpeg;base64,Qg==']);
      expect(calls).toBe(2); expect(urlNow('pack:t/a.webp')).toStartWith('data:');
      await expect(urlOf('pack:t/c.webp')).rejects.toThrow('沒有 c.webp');
    } finally { patience.tries = tries; }
  });
  test('斷線或一直沒有回應會自己重試；找不到檔案就不再試；慢但有進度不會被中斷', async () => {
    const serve = (f: (n: number, signal: AbortSignal) => Promise<Response>) => { let n = 0; lend('fetch', (_: string, o: { signal: AbortSignal }) => f(++n, o.signal)); return () => n; };
    // 要等多久都照遊戲真的設定，時間由測試自己撥
    stop(); const step = 100, get = (url: string) => through(steadyJson(url), step);
    let n = serve(async (i) => { if (i < 3) throw new Error('斷線'); return Response.json({ ok: i }); });
    expect(await get('a')).toEqual({ ok: 3 }); expect(n()).toBe(3);
    const from = passed(); n = serve((i) => (i === 1 ? new Promise<Response>(() => undefined) : Promise.resolve(Response.json({ ok: i }))));
    expect(await get('b')).toEqual({ ok: 2 }); expect(passed() - from).toBeWithin(patience.stall, patience.stall + 2 * patience.wait + step);
    n = serve(async () => new Response('', { status: 404 }));
    expect(await get('c').catch(String)).toContain('404'); expect(n()).toBe(1);
    // 一塊一塊慢慢來，加起來比 stall 久很多，每一塊都比 stall 快一點
    n = serve(async () => new Response(new ReadableStream({ async start(c) { for (const s of [...'{"a": 123}']) { await later(patience.stall - 1000); c.enqueue(new TextEncoder().encode(s)); } c.close(); } })));
    expect(await get('d')).toEqual({ a: 123 }); expect(n()).toBe(1);
    n = serve(async () => { throw new Error('一直斷'); });
    expect(await get('e').catch(String)).toContain('一直斷'); expect(n()).toBe(patience.tries);
  });
});
