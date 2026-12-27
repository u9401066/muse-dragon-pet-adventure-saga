/** 還沒喚回的字長什麼樣子：不同的失名者，寫的是不同年代的字（docs/fonts.md）。只換樣子，不影響規則 */
import type { Foe } from '../../content/schema.ts';
import seals from '../fonts/seal.txt' with { type: 'text' };

export type Script = 'rune' | 'seal' | 'type' | 'uncial' | 'black' | 'faded';
export interface OldGlyph { script: Script; text: string }

/** 龍和更早的文明寫盧恩 */
const DRAGONS: readonly string[] = ['parchment-wyvern'];
/** 古英文那一套。ᛟ、ᛋ、ᛏ、ᛉ、ᛇ 曾被極端組織當成標誌，不放 */
export const RUNES = [...'ᚠᚢᚦᚩᚱᚳᚷᚹᚻᚾᛁᛄᛒᛖᛗᛚᛝᚪ'];
const LETTERS = [...'nameoflightdr'];
const SEALS = new Set(seals.trim());
const spin = (list: readonly string[], char: string, at: number) => list[(char.codePointAt(0)! + at * 5) % list.length]!;

/** 篆書、反字活字、淡墨都是那個字本身，看得出來就能先猜；盧恩與海語字母只是樣子。沒有篆書可用的字留空 */
export function oldGlyph(foe: Pick<Foe, 'id' | 'kind'>, char: string, at: number): OldGlyph | undefined {
  if (DRAGONS.includes(foe.id)) return { script: 'rune', text: spin(RUNES, char, at) };
  switch (foe.kind) {
    case 'stone': return SEALS.has(char) ? { script: 'seal', text: char } : undefined;
    case 'paper': return { script: 'type', text: char };
    case 'sea': return { script: 'uncial', text: spin(LETTERS, char, at) };
    case 'relic': return { script: 'black', text: spin(LETTERS, char, at) };
    case 'wild': return { script: 'faded', text: char };
  }
}
