/** 測試共用的工具（tests/kit/）：借了一定還得乾淨、時鐘停得住、複製存檔時不放過不能存的東西 */
import { afterEach, expect, test } from 'bun:test';
import { drawer, giveBack, hush, lend, swap } from './kit/borrow.ts';
import { later, pass, passed, run, settle, start, stop, through } from './kit/clock.ts';
import { plainCopies } from './kit/plain.ts';

afterEach(() => { start(); giveBack(); });

test('借了一定還：原本沒有的整格拿掉，借兩次還的是最早那一個，主控台說得出話', () => {
  const real = { fetch: globalThis.fetch, warn: console.warn, error: console.error }, had = 'localStorage' in globalThis;
  lend('localStorage', drawer()); lend('localStorage', drawer(undefined, true)); lend('fetch', null); lend('fetch', undefined);
  hush(); const warn = hush(); console.warn('不會印出來'); expect(warn).toHaveBeenCalledTimes(1);
  expect(() => localStorage.setItem('a', '1')).toThrow('滿了');
  const desk = { say: () => '真的' }; swap(desk, 'say', () => '假的'); expect(desk.say()).toBe('假的');
  giveBack(); expect(desk.say()).toBe('真的');
  expect('localStorage' in globalThis).toBe(had);
  expect([globalThis.fetch === real.fetch, console.warn === real.warn, console.error === real.error]).toEqual([true, true, true]);
  giveBack(); expect(globalThis.fetch).toBe(real.fetch);
});
test('時鐘停住就是停住；撥多少走多少，接在一起的等待一步一步排；永遠做不完的會說卡住了', async () => {
  expect(() => later(1)).toThrow('先 stop()');
  stop(); const log: string[] = [];
  const job = (async () => { await later(100); log.push('一'); await later(100); log.push('二'); return '好'; })();
  await settle(); expect([passed(), log.length]).toEqual([0, 0]);
  await pass(99); expect(log).toEqual([]);
  await run(100); expect(log).toEqual(['一']);
  expect([await through(job), log.length]).toEqual(['好', 2]);
  expect(passed()).toBeWithin(199, 260);
  expect(await through(new Promise(() => undefined), 60_000).catch(String)).toContain('沒有做完');
});
test('edge：複製存檔時混進函式、日期，當場擋下；做完把原來的 structuredClone 還回去', () => {
  const real = globalThis.structuredClone, save = { 名字: '小魚', 書: [1, { 頁: null }], 空: undefined };
  expect(plainCopies(() => structuredClone(save))).toEqual(save);
  for (const odd of [() => 1, new Date(0), new Map()]) expect(() => plainCopies(() => structuredClone({ 深: [{ odd }] }))).toThrow('不是純資料');
  expect(globalThis.structuredClone).toBe(real);
});
