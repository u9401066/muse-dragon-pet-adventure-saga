import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { scenerySheets, townKey, towns } from '../millstone/scenery.ts';
import { SHEET_SCALE } from '../scale.ts';

/** 用建築原圖的透明輪廓，沿午後的光向把屋脊和煙囪投到路面。
 * 遮罩只用半解析度，物件相疊不會重複染黑，不需要逐幀陰影。 */
export function buildingShade(g: CanvasRenderingContext2D, zone: Zone, textures: Phaser.Textures.TextureManager) {
  const houses = towns[zone.id]?.houses;
  if (!houses || !Object.keys(houses).length) return;
  const width = zone.rows[0]!.length * TILE, height = zone.rows.length * TILE;
  const mask = document.createElement('canvas');
  mask.width = width / 2; mask.height = height / 2;
  const ctx = mask.getContext('2d')!;
  ctx.scale(.5,.5);
  for (const o of zone.objects) {
    if (o.kind !== 'building' || !houses[o.id]) continue;
    const key = townKey('town-' + houses[o.id], zone.ground === 'snow'), sheet = scenerySheets[key];
    if (!sheet || !textures.exists(key)) continue;
    const img = textures.get(key).getSourceImage() as HTMLImageElement;
    const [a,b] = o.size ?? [1,1], scale = sheet.scale ?? SHEET_SCALE;
    const w = img.width * scale, h = img.height * scale;
    ctx.save();
    ctx.translate((o.at[0]+a/2)*TILE, (o.at[1]+b)*TILE+2);
    ctx.transform(1,0,-.42,-.19,0,0);
    ctx.drawImage(img,-w/2,-h*(sheet.foot??.97),w,h);
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = zone.ground === 'snow' ? '#20294750' : '#231b1052';
  ctx.fillRect(0,0,width,height);
  g.drawImage(mask,0,0,width,height);
}
