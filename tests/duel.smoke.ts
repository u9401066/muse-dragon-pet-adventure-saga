/** Smoke／edge：回合規則、抽題、打亂選項、測繪題 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { foeFileSchema, kingdomSchema, questionFileSchema } from '../src/content/schema.ts';
import { answer, canUse, cast, draw, inscriptionOf, intentOf, newDuel, shuffleChoices, timeout } from '../src/engine/duel.ts';
import { surveyQuestion } from '../src/engine/survey.ts';

const json = (path: string): unknown => JSON.parse(readFileSync(path, 'utf-8'));
const pool = questionFileSchema.parse(json('data/questions/math-grade3-hub.json')).questions;

describe('smoke：校銘戰', () => {
  const { foes } = foeFileSchema.parse(json('src/content/foes.json'));

  test('程度相符的對手，全部答對要 4–8 題；全部答錯會退回營地', () => {
    for (const foe of foes) {
      let win = newDuel(foe.hp), lose = newDuel(foe.hp), turns = 0;
      const used = new Set<string>();
      while (win.foeHp > 0 && turns++ < 20) {
        const q = draw(pool, used, win.difficulty, Math.random);
        expect(used.has(q.id)).toBe(false);
        used.add(q.id);
        if (canUse(win, 'combo')) win = cast(win, 'combo').next;
        if (win.foeHp > 0) win = answer(win, true, q, foe, 0.2).next;
      }
      expect([foe.id, win.foeHp]).toEqual([foe.id, 0]);
      expect(turns).toBeWithin(4, foe.level > 3 ? 11 : 9);
      for (let i = 0; i < 16; i++) lose = answer(lose, false, { difficulty: 1 }, foe, 0).next;
      expect(lose).toMatchObject({ hp: 0, difficulty: 1, stars: 0 });
    }
  });

  const foe = { power: 10, period: 3 }; // 攻擊、蓄力、大招

  test('預告照表操課：蓄力不打人，大招答對也會打，護盾擋一次', () => {
    expect([0, 1, 2, 3].map((n) => intentOf(n, 3))).toEqual(['attack', 'charge', 'heavy', 'attack']);
    const one = answer(newDuel(500), true, { difficulty: 1 }, foe, 0);
    expect(one).toMatchObject({ taken: 0, next: { stars: 1, turn: 1 } });
    const two = answer(one.next, false, { difficulty: 1 }, foe, 0);
    expect(two).toMatchObject({ taken: 0, next: { stars: 0, streak: 0 } });
    expect(answer(two.next, true, { difficulty: 1 }, foe, 0).taken).toBe(15);
    const safe = cast({ ...two.next, stars: 2 }, 'guard').next;
    expect(canUse({ ...safe, stars: 5 }, 'guard')).toBe(false);
    expect(answer(safe, true, { difficulty: 1 }, foe, 0)).toMatchObject({ taken: 0, blocked: true, next: { shield: false } });
  });

  test('逾時只被打一次，不影響連對；星星不足不能放技能；連對給得比較多但有上限', () => {
    const late = timeout({ ...newDuel(500), streak: 2, stars: 1 }, foe);
    expect(late).toMatchObject({ taken: 10, next: { streak: 2, stars: 1, answered: 0 } });
    expect(answer(late.next, false, { difficulty: 1 }, foe, 0).taken).toBe(0);
    expect(cast(late.next, 'breath')).toMatchObject({ dealt: 0, next: { stars: 1 } });
    expect(answer(late.next, true, { difficulty: 1 }, foe, 0).next.stars).toBe(3);
    expect(answer({ ...late.next, stars: 5 }, true, { difficulty: 1 }, foe, 0).next.stars).toBe(5);
    expect(cast({ ...late.next, stars: 5, foeHp: 3 }, 'combo')).toMatchObject({ dealt: 3, next: { foeHp: 0, stars: 0 } });
  });

  test('銘文隨命中補回，血量歸零才完整', () => {
    const shown = (hp: number) => inscriptionOf('石磨鎮水磨之牛', hp, 100).filter((c) => c.known).length;
    expect([shown(100), shown(1), shown(0)]).toEqual([3, 6, 7]);
  });

  test('打亂選項後答案仍指向同一個選項；題庫抽完也能繼續', () => {
    for (let i = 0; i < 40; i++) {
      const s = shuffleChoices(['甲', '乙', '丙', '丁'], 2, Math.random);
      expect(s.choices[s.answer]).toBe('丙');
    }
    expect(shuffleChoices(['甲', '乙', '以上皆是'], 2, Math.random).answer).toBe(2);
    expect(draw(pool, new Set(pool.map((q) => q.id)), 3, Math.random)).toBeDefined();
  });
});

test('smoke：每個地點、每個年級的測繪題都有四個不同選項與唯一答案', () => {
  const k = kingdomSchema.parse(json('src/content/maps/kingdom.json'));
  for (const stop of k.regions.flatMap((r) => r.stops)) {
    for (let grade = 3; grade <= 7; grade++) {
      const q = surveyQuestion(k, k.center, stop, grade, Math.random);
      expect([stop.name, grade, new Set(q.choices).size]).toEqual([stop.name, grade, 4]);
      expect(q.explanation).toContain(q.choices[q.answer]!.replace(/ .*/, ''));
    }
  }
});
