import { sample } from '../../../src/engine/realm.ts';
import { FRAMES, frameAt, strides } from '../../../src/ui/world/gait.ts';
import { PERSON_FOOT, SHEET_SCALE } from '../../map/scale.ts';
import { edge, gates, ground, route } from './route.ts';
import castle from '../depth/castle.webp';
import millstone from '../depth/millstone.webp';
import sign from '../depth/signpost.webp';
import waystone from '../depth/waystone.webp';
import rock from '../../map/rock-a.webp';
import boulder from '../../map/rock-b.webp';
import camphor from '../../map/millstone/camphor.webp';
import rainTree from '../../map/millstone/rain-tree.webp';
import cypress from '../../map/millstone/cypress.webp';
import fernTree from '../../map/millstone/fern-tree.webp';
import fern from '../../map/millstone/fern.webp';
import reed from '../../map/millstone/reed.webp';
import lily from '../../map/millstone/lily.webp';
import tea from '../../map/millstone/tea.webp';
import cat from '../../map/millstone/leopard-cat.webp';
import player from '../../map/player.webp';
import playerBack from '../../map/player-back.webp';
import playerSide from '../../map/player-side.webp';
import sylvie from '../../map/sylvie.webp';
import sylvieBack from '../../map/sylvie-back.webp';
import sylvieSide from '../../map/sylvie-side.webp';
import dragon from '../../map/dragon.webp';
import dragonBack from '../../map/dragon-back.webp';
import dragonSide from '../../map/dragon-side.webp';

const figures = {
  player, 'player-side': playerSide, 'player-back': playerBack,
  sylvie, 'sylvie-side': sylvieSide, 'sylvie-back': sylvieBack,
  dragon, 'dragon-side': dragonSide, 'dragon-back': dragonBack,
};
export const art: Record<string, string> = {
  ...figures, castle, millstone, sign, waystone, rock, boulder,
  camphor, rainTree, cypress, fernTree, fern, reed, lily, tea, cat,
};

export interface Sprite {
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
  foot?: number;
  flip?: boolean;
  uv?: [number, number, number, number];
  shadow?: number;
  hero?: boolean;
}

// 與鎮上共用角色比例、裙襬與步伐。借用 gait.ts 的畫格產生器，無須再啟動 Phaser。
type ImageSource = HTMLImageElement | HTMLCanvasElement;
const frames = new Map<string, { width: number; height: number; foot: number }>();
export function prepareParty(images: Record<string, ImageSource>) {
  for (const key of Object.keys(figures)) {
    const image = images[key];
    if (!image || image instanceof HTMLCanvasElement) continue;
    let atlas: HTMLCanvasElement | undefined;
    const textures = {
      exists: (name: string) => name === key,
      get: () => ({ getSourceImage: () => image }),
      addCanvas: (_: string, strip: HTMLCanvasElement) => {
        // 八格行走加一格站姿，去除 512 × 768 立牌的透明邊，排成三列。
        const w = strip.width / FRAMES, h = strip.height;
        const sheet = document.createElement('canvas');
        sheet.width = w * 3;
        sheet.height = h * 3;
        const g = sheet.getContext('2d')!;
        for (let i = 0; i < FRAMES; ++i)
          g.drawImage(strip, i * w, 0, w, h, i % 3 * w, Math.floor(i / 3) * h, w, h);
        atlas = sheet;
        return {
          add: (i: number) => ({
            setTrim: (_w: number, full: number, left: number, top: number) => {
              if (i !== 0) return;
              g.drawImage(image, left, top, w, h, 2 * w, 2 * h, w, h);
              frames.set(key, { width: w * SHEET_SCALE, height: h * SHEET_SCALE, foot: (full * PERSON_FOOT - top) / h });
            },
          }),
        };
      },
    };
    strides(textures as unknown as Parameters<typeof strides>[0], key);
    if (atlas) images[key] = atlas;
  }
}

/** 固定隊形，轉彎時從路線切線換方向，重播、拖曳進度及回程不會累積誤差。 */
export function party(s: number, direction: number, moving: boolean): Sprite[] {
  const p = route.at(s);
  const face = Math.abs(p.dx) > Math.abs(p.dy) * .9 ? '-side' : direction * p.dy < 0 ? '-back' : '';
  const person = (id: string, offset: number, lag: number, cycle: number, shadow: number): Sprite => {
    const key = id + face, sheet = frames.get(key);
    const i = moving ? frameAt(s * direction + lag, cycle) : FRAMES;
    return {
      key, x: p.x + offset, y: p.y - p.dy * lag, hero: true, shadow, flip: face === '-side' && p.dx * direction < 0,
      ...(sheet ? { ...sheet, uv: [i % 3 / 3, Math.floor(i / 3) / 3, 1 / 3, 1 / 3] as const } :
        { width: 512 * SHEET_SCALE, height: 768 * SHEET_SCALE, foot: PERSON_FOOT }),
    };
  };
  return [person('player', 0, 0, 62, 19), person('dragon', -25, 12, 40, 18), person('sylvie', 25, 19, 62, 23)];
}

