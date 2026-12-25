/** 僅由 Bun 匯出正式地圖的室外幾何與貼圖名稱。瀏覽器不載入劇情、對話、Phaser 或素材網址。 */
import { basename, relative, resolve } from 'node:path';
import { files } from '../../../src/content/maps/index.ts';
import { files as quests } from '../../../src/content/quests/index.ts';
import type { Quest, Zone } from '../../../src/content/schema.ts';
import { SHEETS, bodyOf, spriteOf } from '../../../src/ui/world/props.ts';
import { towns } from '../../map/millstone/scenery.ts';
import { figureScale, SHEET_SCALE } from '../../map/scale.ts';

const root = resolve(import.meta.dir, '../../map');
const extras = new Set(['ground-stone.webp']);
export const townData = Object.fromEntries((files as Zone[]).filter(z => z.id !== 'everlight').map(z => {
  const style = towns[z.id]!;
  // 取少數街頭支線角色在劇本中的原始站位，避開改變身分或移動後的版本。
  const guests = (quests as Quest[]).filter(q => q.zone === z.id).flatMap(q => q.adds ?? [])
    .filter(o => !o.room && o.kind === 'npc' && ['莉芙','霍克','布魯諾','莎賓','布莉','胡戈','國王','安瑟','歐洛','漢娜'].includes(o.name));
  const objects = [...z.objects, ...guests].flatMap(o => {
    // 唯讀街景沒有戰鬥、埋藏物或任務之後才出現的道具。
    if (o.kind === 'foe' || o.buried || o.when === 'after') return [];
    const npc = o.kind === 'npc', house = o.kind === 'building' && style.houses[o.id];
    const key = house ? 'town-' + house : npc ? bodyOf(o) : spriteOf(o);
    const sheet = SHEETS[key];
    if (!sheet) return [];
    const file = relative(root, sheet.url);
    if (!file.startsWith('millstone/')) extras.add(file);
    return [{ id: o.id, at: o.at, size: o.size, kind: o.kind, art: basename(file, '.webp'),
      scale: npc ? figureScale(key) : sheet.scale ?? SHEET_SCALE, foot: sheet.foot ?? .97 }];
  });
  return [z.id, { id:z.id, name:z.name, rows:z.rows, term:z.term, water:z.water,
    ground:z.ground, lamp:z.lamp, style, objects }];
}));
export const extraFiles: string[] = [...extras].sort();
