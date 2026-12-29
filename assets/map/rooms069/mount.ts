import { rooms } from './rooms.ts';
import type Phaser from 'phaser';
import type { Zone } from '../../../src/content/schema.ts';
import type { Lights } from '../../../src/ui/world/air.ts';
import type { Props } from '../../../src/ui/world/props.ts';
import { SHEETS, zoneSheets } from '../../../src/ui/world/props.ts';
import { loadImage } from '../../../src/ui/world/figures.ts';
import { contact } from '../town048/contact.ts';
import { catalog } from './catalog.ts';
import { furnishings, furnish } from './plan.ts';

type Image = Phaser.GameObjects.Image;
const known = new Map(zoneSheets([]).map(key => [SHEETS[key]!.url, key]));

/** 僅沿用各區一定會留著的共用貼圖，不能借用下一幀就要卸下的前一區圖。裝飾另讀，轉場後不保留，不加入鎮上的互動清單。 */
export function dressRoom(scene: Phaser.Scene, props: Props, map: Zone, room: string, lights: Lights, cover: (img: Image) => void) {
  const items = furnishings(map, room);
  const heel = rooms[map.id+'/'+room]?.heel ?? 0;
  const { textures } = scene;
  const made = new Set<string>();
  let live = true;
  scene.events.once('shutdown', () => {
    live = false;
    for (const key of made) if (textures.exists(key)) textures.remove(key);
  });
  for (const {id, x, y, w, layer} of items) {
    const {url, foot} = catalog[id];
    const key = 'room069-' + id, found = known.get(url);
    if (id === 'lantern') lights.fires.push([x, y-12, 81]);
    const solid = layer === 'prop';
    // 圖片還沒傳到或讀取失敗時，實體家具要有看得見的輪廓，不能留下空氣牆。
    const spare = solid ? props.look(w > 48 ? 'sacks' : 'barrel') : undefined;
    let img: Image | undefined;
    function put(source: string, origin: number) {
      img ??= scene.add.image(x, y, source).setDepth(solid || layer === 'attached' ? y - 3 : -7);
      if (solid) img.setRotation(heel);
      if (id === 'cargo') img.setFlipX(true);
      img.setTexture(source).setOrigin(.5, origin);
      img.setScale(w / img.width);
    }
    const finish = () => {
      if (!img || !solid) return;
      contact(img, false, true);
      if (img.displayHeight > 44) cover(img);
    };
    if (found && textures.exists(found)) {
      put(found, foot);
      finish();
      continue;
    }
    if (spare) put(spare.key, spare.foot);
    void loadImage(url).then(image => {
      if (!live) return;
      if (!textures.exists(key)) {
        textures.addImage(key, image);
        made.add(key);
      }
      put(key, foot);
      finish();
    }, () => { if (live) finish(); });
  }
  return furnish(map, room, items);
}
