import { annualRain, habitatElevation } from '../../../src/engine/landform/ecology.ts';
import { sample, type Pt } from '../../../src/engine/realm.ts';
import type { Sun } from '../daylight/sun.ts';

export type Weather = Pick<Sun,'term'|'now'|'day'|'mode'>;
export type Water = { level: number; rain: number; flood: number };

// 洛恩的美術參數。參考臺灣短陡溪流，盛夏常見午後陣雨，枯水期仍有基流。
// 時間沿用世界曆，水量只影響聲音和畫面，不改年均斷面、河岸或橋梁。
const seasons = {
  first:  { level:.46, chance:.48, seed:840 },
  second: { level:.57, chance:.55, seed:843 },
  summer: { level:.8, chance:.76, seed:846 },
  winter: { level:.19, chance:0, seed:849 },
};

const clamp = (v:number) => Math.max(0, Math.min(1,v));
function smooth(v:number) {
  const x=clamp(v);
  return x*x*(3-2*x);
}

/** 河源決定集水區的雨勢；走到下游、進城再回來都沿用同一場雨。 */
export function catchment(path: readonly Pt[]) {
  const [x,y]=path[0]!, end=path.at(-1)!;
  const wet=clamp((annualRain(x,y)-650)/1000);
  const relief=clamp((habitatElevation(x,y)-habitatElevation(...end))/1100);
  return (clock:Weather, downstream:number):Water => {
    const {level,chance,seed}=seasons[clock.term ?? 'first'];
    const dry={level,rain:0,flood:0};
    if (!chance || clock.now<12 || clock.now>19 || (clock.mode!=='auto' && clock.mode!=='real')) return dry;
    const key=seed+clock.day*13;
    if (sample(x,y,key) >= chance*(.76+.48*wet)) return dry;
    const age=clock.now-(12.35+3.25*sample(x,y,key+1));
    const intensity=.32+.68*sample(x,y,key+2);
    // 山雨先落，短陡河谷快速集水。洪峰往下游走時變平，退水比漲水慢。
    const rain=intensity*smooth(age/.16)*smooth((.78-age)/.22)*(1-.7*downstream);
    const since=age-.45-.8*downstream;
    const flood=intensity*(.25+.75*relief)*(1-.5*downstream)*smooth(since/.49)*smooth((1.96-since)/1.47);
    return {level:clamp(level+.75*flood),rain,flood};
  };
}
