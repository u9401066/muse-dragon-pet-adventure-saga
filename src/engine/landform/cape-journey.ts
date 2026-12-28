import type { Pt } from '../realm.ts';

// 里程尺以塔院為零點。第二村的量河處在村東南方，河寬取自愛爾莎的量河簿。
export const roadTower: Pt = [985,1245];
export const villages: readonly Pt[] = [roadTower,[1005,1245],[1033,1245],[1081,1245]];
export const smallArch: Pt = [989.8,1245];
export const raft: Pt = [1008.5,1246.5];

// 試算用。R=12 km 的舊路與第三村半徑 3 km 的圓相交，南側解較低。
// 還要核對現地溝線，不能把里程交點當成已經架好的橋。
export const stoneBridge: Pt = [1031.5,1245+Math.sqrt(12**2-1.5**2)];
export const straight = [roadTower,stoneBridge];
export const throughVillage = [roadTower,villages[2]!,stoneBridge];

// 六年級手札的兩種走法。碼頭在海灣東岸，最後一段接回月牙荒地的現行大道。
export const pier: Pt = [701.5,1170];
export const posts = [[721,1122],[737,1076],[783,1061],[826,1085.5]] as const;
export const halts = [14,29,41,55,69,82,96] as const;
export function coastWalks(road:readonly Pt[]){
  const land:Pt[]=[pier,[713,1160]];
  const join=road.findIndex(([x,y])=>x>=950&&y>=1189);
  if(join<0)throw Error('找不到月牙荒地的登塔路');
  const pass:Pt[]=[[950,1189],...road.slice(join)];
  const detour:Pt[]=[pier,posts[0],[729,1100],[731,1087],posts[1],[746,1067],[757,1061],[770,1059],posts[2],[794,1067],
    posts[3],[855,1102],[904,1147],...pass];
  const unsealed:Pt[]=[...land,[739,1145],[763,1162],[795,1187],[838,1192],[882,1170],[928,1176],...pass];
  return {detour,unsealed};
}

// 塔下山溝、第二村寬灘、海岸山列南麓。沿格心測線取樣，補齊兩段中間的出水口。
// 流向採用實際地面，未將劇情中八月單日的河寬套用到全溪。
export const villageCreek:Pt[]=[
  [988,1243],smallArch,[993,1246],[1005,1246.5],raft,[1011.5,1249.5],[1014.5,1250.5],
  [1017.5,1249.5],[1020.5,1247.5],[1023.5,1246.5],[1033.5,1246.5],[1034.5,1247.5],
  [1044.5,1248.5],[1047.5,1249.5],[1050.5,1247.5],[1054.5,1249.5],[1061.5,1252.5],
  [1066.5,1255.5],[1080.5,1255.5],
];
