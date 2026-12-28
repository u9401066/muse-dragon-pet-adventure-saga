import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { englishWords, isSea, readingSchema, SEA_RULES } from '../src/content/schema.ts';
import { artIndex, bankIndex, catalogIndex, indexOf, LISTS, sizeIndex } from '../scripts/list-content.ts';
import { seaOpen, shelf } from '../src/engine/library.ts';
import { savePacks } from '../src/ui/packs.ts';
import { spoken } from '../src/ui/voice.ts';
import { defaultSave } from '../src/save/types.ts';

const dir = 'src/content/readings/';
const all = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => ({ f, r: readingSchema.parse(JSON.parse(readFileSync(dir + f, 'utf-8'))) })) : [];

describe('書庫短篇', () => {
  test('載入清單是最新的（bun run content）', () => { for (const d of LISTS) expect(readFileSync(`src/content/${d}/index.ts`, 'utf-8')).toBe(indexOf(d)); expect(readFileSync('src/content/banks.ts', 'utf-8')).toBe(bankIndex()); expect(readFileSync('src/content/catalog.ts', 'utf-8') === catalogIndex(), '章節與任務的目錄過期了，執行 bun run content').toBe(true); expect(readFileSync('src/ui/art-list.ts', 'utf-8')).toBe(artIndex()); expect(readFileSync('assets/maps/station-fit/sizes.ts', 'utf-8')).toBe(sizeIndex()); });
  test('手札同時夾三張沒讀過的，先給自己的程度，讀完就換下一張', () => {
    const make = (grade: number, n: number) => ({ readingId: `r${grade}-00${n}`, grade, questions: [{ id: `${grade}-${n}-a` }, { id: `${grade}-${n}-b` }] });
    const books = [make(5, 1), make(3, 1), make(3, 2), make(3, 3), make(3, 4)], none = { seen: {}, wrongBook: [] };
    expect(shelf(books, 3, none).fresh.map((r) => r.readingId)).toEqual(['r3-001', 'r3-002', 'r3-003']);
    const later = shelf(books, 3, { seen: { '3-1-a': 1 }, wrongBook: ['3-1-b'] });
    expect(later.fresh.map((r) => r.readingId)).toEqual(['r3-002', 'r3-003', 'r3-004']);
    expect(later.read.map((r) => r.readingId)).toEqual(['r3-001']);
    expect(shelf(books, 5, none).fresh[0]!.readingId).toBe('r5-001');
  });
  test('檔名就是編號，標題與編號不重複', () => {
    for (const { f, r } of all) expect(f).toBe(`${r.readingId}.json`);
    expect(new Set(all.map((x) => x.r.readingId)).size).toBe(all.length);
    expect(new Set(all.map((x) => x.r.title)).size).toBe(all.length);
  });
  test('沒有兩篇共用大段相同文字', () => {
    const seen = new Map<string, string>();
    for (const { r } of all) for (const s of new Set(r.text.split(/[。！？\n]/).filter((x) => x.length >= 18))) {
      expect(seen.get(s) ?? r.readingId).toBe(r.readingId);
      seen.set(s, r.readingId);
    }
  });
});

describe('海語讀物', () => {
  const sea = all.map((x) => x.r).filter(isSea), first = sea.find((r) => r.readingId === 's3-001')!;
  const issues = (r: object) => { const x = readingSchema.safeParse(r); return x.success ? [] : x.error.issues.map((i) => i.message); };
  test('三、五年級各 12 篇，字數以英文計', () => {
    for (const g of [3, 5]) expect(sea.filter((r) => r.grade === g).length).toBeGreaterThanOrEqual(12);
    for (const r of sea) { const n = englishWords(r.text), rule = SEA_RULES[r.grade]!; expect(n).toBeGreaterThanOrEqual(rule.min); expect(n).toBeLessThanOrEqual(rule.max); }
    expect(englishWords("Mop's fish isn't here. — Day 2")).toBe(6);
  });
  test('格式會擋下：沒有對照、引用不在文章裡、題目用錯語言、釋義只是字的一部分', () => {
    expect(issues(first)).toEqual([]);
    expect(issues({ ...first, translation: undefined }).join()).toContain('中文對照');
    expect(issues({ ...first, translation: '只有一段' }).join()).toContain('段落數');
    expect(issues({ ...first, questions: first.questions.map((q) => ({ ...q, explanation: '船長說 “I like cats.”。' })) }).join()).toContain('不在文章裡');
    expect(issues({ ...first, questions: first.questions.map((q) => ({ ...q, prompt: 'Who is Mop?' })) }).join()).toContain('用中文問');
    expect(issues({ ...first, glossary: [...first.glossary, { word: 'wak', meaning: '半個字' }] }).join()).toContain('wak');
    expect(issues({ ...all.find((x) => !isSea(x.r))!.r, translation: '多的' }).join()).toContain('中文對照');
  });
  test('題目不能靠選項長短或位置猜中', () => {
    const qs = sea.flatMap((r) => r.questions), longest = qs.filter((q) => q.choices.every((c, i) => i === q.answer || c.length < q.choices[q.answer]!.length));
    expect(longest.length / qs.length).toBeLessThan(0.35);
    for (const i of [0, 1, 2, 3]) expect(qs.filter((q) => q.answer === i).length / qs.length).toBeGreaterThan(0.18);
  });
  test('海語不出戲（小註寫真實世界，不算）：給孩子看的字不說英文、英語、單字、文法', () => {
    for (const { remark: _, ...r } of sea) expect(`${r.readingId} ${JSON.stringify(r).match(/英文|英語|單字|文法|臺灣/)?.[0] ?? ''}`).toBe(`${r.readingId} `);
  });
  test('去過三燈港就撿得到，從第一篇開始；沒去過海邊還看不到', () => {
    expect(seaOpen({ explored: { millstone: [] } })).toBe(false);
    expect(seaOpen({ explored: { 'three-lamps-harbor': [[9, 2]] } })).toBe(true);
    expect(shelf(sea, 3, { seen: {}, wrongBook: [] }).fresh[0]!.readingId).toBe('s3-001');
    expect(shelf(sea, 5, { seen: {}, wrongBook: [] }).fresh[0]!.readingId).toBe('s5-001');
  });
  test('讀錯的題記得是哪個年級的，翻開存檔時會一起下載', () => {
    const save = defaultSave('小騎士', 3); save.progress.wrongBook = ['read-s5-001-1'];
    expect(savePacks(save)).toContain('grade-5');
  });
  test('整篇念出來時一句一句排隊，一個字也不少', () => {
    const poem = spoken(sea.find((r) => r.readingId === 's5-010')!.text);
    expect(poem).toContain('No, It did not say a word to me.');
    expect(poem).toContain('This morning, on the quiet shore, I found one shoe.');
    expect(spoken('Hello, my friend! How are you?')).toEqual(['Hello, my friend! How are you?']);
    for (const r of sea) { const parts = spoken(r.text); expect(parts.reduce((n, p) => n + englishWords(p), 0)).toBe(englishWords(r.text)); for (const p of parts) expect(p.length).toBeLessThanOrEqual(200); }
  });
});
