/** 城鎮、室內的人物與線索共用。地圖在戰鬥時只睡著，選單切換也要立刻換圖。 */
import type Phaser from 'phaser';
import { foeSkin } from '../../src/ui/battle-art.ts';
import { foeOnMap, foeReady, PER_METER, scaleOf } from '../../src/ui/world/foe-map.ts';
import { gentleBody } from './display.ts';
import { gentle, onGentle } from './mode.ts';

type Pose = 'blank' | 'restored';
type Picture = Phaser.GameObjects.Image;
const managed = new WeakSet<Picture>();
/** 失名者只有一個方向。轉身時留住現在的圖，不然正式圖會換回墨線圖，大小還是正式圖的 */
export function mapFacing(img: Picture, who: string): string {
  return managed.has(img) ? img.texture.key : who;
}
/** 換圖就換大小，呼吸也照新的大小重來。沿用舊的呼吸，會把新圖上下拉長或壓扁 */
function resize(img: Picture, scale: number) {
  const tweens = img.scene.tweens, breathing = !!tweens?.getTweensOf(img).length;
  if (breathing) tweens.killTweensOf(img);
  img.setScale(scale);
  if (breathing) tweens.add({ targets: img, scaleY: scale * 1.02, duration: 900 + img.x, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
}

/** 正式圖下載前就決定替身。部分後期失名者沒有墨線圖，不能拿不存在的貼圖當備援。 */
export function mapBody(textures: Pick<Phaser.Textures.TextureManager, 'exists'>, id: string, pose: Pose) {
  const raw = id + '-' + pose;
  return !gentle() && textures.exists(raw) ? raw : gentleBody(id);
}

/** 一張立牌只訂閱一次，任務抽換物件或離開場景時跟隨該立牌解除訂閱。
 * 只有最後一次請求能換圖，避免切換模式、復名或重讀存檔時舊圖蓋回來。
 */
export function mapFigure(img: Picture, id: string, zone: string, height: number, pose: Pose,
  detail = false, label?: (rise: number) => void) {
  managed.add(img);
  const textures = img.scene.textures;
  const base = { key: img.texture.key, scale: img.scaleX, foot: img.originY };
  let ticket = 0;
  function paint() {
    const turn = ++ticket;
    if (!img.active) return;
    if (detail && !gentle()) {
      img.setTexture(base.key).setOrigin(.5, base.foot).setScale(base.scale);
      return;
    }
    const tall = height * PER_METER, calm = gentle(), skin = foeSkin(id, zone);
    const show = (key: string) => {
      img.setTexture(key).setOrigin(.5, .97);
      resize(img, scaleOf(height));
      label?.(tall + 8);
    };
    const near = calm ? null : foeReady(textures, skin, pose);
    if (near) { show(near); return; }
    img.setTexture(mapBody(textures, id, pose)).setOrigin(.5, .95);
    // 一般顯示照原來的做法：墨線圖維持進場時的大小，正式圖好了才定身高和名牌。沒有墨線圖的先借替身，照身高縮。
    if (calm) img.scene.tweens?.killTweensOf(img);
    resize(img, calm || img.texture.key !== base.key ? tall / Math.max(1, img.height) : base.scale);
    if (calm || turn > 1) label?.(tall + 8);
    if (calm && !skin.startsWith('gentle-')) return;
    void foeOnMap(textures, skin, pose).then(key => {
      if (key && turn === ticket && img.active && textures.exists(key)) show(key);
    });
  }
  const off = onGentle(paint);
  img.once('destroy', () => { ticket++; off(); });
  paint();
  return (next: Pose) => { pose = next; paint(); };
}
