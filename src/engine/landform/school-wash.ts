import { decodeSteps } from './steps.ts';

// 取自全境水文的六段沖溝，另存短碼，進場不用先載入整份水文圖。
// 不在逆坡留白處補水。路面蓋過西溝，雨水從路下的石涵通過。
export const schoolRuns=[
  decodeSteps(762.5,1091.5,'fFLbc4g9Yes5d86ek7d88fU7ek7gs6g87jU4jc3fNMic0j8zk0vjUxlEgmskmkmm0fmsWm0VmkdnEWik3hs4g04'),
  decodeSteps(778.5,1093.5,'lE3fdUik3jU5eFahE6gk5gE7fM5ec7j1XgM8fM6d88'),
  decodeSteps(776.5,1108.5,'W02VcrWk0Z1OaVSZdL'),
  decodeSteps(770.5,1114.5,'hlAg1AgVAf9AfdAfVAfFA'),
  decodeSteps(769.5,1122.5,'gdAgNAf1AfVAflAf1Af1Af1Af9Af9AglAgtAg9A'),
  decodeSteps(770.5,1136.5,'eVAetAfFAf1AgdAhVAidAjtAiFAglAfdAetAeVAeFA'),
];
// 兩段水之間留白的地方，雨水從礫石底下過。溝底照樣連著畫，孩子才不會看到水忽然斷掉。
export const schoolBeds=([[1,2],[3,4],[4,5]] as const).map(([a,b])=>[schoolRuns[a]!.at(-1)!,schoolRuns[b]![0]!] as const);
