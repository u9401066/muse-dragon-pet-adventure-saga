/** 動手題（docs/practice.md）：每個年級、技能、程度各出三百題，答案要解得出來、只有一種，或把合理的答案都算對 */
import { expect, test } from 'bun:test';
import curriculum from '../data/curriculum.json';
import { TYPO3, TYPO5 } from '../src/engine/chinesegen-words.ts';
import { TYPO4, TYPO6, TYPO7 } from '../src/engine/chinesegen-words467.ts';
import { BIG_WORDS } from '../src/engine/englishgen-words467.ts';
import { BREATHS } from '../src/engine/breath.ts';
import { PAIRS3, PAIRS5, STEPS3, STEPS5, WORDS3, WORDS5 } from '../src/engine/hands-lines.ts';
import { WORDS4, WORDS6, WORDS7 } from '../src/engine/hands-lines467.ts';
import { EVENTS6, EVENTS7, PAIRS4, PAIRS6, PAIRS7, STEPS4, STEPS6, STEPS7 } from '../src/engine/hands-tables467.ts';
import { brief } from '../src/engine/duel-hand.ts';
import { hand, handById, handSkills, judge, valueOf, written, type Hand } from '../src/engine/hands.ts';
import { madeById } from '../src/engine/made.ts';
import { mathSkills } from '../src/engine/mathgen.ts';
import { apply, type GameAction } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { settleBatch } from '../src/save/server.ts';
import { defaultSave, type Subject } from '../src/save/types.ts';
import { content, foes, hardQuestions, handRound, handUnits, heartQuestions, missedIn, practiceQuestions, questionsFor, recalled } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';
import { calc as calc7, solved } from './mathgen-judge.ts';

const SUBJECTS: Subject[] = ['chinese', 'math', 'english', 'science', 'social'], GRADES = [3, 4, 5, 6, 7] as const, EACH = 300;
const ALL: Hand[] = SUBJECTS.flatMap((s) => GRADES.flatMap((g) => handSkills(s, g).flatMap((k) => ([1, 2, 3] as const).filter((d) => k.make[d].length).flatMap((d) => Array.from({ length: EACH }, (_, i) => hand(s, g, k.id, d, i * 3331 + 7)!)))));
type Of<K extends Hand['kind']> = Extract<Hand, { kind: K }>;
const only = <K extends Hand['kind']>(kind: K) => ALL.filter((h): h is Of<K> => h.kind === kind);

test('三到七年級的五科都有動手題，別的年級沒有；六種作答都出現', () => {
  for (const s of SUBJECTS) {
    for (const g of GRADES) { expect(handSkills(s, g).length, `${s} ${g}`).toBeGreaterThan(1); expect([1, 2, 3].filter((d) => !handSkills(s, g).some((k) => k.make[d as 1 | 2 | 3].length)), `${s} ${g}`).toEqual([]); }
    for (const g of [2, 8]) expect([handSkills(s, g).length, handUnits(s, g).length, handRound(s, g, null, [], 10).length], `${s} ${g}`).toEqual([0, 0, 0]);
  }
  for (const g of GRADES) expect([...new Set(ALL.filter((h) => h.id.includes(`-g${g}-`)).map((h) => h.kind))].sort(), `${g}`).toEqual(['line', 'match', 'number', 'order', 'tiles', 'typo']);
  expect([...new Set(ALL.map((h) => h.kind))].sort()).toEqual(['line', 'match', 'number', 'order', 'tiles', 'typo']);
});

test('題號還原得出同一題；正確答案判對、別的判錯；文字完整，單元有名字', () => {
  const units = new Set(curriculum.subjects.flatMap((s) => s.units.flatMap((u) => u.grades.map((g) => `${s.id}/${g}/${u.id}`))));
  for (const h of ALL) {
    expect(handById(h.id)?.hand, h.id).toEqual(h);
    for (const a of h.accept) expect(judge(h, a), `${h.id} ${a}`).toBe(true);
    for (const no of ['', '沒有這種答案', '987654']) expect(judge(h, no), h.id).toBe(false);
    const text = [written(h), h.shown, h.explanation].join();
    if (/undefined|NaN|Infinity|null|。。|」。」/.test(text) || !h.explanation) throw new Error(`${h.id} ${text}`);
    const [subject, g] = h.id.split('-') as [string, string];
    if (!units.has(`${subject}/${g.slice(1)}/${h.unitId}`)) throw new Error(`${h.id} 的單元 ${h.unitId} 不是這個年級的`);
    if (h.id.length > 80 || h.accept.some((a) => a.length > 400)) throw new Error(`${h.id} 太長，伺服器會退回`);
  }
});

