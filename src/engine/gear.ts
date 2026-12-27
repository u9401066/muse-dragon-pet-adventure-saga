/** 裝備能力：把身上的裝備加總成一組數值（純函式，docs/items.md） */
import { regaliaGuard } from './regalia.ts';
import type { Curse, Gear, GearSet, Item, Perk } from '../content/schema.ts';
import { SLOTS, type SaveData } from '../save/types.ts';
import { sylvieSkills } from './skilltree.ts';

export type Perks = Record<Perk['kind'], number>;
export const NO_PERKS: Perks = { slash: 0, breath: 0, guard: 0, time: 0, pace: 0, sight: 0, stars: 0, hint: 0, berry: 0 };

/** 全身加總的上限（docs/item-plan.md） */
export const CAP: Perks = { slash: 0.4, breath: 0.4, guard: 0.35, time: 0.6, pace: 0.35, sight: 0.5, stars: 2, hint: 2, berry: 2 };

/** 只算對應欄位。讀取舊檔時，同一件裝備即使誤留在另一格，也不能重複計入套裝。 */
function wornGear(equipment: SaveData['equipment'], item: (id: string) => Item | undefined): Gear[] {
  return SLOTS.flatMap(slot => {
    const g = equipment[slot] ? item(equipment[slot]) : undefined;
    return g?.kind === 'gear' && g.slot === slot ? [g] : [];
  });
}

export function perksOf(equipment: SaveData['equipment'], item: (id: string) => Item | undefined, lifted: readonly string[] = [], sets: readonly GearSet[] = [], /** 希爾薇技能樹學到的也一起加總 */ sylvie?: Pick<SaveData['sylvie'], 'level' | 'skills'>): Perks {
  const sum = { ...NO_PERKS }, worn = new Map<string, number>();
  sum.guard += regaliaGuard(equipment.armor, lifted);
  for (const g of wornGear(equipment, item)) {
    sum[g.perk.kind] += g.perk.amount;
    if (g.set) worn.set(g.set, (worn.get(g.set) ?? 0) + 1);
    if (cursed(g, lifted)) sum[g.curse!.side.kind] -= g.curse!.side.amount;
  }
  for (const s of sets) for (const b of s.bonus) if ((worn.get(s.id) ?? 0) >= b.pieces) sum[b.perk.kind] += b.perk.amount;
  if (sylvie) for (const s of sylvieSkills(sylvie)) if (s.perk) sum[s.perk.kind] += s.perk.amount;
  // 累加百分比後消除浮點尾差，避免正負相抵還顯示一行 +0%。
  for (const k of Object.keys(CAP) as (keyof Perks)[]) sum[k] = Math.min(CAP[k], Math.round(sum[k] * 1e6) / 1e6);
  return sum;
}

/** 路砧（docs/forge.md）：第一次打磨、第二次刻銘；各地做的裝備料子厚，還能再鑲邊，只有最早那幾件（沒有總表編號的）打兩次就到底。只加強百分比的能力，不會失敗，也不會弄壞 */
export const FORGE = [{ name: '打磨', materials: 2, coins: 20 }, { name: '刻銘', materials: 4, coins: 60 }, { name: '鑲邊', materials: 6, coins: 200 }] as const;
const WHOLE: readonly Perk['kind'][] = ['stars', 'hint', 'berry'];
export const forgeable = (i: Item | undefined): i is Gear => i?.kind === 'gear' && !WHOLE.includes(i.perk.kind);
/** 這一件最多可以打幾次 */
export const forgeMax = (i: Gear): number => i.plan ? 3 : 2;
/** 下一次要什麼；已經是最好的樣子就沒有 */
export const forgeNext = (i: Gear, times: number): typeof FORGE[number] | undefined => times < forgeMax(i) ? FORGE[times] : undefined;
/** 每一次加原本的四分之一，至少 1% */
const step = (amount: number): number => Math.max(0.01, Math.round(amount * 25) / 100);
/** 打過之後的樣子；沒打過就是原本那件 */
export function forged<T extends Item | undefined>(i: T, tempered: Readonly<Record<string, number>>): T {
  const times = i ? tempered[i.id] ?? 0 : 0;
  return times && forgeable(i) ? { ...i, perk: { ...i.perk, amount: Math.round((i.perk.amount + step(i.perk.amount) * times) * 100) / 100 } } as T : i;
}

/** 這一次打下去，全身真的多得到多少。before、after 是穿上它以後全身的加總；gain、written 是孩子看得到的整數百分點：全身實際多的，和這件自己寫的 */
export interface Worth { /** none 已經到上限；little 被上限擋住，加不到寫的數字 */ kind: 'none' | 'little' | 'full'; gain: number; written: number }
export function forgeWorth(i: Gear, times: number, before: number, after: number): Worth {
  const at = (n: number) => forged(i, { [i.id]: n }).perk.amount, points = (from: number, to: number) => Math.round(to * 100) - Math.round(from * 100);
  const gain = points(before, after), written = points(at(times), at(times + 1)), short = after - before < at(times + 1) - at(times) - 1e-9;
  return { kind: before >= CAP[i.perk.kind] ? 'none' : short && gain < written ? 'little' : 'full', gain, written };
}

/** 還沒解開的詛咒 */
export const cursed = (i: Item | undefined, lifted: readonly string[]): boolean => i?.kind === 'gear' && !!i.curse && !lifted.includes(i.id);
export function sideText({ kind, amount }: Curse['side']): string {
  const n = pct(amount);
  return { slash: `劍技傷害 -${n}`, breath: `龍息傷害 -${n}`, guard: `受到的傷害 +${n}`, time: `作答時間 -${n}`, pace: `走路速度 -${n}` }[kind];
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

/** 身上穿到的套裝：件數，以及已經生效的能力 */
export function setsWorn(equipment: SaveData['equipment'], item: (id: string) => Item | undefined, sets: readonly GearSet[]): { name: string; count: number; text: string }[] {
  const gear = wornGear(equipment, item);
  return sets.flatMap((s) => {
    const count = gear.filter(g => g.set === s.id).length;
    return count > 0 ? [{ name: s.name, count, text: s.bonus.filter((b) => count >= b.pieces).map((b) => perkText(b)).join('、') }] : [];
  });
}
