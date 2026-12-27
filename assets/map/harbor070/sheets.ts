/**
 * 三燈港新城區的地標（docs/town-renewal.md 第六節）。代號就是地圖資料裡的 sprite。
 * 岸壁、魚市、石階街、貨船是 Codex 的正式圖（assets/ref/city-harbor070/README.md），固定半倍顯示。
 * 其他幾件還沒到，先用現有的圖頂著。圖一到，只改這裡的網址與 scale，地圖資料不用動。
 */
import type { Sheet } from '../../../src/ui/world/props.ts';
import quay from '../streets/landmark/quay-wall.webp';
import hall from '../streets/landmark/fish-hall.webp';
import stairs from '../streets/landmark/stair-street.webp';
import cargo from '../streets/landmark/ship-a.webp';
import stable from '../bld-stable.webp';
import granary from '../granary.webp';
import winch from '../in-loft-winch.webp';
import stand from './watch-stand.webp';
import step from './odd-step.webp';
import skiff from '../traces/double-bow-boat.webp';

export const landmarks = {
  'quay-wall': { url: quay, scale: .5, foot: 1 },
  'fish-hall': { url: hall, scale: .5, foot: 1 },
  'stair-street': { url: stairs, scale: .5, foot: 1 },
  warehouse: { url: granary, scale: .25, foot: .954 },
  crane: { url: winch, scale: .78, foot: .97 },
  'ship-a': { url: cargo, scale: .5, foot: 1 },
  'ship-b': { url: cargo, scale: .4, foot: 1 },
  'ship-c': { url: skiff, scale: .42, foot: .97 },
  lookout: { url: stable, scale: .31, foot: .966 },
  // 高臺用棧橋的木板和舊梯子拼成，矮石階是岸壁樓梯裁下來的一級
  'watch-stand': { url: stand, scale: .5, foot: 1 },
  'odd-step': { url: step, scale: .5, foot: 1 },
} satisfies Record<string, Sheet>;
export type Landmark = keyof typeof landmarks;
