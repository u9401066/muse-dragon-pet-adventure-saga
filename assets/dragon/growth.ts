/** 身高沿用 assets/ref/sylvie-dragon-scale.webp 的六個階段。這裡只處理顯示，成長條件在 engine/growth。 */
import type { DragonStage } from '../../src/save/types.ts';

interface Profile {
  /** 腳底到角尖，公尺 */
  height: number;
  /** 行走立牌底圖。蛋另用透明蛋圖，尚未讀到時沿用幼龍備援。 */
  sprite: 'dragon' | 'juvenile';
  /** 地圖採遠近透視，大龍在隊伍後方以免遮住路標。 */
  mapScale: number;
  /** 每單位路程的相對步頻、滑翔強度，兩者都不影響移速。 */
  stride: number;
  flight: number;
  /** 一次吸氣的毫秒數 */
  inhale: number;
}

const profiles: Record<DragonStage, Readonly<Profile>> = {
  egg:       { height: 0.45, sprite: 'dragon',   mapScale: .64,  stride: 0,   flight: 0,   inhale: 1700 },
  hatchling: { height: 0.70, sprite: 'dragon',   mapScale: 1,    stride: 1,   flight: 0,   inhale: 1050 },
  juvenile:  { height: 1.50, sprite: 'juvenile', mapScale: 1,    stride: .84, flight: 0,   inhale: 1260 },
  young:     { height: 3,    sprite: 'juvenile', mapScale: 1.26, stride: .72, flight: .5,  inhale: 1550 },
  adult:     { height: 6,    sprite: 'juvenile', mapScale: 1.54, stride: .60, flight: .75, inhale: 1920 },
  ancient:   { height: 12,   sprite: 'juvenile', mapScale: 1.82, stride: .48, flight: 1,   inhale: 2360 },
};

export const dragonProfile = (stage: DragonStage) => profiles[stage];