// 每棵樹保留原生圖幅比例。屋群尺寸與位置取自正式入口。
const ratio = {
  camphor: 324 / 316, rainTree: 324 / 320, cypress: 305 / 324, fernTree: 323 / 324,
  fern: 170 / 129, tea: 170 / 136, reed: 170 / 158, lily: 154 / 170, cat: 168 / 131,
  rock: 276 / 208, boulder: 280 / 232, sign: 178 / 228, waystone: 172 / 228,
};
type Plant = keyof typeof ratio;
const groves = ['camphor', 'rainTree', 'camphor', 'fernTree', 'cypress'] as const;
const border = ['reed', 'lily', 'fern', 'rock', 'tea', 'boulder', 'fern'] as const;

function besideRoad(x: number, y: number, w: number, h: number) {
  // 樹冠與地面都不能遮住道路。從腳點向北沿視線量高度，包含地形起伏。
  const clearance = 46 + w * .5, foot = ground(x, y);
  for (let d = 0; d <= h * 2.6; d += 32) {
    const distance = edge(x, y - d);
    if (distance < clearance) return false;
    if (.62 * d + .785 * (ground(x, y - d, distance) - foot) >= h) break;
  }
  return !gates.some(g => Math.abs(x - g.x) < (g.width + w) / 2 + 12 &&
    y > g.y - 20 && y < g.y + h * 2.6 + 62);
}

// 路旁偶見指路石和木牌。林邊貓只在一段路上出現，不提示追逐或捕捉。
let lastScale = 0;
const marks: Sprite[] = [];
function refreshMarks() {
  if (lastScale === route.expansion) return;
  lastScale = route.expansion;
  marks.length = 0;
  for (let i = 0; i < 8; ++i) {
    const p = route.at(route.length * (.09 + i * .118)), side = i % 2 ? -1 : 1;
    const key = i === 5 ? 'cat' : i % 3 ? 'waystone' : 'sign';
    const height = key === 'cat' ? 21 : key === 'sign' ? 47 : 34, width = height * ratio[key];
    for (const offset of [85 * side, -85 * side]) {
      const x = p.x - p.dy * offset, y = p.y + p.dx * offset;
      if (!besideRoad(x, y, width, height)) continue;
      marks.push({ key, x, y, width, height, shadow: width * .88 });
      break;
    }
  }
}

/** 網格以世界原點定位。候選物件依腳點歸入單一區塊，分塊順序不影響結果。 */
export function scenery(x: number, y: number, w: number, h: number): Sprite[] {
  refreshMarks();
  const out: Sprite[] = [];
  const inside = (u: number, v: number) => u >= x && v >= y && u < x + w && v < y + h;
  for (const gate of gates) if (inside(gate.x, gate.y)) out.push({ ...gate, shadow: gate.width * .8 });
  function plant(key: Plant, u: number, v: number, height: number, flip: boolean) {
    if (!inside(u, v)) return;
    const width = height * ratio[key];
    if (!besideRoad(u, v, width, height)) return;
    if (marks.some(m => Math.abs(m.x - u) < (m.width + width) / 2 && v > m.y - 22 && v < m.y + height * 2.6)) return;
    out.push({ key, x: u, y: v, width, height, flip, shadow: width * (height > 100 ? .62 : .84) });
  }
  for (const mark of marks) if (inside(mark.x, mark.y)) out.push(mark);
  for (const step of [146, 88]) {
    for (let j = Math.floor((y - 45) / step); j * step < y + h + 45; j++) {
      for (let i = Math.floor((x - 45) / step); i * step < x + w + 45; i++) {
        const t = (n: number) => sample(i, j, step * 101 + n);
        const u = (i + .1 + .8 * t(1)) * step, v = (j + .1 + .8 * t(2)) * step;
        const grove = Math.sin(u / 138 + v / 245) * .19 + Math.sin(v / 111) * .16;
        if (step === 146) {
          if (t(3) > .72 + grove) continue;
          const key = groves[Math.floor(t(4) * groves.length)]!;
          plant(key, u, v, (key === 'fernTree' ? 110 : 157) + t(5) * 106, t(6) > .5);
        } else {
          if (t(3) > .53 + grove) continue;
          const key = border[Math.floor(t(4) * border.length)]!;
          plant(key, u, v, 17 + t(5) * (key === 'boulder' ? 38 : 25), t(6) > .5);
          if (t(7) < .67) plant(t(8) > .5 ? 'fern' : 'reed', u + t(9) * 42 - 21, v + 12, 12 + t(10) * 17, t(11) > .5);
          if (t(12) < .4) plant('rock', u + t(13) * 80 - 40, v + t(14) * 23, 9 + t(15) * 12, false);
        }
      }
    }
  }
  return out;
}
