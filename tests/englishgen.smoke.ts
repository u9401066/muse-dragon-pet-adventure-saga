/** Smoke：英語題產生器。每個選項都由 englishgen-judge.ts 的另一套判斷法重新檢查，恰好一個說得通 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { questionSchema } from '../src/content/schema.ts';
import { englishBatch, englishById, englishQuestion, englishSkills } from '../src/engine/englishgen.ts';
import { amount, clock, num, plain, read, tidy, wrongs } from './englishgen-judge.ts';

const SEEDS = 300;
const spread = (i: number): number => (i * 3331 + 17) % 1_000_000;
/** 題幹長度：中文一個字算 1，英文一個單字算 2，標點與數字不算 */
const size = (text: string): number => (text.match(/[\u4e00-\u9fff]/g)?.length ?? 0) + 2 * (text.match(/[A-Za-z][A-Za-z'-]*/g)?.length ?? 0);
const LIMIT: Record<number, number> = { 3: 60, 5: 100 };

const units = (JSON.parse(readFileSync('data/curriculum.json', 'utf-8')) as { subjects: { id: string; units: { id: string; grades: number[] }[] }[] }).subjects.find((s) => s.id === 'english')!.units;
const codes = (JSON.parse(readFileSync('data/curriculum-map.json', 'utf-8')) as { subject: string; grade: number; code: string }[]).filter((e) => e.subject === '英語文');
const idPattern = new RegExp((JSON.parse(readFileSync('data/question-schema.json', 'utf-8')) as { $defs: { question: { properties: { id: { pattern: string } } } } }).$defs.question.properties.id.pattern);
/** 題目裡不該出現的說法、簡體字和異體字 */
const BANNED = /單元|年級|學科|这|们|为|说|个|台湾|湿|污|着|裏|爲|視頻|質量|打印|NaN|undefined|null/;

describe('判斷法自己先驗一遍', () => {
  test('讀得懂正確的句子，擋得住不合文法的句子', () => {
    for (const [en, zh] of [['My sister eats noodles every day.', '我妹妹每天吃麵。'], ['Did your father wash the car yesterday?', '你爸爸昨天有洗車嗎？'], ['The boy is not happy.', '那個男孩不開心。'], ['There are three knives on the table.', '桌子上有 3 把刀子。'], ["My uncle's hat is new.", '我叔叔的帽子是新的。']] as const) expect(plain(read(en)!)).toBe(plain(zh));
    for (const bad of ['My sister eat noodles every day.', 'Did your father washed the car yesterday?', 'The boy not is happy.', 'There is three knives on the table.', 'My uncle hat is new.', 'my uncle is tired.', 'He eats every day noodles.', 'We are play soccer now.', 'She sings songs yesterday.']) expect([bad, read(bad)]).toEqual([bad, null]);
    expect([num('nine hundred and forty-two'), num('two thousand and five'), num('twoty'), clock('ten twenty-five'), clock("twelve o'clock")]).toEqual([942, 2005, NaN, 625, 0]);
    expect([amount('an egg'), amount('a egg'), amount('two mouses')]).toEqual(['1蛋', null, null]);
    expect(["Where's my hat?", 'Wheres my hat?', 'Ben likes pears, grapes, and lemons.', 'Ben likes, pears grapes and lemons.'].map(tidy)).toEqual([true, false, true, false]);
  });
});

for (const grade of [3, 5]) {
  describe(`smoke：${grade} 年級英語出題`, () => {
    test('技能夠多，單元與代碼都在課綱裡', () => {
      const skills = englishSkills(grade);
      expect(skills.length).toBeGreaterThanOrEqual(grade === 3 ? 14 : 18);
      expect(new Set(skills.map((s) => s.id)).size).toBe(skills.length);
      for (const s of skills) {
        expect([s.id, /^[a-z]+$/.test(s.id), s.difficulties]).toEqual([s.id, true, [1, 2, 3]]);
        expect([s.id, units.some((u) => u.id === s.unitId && u.grades.includes(grade))]).toEqual([s.id, true]);
        for (const c of s.codes) expect([s.id, c, codes.some((e) => e.code === c && e.grade === grade)]).toEqual([s.id, c, true]);
      }
    });

    for (const s of englishSkills(grade)) for (const d of s.difficulties) {
      test(`${s.name} 難度 ${d}：恰好一個選項說得通`, () => {
        const bad: string[] = [], seen = new Set<string>(), where = [0, 0, 0, 0];
        for (let i = 0; i < SEEDS; i++) {
          const q = englishQuestion(grade, s.id, d, spread(i)), all = [q.prompt, ...q.choices!, q.explanation].join('\n'), data = /°C|由左到右|: .+\n.+: |第一節/.test(q.prompt);
          seen.add(`${q.prompt}|${q.choices![q.answer as number]}`); where[q.answer as number]!++;
          bad.push(...wrongs(grade, s.id, q));
          if (q.choices!.length !== 4 || new Set(q.choices).size !== 4) bad.push(`選項重複：${q.choices!.join('|')}`);
          if (BANNED.test(all)) bad.push(`用詞不對：${BANNED.exec(all)![0]}：${all}`);
          if (s.id === 'lost' && /stop|help|bridge|river|boat|ship|lamp|橋|河|船|燈|救/i.test(all)) bad.push(`碰到主線的情境：${all}`);
          if (size(q.prompt) > (data && grade === 5 ? 120 : LIMIT[grade]!)) bad.push(`太長 ${size(q.prompt)}：${q.prompt}`);
          if (/ {2}|[\u4e00-\u9fff][A-Za-z0-9]|[A-Za-z0-9][\u4e00-\u9fff]|。。|\.。|在在/.test(all)) bad.push(`空格或標點不對：${all}`);
          if (!questionSchema.safeParse(q).success || !idPattern.test(q.id)) bad.push(`格式不合：${q.id}`);
        }
        expect(bad.slice(0, 5)).toEqual([]);
        expect(seen.size).toBeGreaterThanOrEqual(40);
        expect(Math.min(...where)).toBeGreaterThan(SEEDS * 0.15); // 正解位置分散
      });
    }
  });
}

describe('edge：題號還原與不存在的題目', () => {
  test('同一個種子永遠同一題，由題號可以還原整題', () => {
    for (const grade of [3, 5]) for (const s of englishSkills(grade)) for (const d of s.difficulties) for (const seed of [0, 7, 999, 1000, 999_999]) {
      const q = englishQuestion(grade, s.id, d, seed);
      expect(englishQuestion(grade, s.id, d, seed)).toEqual(q);
      expect(englishById(q.id)).toEqual(q);
    }
  });

  test('題庫裡的題號、寫法不同的題號、不存在的技能，都還原不出來', () => {
    for (const id of ['english-g3-hub-001', 'english-g3-gen-be-1-0007', 'english-g3-gen-be-1-7', 'english-g3-gen-be-4-007', 'english-g3-gen-none-1-007', 'english-g4-gen-be-1-007', 'math-g3-gen-be-1-007', '']) expect(englishById(id)).toBeUndefined();
    expect(englishSkills(4)).toEqual([]);
    expect(() => englishQuestion(3, 'be', 1, -1)).toThrow();
    expect(() => englishQuestion(4, 'be', 1, 1)).toThrow();
  });

  test('一次備好一疊，題號不重複，難度可以指定', () => {
    let n = 0;
    const rnd = () => (n = (n + 0.618034) % 1), pool = englishBatch(3, 2, rnd), hard = englishBatch(5, 1, rnd, [3]);
    expect(pool.length).toBe(englishSkills(3).length * 6);
    expect(new Set(pool.map((q) => q.id)).size).toBe(pool.length);
    expect(hard.length).toBe(englishSkills(5).length);
    expect(hard.every((q) => q.difficulty === 3)).toBe(true);
  });
});
