import { afterEach, describe, expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import midgame from '../dev-saves/midgame.json';
import { packSave, unpackSave } from '../src/save/carry.ts';
import { parseSave } from '../src/save/schema.ts';
import { Carry } from '../src/ui/Carry.tsx';
import { filed } from '../src/ui/storage.ts';

const save = parseSave(midgame);
describe('搬存檔', () => {
  test('帶走再搬來，一點都不差', async () => { expect(await unpackSave(await packSave(save))).toEqual(save); });
  test('通訊軟體加的換行、前後多出來的話不影響', async () => {
    const code = await packSave(save);
    expect(await unpackSave(`我的進度：\n${code.replace(/(.{60})/g, '$1\n')}\n謝謝`)).toEqual(save);
  });
  test('少了一截、貼錯東西，都說得出原因', async () => {
    const code = await packSave(save);
    await expect(unpackSave(code.slice(0, -20))).rejects.toThrow('少了一截');
    await expect(unpackSave('今天天氣很好')).rejects.toThrow('不是存檔');
    await expect(unpackSave('')).rejects.toThrow('不是存檔');
  });
  test('玩很久的存檔也貼得下', async () => {
    const story = Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`q3-story-${i}`, save.progress.story[Object.keys(save.progress.story)[0]!]!]));
    const big = { ...save, progress: { ...save.progress, story } };
    expect((await packSave(big)).length).toBeLessThan(60_000);
  });
});

describe('上次存成檔案的日期', () => {
  const g = globalThis as unknown as { localStorage?: unknown }, was = g.localStorage;
  const plug = (full = false) => { const rows = new Map<string, string>(); g.localStorage = { getItem: (k: string) => rows.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new Error('滿了'); rows.set(k, v); }, removeItem: (k: string) => { rows.delete(k); } }; return rows; };
  afterEach(() => { g.localStorage = was; });
  const book = (id: string) => ({ save: { ...save, sync: { ...save.sync, book: id } } }), page = (...slots: (ReturnType<typeof book> | null)[]) => renderToStaticMarkup(h(Carry, { slots, onTake: null, onBack: () => {} }));
  test('每一本各記各的，不寫進存檔；同一格換了新的一本，不會接到舊日期', async () => {
    const rows = plug(), now = new Date(), before = await packSave(book('a').save);
    filed.note('a', now);
    expect(page(book('a'), book('b'))).toMatch(new RegExp(`上次存成檔案：${now.getMonth() + 1}月${now.getDate()}日.*在這臺裝置還沒有存成檔案`));
    expect(page(book('new'))).not.toContain('上次存成檔案');
    expect([...rows.keys()]).toEqual(['dragon-filed']);
    expect(await packSave(book('a').save)).toBe(before);
  });
  test('去年存的寫出年份；記錄壞掉或沒地方記，都不會出錯；只留最近十二本', () => {
    const rows = plug();
    filed.note('a', new Date(2025, 11, 3, 12));
    expect(filed.day('a', new Date(2026, 5, 1))).toBe('2025年12月3日');
    for (let i = 0; i < 20; i++) filed.note(`b${i}`);
    expect([Object.keys(JSON.parse(rows.get('dragon-filed')!) as object).length, filed.day('a')]).toEqual([12, null]);
    for (const bad of ['{', '[]', 'null', '{"a":"不是日期"}', '{"a":7}']) { rows.set('dragon-filed', bad); expect(() => filed.day('a')).not.toThrow(); }
    plug(true); expect(() => filed.note('a')).not.toThrow(); expect(filed.day('a')).toBe(null);
  });
});
