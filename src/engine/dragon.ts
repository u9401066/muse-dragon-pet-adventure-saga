/**
 * 幼龍需求衰減 + 行為引擎（草稿版）
 *
 * 由 Python 原型 `pet-bot/pet.py` 1:1 移植（SPEC §8）：
 * 行為表八項、需求修正、80% 加權抽選 / 20% 純亂數搞怪。
 * 衰減下限保護 5（SPEC §2.1，兒童友善、不會餓死）。
 * 之後接 CPU 小模型時，reflexLine() 換推論即可，行為引擎不變。
 */
import type { DragonNeeds } from '../save/types.ts';

export type NeedKey = keyof DragonNeeds;

export const NEED_FLOOR = 5; // 衰減下限（SPEC §2.1）
/** 沒開著遊戲時的下限：回來看到的小龍不餓、不難過。上次結算超過這麼多小時就算離開 */
export const REST_FLOOR = 40, REST_HOURS = 1;
export const DECAY_PER_HOUR = { hunger: 4, energy: 3, moodWhenHungry: 2 } as const;

export function clampNeeds(needs: DragonNeeds, floor = 0): DragonNeeds {
  const c = (v: number) => Math.max(floor, Math.min(100, Math.round(v * 10) / 10));
  return { hunger: c(needs.hunger), energy: c(needs.energy), mood: c(needs.mood), bond: c(needs.bond) };
}

/** 飽食、精神、心情不低於 floor；親密不補 */
export const lifted = (needs: DragonNeeds, floor = REST_FLOOR): DragonNeeds => ({ hunger: Math.max(floor, needs.hunger), energy: Math.max(floor, needs.energy), mood: Math.max(floor, needs.mood), bond: needs.bond });

/** 依時間差結算衰減；一直玩著停在下限 5，離開的時候（floor 給 REST_FLOOR）停在 40。 */
export function decayNeeds(needs: DragonNeeds, hours: number, floor = NEED_FLOOR): DragonNeeds {
  const next = { ...needs };
  next.hunger = Math.max(floor, next.hunger - DECAY_PER_HOUR.hunger * hours);
  next.energy -= DECAY_PER_HOUR.energy * hours;
  if (next.hunger < 30) next.mood -= DECAY_PER_HOUR.moodWhenHungry * hours;
  return lifted(clampNeeds(next, NEED_FLOOR), floor);
}

type ModifierKey = 'hunger_low' | 'energy_low' | 'energy_high' | 'bond_high' | null;

export interface Behavior {
  name: string;
  weight: number;
  modifier: ModifierKey;
  lines: string[];
  effects: Partial<Record<NeedKey, number>>;
}

/** 行為表（原 pet.py 八項，台詞改幼龍口吻） */
export const BEHAVIORS: readonly Behavior[] = [
  { name: '覓食', weight: 10, modifier: 'hunger_low',
    lines: ['肚子咕嚕叫，繞著星莓果籃轉圈', '用鼻子拱了拱空碗，抬頭看你', '聞到城堡灶房飄來的香味，尾巴搖個不停', '盯著金幣堆，好像在想能不能吃'],
    effects: { hunger: -2 } },
  { name: '打盹', weight: 10, modifier: 'energy_low',
    lines: ['蜷成一團，尾巴蓋住鼻子', '打了個大呵欠，眼皮越來越重', '趴在緋紅小披風上睡著了', '鼻孔冒出一個小小的火星泡泡'],
    effects: { energy: 6, mood: 2 } },
  { name: '撒嬌', weight: 12, modifier: 'bond_high',
    lines: ['蹭了蹭你的手，發出滿足的呼嚕聲', '把頭靠在你腳邊，不肯走', '用翅膀輕輕拍你，要你摸摸', '把最亮的金幣推到你面前'],
    effects: { mood: 5, bond: 1 } },
  { name: '探險', weight: 10, modifier: 'energy_high',
    lines: ['鑽到魔法塔的羊皮卷堆後面探頭探腦', '追著光塵跑了一圈，撲了個空', '飛到隘口方向繞了一圈又回來', '在裝備間抱著小盾牌擺姿勢'],
    effects: { energy: -5, mood: 4 } },
  { name: '發呆', weight: 14, modifier: null,
    lines: ['盯著壁爐的火光，一動也不動', '望著拱窗外的城垛，耳朵偶爾抖一下', '數著天上的星星，數到一半睡著', '對著自己的影子歪頭'],
    effects: { mood: 1 } },
  { name: '搞怪', weight: 6, modifier: null,
    lines: ['突然原地轉了三圈，然後若無其事', '把一條緞帶當獵物撲了過去', '倒著走路，撞上了石柱', '學騎士敬禮，結果翅膀打結'],
    effects: { energy: -3, mood: 6 } },
  { name: '巡邏', weight: 8, modifier: null,
    lines: ['在火把長廊巡了一圈，像個小衛兵', '站在隘口方向豎起耳朵聽了聽', '一扇一扇檢查門閂有沒有落好', '端坐在圓桌的空席上，像在聽騎士議事'],
    effects: { energy: -4, bond: 1 } },
  { name: '想你', weight: 8, modifier: 'bond_high',
    lines: ['把你的舊斗篷拖到窩裡，墊在肚子底下', '叼來一顆亮亮的石頭，放在你的椅子上', '抱著你的舊斗篷睡著了', '翻開你看到一半的書，用尾巴壓著那一頁'],
    effects: { energy: -1, mood: 2 } },
] as const;

