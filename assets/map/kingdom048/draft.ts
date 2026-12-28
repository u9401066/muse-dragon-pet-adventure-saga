// 分開地形投影和紋理登記，避免兩段繪製和上傳都排到同一幀。
export const nextFrame = 'nextFrame';
type Brush = Generator<void | typeof nextFrame>;

/** 背景同時最多保留一塊半成品。前景若提早到達，就接續原來的筆畫完成。
 * 無排程器、計時器或額外影格回呼；場景暫停時不會繼續畫。 */
export class TileDraft {
  private work: { key: string; draw: Brush } | undefined;
  constructor(private paint: (key: string, background: boolean) => Brush) {}

  /** 轉彎剛越過預備線時，容許最後一張在緩衝帶內收尾。
   * 若有別的地磚待補，先做新方向。離場或跳圖不留舊工作。 */
  keep(keys: string[], buffer?: (key: string) => boolean) {
    if (!this.work) return keys;
    const i = keys.indexOf(this.work.key);
    if (i >= 0) keys.splice(i, 1);
    else if (keys.length || !buffer?.(this.work.key)) this.work = undefined;
    return keys;
  }

  /** 每幀約 3 ms，最慢以一個完整筆畫群為限；不把整塊的工作擠在同一幀。 */
  resume(now: () => number = clock): boolean {
    const task = this.work;
    if (!task) return false;
    const end = now() + 3;
    for (let n = 0; n < 3; n++) {
      const step = task.draw.next();
      if (step.done) { this.work = undefined; break; }
      if (step.value === nextFrame || now() >= end) break;
    }
    return true;
  }

  start = (key: string, now: () => number = clock) => {
    this.work = { key, draw: this.paint(key, true) };
    this.resume(now);
  };

  finish(key: string) {
    const draw = this.work?.key === key ? this.work.draw : this.paint(key, false);
    if (this.work?.key === key) this.work = undefined;
    for (const _ of draw) { /* 畫面內必須一次補齊 */ }
  }
}
const clock = () => performance.now();

/** 近的地磚先做。相機正中央量到各塊中心，維持原本的鋪設順序。 */
export function groundKeys(x: number, y: number, w: number, h: number, pad: number, tile: number): string[] {
  const out: [string, number][] = [];
  for (let j = Math.floor((y - h / 2 - pad) / tile); j <= Math.floor((y + h / 2 + pad) / tile); j++) {
    for (let i = Math.floor((x - w / 2 - pad) / tile); i <= Math.floor((x + w / 2 + pad) / tile); i++) {
      out.push([`${i}/${j}`, Math.hypot((i + 0.5) * tile - x, (j + 0.5) * tile - y)]);
    }
  }
  return out.sort((a, b) => a[1] - b[1]).map(([k]) => k);
}

/** 預備磚以離視窗邊緣的距離排序，直立手機也能優先照顧前進方向的上下緣。
 * 必畫與留存的方形範圍沿用原值。保留區只需四個邊界，不逐格建陣列再排序。 */
export function groundPlan(x: number, y: number, w: number, h: number, tile: number,
  loaded: ReadonlyMap<string, unknown>, prev?: { x: number; y: number }, retention = 800) {
  const left = x - w / 2, right = x + w / 2, top = y - h / 2, bottom = y + h / 2;
  const near = (key: string, pad: number) => {
    const slash = key.indexOf('/');
    const i = Number(key.slice(0, slash)), j = Number(key.slice(slash + 1));
    return (i + 1) * tile > left - pad && i * tile <= right + pad &&
      (j + 1) * tile > top - pad && j * tile <= bottom + pad;
  };
  // 照最近兩次視野變動推估接下來約一秒半的走向。只調順序，急轉不擴大載入區。
  const ahead = (v: number) => Math.max(-180, Math.min(180, v * 12));
  const fx = prev ? ahead(x - prev.x) : 0, fy = prev ? ahead(y - prev.y) : 0;
  const queue: [string, number][] = [];
  for (let j = Math.floor((top - 330) / tile); j <= Math.floor((bottom + 330) / tile); j++) {
    for (let i = Math.floor((left - 330) / tile); i <= Math.floor((right + 330) / tile); i++) {
      const key = i + '/' + j;
      if (loaded.has(key)) continue;
      const l = left - (i + 1) * tile, r = i * tile - right;
      const t = top - (j + 1) * tile, b = j * tile - bottom;
      const dx = Math.max(l, r, 0), dy = Math.max(t, b, 0);
      const px = Math.max(l + fx, r - fx, 0), py = Math.max(t + fy, b - fy, 0);
      queue.push([key, px * px + py * py + .25 * (dx * dx + dy * dy)]);
    }
  }
  return {
    queue: queue.sort((a, b) => a[1] - b[1]).map(([key]) => key),
    buffer: (key: string) => near(key, 330 + 96),
    keep: (key: string) => near(key, Math.max(426, retention)),
  };
}
