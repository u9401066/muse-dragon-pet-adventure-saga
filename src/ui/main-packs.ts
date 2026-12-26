/** 分包版入口：dist/game/，劇本與題庫走到才下載 */
import type { Pack } from '../content/pack.ts';
import { plugMakers } from '../engine/makers.ts';
import { packsFrom } from './packs.ts';
import { aheadFrom } from './ahead.ts';
import { steadyJson } from '../../assets/runtime/steady.ts';
import './main.tsx';

packsFrom(async (id) => (await steadyJson(`packs/${id}.json`)) as Pack, async () => plugMakers(await import('../engine/makers-all.ts')));

declare const __AHEAD__: boolean;
// 只有網站版有這張清單（scripts/build-demo.ts）
if (__AHEAD__) aheadFrom(async () => (await steadyJson('packs/ahead.json')) as Record<string, string[]>);