function modifierValue(needs: DragonNeeds, key: ModifierKey): number {
  switch (key) {
    case 'hunger_low': return needs.hunger < 35 ? 3.0 : 0.3;
    case 'energy_low': return needs.energy < 35 ? 3.0 : 0.3;
    case 'energy_high': return needs.energy > 65 ? 2.0 : 0.4;
    case 'bond_high': return 0.5 + needs.bond / 50;
    default: return 1.0;
  }
}

/** 反射台詞介面：預設回台詞池，未來可換 CPU 小模型推論（SPEC §8）。 */
export async function reflexLine(behavior: Behavior, _needs: DragonNeeds, rng: () => number = Math.random): Promise<string> {
  return behavior.lines[Math.floor(rng() * behavior.lines.length)] ?? behavior.lines[0]!;
}

export interface ReflexResult {
  behavior: string;
  line: string;
  needs: DragonNeeds;
}

/** 反射層：80% 依需求加權，20% 純亂數搞怪。 */
export function reflex(needs: DragonNeeds, rng: () => number = Math.random): ReflexResult {
  let behavior: Behavior;
  if (rng() < 0.2) {
    behavior = BEHAVIORS[Math.floor(rng() * BEHAVIORS.length)]!;
  } else {
    const weights = BEHAVIORS.map((b) => b.weight * modifierValue(needs, b.modifier));
    const total = weights.reduce((a, b) => a + b, 0);
    let roll = rng() * total;
    behavior = BEHAVIORS[BEHAVIORS.length - 1]!;
    for (let i = 0; i < BEHAVIORS.length; i++) {
      roll -= weights[i]!;
      if (roll <= 0) { behavior = BEHAVIORS[i]!; break; }
    }
  }
  const next = { ...needs };
  for (const [k, v] of Object.entries(behavior.effects)) {
    next[k as NeedKey] += v ?? 0;
  }
  const line = behavior.lines[Math.floor(rng() * behavior.lines.length)] ?? behavior.lines[0]!;
  return { behavior: behavior.name, line, needs: clampNeeds(next) };
}

/** 一次 tick：結算衰減 → 抽行為（排程每 30 分鐘，SPEC §8）。 */
export function tickDragon(needs: DragonNeeds, hours: number, rng: () => number = Math.random): ReflexResult {
  return reflex(decayNeeds(needs, hours), rng);
}

/** 互動效果（SPEC §2.1）；結算與封頂在 server action，這裡只算數值。 */
export const INTERACTIONS = {
  feed: { hunger: 35, mood: 5, bond: 1 },
  play: { mood: 12, energy: -10, bond: 2 },
  train: { energy: -15, mood: 3, bond: 1 },
  pet: { mood: 4, bond: 1 },
} as const satisfies Record<string, Partial<Record<NeedKey, number>>>;

/** extra 覆寫部分數值，例如不同食物的飽食與心情 */
export function applyInteraction(needs: DragonNeeds, kind: keyof typeof INTERACTIONS, extra: Partial<Record<NeedKey, number>> = {}): DragonNeeds {
  const next = { ...needs };
  for (const [k, v] of Object.entries({ ...INTERACTIONS[kind], ...extra })) next[k as NeedKey] += v ?? 0;
  return clampNeeds(next);
}
