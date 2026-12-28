import { habitatElevation } from '../../../src/engine/landform/ecology.ts';
import { type Pt } from '../../../src/engine/realm.ts';
import { sourceAt } from '../../../src/engine/weather.ts';
import { pinsOn, timeOf, type Clock } from '../daylight/weather.ts';

export type Weather = Clock;
export type Water = { level: number; rain: number; flood: number };

// 洛恩的美術參數。參考臺灣短陡溪流，盛夏常見午後陣雨，枯水期仍有基流。
// 時間沿用世界曆，水量只影響聲音和畫面，不改年均斷面、河岸或橋梁。
// 哪天下雨、下多大，和雨絲、水聲問同一份天氣（src/engine/weather.ts）。
const seasons = { first:.46, second:.57, summer:.8, winter:.19 };

const clamp = (v:number) => Math.max(0, Math.min(1,v));
function smooth(v:number) {
  const x=clamp(v);
  return x*x*(3-2*x);
}

/** 河源決定集水區的雨勢；走到下游、進城再回來都沿用同一場雨。 */
export function catchment(path: readonly Pt[]) {
  const [x,y]=path[0]!, end=path.at(-1)!;
  const relief=clamp((habitatElevation(x,y)-habitatElevation(...end))/1100);
  return (clock:Weather, downstream:number):Water => {
    const level=seasons[clock.term ?? 'first'];
    const {rain,age,strength}=sourceAt(timeOf(clock),path,downstream,pinsOn(clock));
    if (!strength) return {level,rain,flood:0};
    // 山雨先落，短陡河谷快速集水。洪峰往下游走時變平，退水比漲水慢。
    const since=age-.45-.8*downstream;
    const flood=strength*(.25+.75*relief)*(1-.5*downstream)*smooth(since/.49)*smooth((1.96-since)/1.47);
    return {level:clamp(level+.75*flood),rain,flood};
  };
}
