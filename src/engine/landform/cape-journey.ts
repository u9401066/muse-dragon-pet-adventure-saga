import type { Pt } from '../realm.ts';

// 六年級手札的讀圖用線。沿用王國座標，不覆寫任務的走路圖或八座橋。
export const capeTower: Pt = [1048,1297];
export const thirdVillage: Pt = [1029,1254];
export const stoneBridge: Pt = [1018.45,1259.18];
export const pier: Pt = [1082.3,1190.98];

export const straight: readonly Pt[] = [capeTower,stoneBridge];
const villageRoad: readonly Pt[] = [thirdVillage,[1028.45,1261],[1036,1274],[1042,1285],capeTower];
export const throughVillage: readonly Pt[] = [...villageRoad.slice().reverse(),[1024.27,1255],stoneBridge];

// 岔口的順序依〈羅德問是誰下的令〉。第二個路口起比較兩種過溪方式。
export const posts = [[1045,1164],[991,1131],[973,1112],[934,1091]] as const;
const bank: Pt[] = [pier,[1061,1180],posts[0],[1025,1154],[1014,1136],posts[1]];
const pass: Pt[] = [[975,1168],[997,1192],[1005,1214],[1013,1234],...villageRoad];
export const detour: readonly Pt[] = [...bank,posts[2],[965,1098],posts[3],[932,1109],[946,1143],...pass];
export const unsealed: readonly Pt[] = [...bank,[951.65,1131],...pass];

// 以一日約十四公里試排。每日收腳里程可不同，第八天到塔。
export const halts = [14,29,41,55,69,82,96] as const;
export const firstView: Pt = [1012.44444,1232.61111];