test('題目夠多：同一種技能同一個程度很少重複', () => {
  const by = new Map<string, Set<string>>();
  for (const h of ALL) { const k = h.id.replace(/-\d+$/, ''); by.set(k, (by.get(k) ?? new Set()).add(h.kind === 'match' ? [...h.shown.split('\n')].sort().join() : written(h))); }
  expect([...by].filter(([, v]) => v.size < 30).map(([k, v]) => `${k} 只有 ${v.size} 種`)).toEqual([]);
});

/** 另外寫一個小計算機重算，不用出題程式自己的答案 */
const calc = (text: string): number => {
  const js = text.replace(/(\d+)又(\d+)\/(\d+)/g, '($1+$2/$3)').replace(/(?<![\d./)])(\d+)\/(\d+)/g, '($1/$2)').replace(/(\d+(?:\.\d+)?)%/g, '($1/100)').replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
  if (!/^[\d+\-*/(). ]+$/.test(js)) throw new Error(`看不懂：${text}`);
  return Number(new Function(`return ${js}`)());
};
test('輸入數字：答案打得出來，算式重算一樣，不同寫法都算對', () => {
  let checked = 0;
  for (const h of only('number')) {
    const [a] = h.accept as [string], v = valueOf(a)!;
    if (h.accept.length !== 1 || !(h.signed || v >= 0) || Math.abs(v) > 99_999_999 || !!h.signed !== h.id.startsWith('math-g7-')) throw new Error(`${h.id} ${a}`);
    const typed = a.replace(/^-/, '');
    if (h.form === 'plain' ? !/^\d{1,8}(\.\d{1,4})?$/.test(typed) || typed.length > 8 : !/^\d{1,4}\/\d{1,4}$/.test(typed) || Number.isInteger(v)) throw new Error(`${h.id} 打不出來：${a}`);
    const m = /^([\d+−×÷()./ 又]+) = ？$/.exec(h.prompt);
    if (m) { checked++; expect(calc(m[1]!), h.id + h.prompt).toBeCloseTo(v, 6); }
    if (/哪一種|下面|寫成(帶|假)分數/.test(h.prompt)) throw new Error(`${h.id} 沒有選項就答不出來：${h.prompt}`);
  }
  expect(checked).toBeGreaterThan(100);
  // 四、六年級與國一：每一題都用另一套只看題幹的解法重算
  const again = new Map([4, 6, 7].map((g) => [g, 0]));
  for (const h of only('number')) {
    const g = Number(/-g(\d)-/.exec(h.id)![1]);
    if (!again.has(g)) continue;
    const out = solved(g, mathSkills(g).filter((k) => k.unitId === h.unitId && k.id !== 'lost').map((k) => k.id), h.prompt, h.shown);
    if (!out.ok) throw new Error(`${h.id} 重算對不上（${out.hits} 種解法）：${h.prompt} ${h.shown}`);
    again.set(g, again.get(g)! + 1);
  }
  expect([...again.values()]).toEqual([900, 900, 900]);
  const half = { kind: 'number' as const, accept: ['6/4'] };
  expect(['3/2', '1 1/2', '6/4', '1.5', '1 2/4'].map((t) => judge(half, t))).toEqual([true, true, true, true, true]);
  expect(['2/3', '1/2', '11/2', '3/0', '1.50001', '1.', '-1.5', ' '].map((t) => judge(half, t))).toEqual(Array(8).fill(false));
  expect(judge({ kind: 'number', accept: ['0.3'] }, '0.30')).toBe(true);
  expect(['-3/2', '−3/2', '-1.5', '-1 1/2'].map((t) => judge({ kind: 'number', accept: ['-3/2'] }, t))).toEqual([true, true, true, true]);
  expect(['3/2', '-2/3', '--1.5', '-', '1.5-'].map((t) => judge({ kind: 'number', accept: ['-3/2'] }, t))).toEqual(Array(5).fill(false));
  expect(judge({ kind: 'number', accept: ['0'] }, '-0')).toBe(true);
});

