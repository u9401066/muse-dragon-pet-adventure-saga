/** Smoke：英語題產生器。每個選項都由 englishgen-judge.ts 的另一套判斷法重新檢查，恰好一個說得通 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { questionSchema } from '../src/content/schema.ts';
import { englishBatch, englishById, englishQuestion, englishSkills } from '../src/engine/englishgen.ts';
import { amount, clock, num, plain, read, tidy } from './englishgen-judge.ts';
import { wrongs } from './englishgen-judge467.ts';

const SEEDS = 300;
const spread = (i: number): number => (i * 3331 + 17) % 1_000_000;
/** 題幹長度：中文一個字算 1，英文一個單字算 2，標點與數字不算 */
const size = (text: string): number => (text.match(/[\u4e00-\u9fff]/g)?.length ?? 0) + 2 * (text.match(/[A-Za-z][A-Za-z'-]*/g)?.length ?? 0);
const LIMIT: Record<number, number> = { 3: 60, 4: 80, 5: 100, 6: 110, 7: 120 };
/** 要讀一段文章的題目另外算：便條、短文（40–70 個字）、告示 */
const LONGER: Record<string, number> = { '3/note': 80, '5/passage': 160, '5/notice': 120, '4/read': 110, '4/have': 100, '6/read': 190, '7/read': 230 };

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

for (const grade of [3, 4, 5, 6, 7]) {
  describe(`smoke：${grade} 年級英語出題`, () => {
    test('技能夠多，單元與代碼都在課綱裡', () => {
      const skills = englishSkills(grade);
      expect(skills.length).toBeGreaterThanOrEqual(grade === 3 ? 14 : 15);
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
          if (size(q.prompt) > (LONGER[`${grade}/${s.id}`] ?? (data && grade >= 5 ? 120 : LIMIT[grade]!))) bad.push(`太長 ${size(q.prompt)}：${q.prompt}`);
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

describe('招牌、便條、短文、告示、接話', () => {
  /** 換掉會變的人名、數字和字，同一種情境看成一樣 */
  const scene: Record<string, (q: string) => string> = {
    '3/sign': (q) => /寫著：\n(.+)/.exec(q)?.[1] ?? '', '3/note': (q) => q.replace(/^.+\n(?=.+\n)/, '').split(' ').slice(0, 2).join(' ').replace(/^\w+ can$/, 'can'), '5/passage': (q) => q.split(' ').slice(0, 3).join(' '), '5/notice': (q) => q.split('\n')[0]!, '5/next': (q) => q.split('\n')[2]!.replace(/(ferry|bus|train|boat|glasses|eggs|plates|cups|deck|umbrella)|\b[A-Z][a-z]+day\b/g, '').split(' ').slice(0, 4).join(' '),
  };
  const drawn = (grade: number, skill: string) => ([1, 2, 3] as const).flatMap((d) => Array.from({ length: SEEDS }, (_, i) => englishQuestion(grade, skill, d, spread(i))));
  test('每一種至少十二個情境，解說都引用原文', () => {
    for (const [key, name] of Object.entries(scene)) {
      const [grade, skill] = key.split('/') as [string, string], all = drawn(Number(grade), skill);
      expect([key, new Set(all.map((q) => name(q.prompt)).filter(Boolean)).size >= 12]).toEqual([key, true]);
      expect(all.filter((q) => !/[A-Za-z]{2,}|\d:\d\d/.test(q.explanation)).map((q) => q.prompt)).toEqual([]);
    }
  });
  test('便條兩到四句、每句不超過八個字；短文四十到七十個字', () => {
    const count = (text: string) => text.match(/[A-Za-z][A-Za-z'-]*/g)?.length ?? 0;
    for (const q of drawn(3, 'note')) {
      const list = q.prompt.split('\n').slice(0, -2).filter((l) => !l.endsWith(',')).join(' ').match(/[^.!?]+[.!?]/g)!;
      expect([q.prompt, list.length >= 2 && list.length <= 4 && list.every((s) => count(s) <= 8)]).toEqual([q.prompt, true]);
    }
    for (const q of drawn(5, 'passage')) { const n = count(q.prompt.split('\n').slice(0, -1).join(' ')); expect([q.prompt, n >= 40 && n <= 70]).toEqual([q.prompt, true]); }
  });
});

describe('edge：題號還原與不存在的題目', () => {
  test('同一個種子永遠同一題，由題號可以還原整題', () => {
    for (const grade of [3, 4, 5, 6, 7]) for (const s of englishSkills(grade)) for (const d of s.difficulties) for (const seed of [0, 7, 999, 1000, 999_999]) {
      const q = englishQuestion(grade, s.id, d, seed);
      expect(englishQuestion(grade, s.id, d, seed)).toEqual(q);
      expect(englishById(q.id)).toEqual(q);
    }
  });

  test('題庫裡的題號、寫法不同的題號、不存在的技能，都還原不出來', () => {
    for (const id of ['english-g3-hub-001', 'english-g3-gen-be-1-0007', 'english-g3-gen-be-1-7', 'english-g3-gen-be-4-007', 'english-g3-gen-none-1-007', 'english-g8-gen-be-1-007', 'math-g3-gen-be-1-007', '']) expect(englishById(id)).toBeUndefined();
    expect(englishSkills(8)).toEqual([]);
    expect(() => englishQuestion(3, 'be', 1, -1)).toThrow();
    expect(() => englishQuestion(8, 'be', 1, 1)).toThrow();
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
