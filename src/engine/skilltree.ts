/** 技能樹（docs/growth.md）：希爾薇三條、幼龍五條。升級得到技能點，隨時可以全部收回重點 */
import type { Perk } from '../content/schema.ts';
import type { SaveData } from '../save/types.ts';
import { awakened, BREATH, BREATHS, type Breath } from './breath.ts';
import { levelOf } from './growth.ts';

export type Who = 'sylvie' | 'dragon';
export interface Skill { id: string; name: string; /** 要幾點 */ cost: number; /** 做得到什麼 */ does: string; /** 是什麼樣子 */ text: string; perk?: Perk; /** 要先喚起這種氣息 */ breath?: Breath }
export interface Branch { id: string; name: string; skills: readonly Skill[] }

const of = (id: string, name: string, cost: number, kind: Perk['kind'], amount: number, does: string, text: string): Skill => ({ id, name, cost, does, text, perk: { kind, amount } });
const art = (id: string, name: string, cost: number, does: string, text: string): Skill => ({ id, name, cost, does, text });

export const SYLVIE: readonly Branch[] = [
  { id: 'sword', name: '劍', skills: [
    of('dawn-drill', '晨練', 1, 'slash', 0.05, '劍技傷害 +5%', '每天天還沒亮，她就先揮劍一百下。'),
    of('first-step', '搶先一步', 1, 'stars', 1, '戰鬥一開始就有 1 顆星', '對手還沒站好，她已經往前跨了一步。'),
    of('slant-moon', '斜月', 2, 'slash', 0.08, '劍技傷害 +8%', '劍從左上方斜斜劃下來，像一彎月亮。'),
    of('breathe-together', '和龍一起呼吸', 2, 'breath', 0.08, '龍息傷害 +8%', '她吸氣，龍也跟著吸氣，吐出來的龍息更有力。'),
    art('full-moon', '滿月', 3, '合擊只要 4 顆星', '劍和龍息畫成一個圓，兩個人像一個人。'),
  ] },
  { id: 'shield', name: '盾', skills: [
    of('stand-firm', '站穩', 1, 'guard', 0.05, '受到的傷害 −5%', '先把腳站穩，再把盾牌舉高。'),
    of('look-first', '先看一眼', 1, 'hint', 1, '每場可以劃掉 1 個錯的選項', '她會先看出一個不對的答案。'),
    of('no-retreat', '不退', 2, 'guard', 0.08, '受到的傷害 −8%', '身後有要保護的人，她就不會後退。'),
    of('look-twice', '再看一眼', 2, 'hint', 1, '每場可以再多劃掉 1 個', '看錯沒關係，她會回頭再看一次。'),
    art('shield-wall', '守住大家', 3, '盾牌擋下攻擊時，還回 1 顆星', '擋下來的那一下，變成下一步的力氣。'),
  ] },
  { id: 'road', name: '路', skills: [
    of('lead-way', '領路', 1, 'pace', 0.08, '走路快 8%', '她走在前面，先幫你找好走的路。'),
    of('count-beats', '數拍子', 1, 'time', 0.08, '作答時間 +8%', '她幫你數拍子，讓你慢慢想。'),
    of('sharp-eyes', '沿路留心', 2, 'berry', 1, '撿果子時多 1 顆', '樹叢後面有什麼，她走過去就知道。'),
    of('far-gaze', '遠望', 2, 'sight', 0.15, '看得更遠 15%', '站到高的地方，先看清楚前面有什麼。'),
    art('try-again', '錯了再想', 3, '每場第一次答錯，連續答對不會中斷', '「錯了，就寫下來。」她說，「然後再想一次。」'),
  ] },
];
/** 第二、三格讓那種氣息的本事更強；第一格是牠本來就會的 */
const pair = (b: Breath, one: [string, string, string], two: [string, string, string]): Branch => ({ id: b, name: BREATH[b].name, skills: [{ ...art(`${b}-1`, one[0], 1, one[1], one[2]), breath: b }, { ...art(`${b}-2`, two[0], 1, two[1], two[2]), breath: b }] });
export const DRAGON: readonly Branch[] = [
  pair('fire', ['添柴', '火息多打一成五', '肚子裡的火，要慢慢加柴才會旺。'], ['爐心', '火息多打兩成', '牠學會把火聚在一起，不讓熱氣散掉。']),
  pair('wood', ['發芽', '木息回復 9 點體力', '吐出來的風裡，有新葉子的味道。'], ['成蔭', '木息回復 12 點體力', '大樹下的影子，剛好夠兩個人休息。']),
  pair('ice', ['結霜', '對手下一擊少四成力氣', '牠先在對手腳邊吐一層薄薄的霜。'], ['封河', '對手下一擊少五成力氣', '整條河都安靜下來，浪也停在半空中。']),
  pair('wind', ['順風', '還回 1 顆星，連續答對多算 1 次', '風從背後推你一把。'], ['乘風', '還回 1 顆星，連續答對多算 2 次', '牠張開翅膀，讓風帶著大家往前。']),
  pair('earth', ['落石', '立起土盾，再打 4 點', '盾牌立起來的時候，會掉幾顆小石頭。'], ['山牆', '立起土盾，再打 8 點', '牠用尾巴拍一下地，一整面牆就站起來了。']),
];
export const TREE: Record<Who, readonly Branch[]> = { sylvie: SYLVIE, dragon: DRAGON };

