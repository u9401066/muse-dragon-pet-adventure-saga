/** 城鎮、室內的人物與線索共用。地圖在戰鬥時只睡著，選單切換也要立刻換圖。 */
import type Phaser from 'phaser';
import { foeSkin } from '../../src/ui/battle-art.ts';
import { foeOnMap, foeReady, inkOnMap, PER_METER, scaleOf } from '../../src/ui/world/foe-map.ts';
import { gentleBody } from './display.ts';
import { gentle, onGentle } from './mode.ts';

type Pose = 'blank' | 'restored';
type Picture = Phaser.GameObjects.Image;
const managed = new WeakSet<Picture>();
/** 正式圖這麼久還沒到，先換成墨線圖（毫秒） */
const PATIENCE = 1200;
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

/** 剛擺上去就用得到的圖名：正式縮圖備好了直接用，還沒到才用替身。回傳的一定是有的圖 */
export function mapFirst(textures: Pick<Phaser.Textures.TextureManager, 'exists'>, id: string, zone: string, pose: Pose) {
  return (gentle() ? null : foeReady(textures, foeSkin(id, zone), pose)) ?? mapBody(textures, id, pose);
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
      resize(img, scaleOf(height, img.height));
      label?.(tall + 8);
    };
    const sketch = () => {
      img.setTexture(mapBody(textures, id, pose)).setOrigin(.5, .95);
      // 一般顯示照原來的做法：墨線圖維持進場時的大小，正式圖好了才定身高和名牌。沒有墨線圖的先借替身，照身高縮。
      if (calm) img.scene.tweens?.killTweensOf(img);
      const { key } = img.texture, lent = key !== base.key || (key === gentleBody(id) && key !== `${id}-${pose}`);
      resize(img, calm || lent ? tall / Math.max(1, img.height) : base.scale);
      if (calm || turn > 1) label?.(tall + 8);
    };
    const near = calm ? null : foeReady(textures, skin, pose);
    if (near) { show(near); return; }
    // 復名時新圖還在路上：先留著原來的正式圖，不換成替身
    if (!calm && turn > 1 && !textures.exists(id + '-' + pose) && img.texture.key.startsWith('map-') && !img.texture.key.startsWith('map-gentle-')) label?.(tall + 8);
    else sketch();
    if (calm && !skin.startsWith('gentle-')) return;
    const mine = () => turn === ticket && img.active;
    // 斷線或太慢時改用墨線圖。剛復名的那一刻，不能一直是失名的樣子；連墨線圖都沒有才用替身
    let swapped = false;
    const redraw = async () => {
      if (calm || swapped || !mine()) return;
      swapped = true;
      await inkOnMap(textures, id, pose);
      if (mine() && !foeReady(textures, skin, pose)) sketch();
    };
    const late = setTimeout(redraw, PATIENCE);
    void foeOnMap(textures, skin, pose).then(key => {
      clearTimeout(late);
      if (!key) return redraw();
      if (mine() && textures.exists(key)) show(key);
    });
  }
  const off = onGentle(paint);
  img.once('destroy', () => { ticket++; off(); });
  paint();
  return (next: Pose) => { pose = next; paint(); };
}
