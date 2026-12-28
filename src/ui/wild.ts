/**
 * 野外住著誰（src/content/haunts.json）。走上大地圖才下載：await import('./wild.ts')，載好以後結算才認得野外的種類。
 * 圖和 foes.json 還沒到的，這裡就先略過，不必另外關掉。
 */
import hauntsJson from '../content/haunts.json';
import { hauntFileSchema, type Roamer } from '../content/haunts.ts';
import { breathOf } from '../engine/breath.ts';
import { eligible, type Cast, type Kind } from '../engine/roam/index.ts';
import { settledIn } from '../save/actions.ts';
import type { SaveData } from '../save/types.ts';
import { content, foes } from './content.ts';

const { roamers, pairs: together } = hauntFileSchema.parse(hauntsJson);
const known = new Map(roamers.flatMap((r) => { const foe = foes.find((f) => f.id === r.id); return foe ? [[r.id, { r, breath: breathOf(foe.kind) }] as const] : []; }));
const kindOf = ({ id, from, haunts, time, gait, lee, shy, sign }: Roamer, breath: string): Kind => ({ id, breath, from, haunts, time, gait, ...(lee && { lee }), ...(shy && { shy }), ...(sign && { sign }) });

/** 現在有圖、能出來的種類 */
export const kinds: readonly Kind[] = [...known.values()].map(({ r, breath }) => kindOf(r, breath));
export const pairs = together.filter((p) => known.has(p.lead) && known.has(p.mate));
/** 只在野外遇見、故事裡沒有的 */
export const born = (id: string): boolean => !!known.get(id)?.r.born;
/** 故事和鎮上喚回的有幾種。野外的對手變強（roam/camp.ts 的 fitted）只看這個，不算在野外遇見的新種 */
export const namedAtHome = (restored: readonly string[]): number => restored.filter((id) => !born(id)).length;

/** 這個孩子在野外會遇到誰：年級到了，而且是新設計的、開局種，或故事裡見過的（喚回過，或輸過） */
export function castFor({ player, progress }: Pick<SaveData, 'player' | 'progress'>, lean: readonly string[] = []): Cast {
  const open = (id: string) => { const r = known.get(id)?.r; return !!r && (!!r.born || !!r.open || progress.restored.includes(id) || !!progress.losses[id]); };
  return { kinds: eligible(kinds, player.grade, open), pairs, lean, settled: settledIn(progress.settled).filter((s) => known.has(s.id)) };
}
content.wild = (id) => (known.has(id) ? { born: born(id) } : undefined);
