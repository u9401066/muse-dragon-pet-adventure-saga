/** 希爾薇的劍譜（docs/growth.md）：每三級翻開一頁，兩招選一招，隨時可以換 */
import type { Perk } from '../content/schema.ts';

export interface Form { id: string; name: string; text: string; perk: Perk }
export interface Page { level: number; forms: readonly [Form, Form] }
const form = (id: string, name: string, kind: Perk['kind'], amount: number, text: string): Form => ({ id, name, text, perk: { kind, amount } });
export const SWORDBOOK: readonly Page[] = [
  { level: 3, forms: [form('dawn-drill', '晨練', 'slash', 0.05, '每天天亮前揮劍一百下。'), form('stand-firm', '站穩', 'guard', 0.05, '先把腳站穩，再把盾舉高。')] },
  { level: 6, forms: [form('count-beats', '數拍子', 'time', 0.08, '她在前面替你數拍子，讓你慢慢想。'), form('lead-way', '領路', 'pace', 0.08, '她走在前面，把路踩平。')] },
  { level: 9, forms: [form('look-first', '先看一眼', 'hint', 1, '她會先看出一個不對的答案。'), form('first-step', '搶先一步', 'stars', 1, '對手還沒站好，她已經往前一步。')] },
  { level: 12, forms: [form('breathe-together', '和龍一起呼吸', 'breath', 0.08, '她吸氣，龍也吸氣，吐出來就更有力。'), form('slant-moon', '斜月', 'slash', 0.08, '劍從左上斜斜落下，像一彎月亮。')] },
  { level: 15, forms: [form('no-retreat', '不退', 'guard', 0.08, '身後有人，她就不往後退。'), form('far-gaze', '遠望', 'sight', 0.15, '站到高處，先看清楚前面有什麼。')] },
];
export const pageOf = (id: string): Page | undefined => SWORDBOOK.find((p) => p.forms.some((f) => f.id === id));
/** 正在用的招式。級數不夠或不認得的都不算 */
export const formsIn = ({ level, skills }: { level: number; skills: readonly string[] }): Form[] => SWORDBOOK.filter((p) => p.level <= level).flatMap((p) => p.forms.filter((f) => skills.includes(f.id)).slice(0, 1));
/** 已經翻開、還沒選招的頁 */
export const unread = ({ level, skills }: { level: number; skills: readonly string[] }): Page[] => SWORDBOOK.filter((p) => p.level <= level && !p.forms.some((f) => skills.includes(f.id)));
/** 選一招；同一頁原本的那招會換掉。還沒翻開的頁回傳 null */
export function choose(sylvie: { level: number; skills: readonly string[] }, id: string): string[] | null {
  const page = pageOf(id);
  if (!page || page.level > sylvie.level) return null;
  return [...sylvie.skills.filter((s) => !page.forms.some((f) => f.id === s)), id];
}
