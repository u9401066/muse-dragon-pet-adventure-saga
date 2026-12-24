/** 裝備能力：把身上的裝備加總成一組數值（純函式，docs/items.md） */
import type { Gear, Item, Perk } from '../content/schema.ts';
import { SLOTS, type SaveData } from '../save/types.ts';

export type Perks = Record<Perk['kind'], number>;
export const NO_PERKS: Perks = { slash: 0, breath: 0, guard: 0, time: 0, pace: 0, sight: 0, stars: 0, hint: 0, berry: 0 };

export function perksOf(equipment: SaveData['equipment'], item: (id: string) => Item | undefined): Perks {
  const sum = { ...NO_PERKS };
  for (const slot of SLOTS) {
    const g = equipment[slot] ? item(equipment[slot]) : undefined;
    if (g?.kind === 'gear') sum[g.perk.kind] += g.perk.amount;
  }
  return sum;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;
export function perkText({ perk: { kind, amount } }: Pick<Gear, 'perk'>): string {
  switch (kind) {
    case 'slash': return `劍技傷害 +${pct(amount)}`;
    case 'breath': return `龍息傷害 +${pct(amount)}`;
    case 'guard': return `受到的傷害 -${pct(amount)}`;
    case 'time': return `作答時間 +${pct(amount)}`;
    case 'pace': return `走路速度 +${pct(amount)}`;
    case 'sight': return `探路時看得更遠 +${pct(amount)}`;
    case 'stars': return `開戰就有 ${amount} 顆星`;
    case 'hint': return `每場可劃掉 ${amount} 個錯誤選項`;
    case 'berry': return `贏得星莓時多 ${amount} 顆`;
  }
}
