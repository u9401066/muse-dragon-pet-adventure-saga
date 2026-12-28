/**
 * 走全書的測試用：每做一個動作，src/save/actions.ts 都把整本存檔複製一遍，存檔越走越大就越慢。
 * 存檔是純資料，換成只抄純資料的寫法，結果相同。碰到函式、日期這類不是純資料的，每一次都當場擋下；開頭二十次和之後每一百次，再拿真的 structuredClone 對一次。
 */
import { isDeepStrictEqual } from 'node:util';

const ODD = '存檔裡有不是純資料的東西，不能用 plainCopies';
const copy = <T>(v: T): T => {
  if (Array.isArray(v)) return v.map(copy) as T;
  if (typeof v === 'function' || typeof v === 'symbol') throw new Error(ODD);
  if (!v || typeof v !== 'object') return v;
  if (Object.getPrototypeOf(v) !== Object.prototype) throw new Error(ODD);
  const out: Record<string, unknown> = {};
  for (const k in v) out[k] = copy(v[k]);
  return out as T;
};
export function plainCopies<T>(work: () => T): T {
  const real = globalThis.structuredClone;
  let n = 0;
  globalThis.structuredClone = ((v: unknown) => {
    const out = copy(v);
    if ((n < 20 || n % 100 === 0) && !isDeepStrictEqual(out, real(v))) throw new Error(ODD);
    n++;
    return out;
  }) as typeof structuredClone;
  try { return work(); } finally { globalThis.structuredClone = real; }
}
