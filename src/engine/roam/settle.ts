/** 住下來：每一種第一次在野外喚回名字的那一隻，住在原地，不再打；同一種的別隻照樣會出現 */
import type { Land, Pt } from './land.ts';
import type { Nest } from './nests.ts';
import { TUNE } from './tune.ts';
import type { Settled } from './who.ts';

/** 這一場贏了以後誰住下來；這一種已經有一隻住下來就回傳 null。位置記到小數一位，存檔小一點 */
export const settles = (settled: readonly Settled[], id: string, { home, wet }: Pick<Nest, 'home' | 'wet'>): Settled | null =>
  settled.some((s) => s.id === id) ? null : { id, at: [Math.round(home[0] * 10) / 10, Math.round(home[1] * 10) / 10], ...(wet && { wet }) };

/** 身邊有誰可以練習 */
export function practiceNear(settled: readonly Settled[], x: number, y: number): Settled | null {
  let best: Settled | null = null, d = TUNE.settled.practice;
  for (const s of settled) { const e = Math.hypot(s.at[0] - x, s.at[1] - y); if (e <= d) { best = s; d = e; } }
  return best;
}
/**
 * 地形改了，住的地方掉進水裡或壓在路面下：搬到最近站得住、離路夠遠的地方。家在水面上的，只在水面上搬。
 * 還站得住就留在原地，不管離路多近；附近都不行也回傳原地。
 */
export function rehome({ at, wet = false }: Pick<Settled, 'at' | 'wet'>, land: Land): Pt {
  const [x0, y0] = at, here = land.at(x0, y0), clear = TUNE.settled.road;
  if (wet ? here.wet : here.pace && !here.wet && !here.road) return at;
  const fine = (x: number, y: number): boolean => {
    const f = land.at(x, y);
    if (!f.pace || f.wet !== wet || f.road) return false;
    for (let a = 0; a < 8; a++) for (const r of [clear / 2, clear]) { const g = land.at(x + Math.cos((a * Math.PI) / 4) * r, y + Math.sin((a * Math.PI) / 4) * r); if (wet ? !g.wet : g.road) return false; }
    return true;
  };
  for (let r = 0.5; r <= 40; r += 0.5) for (let i = 0, n = Math.ceil(r * 8); i < n; i++) {
    const a = (i / n) * Math.PI * 2, x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r;
    if (fine(x, y)) return [x, y];
  }
  return at;
}
