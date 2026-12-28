import type { Pt } from '../realm.ts';

// 古撞擊坑只留南側侵蝕缺口。大道在溪流西岸，北哨在坑壁內側，不能穿越北壁。
export const school: Pt = [770,1100];
export const schoolGate: Pt = [766.8,1130];
export const northLookout: Pt = [761,1082];
export const southGate: Pt = [school[0],school[1]+30];
export const cleftEnds: [Pt,Pt] = [[744.4,1074.4],[751.1,1081.1]];
