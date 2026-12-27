/** 進鎮以前要先備好哪些圖。不碰 Phaser，測試和圖包（scripts/art-packs.ts）也用得到 */
import { sceneryKeys } from '../../assets/map/millstone/scenery.ts';
import type { Zone } from '../content/schema.ts';
import { objectsOf } from '../engine/map.ts';
import { mendSprites } from '../engine/mends.ts';
import { plotSprites } from '../engine/plots.ts';
import { grow } from './aims.ts';
import { crops, folkAt, mendAt, plotAt, quests, traceFiles } from './content.ts';
import { traceSheets } from './realm.ts';
import { bodyOf, settle } from './world/props.ts';

/** 那一小塊地每一階的圖 */
export const plotKeys = (zone: string): string[] => { const p = plotAt(zone); return p ? plotSprites(p, crops).map(settle) : []; };
/** 走進一個地區以前要先備好的圖 */
export const spritesOf = (z: Zone) => [
  ...sceneryKeys(z.id), ...(z.ground ? [`ground-${z.ground}`] : []),
  ...[...objectsOf(z).flatMap((o) => [o, grow(o)]), ...quests.filter((q) => q.zone === z.id).flatMap((q) => q.adds ?? [])].flatMap((o) => [bodyOf(o), ...(o.foe ? [`${o.foe}-blank`] : [])]),
  ...(folkAt(z.id)?.chores ?? []).flatMap((c) => c.after.sprite ?? []),
  ...traceSheets(traceFiles.find((t) => t.zone === z.id)?.traces ?? []),
  ...plotKeys(z.id), ...mendSprites(mendAt(z.id)).map(settle),
];
