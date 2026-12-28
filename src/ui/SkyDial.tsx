/** 右上角的小天空：太陽和月亮走到哪裡，下面是現在真正的時間。點一下，用一句話說清楚（docs/sky.md） */
import { type RefObject, useEffect, useState } from 'react';
import { seasons } from '../../assets/map/daylight/calendar.ts';
import { sun } from '../../assets/map/daylight/sun.ts';
import { skyAt } from '../../assets/map/daylight/weather.ts';
import type { Weather } from '../engine/weather.ts';
import { clockText, litPath, moonAlong, moonName, moonPhase, PART_NAME, partOf, spokenTime, sunAlong } from '../engine/heavens.ts';
import { covering } from './world/link.ts';
import { gustOf } from './world/skies.ts';

/** 雪花的位置。颳大風時斜著排，和雨絲同一個方向 */
const FLAKES = [[31, 26], [42, 30], [52, 25.5], [61, 30]] as const, BLOWN = [[37, 25], [31, 32], [49, 25], [43, 32], [61, 25], [55, 32]] as const;
const STARS = [[12, 10], [25, 22], [38, 7], [58, 15], [72, 8], [82, 21], [49, 25]] as const;
/** 弧線上的位置：左邊是東，右邊是西 */
const spot = (t: number) => `translate(${(46 - 37 * Math.cos(Math.PI * t)).toFixed(1)} ${(37 - 27 * Math.sin(Math.PI * t)).toFixed(1)})`;

/** 故事裡現在是清晨、白天、黃昏還是夜晚 */
export const partNow = () => partOf(sun.mode === 'real' ? sun.step(0, true, true) : sun.now);

/** 看得到的是哪幾種。畫圖示和說話都照這一份 */
const seen = (w: Weather) => ({ rain: w.rain > .05, snow: w.snow > .05, fog: w.fog > .05, gale: gustOf(w) > 0 });
/** 天氣說給孩子聽。只說看得到的。人在屋裡，說的是外面 */
function weatherWords(w: Weather | undefined, inside: boolean): string {
  if (!w) return '';
  const where = inside ? '外面' : '這裡', { rain, snow, fog, gale } = seen(w), fall = rain ? '下雨' : snow ? '下雪' : '';
  if (w.still) return `${where}的風和水都停住了。`;
  const now = fall ? (gale ? `颳風${fall}` : fall) : gale ? '颳大風' : fog ? '起霧' : '';
  return now && `${where}正在${now}${fog && now !== '起霧' ? '，還有霧' : ''}。`;
}

export function skyWords(hour: number, now: Date, weather?: Weather, inside = false): string {
  const phase = moonPhase(now), up = moonAlong(hour, phase) !== null, name = moonName(phase);
  const shape = name.startsWith('漸漸') ? `今天的月亮正${name.slice(0, 4)}` : `今天的月亮是${name}`;
  const moon = name === '新月' ? '今天是新月，看不見月亮。' : `${shape}，${up ? '抬頭就看得到' : '還沒升上來'}。`;
  return `你那邊現在是${spokenTime(now)}。故事裡是${sun.term ? seasons[sun.term].name + "的" : ""}${PART_NAME[partOf(hour)]}。${weatherWords(weather, inside)}${moon}`;
}

export function SkyDial({ onTell, at, inside }: { onTell: (text: string) => void; /** 在大地圖的哪裡；人在城鎮裡，就是走進來的那一點 */ at: RefObject<readonly [number, number]>; /** 在不在屋裡 */ inside: () => boolean }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  const now = new Date(), hour = sun.mode === 'real' ? sun.step(0, true, true) : sun.now, phase = moonPhase(now), day = sunAlong(hour), moon = moonAlong(hour, phase), part = partOf(hour);
  const weather = skyAt(sun, ...at.current), { rain, snow, fog, gale } = seen(weather), words = skyWords(hour, now, weather, inside());
  return (
    <button type="button" className="sky" ref={covering} aria-label={words} onClick={() => onTell(words)}>
      <svg viewBox="0 0 92 38" className={part} aria-hidden="true">
        {part === 'night' && !rain && !snow && !fog && STARS.map(([x, y]) => <circle key={x} cx={x} cy={y} r=".9" className="star" />)}
        <path d="M9 37A37 27 0 0 1 83 37" className="way" />
        {moon !== null && <g transform={spot(moon)} className={day === null ? 'moon' : 'moon pale'}><circle r="6" /><path d={litPath(phase, 6)} /></g>}
        {day !== null && <g transform={spot(day)} className="sun"><circle r="8.5" /><circle r="5.5" /></g>}
        {/* 這些都不會動，開了「減少動態」也看得到 */}
        {(rain || snow) && <g className="shower"><path d="M27 20a7 7 0 0 1 3-13 11 11 0 0 1 20-2 8 8 0 0 1 14 5 5.5 5.5 0 0 1 0 10Z" />
          {rain && <path d={gale ? 'M35 24l-6 5M44 24l-6 5M53 24l-6 5M62 24l-6 5' : 'M32 24l-2 6M41 24l-2 6M50 24l-2 6M59 24l-2 6'} className="drop" />}
          {snow && (gale ? BLOWN : FLAKES).map(([x, y]) => <path key={x} transform={`translate(${x} ${y})`} d="M0-2.6v5.2M-2.3-1.3l4.6 2.6M-2.3 1.3l4.6-2.6" className="flake" />)}</g>}
        {fog && <path d="M8 21q7-4 14 0t14 0 14 0 14 0 14 0M16 28q7-4 14 0t14 0 14 0 14 0M6 35q7-4 14 0t14 0 14 0 14 0 14 0" className="mist" />}
        {gale && !rain && <path d={snow ? 'M70 27h11q5 0 5-4t-4-4' : 'M12 16h34q8 0 8-5t-5-5-5 4M22 23h48q8 0 8-5t-5-4M8 30h30q6 0 6 3'} className="gale" />}
      </svg>
      <time>{clockText(now)}</time>
    </button>
  );
}
