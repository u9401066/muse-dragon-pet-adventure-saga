/** 同一個代號永遠排出同一種順序：選項的位置看不出哪個是對的，重開也不會變。回傳原本的編號 */
export function steady(id: string, n: number): number[] {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0;
  const out = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; const j = (h >>> 8) % (i + 1); [out[i], out[j]] = [out[j]!, out[i]!]; }
  return out;
}
/** 洗牌，回傳新的陣列 */
export function mix<T>(list: readonly T[], rnd: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j]!, out[i]!]; }
  return out;
}
