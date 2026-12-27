/** 右上角的小天空：太陽和月亮走到哪裡，下面是現在真正的時間。點一下，用一句話說清楚（docs/sky.md） */
import { useEffect, useState } from 'react';
import { seasons } from '../../assets/map/daylight/calendar.ts';
import { sun } from '../../assets/map/daylight/sun.ts';
import { clockText, litPath, moonAlong, moonName, moonPhase, PART_NAME, partOf, spokenTime, sunAlong } from '../engine/heavens.ts';

const STARS = [[12, 10], [25, 22], [38, 7], [58, 15], [72, 8], [82, 21], [49, 25]] as const;
/** 弧線上的位置：左邊是東，右邊是西 */
const spot = (t: number) => `translate(${(46 - 37 * Math.cos(Math.PI * t)).toFixed(1)} ${(37 - 27 * Math.sin(Math.PI * t)).toFixed(1)})`;

/** 故事裡現在是清晨、白天、黃昏還是夜晚 */
export const partNow = () => partOf(sun.mode === 'real' ? sun.step(0, true, true) : sun.now);

export function skyWords(hour: number, now: Date): string {
  const phase = moonPhase(now), up = moonAlong(hour, phase) !== null, name = moonName(phase);
  const shape = name.startsWith('漸漸') ? `今天的月亮正${name.slice(0, 4)}` : `今天的月亮是${name}`;
  const moon = name === '新月' ? '今天是新月，看不見月亮。' : `${shape}，${up ? '抬頭就看得到' : '還沒升上來'}。`;
  return `你那邊現在是${spokenTime(now)}。故事裡是${sun.term ? seasons[sun.term].name + "的" : ""}${PART_NAME[partOf(hour)]}。${moon}`;
}

export function SkyDial({ onTell }: { onTell: (text: string) => void }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  const now = new Date(), hour = sun.mode === 'real' ? sun.step(0, true, true) : sun.now, phase = moonPhase(now), day = sunAlong(hour), moon = moonAlong(hour, phase), part = partOf(hour);
  return (
    <button type="button" className="sky" aria-label={skyWords(hour, now)} onClick={() => onTell(skyWords(hour, now))}>
      <svg viewBox="0 0 92 38" className={part} aria-hidden="true">
        {part === 'night' && STARS.map(([x, y]) => <circle key={x} cx={x} cy={y} r=".9" className="star" />)}
        <path d="M9 37A37 27 0 0 1 83 37" className="way" />
        {moon !== null && <g transform={spot(moon)} className={day === null ? 'moon' : 'moon pale'}><circle r="6" /><path d={litPath(phase, 6)} /></g>}
        {day !== null && <g transform={spot(day)} className="sun"><circle r="8.5" /><circle r="5.5" /></g>}
      </svg>
      <time>{clockText(now)}</time>
    </button>
  );
}
