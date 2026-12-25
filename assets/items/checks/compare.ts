/** 行囊、商店和戰前試穿共用。只看整套實際變化，不改存檔。 */
import type { Gear, GearSet, Item } from '../../../src/content/schema.ts';
import { CAP, cursed, forged, perksOf, perkText, sideText, type Perks } from '../../../src/engine/gear.ts';
import type { SaveData } from '../../../src/save/types.ts';

const LABEL: Record<keyof Perks, string> = {
  slash: '劍技', breath: '龍息', guard: '減傷', time: '時間', pace: '步速',
  sight: '視野', stars: '開場星星', hint: '每場提示', berry: '額外星莓',
};

export function compareGear(save: SaveData, gear: Gear, get: (id: string) => Item | undefined, sets: readonly GearSet[]) {
  const { equipment, sylvie, progress: { lifted, tempered } } = save;
  const old = equipment[gear.slot], on = old === gear.id;
  const find = (id: string) => forged(get(id), tempered);
  if (!on && old && cursed(find(old), lifted)) return '這個部位被鎖住了，先解咒才能換。';
  const next = { ...equipment, [gear.slot]: gear.id };
  const before = perksOf(equipment, find, lifted, sets, sylvie);
  const after = perksOf(next, find, lifted, sets, sylvie);
  const notes: string[] = [];
  if (cursed(gear, lifted)) notes.push(`${sideText(gear.curse!.side)}，穿上後要先解咒才能脫下。`);
  if (!on) {
    const changes = (Object.keys(CAP) as (keyof Perks)[]).flatMap(k => {
      const d = after[k] - before[k];
      if (Math.abs(d) < .00001) return [];
      const amount = CAP[k] > 1 ? String(d) : Math.round(100 * d) + '%';
      return [LABEL[k] + (d > 0 ? ' +' : ' ') + amount];
    });
    notes.push(changes.length ? '換上後' + changes.join('、') + '。' : '換上後總能力不變。');
  }
  const k = gear.perk.kind;
  if (after[k] >= CAP[k]) notes.push(LABEL[k] + '已達上限。');
  if (save.settings.time === 'off' && (before.time !== after.time || k === 'time')) notes.push('目前不限時，開啟計時才會改變秒數。');
  const suit = gear.set && sets.find(s => s.id === gear.set);
  if (suit) {
    const count = Object.entries(next).filter(([slot, id]) => {
      const part = id && find(id);
      return part && part.kind === 'gear' && part.slot === slot && part.set === gear.set;
    }).length;
    for (const b of suit.bonus) notes.push(`${suit.name} ${count}/${b.pieces} 件，${count >= b.pieces ? '已生效' : '集齊可得'}「${perkText(b)}」。`);
  }
  return notes.join('');
}
