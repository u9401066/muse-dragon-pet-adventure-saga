/** 小隊停步後的一段無聲動作。時間只屬於這次停步，不寫入龍巢或角色資料。 */
type Point = { x: number; y: number };
export type Attention = () => Point | null;
export type Gesture = 'quiet' | 'notice' | 'nestle' | 'sit' | 'rest';
const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

export class Pause {
  private elapsed = 0;
  private target: Point | null = null;
  gesture: Gesture = 'quiet';
  /** 正值朝右，負值朝左。鼻尖離地的角度與靠近孩子的腳步分開。 */
  dx = 0;
  dy = 0;
  step = 0;
  bow = 0;

  reset() {
    this.elapsed = this.dx = this.dy = this.step = this.bow = 0;
    this.gesture = 'quiet'; this.target = null;
  }

  update(dt: number, child: Point, pet: Point, interest?: Attention, space = 19) {
    const prev = this.elapsed;
    const t = this.elapsed = Math.min(9200, prev + Math.max(0, Math.min(50, dt)));
    if (t < 750) return;
    // 只在停穩後問一次。保留當下的位置，避免路人轉身時幼龍連續翻面。
    if (prev < 750) {
      const p = interest?.();
      if (p && Math.hypot(p.x - pet.x, p.y - pet.y) <= 182) this.target = { x: p.x, y: p.y };
    }
    if (this.target && t < 2550) {
      this.gesture = 'notice';
      this.dx = this.target.x - pet.x;
      this.dy = this.target.y - pet.y;
      this.bow = -ease((t - 750) / 290) * (1 - ease((t - 2060) / 410));
      return;
    }
    this.dx = child.x - pet.x;
    this.dy = 0;
    if (t < 2550) return;
    this.gesture = t < 4800 ? 'nestle' : t < 7800 ? 'sit' : 'rest';
    // 已在孩子腳邊時，只抬頭，不再往前擠。龍跟著孩子的方向側身，避免撞上腳跟。
    const room = Math.min(5, Math.max(0, Math.abs(this.dx) - space));
    this.step = Math.sign(this.dx) * room * ease((t - 2640) / 650) * (1 - ease((t - 4240) / 560));
    this.bow = t < 4800 ? -ease((t - 2690) / 520) * (1 - ease((t - 3690) / 710))
      : ease((t - 5000) / 920) * .46 + ease((t - 7340) / 1100) * .54;
  }
}
