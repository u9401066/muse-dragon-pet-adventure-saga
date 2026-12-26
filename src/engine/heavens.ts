/** 天上的太陽和月亮：位置照遊戲裡的鐘點，月亮的圓缺照今天真正的日子（docs/sky.md）。畫面在 ui/SkyDial.tsx */

/** 從一次新月到下一次新月，平均幾天 */
const MONTH = 29.530588853;
/** 2000 年 1 月 6 日 18:14（世界標準時）的新月。用平均值往後推，和真正的時刻最多差半天多，看圓缺足夠 */
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const wrap = (n: number, by: number) => ((n % by) + by) % by;

/** 月相：0 新月、0.25 上弦月、0.5 滿月、0.75 下弦月 */
export const moonPhase = (today: Date): number => wrap((today.getTime() - NEW_MOON) / 86_400_000, MONTH) / MONTH;

const QUARTERS = ['新月', '上弦月', '滿月', '下弦月'] as const, BETWEEN = ['眉月', '漸漸變圓的月亮', '漸漸變缺的月亮', '殘月'] as const;
export function moonName(phase: number): string {
  const at = wrap(phase, 1) * 4, near = Math.round(at);
  // 前後各一天都用同一個名字
  return Math.abs(at - near) * MONTH / 4 <= 1 ? QUARTERS[near % 4]! : BETWEEN[Math.floor(at)]!;
}

/** 走到天空的哪裡：0 剛從東邊升起、0.5 最高、1 從西邊落下；在地平線下是 null */
const along = (hour: number): number | null => { const h = wrap(hour, 24); return h >= 6 && h <= 18 ? (h - 6) / 12 : null; };
export const sunAlong = (hour: number): number | null => along(hour);
/** 月亮比太陽慢多少，看月相：滿月在太陽下山時升起，上弦月中午升起，新月和太陽一起，所以看不見 */
export const moonAlong = (hour: number, phase: number): number | null => (phase < 0.034 || phase > 0.966 ? null : along(hour - phase * 24));

/** 月亮亮的那一塊（北半球看：上半月亮右邊，下半月亮左邊），畫在半徑 r、圓心 0,0 的圓裡 */
export function litPath(phase: number, r: number): string {
  const p = wrap(phase, 1), k = Math.cos(2 * Math.PI * p), wax = p < 0.5, half = (Math.abs(k) * r).toFixed(2);
  return `M0 ${-r}A${r} ${r} 0 0 ${wax ? 1 : 0} 0 ${r}A${half} ${r} 0 0 ${(k < 0) === wax ? 1 : 0} 0 ${-r}Z`;
}

export type Part = 'dawn' | 'day' | 'dusk' | 'night';
export const partOf = (hour: number): Part => (hour >= 5 && hour < 8 ? 'dawn' : hour >= 8 && hour < 16 ? 'day' : hour >= 16 && hour < 19.25 ? 'dusk' : 'night');
export const PART_NAME: Record<Part, string> = { dawn: '清晨', day: '白天', dusk: '黃昏', night: '夜晚' };

/** 念得出來的時刻：「晚上 8 點 5 分」 */
export function spokenTime(now: Date): string {
  const h = now.getHours(), m = now.getMinutes();
  const when = h < 5 ? '半夜' : h < 11 ? '早上' : h < 13 ? '中午' : h < 18 ? '下午' : '晚上';
  return `${when} ${h % 12 || 12} 點${m ? ` ${m} 分` : ''}`;
}
export const clockText = (now: Date): string => `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