test('數線：照題目重算出來的值，正好落在答案那一格', () => {
  const num = (t: string): number => Number(t.replace('−', '-'));
  for (const h of only('line')) {
    const lo = num(h.labels[0]![1]), hi = num(h.labels.at(-1)![1]), at = Number(h.accept[0]);
    if (h.n > 24 || h.labels.length > 6 || h.labels.some(([i]) => i === at)) throw new Error(`${h.id} 刻度不合理`);
    h.labels.forEach(([i, t]) => expect(num(t), h.id).toBeCloseTo(lo + (hi - lo) * i / h.n, 6));
    const q = h.prompt, p = (m: RegExpExecArray | null, f: (...x: string[]) => number) => (m ? f(...m.slice(1)) : undefined), sums = h.id.startsWith('math-g7-') ? (t: string) => calc7(t) : calc;
    /** 一格一格試，找出讓等式成立的 x */
    const root = (l: string, r: string): number => { const hit = Array.from({ length: h.n + 1 }, (_, i) => lo + (hi - lo) * i / h.n).filter((x) => Math.abs(calc7(l, { x }) - calc7(r, { x })) < 1e-9); if (hit.length !== 1) throw new Error(`${h.id} 有 ${hit.length} 個解`); return hit[0]!; };
    const want = p(/^在數線上點出 ?(.+?) ?的位置。$/.exec(q), sums) ?? p(/^(\d+) 個 (.+?) 合起來/.exec(q), (k, x) => Number(k) * calc(x)) ?? p(/^比 (.+?) (多|少) (.+?) 的數/.exec(q), (a, w, b) => Number(a) + (w === '多' ? 1 : -1) * Number(b)) ?? p(/^(.+?) 的 (\d+) 倍在/.exec(q), (a, k) => calc(a) * Number(k)) ?? p(/^(.+?) 的答案在哪裡/.exec(q), sums)
      ?? p(/^(\d+)：(\d+) 的比值/.exec(q), (a, b) => Number(a) / Number(b)) ?? p(/^(\d+) 的 (.+?)% 在/.exec(q), (a, b) => Number(a) * Number(b) / 100) ?? p(/在 0，.+在 (\d+)。茶亭把這段路分成 (\d+)：(\d+)，/.exec(q), (all, a, b) => { const x = Array.from({ length: h.n + 1 }, (_, i) => Number(all) * i / h.n).find((t) => Math.abs(t * Number(b) - (Number(all) - t) * Number(a)) < 1e-6); return x ?? Number.NaN; })
      ?? p(/^(.+?) 的相反數在/.exec(q), (a) => -num(a)) ?? p(/^A 點是 (.+?)，B 點是 (.+?)。A 和 B 的正中間/.exec(q), (a, b) => { const x = Array.from({ length: 41 }, (_, i) => -10 + i / 2).filter((t) => Math.abs(t - num(a)) === Math.abs(t - num(b))); return x.length === 1 ? x[0]! : Number.NaN; }) ?? p(/^和 (.+?) 的距離是 (\d+)，而且比 .+? (大|小)的數/.exec(q), (a, d, w) => Array.from({ length: 81 }, (_, i) => i - 40).find((t) => Math.abs(t - num(a)) === Number(d) && (w === '大' ? t > num(a) : t < num(a)))!) ?? p(/^解方程式 (.+?) = (.+?)，x 在哪裡/.exec(q), root);
    if (want === undefined) throw new Error(`沒有重算到：${q}`);
    expect(lo + (hi - lo) * at / h.n, `${h.id} ${q}`).toBeCloseTo(want, 6);
  }
});

