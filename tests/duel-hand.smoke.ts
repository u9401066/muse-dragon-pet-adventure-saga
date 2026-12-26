import { describe, expect, test } from 'bun:test';
import '../src/ui/packs-all.ts'; // 插上出題程式，單獨跑這一檔才出得了題
import { brief, HAND, handFor, handTurn } from '../src/engine/duel-hand.ts';
import { answer, newDuel, steady } from '../src/engine/duel.ts';
import { handById, judge } from '../src/engine/hands.ts';
import { foeFileSchema } from '../src/content/schema.ts';
import foeJson from '../src/content/foes.json';

const SUBJECTS = ['chinese', 'math', 'english', 'science', 'social'] as const;
describe('戰鬥裡的動手題', () => {
  test('五科三種難度都出得了短題，題號找得回來，答案算對', () => {
    for (const grade of [5, 6, 7]) for (const subject of SUBJECTS) for (const want of [1, 2, 3] as const) for (let i = 1; i <= 40; i++) {
      const h = handFor(subject, grade, want, steady(i / 41));
      expect(h, `${subject} ${grade} ${want}`).toBeDefined();
      expect(brief(h!)).toBe(true);
      expect(handById(h!.id)?.subject).toBe(subject);
      expect(judge(h!, h!.accept[0]!)).toBe(true);
    }
  });
  test('四年級以下不出；出的回合不跟消失的知識撞在一起', () => {
    for (let i = 1; i < 50; i++) for (const lost of [0, 1, 2]) {
      for (const g of [3, 4]) expect(handTurn(g, lost, steady(i / 50))).toBe(-1);
      const t = handTurn(5, lost, steady(i / 50));
      expect(t).toBeGreaterThan(0); expect(t).not.toBe(lost);
    }
  });
  test('答對的力量是一倍半，答錯和平常一樣', () => {
    const rules = { power: 18, period: 4 }, d = newDuel(300);
    const plain = answer(d, true, { difficulty: 2 }, rules, 0), strong = answer(d, true, { difficulty: 2 }, rules, 0, HAND.power);
    expect(strong.dealt).toBe(Math.round(plain.dealt * HAND.power));
    expect(answer(d, false, { difficulty: 2 }, rules, 0, HAND.power)).toEqual(answer(d, false, { difficulty: 2 }, rules, 0));
  });
  test('首領的證據剛好一樣是對的', () => {
    const foe = foeJson.foes[0]!, option = (item: string, right: boolean) => ({ item, right, reply: '牠想了想。' });
    const make = (options: unknown[]) => foeFileSchema.safeParse({ ...foeJson, foes: [{ ...foe, proofs: [{ stance: '舉起盾', ask: '要拿哪一樣給牠看？', options }] }] }).success;
    expect(make([option('a', true), option('b', false), option('c', false)])).toBe(true);
    expect(make([option('a', true), option('b', true), option('c', false)])).toBe(false);
  });
});
