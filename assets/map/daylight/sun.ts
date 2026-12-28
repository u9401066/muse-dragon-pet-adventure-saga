import type { Layer, Pin } from '../../../src/engine/weather.ts';
import { lightHour, type Term } from './calendar.ts';
/** 天色只管光影，與答題限時、存檔、失名事件各自獨立。 */
export const skies = [
  ['auto', '跟著旅程變'], ['dawn', '清晨'], ['day', '白天'], ['dusk', '黃昏'], ['night', '夜晚'], ['real', '跟著真正的時間'],
] as const;
export type Sky = typeof skies[number][0];
const hours = { dawn: 6.5, day: 12, dusk: 17.75, night: 23 };
const hourMs = 12_500;
const smooth = (n: number) => {
  const t = Math.min(1, Math.max(0, n));
  return t * t * (3 - 2 * t);
};

/** 故事的天氣換一份要幾毫秒 */
export const TURN = 3000;
const alike = (a: readonly Pin[], b: readonly Pin[]) => a.length === b.length && a.every((p, i) => p.id === b[i]!.id);

export class Sun {
  mode: Sky = 'auto';
  term: Term | undefined;
  /** 照存檔，現在生效的故事天氣（src/engine/weather.ts「pinsOf」）。由 src/ui/useWeather.ts 用 tell 換上 */
  story: readonly Pin[] = [];
  /** 正在退掉的那幾份、從哪一刻開始換、開始換的時候新的這一份已經占幾成 */
  private going: readonly Layer[] = [];
  private since = 0; private had = 1; private told = false;
  /** 換一份故事天氣。剛打開書是直接換上，之後慢慢換；換到一半又改回來，就從那個樣子往回走，不會跳 */
  tell(story: readonly Pin[], now = performance.now()): void {
    if (this.told && !alike(story, this.story)) {
      this.going = (this.mix(now) ?? [{ story: this.story, w: 1 }]).filter((l) => l.w > .01 && !alike(l.story, story));
      this.had = 1 - this.going.reduce((n, l) => n + l.w, 0); this.since = now;
    }
    this.story = story; this.told = true;
  }
  /** 闔上書：下一本從頭來 */
  hush(): void { this.story = []; this.going = []; this.told = false; }
  mix(now: number): readonly Layer[] | null {
    if (!this.going.length) return null;
    const k = smooth((now - this.since) / TURN);
    if (k >= 1) { this.going = []; return null; }
    return [...this.going.map(({ story, w }) => ({ story, w: w * (1 - k) })), { story: this.story, w: this.had + (1 - this.had) * k }];
  }
  get layers(): readonly Layer[] | null { return this.mix(performance.now()); }
  /** 除錯用：網址加 ?debug=1&weather=rain（或 dry、still、fog、snow、wind），整張地圖固定成一種。平常不設定 */
  weather?: 'rain' | 'dry' | 'still' | 'fog' | 'snow' | 'wind';
  /** 最近一次算出的鐘點，右上角的小天空照這個畫 */
  now: number = hours.dawn;
  private elapsed = 0;
  private startDay = 0;
  /** 從開書當天的存檔日期起算，過一次遊戲午夜才換日。 */
  get day() {
    return this.mode === 'real' ? Math.floor((Date.now() - new Date().getTimezoneOffset()*60_000)/86_400_000)
      : this.startDay + Math.floor((hours.dawn + this.elapsed / hourMs) / 24);
  }
  private reduced = false;
  open(reduced: boolean, date?:string) {
    // daily.date 是臺北日曆的年月日。只轉日序，避免瀏覽器所在時區偏移一天。
    const start=date ? Date.parse(date+'T00:00:00Z') : NaN;
    this.startDay=Number.isFinite(start)?Math.floor(start/86_400_000):0;
    this.elapsed=0;
    this.reduced=reduced;
    this.step(0,false,true);
  }
  /** 固定天色與減少動態的旅程鐘不走，真實時間仍照裝置時鐘。 */
  advances(still:boolean) {
    return this.mode==='real' || (this.mode==='auto' && !still && !this.reduced);
  }
  /** 戶外前景每五分鐘走完一晝夜。切頁、停格都不補算。 */
  step(ms: number, still: boolean, paused: boolean): number { return (this.now = this.hour(ms, still, paused)); }
  private hour(ms: number, still: boolean, paused: boolean): number {
    if (this.mode === 'real') { const d = new Date(); return d.getHours() + d.getMinutes() / 60; }
    if (this.mode !== 'auto') return hours[this.mode];
    if (!this.advances(still)) return hours.day;
    if (!paused && ms > 0) this.elapsed += Math.min(100, ms);
    const hour = (hours.dawn + this.elapsed / hourMs) % 24;
    return this.term ? lightHour(hour, this.term) : hour;
  }
}
export const sun = new Sun();

export function daylight(hour: number) {
  const peak = (at: number, span: number) => smooth(1 - Math.abs(at - hour) / span);
  return {
    dawn: peak(6.5, 2.5), dusk: peak(17.75, 2.5),
    night: smooth((Math.abs(hour - 12) - 4) / 4),
    lamps: smooth((Math.abs(hour - 12) - 4.5) / 2.5),
    side: Math.sin((hour - 12) * Math.PI / 12),
  };
}
export type Light = ReturnType<typeof daylight>;
