/** 魚市大街的岸壁和停在水上的船。只有好看，不擋路、不說話；碰得到的船寫在地圖資料裡。 */
import { TILE } from '../../../src/engine/map.ts';

export type Moored = { art: 'ship-a' | 'ship-b' | 'ship-c'; /** 船底中間的格子 */ at: readonly [number, number]; /** 白天出海 */ out?: true; flip?: true };
/** 岸壁一張圖八格寬，第 3、4 格是石階。只要牆的地方，裁左邊三格或右邊三格來接 */
export const PIECE = { whole: [0, 8], left: [0, 3], right: [5, 8] } as const;
/** 岸壁：哪一段圖、從第幾格開始。牆腳都在第 24 列上緣。石階正對兩座棧橋和靠船平臺，只有第 10、11 格直接到水邊，不給走 */
export const walls: Record<string, { foot: number; pieces: readonly (readonly [part: keyof typeof PIECE, from: number])[] }> = {
  'lamp-harbor-quay': { foot: 24, pieces: [['right', -8], ['left', -5], ['right', -2], ['left', 1], ['right', 4], ['whole', 7], ['whole', 15], ['whole', 23], ['whole', 31], ['left', 39], ['right', 42], ['left', 45], ['right', 48]] },
};
/** 石階街：五格寬、六格深，左起第 2 格是樓梯。at 是左上角的格子 */
export const flights: Record<string, readonly (readonly [number, number])[]> = {
  'lamp-harbor-hill': [[14, 28], [18, 12]],
};
/** 兩格寬、六格深的石階，借岸壁圖中間那段石階往下接四次。at 是左上角的格子 */
export const steps: Record<string, readonly (readonly [number, number])[]> = {
  'lamp-harbor-hill': [[5, 12], [7, 20], [27, 20], [11, 4]],
};
export const FLIGHT = { size: [5, 6], windows: [[-80, 150], [-51, 218], [60, 190], [82, 122], [55, 277]] } as const;
/** 加上地圖資料裡那三條，傍晚一共十四條，白天剩七條 */
export const moored: Record<string, readonly Moored[]> = {
  'lamp-harbor-quay': [
    { art: 'ship-c', at: [4, 26] }, { art: 'ship-b', at: [8.5, 28], out: true }, { art: 'ship-c', at: [3, 30], out: true, flip: true }, { art: 'ship-b', at: [10, 32.6], flip: true },
    { art: 'ship-b', at: [28, 29], out: true, flip: true }, { art: 'ship-c', at: [31.5, 26.6], out: true }, { art: 'ship-a', at: [30, 33.2], out: true }, { art: 'ship-c', at: [25.4, 32], flip: true },
    { art: 'ship-b', at: [40, 29.4], out: true, flip: true }, { art: 'ship-c', at: [38.5, 32.6] }, { art: 'ship-c', at: [24.4, 31.2], out: true },
  ],
};
/** 這個鐘點，出海的船在不在港裡：0 不在，1 停好了。清晨七點前出去，傍晚四點半起陸續回來 */
export const inPort = (hour: number): number => (hour >= 7.5 && hour <= 16.5 ? 0 : hour > 16.5 && hour < 17.5 ? hour - 16.5 : hour > 6.5 && hour < 7.5 ? 7.5 - hour : 1);
/** 這個鐘點看得到幾條船。aboard 是地圖資料裡的船 */
export const shipsAt = (zone: string, hour: number, aboard: number): number => aboard + (moored[zone] ?? []).filter((s) => !s.out || inPort(hour) > .5).length;
export const place = ([c, r]: readonly [number, number]) => ({ x: (c + .5) * TILE, y: r * TILE });
