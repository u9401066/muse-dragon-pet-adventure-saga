/** Smoke／edge：回合規則、抽題、打亂選項、測繪題 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { kingdomSchema, questionFileSchema } from '../src/content/schema.ts';
import { answer, breath, draw, newDuel, shuffleChoices, timeout } from '../src/engine/duel.ts';
import { surveyQuestion } from '../src/engine/survey.ts';

const json = (path: string): unknown => JSON.parse(readFileSync(path, 'utf-8'));
const pool = questionFileSchema.parse(json('data/questions/math-grade3-hub.json')).questions;

describe('smoke：校銘戰', () => {
  test('全部答對會贏，全部答錯會退回營地', () => {
    let win = newDuel(95), lose = newDuel(95), turns = 0;
    const used = new Set<string>();
    while (win.foeHp > 0 && turns++ < 20) {
      const q = draw(pool, used, win.difficulty, Math.random);
      expect(used.has(q.id)).toBe(false);
      used.add(q.id);
      win = answer(win, true, q, 14, 0.2).next;
    }
    expect(win.foeHp).toBe(0);
    expect(turns).toBeWithin(4, 9);
    for (let i = 0; i < 10; i++) lose = answer(lose, false, { difficulty: 1 }, 14, 0).next;
    expect(lose.hp).toBe(0);
    expect(lose.difficulty).toBe(1);
  });

  test('逾時不影響連對；能量不足時龍息無效', () => {
    const d = answer(newDuel(50), true, { difficulty: 1 }, 14, 0).next;
    expect(timeout(d, 14)).toMatchObject({ streak: 1, answered: 1, hp: 93 });
    expect(breath(d)).toMatchObject({ damage: 0 });
    expect(breath({ ...d, energy: 100, streak: 5 }).combo).toBe(true);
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