/** 希爾薇從第 2 級起，每升一級得 1 點；幼龍每 5 級得 1 點 */
export const earned = (who: Who, level: number): number => (who === 'sylvie' ? Math.max(0, level - 1) : Math.min(10, Math.floor(level / 5)));

/** 真正算數的技能：前一格要先學會，點數也要夠。舊存檔對不上的不算，點數自動還回來 */
export function learned(who: Who, level: number, have: readonly string[]): Skill[] {
  let left = earned(who, level);
  const out: Skill[] = [];
  for (const b of TREE[who]) for (const s of b.skills) {
    if (!have.includes(s.id) || s.cost > left) break;
    left -= s.cost; out.push(s);
  }
  return out;
}
export const sylvieSkills = ({ level, skills }: Pick<SaveData['sylvie'], 'level' | 'skills'>): Skill[] => learned('sylvie', level, skills);
const stateOf = (save: SaveData, who: Who) => (who === 'sylvie' ? { level: save.sylvie.level, have: save.sylvie.skills } : { level: levelOf(save.dragon.xp), have: save.dragon.arts });
export const skillsOf = (save: SaveData, who: Who): Skill[] => { const { level, have } = stateOf(save, who); return learned(who, level, have); };
export const pointsLeft = (save: SaveData, who: Who): number => earned(who, stateOf(save, who).level) - skillsOf(save, who).reduce((n, s) => n + s.cost, 0);

export type Gate = 'learned' | 'ready' | /** 要先學前一格 */ 'before' | /** 要先喚起氣息 */ 'breath' | /** 點數不夠 */ 'points';
export function gateOf(save: SaveData, who: Who, id: string): Gate | null {
  const have = new Set(skillsOf(save, who).map((s) => s.id)), branch = TREE[who].find((b) => b.skills.some((s) => s.id === id));
  if (!branch) return null;
  if (have.has(id)) return 'learned';
  const i = branch.skills.findIndex((s) => s.id === id), skill = branch.skills[i]!;
  if (i > 0 && !have.has(branch.skills[i - 1]!.id)) return 'before';
  // 第二格要孩子真的答好那一類對手的題目，才打得開
  if (skill.breath && i > 0 && !awakened(save).includes(skill.breath)) return 'breath';
  return skill.cost > pointsLeft(save, who) ? 'points' : 'ready';
}
/** 有點數，而且真的有東西可以學 */
export const canLearn = (save: SaveData, who: Who): boolean => TREE[who].some((b) => b.skills.some((s) => gateOf(save, who, s.id) === 'ready'));

/** 吐息以後另外發生的事：每種氣息各有一種，看學到第幾格 */
export const GIFTS = { fire: [1.1, 1.15, 1.2], wood: [6, 9, 12], ice: [0.7, 0.6, 0.5], wind: [0, 1, 2], earth: [0, 4, 8] } as const satisfies Record<Breath, readonly [number, number, number]>;
export const rankOf = (arts: readonly string[] | undefined, b: Breath): 0 | 1 | 2 => (arts?.includes(`${b}-2`) ? 2 : arts?.includes(`${b}-1`) ? 1 : 0);
export const giftText = (arts: readonly string[] | undefined, b: Breath): string => { const r = rankOf(arts, b); return r === 0 ? BASE[b] : DRAGON[BREATHS.indexOf(b)]!.skills[r - 1]!.does; };
const BASE: Record<Breath, string> = { fire: '火息多打一成', wood: '木息回復 6 點體力', ice: '對手下一擊少三成力氣', wind: '還回 1 顆星', earth: '立起一面土盾' };