test('錯字：只有答案那幾個字和正確的句子不同，說好的個數也對', () => {
  const right = [...TYPO3, ...TYPO4, ...TYPO5, ...TYPO6, ...TYPO7].map((row) => row.replace(/\[(.)\|.\]/g, '$1'));
  for (const h of only('typo')) {
    const at = h.accept[0]!.split(',').map(Number), whole = right.find((t) => t.length === h.text.length && [...t].every((c, i) => c === h.text[i] || at.includes(i)));
    if (!whole || at.some((i) => whole[i] === h.text[i]) || h.many && h.many !== at.length || /(安靜|小心|專心|高興|謙虛|詳細|謹慎|分明|不倦)的/.test(whole) || /他帶著帽子|叫我們種菜|枴杖|記得燒水|這出戲/.test(h.text)) throw new Error(`${h.id} ${h.text} ${h.accept}`);
  }
});

const uses = (tiles: readonly string[], picked: readonly string[]): boolean => { const left = [...tiles]; return picked.every((x) => { const i = left.indexOf(x); return i >= 0 && !!left.splice(i, 1); }); };
/** 把一串字切回一塊塊磚 */
const cut = (tiles: readonly string[], text: string, n: number): boolean => (text === '' ? n === 0 : n > 0 && tiles.some((t, i) => text.startsWith(t) && cut([...tiles.slice(0, i), ...tiles.slice(i + 1)], text.slice(t.length), n - 1)));
test('排詞語與拼字：每一種算對的排法都拼得出來，一開始的樣子不會剛好就是答案', () => {
  for (const h of only('tiles')) {
    const need = h.slots ?? h.tiles.length;
    for (const a of h.accept) if (h.gap ? !uses(h.tiles, a.split(' ')) || a.split(' ').length !== need : !cut(h.tiles, a, need)) throw new Error(`${h.id} 拼不出 ${a}`);
    if (h.accept.includes(h.tiles.join(h.gap)) || new Set(h.accept).size !== h.accept.length || h.tiles.length > 13) throw new Error(`${h.id} ${h.tiles}`);
    if (!h.hear) continue;
    // 關掉聲音時只看中文，也不能拼成另一個意思相同的字
    const zh = BIG_WORDS.find((w) => w.en === h.hear)!.zh;
    if (BIG_WORDS.some((w) => w.en !== h.hear && w.zh === zh && w.en.length === need && uses(h.tiles, [...w.en]))) throw new Error(`${h.id} 有兩個答案`);
    if (!h.hint?.includes(zh) || h.hint.includes(h.hear)) throw new Error(`${h.id} 的提示不對：${h.hint}`);
  }
});
test('例句表：每一種寫上去的排法都剛好用完全部詞語，逗號不會跑到句尾', () => {
  for (const row of [...WORDS3, ...WORDS4, ...WORDS5, ...WORDS6, ...WORDS7]) {
    const [text, more = ''] = row.split('|') as [string, string?], tiles = text.slice(0, -1).split('/'), all = tiles.map((_, i) => i + 1).join('');
    expect(text, row).toMatch(/[。？]$/);
    for (const way of more.replaceAll('~', '').split(',').filter(Boolean)) { expect([...way].sort().join(''), row).toBe(all); expect(way, row).not.toBe(all); expect(tiles[Number(way.at(-1)) - 1], row).not.toEndWith('，'); }
  }
});

test('先後與配對：每一項都不一樣，答案是完整的一種排法；配對表裡沒有兩邊都通的', () => {
  for (const h of [...only('order'), ...only('match')]) {
    const sides = h.kind === 'order' ? [h.items] : [h.left, h.right], n = sides[0]!.length, at = h.accept[0]!.split(',').map(Number);
    if (sides.some((x) => x.length !== n || new Set(x).size !== n) || [...at].sort((a, b) => a - b).join() !== Array.from({ length: n }, (_, i) => i).join()) throw new Error(`${h.id} ${JSON.stringify(sides)}`);
    if (n < 3 || at.every((x, i) => x === i)) throw new Error(`${h.id} 一開始就排好了`);
    if (h.kind === 'match') expect(h.shown, h.id).toBe(h.left.map((l, i) => `${l}：${h.right[at[i]!]}`).join('\n'));
  }
  for (const g of [PAIRS3, PAIRS4, PAIRS5, PAIRS6, PAIRS7].flatMap((p) => Object.values(p)).flat()) { const lefts = g.rows.flatMap((row) => row.split('=')[1]!.split(',')); expect(new Set(lefts).size, g.ask).toBe(lefts.length); expect(new Set(g.rows.map((row) => row.split('=')[0])).size, g.ask).toBe(g.rows.length); }
});

