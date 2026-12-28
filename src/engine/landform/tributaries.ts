import { villageCreek } from './cape-journey.ts';
import { townStreams } from './townwater.ts';
import { easternPath } from './eastern-bed.ts';
import { spill } from './alpine.ts';
import { northValley } from './north.ts';
import { lakeValley } from './basins.ts';
export const surveyStreams=[
  ...townStreams,
  {name:'風切河',path:easternPath},
  {name:'北倉出海谷',path:northValley},
  {name:'南嶺東谷',path:lakeValley},
  {name:'冰斗湖出水口',path:spill},
  {name:'第二村溪',path:villageCreek},
];

// 視覺半寬採地圖格，給地磚、橋墩與腳下判定共用，不代表現地河寬。
// 北倉首點在城鎮正中，出水從城外開始。冰斗湖出水口尚未定下游，仍只作測線。
const widths: Record<string,number>={
  石磨溪:.39, 南溪:.37, 灰渡河口灣:.8, 風切河:.42, 北倉出海谷:.38, 南嶺東谷:.4, 第二村溪:.22,
};
export const tributaries=surveyStreams.flatMap(({name,path})=>{
  const half=widths[name];
  if (!half) return [];
  if (name==='北倉出海谷') return [{name,half,path:[[584.5,337.5] as const,...path.slice(1)]}];
  return [{name,half,path}];
});
