/** 背景同時最多保留一塊半成品。前景若提早到達，就接續原來的筆畫完成。
 * 無排程器、計時器或額外影格回呼；場景暫停時不會繼續畫。 */
export class TileDraft {
  private work: { key: string; draw: Generator<void> } | undefined;
  constructor(private paint: (key: string, background: boolean) => Generator<void>) {}

  /** 轉彎後仍在預備範圍內的半成品交由 resume 接續，不重複排隊。 */
  keep(keys: string[]) {
    if (!this.work) return keys;
    const i = keys.indexOf(this.work.key);
    if (i < 0) this.work = undefined;
    else keys.splice(i, 1);
    return keys;
  }

  /** 每幀約 3 ms，最慢以一個完整筆畫群為限；不把整塊的工作擠在同一幀。 */
  resume(now: () => number = clock): boolean {
    const task = this.work;
    if (!task) return false;
    const end = now() + 3;
    for (let n = 0; n < 3; n++) {
      if (task.draw.next().done) { this.work = undefined; break; }
      if (now() >= end) break;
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