test('動手題不會漏進只認得四選一的地方', () => {
  const ids = SUBJECTS.flatMap((s) => GRADES.flatMap((g) => ALL.filter((h) => h.id.startsWith(`${s}-g${g}-`)).filter((_, i) => i % 300 === 0).map((h) => h.id)));
  expect(ids.length).toBeGreaterThan(40);
  for (const id of ids) expect(madeById(id), id).toBeUndefined();
  const pools = [
    ...foes.flatMap((f) => [...questionsFor(f, {}, ids), ...recalled(f, {})]), ...BREATHS.flatMap((b) => GRADES.flatMap((g) => [0, 1, 2].flatMap((layer) => heartQuestions(b, layer, 0, g, {})))), ...GRADES.flatMap((g) => hardQuestions(g, {})),
    ...SUBJECTS.flatMap((s) => GRADES.flatMap((g) => (['all', 'bank', 'made', 'lost', 'heard'] as const).flatMap((k) => practiceQuestions(s, g, null, k)))),
  ];
  expect(pools.length).toBeGreaterThan(1000);
  expect(pools.filter((q) => q.id.includes('-gen-hand-')).map((q) => q.id)).toEqual([]);
});

test('錯題本：答錯會記、看得到題目和答案、下一回會再出現，答對就劃掉；不給經驗和金幣', () => {
  const now = new Date('2026-12-25T00:00:00Z'), s = defaultSave(now.toISOString()), act = (save: typeof s, a: GameAction) => apply(save, a, now, content);
  for (const kind of ['number', 'line', 'typo', 'tiles', 'order', 'match'] as const) {
    const h = only(kind)[0]!, m = handById(h.id)!, bad = act(s, { type: 'hand', id: h.id, text: '0' });
    expect(bad.save.progress.wrongBook).toEqual([h.id]);
    expect(missedIn(bad.save.progress.wrongBook)[0]).toMatchObject({ prompt: written(h), right: h.shown, explanation: h.explanation });
    // 存檔格式沒有變，讀得回來
    expect(parseSave(JSON.parse(JSON.stringify(bad.save))).progress.wrongBook).toEqual([h.id]);
    expect(handRound(m.subject, m.grade, null, bad.save.progress.wrongBook, 10).map((x) => x.id)).toContain(h.id);
    const good = act(bad.save, { type: 'hand', id: h.id, text: h.accept[0]! });
    // 在戰鬥裡答對，和平常的題目一樣有經驗
    expect(act(bad.save, { type: 'hand', id: h.id, text: h.accept[0]!, duel: true }).gains.xp).toBeGreaterThan(0);
    expect([good.save.progress.wrongBook, good.save.progress.seen, good.gains.xp, good.gains.coins, good.gains.berries]).toEqual([[], {}, 0, 0, 0]);
    // 動手題不能當選擇題或聽寫送，選擇題也不能當動手題送
    for (const a of [{ type: 'answer', id: h.id, choice: -1 }, { type: 'dictate', id: h.id, text: h.accept[0]! }] as const) expect(act(s, a).save.progress).toEqual(s.progress);
  }
  // 伺服器收得下最長的作答，自己重新判一次
  const long = [...ALL].sort((a, b) => b.accept[0]!.length - a.accept[0]!.length)[0]!, out = settleBatch(s, { id: 'b1', actions: [{ type: 'hand', id: long.id, text: long.accept[0]! }] }, now, content);
  expect([out.refused, out.save.progress.wrongBook, out.save.progress.subjects[handById(long.id)!.subject].correct]).toEqual([[null], [], 1]);
  const q = practiceQuestions('math', 3, null, 'bank')[0]!;
  expect(act(s, { type: 'hand', id: q.id, text: '1' }).save.progress).toEqual(s.progress);
  // 技能改名或舊版的題號找不到時，錯題本略過，不會壞掉
  expect(missedIn(['math-g3-gen-hand-gone-1-007', 'math-g8-gen-hand-number-1-007'])).toEqual([]);
});

