/** 分包版入口：dist/game/，劇本與題庫走到才下載 */
import type { Pack } from '../content/pack.ts';
import { plugMakers } from '../engine/makers.ts';
import { packsFrom } from './packs.ts';
import './main.tsx';

packsFrom(async (id) => {
  const res = await fetch(`packs/${id}.json`);
  if (!res.ok) throw new Error(`下載 ${id} 失敗：${res.status}`);
  return (await res.json()) as Pack;
}, async () => plugMakers(await import('../engine/makers-all.ts')));
