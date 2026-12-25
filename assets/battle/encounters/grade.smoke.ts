import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { files } from '../../../src/content/banks.ts';
import { questionFileSchema } from '../../../src/content/schema.ts';
import { BREATH, breathOf } from '../../../src/engine/breath.ts';
import { difficultyRange, gradeLabel, mixedDraw, trialGrade } from '../../../src/engine/duel.ts';
import { KIND_SUBJECT } from '../../../src/engine/foe.ts';
import { CORE } from '../../../src/engine/growth.ts';
import { levelsOf } from '../../../src/engine/hearts.ts';
import '../../../src/ui/packs-all.ts';
import { foes, heartFoe, heartQuestions, hearts, hardQuestions, lookup, questionsFor } from '../../../src/ui/content.ts';

const grades = new Map<string, number>();
for (const file of files) {
  const bank = questionFileSchema.parse(file);
  for (const q of bank.questions) grades.set(q.id, bank.grade);
}
const gradeOf = (id: string) => grades.get(id) ?? Number(/^[a-z]+-g(\d)-gen-/.exec(id)?.[1]);
const subjectOf = (id: string) => lookup(id)?.subject;

test('每種失名者都標實際題庫年級，題目和氣息對得上', () => {
  expect(gradeLabel(3)).toBe('三年級題');
  expect(gradeLabel(5)).toBe('五年級題');
  for (const f of foes) {
    const deck = questionsFor(f, {}).filter(q => q.type === 'choice' && q.status === 'published');
    expect(new Set(deck.map(q => gradeOf(q.id))), f.id).toEqual(new Set([f.level]));
    expect(new Set(deck.map(q => subjectOf(q.id))), f.id).toEqual(new Set([KIND_SUBJECT[f.kind]]));
    expect(difficultyRange(deck)).toBe('基礎到進階');
    expect(difficultyRange(deck.filter(q => q.difficulty <= 2))).toBe('基礎、中等');
  }
});

test('三層心石試煉依玩家篇幅標示年級，不借用守門者的年級', () => {
  for (const grade of [3, 4, 5, 6, 7]) for (const { breath } of hearts) for (const won of [0, 1]) for (const layer of [0, 1, 2]) {
    const deck = heartQuestions(breath, layer, won, grade, {});
    expect(breathOf(heartFoe(breath, layer, won).kind)).toBe(breath);
    expect(new Set(deck.map(q => gradeOf(q.id)))).toEqual(new Set([trialGrade(grade)]));
    expect(new Set(deck.map(q => subjectOf(q.id)))).toEqual(new Set([BREATH[breath].subject]));
    expect(new Set(deck.map(q => q.difficulty))).toEqual(new Set(levelsOf(layer, won)));
  }
});

test('解咒每輪五科不重複，跨輪不連抽同科，整副用完前不重複出題', () => {
  for (const grade of [3, 5]) {
    const deck = hardQuestions(grade, {});
    expect(new Set(deck.map(q => gradeOf(q.id)))).toEqual(new Set([trialGrade(grade)]));
    expect(difficultyRange(deck)).toBe('進階');
    const next = mixedDraw(deck, subjectOf, () => 0);
    const ids = deck.map(() => next(1).id), subjects = ids.map(subjectOf);
    expect(new Set(ids).size).toBe(deck.length);
    for (let i = 0; i < ids.length; i += 5) {
      expect(new Set(subjects.slice(i, i + 5))).toEqual(new Set(CORE));
      if (i) expect(subjects[i]).not.toBe(subjects[i - 1]);
    }
    expect(subjectOf(next(1).id)).not.toBe(subjects.at(-1));
  }
});

test('戰鬥外不寫年級，只有「困難」；年級進了戰鬥才看得到', () => {
  for (const file of ['src/ui/world/ZoneScene.ts', 'src/ui/App.tsx', 'assets/battle/encounters/Challenge.tsx', 'assets/battle/encounters/RoadEncounter.tsx']) {
    const code = readFileSync(file, 'utf-8');
    expect(code.includes('gradeLabel'), file).toBe(false);
    expect(code.includes('太難'), file).toBe(false);
  }
  expect(readFileSync('src/ui/BattlePanel.tsx', 'utf-8')).toContain('className="exam"');
});