test('一回十題、題目不重複，寫錯的最多放回三題，也可以只練一個單元', () => {
  for (const s of SUBJECTS) for (const g of GRADES) {
    const mine = ALL.filter((h) => h.id.startsWith(`${s}-g${g}-`)), wrong = mine.filter((_, i) => i % 97 === 0).map((h) => h.id), round = handRound(s, g, null, wrong, 10);
    expect([round.length, new Set(round.map((h) => h.shown)).size >= 8, round.filter((h) => wrong.includes(h.id)).length], `${s} ${g}`).toEqual([10, true, 3]);
    for (const u of handUnits(s, g)) { const one = handRound(s, g, u, [], 10); expect(one.length, `${s} ${g} ${u}`).toBeGreaterThanOrEqual(5); expect(one.every((h) => h.unitId === u)).toBe(true); }
  }
});

test('先後表：每一步都不同；歷史大事的年分由早到晚、寫給孩子看的年分和排序用的一致', () => {
  for (const row of [STEPS3, STEPS4, STEPS5, STEPS6, STEPS7].flatMap((t) => Object.values(t)).flat()) {
    const [unit, ask, list, why, ...rest] = row.split('|'), all = list!.split('/');
    if (!unit || !ask || !why || rest.length || all.length < 3 || new Set(all).size !== all.length) throw new Error(row);
  }
  for (const table of [EVENTS6, EVENTS7]) {
    const years = table.map((row) => { const [at, told] = row.split('|') as [string, string]; expect(told, row).toStartWith(`${at} 年`); return Number(at); });
    expect(years).toEqual([...new Set(years)].sort((a, b) => a - b));
  }
});

test('年代與民國：把題目上的每一項換成數字重排，順序和答案一樣', () => {
  const start = (t: string): number => {
    const era = /^西元(前)? (\d+) (年|世紀)$/.exec(t), roc = /^民國(前)? (\d+) 年，/.exec(t);
    // 世紀換成那一百年的正中間，比較時不會碰到邊界
    if (era) { const n = Number(era[2]), v = era[3] === '世紀' ? n * 100 - 50 : n; return era[1] ? -v : v; }
    return roc ? (roc[1] ? 1912 - Number(roc[2]) : 1911 + Number(roc[2])) : Number.NaN;
  };
  let seen = 0;
  for (const h of only('order')) {
    const at = h.items.map(start);
    if (at.some(Number.isNaN)) continue;
    seen++;
    const sorted = h.accept[0]!.split(',').map((i) => at[Number(i)]!);
    if (sorted.some((x, i) => i > 0 && x <= sorted[i - 1]!)) throw new Error(`${h.id} ${h.items}`);
  }
  expect(seen).toBeGreaterThan(200);
});

test('字數：國一的題幹、刻度和選項放得下手機；每一科都有放得進戰鬥的短題', () => {
  const LONG = { number: 90, line: 50, typo: 24, tiles: 60, order: 30, match: 40 } as const;
  for (const h of ALL) {
    if (h.prompt.length > LONG[h.kind] || h.explanation.length > 130) throw new Error(`${h.id} 太長（${h.prompt.length}、${h.explanation.length}）：${h.prompt}`);
    const cells = h.kind === 'order' ? h.items : h.kind === 'match' ? [...h.left, ...h.right] : h.kind === 'line' ? h.labels.map(([, t]) => t) : [], most = h.kind === 'line' ? 7 : 34;
    const over = cells.find((t) => t.length > most);
    if (over) throw new Error(`${h.id} 這一格太長：${over}`);
  }
  for (const s of SUBJECTS) for (const g of [5, 6, 7]) for (const d of [1, 2]) expect(ALL.some((h) => h.id.startsWith(`${s}-g${g}-`) && h.difficulty === d && brief(h)), `${s} ${g} ${d}`).toBe(true);
});
