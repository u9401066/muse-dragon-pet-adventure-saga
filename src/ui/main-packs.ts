/** 分包版入口：dist/game/，劇本與題庫走到才下載 */
import type { Pack } from '../content/pack.ts';
import { plugMakers } from '../engine/makers.ts';
import { packsFrom } from './packs.ts';
import { aheadFrom } from './ahead.ts';
import { editionFrom } from './edition.ts';
import { steadyJson } from '../../assets/runtime/steady.ts';
import './main.tsx';

/** 每一包現在的檔名，帶著內容指紋：開著舊頁面的人，拿到的是舊頁面認得的那一份（scripts/build-demo.ts） */
declare const __PACKS__: Readonly<Record<string, string>>;
const fetchPack = (id: string): Promise<unknown> => steadyJson(`packs/${__PACKS__[id] ?? id}.json`);
packsFrom(async (id) => (await fetchPack(id)) as Pack, async () => plugMakers(await import('../engine/makers-all.ts')));

declare const __AHEAD__: boolean;
// 只有網站版有這張清單和版本檔（scripts/build-demo.ts）
if (__AHEAD__) {
  aheadFrom(async () => (await fetchPack('ahead')) as Record<string, string[]>);
  editionFrom(async () => (await (await fetch('version.json', { cache: 'no-store' })).json()) as { build?: unknown });
}
