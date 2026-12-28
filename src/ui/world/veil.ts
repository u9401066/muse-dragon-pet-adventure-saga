/** 換地圖時的遮幕：一塊深色布，只動透明度。瀏覽器另外播它，主執行緒忙著擺場景時照樣會動。
 * 蓋住整個遊戲畫面，封面、全圖和按鈕一起暗下去，不會從亮的一頁硬切成黑色；不接點按。
 * 減少動態時不用，畫面直接換過去。 */
import { still } from '../motion.ts';

/** 蓋上和掀開各要多久 */
export const FADE = 140;
/** 保險：蓋住以後不管出了什麼錯，過這麼久一定自己掀開 */
const SPARE = 4000;

/** 需要的只有這幾樣，測試可以拿假的來 */
export interface Cloth { style: { opacity: string; transition: string }; /** 讀一次版面，讓下一次改透明度從現在的樣子播起 */ settle(): void }

export class Veil {
  /** 蓋著，或正在蓋上 */
  down = false;
  private spare: ReturnType<typeof setTimeout> | undefined;
  constructor(private cloth: Cloth, private quiet: () => boolean = still, private lifted: () => void = () => {}) {}

  static over(stage: HTMLElement, lifted: () => void): Veil {
    const parent = stage.closest<HTMLElement>('.phone') ?? stage, el = document.createElement('div');
    el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-shade', '');
    Object.assign(el.style, { position: 'absolute', inset: '0', zIndex: '50', background: 'rgb(18, 11, 6)', opacity: '0', pointerEvents: 'none', willChange: 'opacity' });
    if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
    parent.append(el);
    return new Veil({ style: el.style, settle: () => void el.offsetWidth }, still, lifted);
  }
  private fade(to: '0' | '1', ms: number): void {
    this.cloth.settle();
    this.cloth.style.transition = ms ? `opacity ${ms}ms ease-in-out` : 'none';
    this.cloth.style.opacity = to;
  }
  /** 蓋上，回傳蓋住了沒有。完全蓋住才算好：動畫還沒播完就換場，會停在半路上 */
  async shut(): Promise<boolean> {
    if (this.quiet()) return false;
    clearTimeout(this.spare);
    this.spare = setTimeout(() => this.lift(), FADE + SPARE);
    if (!this.down) { this.down = true; this.fade('1', FADE); }
    await new Promise((ok) => setTimeout(ok, FADE + 20));
    return this.down;
  }
  /** 掀開。沒蓋著就什麼都不做 */
  lift(): void {
    clearTimeout(this.spare);
    if (!this.down) return;
    this.down = false;
    this.lifted();
    this.fade('0', this.quiet() ? 0 : FADE);
  }
}
