import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { sun } from '../daylight/sun.ts';
import { FLIGHT, flights, inPort, moored, PIECE, place, steps, walls } from './plan.ts';
import { landmarks } from './sheets.ts';

/** 這張地圖要先載入哪些地標；物件自己用到的會另外載入 */
export const harborKeys = (id: string): string[] => [...new Set([...(walls[id] || steps[id] ? ['quay-wall'] : []), ...(flights[id] ? ['stair-street'] : []), ...(moored[id] ?? []).map((s) => s.art)])];

/** 走得進去的棚子：柱子和地板畫在人後面，屋頂裁下來放在人前面。cut 是屋頂佔圖高的比例，rows 是棚子有幾格深 */
/** 南門兩側的塔身固定。拱楣沿門洞兩邊的石縫切，三段共用原材質。 */
export function splitArch(scene: Phaser.Scene, img: Phaser.GameObjects.Image) {
  const side = Math.round(img.width * 11 / 32);
  const tower = (start:number) => scene.add.image(img.x, img.y, img.texture.key)
    .setOrigin(img.originX, img.originY).setScale(img.scaleX, img.scaleY)
    .setDepth(img.depth).setCrop(start, 0, side, img.height);
  img.setCrop(side, 0, img.width - 2 * side, img.height);
  return { sides: [tower(0),tower(img.width-side)], half:(img.width/2-side)*img.scaleX };
}

const sheds: Partial<Record<string, { cut: number; rows: number }>> = { 'fish-hall': { cut: .5, rows: 4 } };
/** 把棚子拆成前後兩層，回傳前面那一層屋頂；不是棚子就不動 */
export function raiseRoof(scene: Phaser.Scene, img: Phaser.GameObjects.Image): { roof: Phaser.GameObjects.Image; edge: number } | undefined {
  // 住家的後街緊貼屋脊。門與窗仍在牆上，隊伍經過時只淡出上層。
  // 兩部分共用同張材質、同一整數裁線，不把牆面重畫在屋頂下。
  const name = img.texture.key.replace('~frost', '');
  if (name === 'town-home') {
    const cut = Math.round(img.height * img.originY - 62 / img.scaleY);
    if (cut <= 0 || cut >= img.height) return;
    const roof = scene.add.image(img.x, img.y, img.texture.key)
      .setOrigin(img.originX, img.originY).setScale(img.scaleX, img.scaleY)
      .setDepth(img.depth).setCrop(0, 0, img.width, cut);
    img.setCrop(0, cut, img.width, img.height - cut);
    return { roof, edge: img.y - (img.height * img.originY - cut) * img.scaleY };
  }
  const shed = sheds[name];
  if (!shed) return;
  const front = img.depth, roof = scene.add.image(img.x, img.y, img.texture.key).setOrigin(img.originX, img.originY).setScale(img.scaleX, img.scaleY).setDepth(front).setCrop(0, 0, img.width, img.height * shed.cut);
  img.setDepth(front - shed.rows * TILE);
  return { roof, edge: img.y - img.displayHeight * (1 - shed.cut) };
}

/** 立起岸壁、石階街與停泊的船。港口還在起霧的時候沒有船出海，所以全部停在港裡 */
export function mountHarbor(scene: Phaser.Scene, zone: Zone, still: boolean, restored: boolean, windows: [number, number, number][]): Phaser.GameObjects.Image[] {
  const out: Phaser.GameObjects.Image[] = [], away: Phaser.GameObjects.Image[] = [];
  const stand = (key: keyof typeof landmarks, x: number, y: number, depth: number) => {
    const { scale, foot } = landmarks[key], img = scene.add.image(x, y, key).setOrigin(.5, foot).setScale(scale).setDepth(depth);
    out.push(img); return img;
  };
  const wall = walls[zone.id];
  for (const [part, from] of wall?.pieces ?? []) {
    const [a, b] = PIECE[part], cell = TILE * 2;
    stand('quay-wall', (from - a + 4) * TILE, wall!.foot * TILE, (wall!.foot - 2) * TILE).setCrop(a * cell, 0, (b - a) * cell, 9999);
  }
  for (const [c, r] of steps[zone.id] ?? []) for (let k = 0; k < 4; k++) {
    stand('quay-wall', (c + 1) * TILE, (r + (k + 1) * 1.5) * TILE, r * TILE - 9).setCrop(3 * TILE * 2, 0, 2 * TILE * 2, 9999);
  }
  // 石階街畫在人後面：房子的格子都擋住，人只走中間的樓梯
  for (const [c, r] of flights[zone.id] ?? []) {
    const x = (c + FLIGHT.size[0] / 2) * TILE, y = (r + FLIGHT.size[1]) * TILE;
    stand('stair-street', x, y, r * TILE);
    for (const [dx, up] of FLIGHT.windows) windows.push([x + dx, y - up, y - 7]);
  }
  const boats = (moored[zone.id] ?? []).map((s, i) => {
    const { x, y } = place(s.at), img = stand(s.art, x, y, y).setFlipX(!!s.flip);
    if (s.out && restored) away.push(img);
    return { img, x, y, i };
  });
  if (!boats.length) return out;
  const drift = (time: number) => {
    const here = inPort(sun.now);
    for (const img of away) img.setAlpha(here).setVisible(here > 0);
    // 船輕輕上下晃；減少動態的時候不晃
    if (!still) for (const b of boats) b.img.y = b.y + Math.sin(time / 900 + b.i * 1.7) * 1.6;
  };
  drift(0);
  scene.events.on('update', drift);
  scene.events.once('shutdown', () => scene.events.off('update', drift));
  return out;
}
