/**
 * Smoke test 範例：關鍵路徑跑通（開局 → 餵食 → 答題戰鬥 → 熟練度）
 * 依 AGENTS.md：只寫 smoke + edge，不寫 unit test。
 */
import { describe, expect, test } from 'bun:test';
import { applyInteraction, tickDragon } from '../src/engine/dragon.ts';
import { breathDamage, comboDamage, slashDamage } from '../src/engine/battle.ts';
import { applyAnswer } from '../src/engine/mastery.ts';
import { defaultSave } from '../src/save/types.ts';

describe('smoke：養成與戰鬥主流程', () => {
  test('開局存檔 → 餵食 → tick 行為 → 答對出招', () => {
    const save = defaultSave('小騎士', 3);
    const fed = applyInteraction(save.dragon.needs, 'feed');
    expect(fed.hunger).toBeGreaterThan(save.dragon.needs.hunger);

    const ticked = tickDragon(fed, 0.5, () => 0.5);
    expect(ticked.behavior.length).toBeGreaterThan(0);
    expect(ticked.line.length).toBeGreaterThan(0);

    const slash = slashDamage({ difficulty: 2, sylvieLevel: save.sylvie.level, streak: 1 });
    const breath = breathDamage({ stage: save.dragon.stage, mastery: 0, hunger: fed.hunger });
    expect(slash).toBeGreaterThan(0);
    expect(breath).toBeGreaterThan(0);
    expect(comboDamage(slash, breath)).toBeGreaterThan(slash + breath);

    const progress = applyAnswer(save.progress.subjects.math, true, 2);
    expect(progress.mastery).toBe(2);
    expect(progress.correct).toBe(1);
  });
});
