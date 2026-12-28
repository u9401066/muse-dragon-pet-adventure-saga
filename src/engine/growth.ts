/** 小龍成長：等級、進化條件（SPEC §2.2）。公式的單一來源，純函式 */
import { lamps } from '../content/catalog.ts';
import { STAGE_LEVEL } from './battle.ts';
import type { Essence, DragonStage, SaveData, Subject } from '../save/types.ts';
import type { Breath } from './breath.ts';

/** 除數越小升得越快；20 約為每天 20 題、6 天升到 10 級（待試玩校準） */
const XP_UNIT = 20;
export const levelOf = (xp: number): number => Math.floor(Math.sqrt(Math.max(0, xp) / XP_UNIT)) + 1;
/** 到達某一級所需的累計經驗 */
export const xpAt = (level: number): number => XP_UNIT * (level - 1) ** 2;

export const STAGES: readonly DragonStage[] = ['egg', 'hatchling', 'juvenile', 'young', 'adult', 'ancient'];
export const STAGE_NAME: Record<DragonStage, string> = { egg: '龍蛋', hatchling: '幼龍', juvenile: '少年龍', young: '青年龍', adult: '成年龍', ancient: '古龍' };

/** 有題庫的五個主科 */
export const CORE: readonly Subject[] = ['chinese', 'math', 'english', 'science', 'social'];

/** 替哪一種失名者找回名字，就練哪一種氣息；到第 1–5 級要的累計氣息經驗 */
export const AIR_AT = [60, 150, 300, 500, 800] as const;
/** 找回名字、當天第一次練習、之後再練、故事裡分段打的那一場、心石試煉每一層；真名兩排的大傢伙加倍。野外的照今天打了幾場，在 roam/tune.ts 的 air */
export const AIR_XP = { first: 40, practice: 10, again: 5, road: 10, layer: 15 } as const;
export const airLevel = (n: number): number => AIR_AT.filter((at) => n >= at).length;
export const airOf = (e: Essence, b: Breath): number => airLevel(e[b] ?? 0);
/** 氣息練到這一級以上的有哪些 */
export const airsAt = (e: Essence, level: number): Breath[] => (Object.keys(e) as Breath[]).filter((b) => airOf(e, b) >= level);

/**
 * 對手跟著龍一起長：滿 from 級以後，龍每升一級，對手多 hp 點血量，攻擊多原本的 power 倍。
 * 成年龍與古龍的龍息重很多，血量再多加一點（stage），但少於龍自己變強的份，進化還是划算。
 * 第一次遇到和找回名字以後再來練習，長得一樣多。怎麼量出來的見 docs/growth.md
 * par 是只走主線的孩子讀完那一年級時，小龍大約幾級。多做支線練上去的那幾級，對手只跟著長 past 倍，多練的才感覺得到變強。
 */
export const RIVAL = { from: 10, hp: 10, power: 0.015, stage: { adult: 1.25, ancient: 1.6 } as Partial<Record<DragonStage, number>>, par: { 3: 24, 4: 32, 5: 40, 6: 46, 7: 50 } as Partial<Record<number, number>>, past: 0.5 };
/** 對手這一次長了多少：多幾點血量、攻擊乘幾倍。lost 是輸給牠幾次：輸過一次，長出來的部分只剩一半，再輸就只剩四分之一。這件事不告訴孩子。grade 是現在讀到哪一年級，不給就照等級全長 */
export const rivalAt = (level: number, stage: DragonStage, lost = 0, grade?: number): { hp: number; power: number } => {
  const par = Math.min(level, RIVAL.par[grade ?? 0] ?? level), over = Math.max(0, par + (level - par) * RIVAL.past - RIVAL.from) / [1, 2, 4][Math.min(lost, 2)]!;
  return { hp: over * RIVAL.hp * (RIVAL.stage[stage] ?? 1), power: 1 + over * RIVAL.power };
};

/**
 * 真名一句一句念：一次出招最多念完一句，下一句牠會重新蓄力。龍再大，也不會一口氣就把故事打完。
 * 三年級只有大傢伙分成上下兩排；四、五年級每一種都分兩句；六年級和國一的大傢伙分三句，其他的分兩句。
 */
const VERSES: Partial<Record<number, readonly [small: number, big: number]>> = { 4: [2, 2], 5: [2, 2], 6: [2, 3], 7: [2, 3] };
export const versesOf = (grade: number, big: boolean): number => (VERSES[grade] ?? [1, 2])[big ? 1 : 0];

export interface Need { label: string; have: number; want: number; ok: boolean }
export const RULES: Partial<Record<DragonStage, { level: number; /** 要吃下幾顆不同的心石 */ hearts: number; /** 那幾種氣息都要練到第幾級 */ air: number; lights: number }>> = {
  juvenile: { level: STAGE_LEVEL.juvenile, hearts: 1, air: 1, lights: 0 },
  young: { level: STAGE_LEVEL.young, hearts: 2, air: 2, lights: 1 },
  adult: { level: STAGE_LEVEL.adult, hearts: 3, air: 3, lights: 3 },
  ancient: { level: STAGE_LEVEL.ancient, hearts: 5, air: 4, lights: 5 },
};

/**
 * 每地一盞，五卷各算各的，取點亮最多的那一卷；翻到下一卷不會熄掉。依已完結的主線回推，不依賴當下是否已下載該地區。
 * 前後都走過、只有中間後來補寫的幕沒看過，燈照亮。
 */
export function lightsOf({ progress }: SaveData): number {
  const count = new Map<number, number>();
  for (const { grade, acts } of lamps) {
    const seen = acts.map(({ id, endings }) => endings.includes(progress.story[id]?.ending ?? ''));
    if (seen[0] && seen.at(-1)) count.set(grade, (count.get(grade) ?? 0) + 1);
  }
  return Math.min(5, Math.max(0, progress.lampBase?.count ?? 0, ...count.values()));
}

/** 下一階段與每項條件的進度；已是古龍時為 null */
export function nextStage(save: SaveData): { stage: DragonStage; needs: Need[]; ready: boolean } | null {
  const stage = STAGES[STAGES.indexOf(save.dragon.stage) + 1], rule = stage && RULES[stage];
  if (!stage || !rule) return null;
  const deep = airsAt(save.dragon.essence, rule.air);
  const needs: Need[] = [{ label: '等級', have: levelOf(save.dragon.xp), want: rule.level, ok: false },
    { label: `練到 ${rule.air} 級的氣息`, have: deep.length, want: rule.hearts, ok: false },
    { label: rule.hearts > 1 ? '那幾種氣息的心石' : '那種氣息的心石', have: deep.filter((b) => save.dragon.hearts[b]).length, want: rule.hearts, ok: false }];
  if (rule.lights) needs.push({ label: '點亮的燈塔', have: lightsOf(save), want: rule.lights, ok: false });
  for (const n of needs) n.ok = n.have >= n.want;
  return { stage, needs, ready: needs.every((n) => n.ok) };
}
