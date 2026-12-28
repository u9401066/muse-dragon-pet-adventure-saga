/**
 * 借用全域的東西（window、document、localStorage、console……），用完照原來的樣子還。
 * 測試檔開頭寫一次 afterEach(giveBack)，裡面就只管借。原本沒有的會整格拿掉，不會留下一格 undefined：同一批後面的測試靠「有沒有這一格」判斷自己在不在瀏覽器裡。
 */
import { spyOn } from 'bun:test';

const owed = new Map<string, PropertyDescriptor | undefined>(), hushed: { mockRestore(): void }[] = [];
/** 借一樣，換成 value。同一樣借好幾次，還的是最早那一個 */
export function lend(name: string, value: unknown): void {
  if (!owed.has(name)) owed.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
}
/** 主控台先安靜：故意弄壞的時候，不要印得像真的壞了。回傳 console.warn 那一個，數得到說了幾次 */
export function hush() {
  const warn = spyOn(console, 'warn').mockImplementation(() => {}), error = spyOn(console, 'error').mockImplementation(() => {});
  hushed.push(warn, error);
  return warn;
}
/** 把模組或物件裡的一個做法換成假的，giveBack 一起換回去 */
export function swap(where: object, name: string, work: (...a: never[]) => unknown): void {
  hushed.push(spyOn(where as Record<string, () => unknown>, name).mockImplementation(work as () => unknown));
}
/** 自己換掉的別的東西，說好怎麼還；giveBack 一起做 */
export const owe = (undo: () => void): void => { hushed.push({ mockRestore: undo }); };
/** 全部還回去 */
export function giveBack(): void {
  for (const [name, was] of owed) if (was) Object.defineProperty(globalThis, name, was); else Reflect.deleteProperty(globalThis, name);
  owed.clear(); for (const one of hushed.splice(0)) one.mockRestore();
}
/** 假的 localStorage 或 sessionStorage，東西放在 rows；full 是滿了，一個字都寫不進去 */
export const drawer = (rows = new Map<string, string>(), full = false) => ({ getItem: (k: string) => rows.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new Error('滿了'); rows.set(k, v); }, removeItem: (k: string) => { rows.delete(k); } });
