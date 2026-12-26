/** Smoke：國語題產生器。答案由這裡另寫的判斷方法，從題幹和選項重新推出來，不使用出題程式的變數；人工資料表也在這裡逐筆核對 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { questionSchema, type Question } from '../src/content/schema.ts';
import { chineseBatch, chineseById, chineseQuestion, chineseSkills } from '../src/engine/chinesegen.ts';
import * as W from '../src/engine/chinesegen-words.ts';
import * as L from '../src/engine/chinesegen-lines.ts';
import * as N from '../src/engine/chinesegen-lines467.ts';
import * as V from '../src/engine/chinesegen-words467.ts';
import { JUDGE467 } from './chinesegen-judge467.ts';

const SEEDS = 300;
const LIMIT: Record<number, number> = { 3: 60, 4: 100, 5: 100, 6: 130, 7: 140 };
/** 每種技能每個難度至少要有這麼多種考點（換人名、換選項不算） */
const KINDS = 40;
const spread = (i: number): number => (i * 3331 + 17) % 1_000_000;
const HOLE = '（　）';

// ── 把資料表整理成「正確用法」的查詢表 ─────────────────────────────

const splitAt = (s: string, by: string): [string, string] => { const i = s.indexOf(by); return [s.slice(0, i), s.slice(i + by.length)]; };
const fill = (text: string, list: readonly string[]): string => { let i = 0; return text.replaceAll(HOLE, () => list[i++] ?? '？？'); };
const glyphRows = (rows: readonly string[]) => rows.map((row) => row.split('|').map((g) => { const [c, w] = splitAt(g, '='); return { c, words: w.split(',') }; }));
const wordSet = (rows: readonly string[]) => new Set(glyphRows(rows).flat().flatMap((g) => g.words));
const GLYPHS: Record<number, Set<string>> = { 3: wordSet(W.GLYPH3), 5: wordSet(W.GLYPH5), 4: wordSet(V.GLYPH4), 6: wordSet(V.GLYPH6), 7: wordSet(V.GLYPH7) };
/** 「字/詞」→ 讀音 */
const soundMap = (rows: readonly string[]) => new Map(rows.flatMap((row) => row.slice(2).split('|').flatMap((g) => { const [z, w] = splitAt(g, '='); return w.split(',').map((x) => [`${row[0]}/${x}`, z] as const); })));
const SOUNDS: Record<number, Map<string, string>> = { 3: soundMap(W.SOUND3), 5: soundMap(W.SOUND5), 4: soundMap(V.SOUND4), 6: soundMap(V.SOUND6), 7: soundMap(V.SOUND7) };
const ROOT = new Map<string, string>([
  ...W.LOOKALIKE3.flatMap((row) => { const [part, rest] = splitAt(row, ':'), [own, odd] = splitAt(rest, '/'), o = [...odd]; return [...[...own].map((c) => [c, part] as const), ...o.flatMap((c, i) => (i % 2 ? [] : [[c, o[i + 1]!] as const]))]; }),
  ...W.RADICAL3.map((row) => [row[0]!, [...row][1]!] as const),
]);
const REST = new Map(W.RADICAL3.map((row) => [row[0]!, Number(/:(\d+)/.exec(row)![1])]));
const MEASURES = new Map(W.MEASURE3.map((row) => { const [name, rest] = splitAt(row, '='), [ok, no] = rest.split('/'); return [name, { ok: ok!.split(','), no: no!.split(',') }]; }));
/** 量詞對不對：對是 true，錯是 false；表裡沒有寫的搭配不可以出現 */
const measured = (m: string, name: string): boolean => { const t = MEASURES.get(name)!; if (!t.ok.includes(m) && !t.no.includes(m)) throw new Error(`沒查過的搭配：${m}${name}`); return t.ok.includes(m); };
const pairs = (rows: readonly string[], k: 1 | 2) => new Set(rows.map((row) => { const p = row.split('/'); return `${p[0]}、${p[k]}`; }));
const ANTI: Record<number, Set<string>> = { 3: pairs(W.OPPOSITE3, 1), 5: pairs(W.OPPOSITE5, 1), 4: pairs(V.OPPOSITE4, 1), 6: pairs(V.OPPOSITE6, 1) }, NEAR: Record<number, Set<string>> = { 3: pairs(W.OPPOSITE3, 2), 5: pairs(W.OPPOSITE5, 2), 4: pairs(V.OPPOSITE4, 2), 6: pairs(V.OPPOSITE6, 2) };
const typoRows = (rows: readonly string[]) => rows.map((row) => ({ good: row.replace(/\[(.)\|.\]/g, '$1'), marks: [...row.matchAll(/\[(.)\|(.)\]/g)].map((m) => [m[1]!, m[2]!] as const) }));
const TYPOS: Record<number, ReturnType<typeof typoRows>> = { 3: typoRows(W.TYPO3), 5: typoRows(W.TYPO5), 4: typoRows(V.TYPO4), 6: typoRows(V.TYPO6), 7: typoRows(V.TYPO7) };
/** 同樣長度的句子差幾個字 */
const gap = (a: string, b: string) => { const x = [...a], y = [...b]; return x.length === y.length ? x.filter((c, i) => c !== y[i]).length : 99; };
const nearest = (g: number, text: string) => [...TYPOS[g]!].sort((a, b) => gap(a.good, text) - gap(b.good, text))[0]!;
const JOINS = new Map([...L.JOIN3, ...L.JOIN5, ...N.JOIN4, ...N.JOIN7].map((row) => { const [t, a, w] = row.split('|') as [string, string, string]; return [t.replaceAll('_', HOLE), { a, w: w.split(',') }]; }));
const TURNS = new Map(L.TURN3.map((row) => { const [when, so, but] = row.split('|') as [string, string, string]; return [when, { so: so.split(','), but: but.split(',') }]; }));
const IDIOMS = [...L.IDIOM5, ...N.IDIOM4, ...N.IDIOM6, ...N.IDIOM7].map((row) => { const [name, hole, mean, scene, no] = row.split('|') as [string, string, string, string, string]; return { name, c: hole[0]!, slips: [...hole.slice(2)], mean, scene, no: no.split(',') }; });
const RHETORIC = new Map(Object.entries(L.RHETORIC5).flatMap(([k, list]) => list.map((t) => [t, k] as const)));
const FACTS = new Set(L.FACT5.flatMap((x) => x.split('|')[0]!.split(','))), VIEWS = new Set(L.FACT5.flatMap((x) => x.split('|')[1]!.split(',')));
const USES = L.MARK5.map((x) => x.split('|') as [string, string, string]);
const ASKING = /[誰嗎呢]|哪[裡一]|什麼|為什|怎麼|幾|多少|還是|會不會|要不要|是不是|能不能|有沒有/;

// ── 小工具：時間、條件、線索 ─────────────────────────────

const clock = (s: string): number => { const m = /(上午|中午|下午) (\d+) 時/.exec(s)!; return (Number(m[2]) % 12) + (m[1] === '上午' ? 0 : 12); };
const clocks = (s: string): number[] => [...s.matchAll(/(上午|中午|下午) \d+ 時/g)].map((m) => clock(m[0]));
const nums = (s: string): number[] => [...s.matchAll(/\d+/g)].map((m) => Number(m[0]));
const best = (list: string[], v: (s: string) => number): string => list.reduce((a, b) => (v(b) > v(a) ? b : a));
const orders = <T,>(list: readonly T[]): T[][] => (list.length < 2 ? [[...list]] : list.flatMap((x, i) => orders(list.filter((_, k) => k !== i)).map((o) => [x, ...o])));
const SLOT: Record<string, number> = { 最: 0, 一: 0, 二: 1, 三: 2, 四: 3 };
/** 讀懂把字句、被字句：誰做的、誰承受、有沒有發生 */
function act(s: string): string {
  const t = s.replace(/[。「」]/g, ''), done = !/沒有|差一點/.test(t), x = t.replace(/沒有|差一點/g, '');
  for (const row of L.SWAP3) {
    const [p, v, q] = row.split('|') as [string, string, string];
    for (const [a, b] of [[p, q], [q, p]] as const) if ([`${a}${v}了${b}`, `${a}把${b}${v}了`, `${a}把${b}${v}`, `${b}被${a}${v}了`, `${b}被${a}${v}`].includes(x)) return `${a}>${b}:${done}`;
  }
  throw new Error(`讀不懂：${s}`);
}
/** 條件句：把「做到沒有、能不能」的四種情形全列出來，留下合乎規定的 */
const worlds = (rule: string): [boolean, boolean][] => ([[true, true], [true, false], [false, true], [false, false]] as [boolean, boolean][]).filter(([a, b]) => (/^只有|^除非|^沒有/.test(rule) ? a || !b : b || !a));
const RULES = L.RULE5.map((x) => x.split('|') as [string, string]);
const ruleOf = (text: string) => RULES.find(([a, b]) => text.includes(a) && text.includes(b))!;
/** 標點該用哪一個，只看句子的字面 */
const ending = (t: string): string => (ASKING.test(t) ? '？' : '！');

type Judge = (q: string, c: string, all: string[]) => boolean;
const lastQuote = (q: string) => /^「(.+?)」/s.exec(q)![1]!;

const SHARED: Record<string, (g: number) => Judge> = {
  glyph1: (g) => (q, c) => GLYPHS[g]!.has(fill(lastQuote(q), [c])),
  glyph2: (g) => (q, c) => GLYPHS[g]!.has(c) === q.includes('沒有寫錯'),
  glyph3: (g) => (q, c) => { const [, a, b] = /①(.+)②(.+?)。/.exec(q)!, [x, y] = c.split('、'); return GLYPHS[g]!.has(fill(a!, [x!])) && GLYPHS[g]!.has(fill(b!, [y!])); },
  sound1: (g) => (q, c) => { const [, word, char] = /「(.+?)」的「(.)」/.exec(q)!; return SOUNDS[g]!.get(`${char}/${word}`) === c; },
  sound2: (g) => (q, c, all) => {
    const m = /^「(.+?)」的「(.)」/.exec(q), char = m?.[2] ?? /「(.)」/.exec(q)![1]!, z = (w: string) => SOUNDS[g]!.get(`${char}/${w}`);
    return m ? z(c) === z(m[1]!) : all.filter((x) => z(x) === z(c)).length === 1;
  },
  sound3: (g) => (q, c) => { const char = /「(.)」/.exec(q)![1]!, [a, b] = c.split('、').map((w) => SOUNDS[g]!.get(`${char}/${w}`)); return !!a && !!b && (a === b) === q.includes('相同'); },
  opposite1: (g) => (q, c) => ANTI[g]!.has(`${lastQuote(q)}、${c}`),
  opposite2: (g) => (q, c) => (q.includes('不是') ? NEAR[g]! : ANTI[g]!).has(c),
  opposite3: (g) => (q, c) => { const [, a, b] = /「(.+?)」和「(.+?)」/.exec(q)!; return ANTI[g]!.has(`${a}、${b}`) ? ANTI[g]!.has(c) : NEAR[g]!.has(`${a}、${b}`) && NEAR[g]!.has(c); },
  typo1: (g) => (q, c) => { const text = lastQuote(q), row = nearest(g, text); return row.marks.some(([ok, no]) => no === c && text.replace(no, ok) === row.good); },
  typo2: (g) => (q, c) => { const text = lastQuote(q), [, x, y] = /「(.)」改成「(.)」/.exec(c)!; return TYPOS[g]!.some((row) => text.replace(x!, y!) === row.good); },
  typo3: (g) => (q, c) => { const text = lastQuote(q); return gap(nearest(g, text).good, text) === nums(c)[0]; },
};

const G3: Record<string, Judge> = {
  radical1: (q, c) => ROOT.get(/「(.)」/.exec(q)![1]!) === c,
  radical2: (q, c) => ROOT.get(c) !== /不是」(.)？/.exec(q)![1],
  radical3: (q, c) => { const x = /「(.)」/.exec(q)![1]!; return c === `${ROOT.get(x)}部，${REST.get(x)} 畫`; },
  measure1: (q, c) => measured(c, /（　）(.+?)」/.exec(q)![1]!),
  measure2: (q, c) => { const [, m, name] = /^一(.)(.+)$/.exec(c)!; return measured(m!, name!) === q.includes('用對'); },
  measure3: (q, c) => { const [, a, b] = /一（　）(.+?)和一（　）(.+?)。/.exec(q)!, [x, y] = c.split('、'), ok = (m: string, n: string) => MEASURES.get(n)!.ok.includes(m); return ok(x!, a!) && ok(y!, b!); },
  joiner1: (q, c) => { const [, when, end] = /（　）(.+?)，（　）(.+?)。/.exec(q)!, t = TURNS.get(when!)!; return c === (t.so.includes(end!) ? '因為……所以' : t.but.includes(end!) ? '雖然……但是' : ''); },
  joiner2: (q, c) => { const [, j, when] = /「(因為|雖然)(.+?)，/.exec(q)!, t = TURNS.get(when!)!; return (j === '因為' ? t.so : t.but).includes(c); },
  joiner3: (q, c) => JOINS.get(lastQuote(q))!.a === c,
  swap1: (q, c) => act(lastQuote(q)) === act(c),
  swap2: (_, c, all) => all.filter((x) => act(x) === act(c)).length === 1,
  swap3: (q, c) => act(lastQuote(q)) === act(c),
  mark1: (q, c) => {
    const m = /（(.)）$/.exec(c)![1]!, t = q.slice(0, q.indexOf('括號裡應該') < 0 ? q.indexOf('句子最後') : q.indexOf('括號裡應該'));
    if (/問（　）「/.test(t)) return m === '：';
    if (!t.includes('（　）」')) return m === '、';
    return m === (/^「(哇|太好|小心|加油|天啊|快|好痛|真可惜|哎呀|多麼|你真是|別)/.test(t) ? '！' : ASKING.test(t) ? '？' : '。');
  },
  mark2: (q, c) => { const said = /（　）「(.+?)（　）」/.exec(q), say = { '：': '冒號', '、': '頓號', '。': '句號', '？': '問號', '！': '驚嘆號' } as Record<string, string>; return c === (said ? `冒號和${say[ending(said[1]!)]}` : `頓號和${say[ASKING.test(q.split(HOLE)[1]!) ? '？' : '。']}`); },
  mark3: (_, c) => { const said = /^(.+?)([：、。])「(.+)(.)」$/.exec(c); if (said) return said[2] === '：' && said[4] === ending(said[3]!); return /^[^：。？]+、[^：。？]+[。？]$/.test(c) && c.endsWith(ASKING.test(c) ? '？' : '。'); },
  order1: (q, c, all) => ranked(all).indexOf(c) === (q.includes('第一件') ? 0 : 3),
  order2: (q, c, all) => ranked(all).indexOf(c) === (q.includes('第二件') ? 1 : 2),
  order3: (q, c) => { const part = [...q.split('。')[0]!.matchAll(/([①②③④])([^①②③④]+)/g)].map((m) => [m[1]!, m[2]!] as const), text = [...c].map((n) => part.find((p) => p[0] === n)![1]); return ranked(text).join() === text.join(); },
  notice1: (q, c) => {
    const cost = new Map([...q.split('：')[1]!.split('。')[0]!.matchAll(/([^、 ]+) (\d+) 元/g)].map((m) => [m[1]!, Number(m[2])])), me = cost.get(c)!, v = [...cost.values()], mid = /比(.+?)貴，又比(.+?)便宜/.exec(q), purse = /只帶 (\d+) 元/.exec(q);
    return mid ? me > cost.get(mid[1]!)! && me < cost.get(mid[2]!)! : purse ? me <= Number(purse[1]) : me === (q.includes('最貴') ? Math.max(...v) : Math.min(...v));
  },
  notice2: (q, c) => open(q, c) === q.includes('門是開著'),
  notice3: (q, c) => {
    if (q.includes('告示：')) return open(q, c) === q.includes('門是開著');
    const [n, d] = nums(q) as [number, number], [x, y] = nums(c) as [number, number];
    if (q.startsWith('借書')) return x <= n && y <= d && c.includes('乾淨');
    if (q.startsWith('工坊')) return x <= n && y <= d && c.includes('掃好');
    return x >= n && c.includes('，會游泳') && y === d;
  },
  timetable1: (q, c, all) => { const now = clock(/。(?:..)((?:上午|中午|下午) \d+ 時)到/.exec(q)![1]!); return clock(c) === Math.min(...all.map(clock).filter((t) => t >= now)); },
  timetable2: (q, c) => { const list = q.split('：')[1]!.split('。')[0]!.split('、').map((x) => x.slice(3)), [, job, w] = /。(.+)的(隔天|兩天後|前一天|兩天前)/.exec(q)!; return list[list.indexOf(job!) + { 隔天: 1, 兩天後: 2, 前一天: -1, 兩天前: -2 }[w!]!] === c; },
  timetable3: (q, c, all) => { const go = Number(/車程 (\d)/.exec(q)![1]), due = clock(/時。(.+?)以前/.exec(q)![1]!); return clock(c) === Math.max(...all.map(clock).filter((t) => t + go <= due)); },
  clue1: (q, c, all) => lineUp(q, c, all),
  clue2: (q, c, all) => lineUp(q, c, all),
  clue3: (q, c, all) => {
    const rules = q.split('：')[1]!.split('。')[0]!.split('，'), fits = orders(all).filter((o) => rules.every((r) => { const [a, b] = all.filter((n) => r.includes(n)).sort((x, y) => r.indexOf(x) - r.indexOf(y)) as [string, string?], i = o.indexOf(a); return r.includes('兩端') ? i === 1 || i === 2 : r.includes('最左') ? i === 0 : r.includes('最右') ? i === 3 : o.indexOf(b!) === i + (r.includes('左邊') ? 1 : -1); }));
    if (fits.length !== 1) throw new Error('排法不只一種');
    return fits[0]![SLOT[/第(.)個/.exec(q)![1]!]!] === c;
  },
  lost1: (q, c) => { const t = /：「(.+)」少了/.exec(q)![1]!, has: Record<string, boolean> = { 標點: /，/.test(t), 量詞: /一[頂把匹件條盞朵個艘座張行片棵塊扇面]/.test(t), 顏色: /[紅黃白綠藍灰紫黑金棕銀]色/.test(t), 動詞: L.VANISH3.some((row) => [...row.matchAll(/\{v(.+?)\}/g)].every((m) => t.includes(m[1]!))) }; return !has[c.slice(0, 2)]; },
  lost2: (q, c) => { const row = W.RESIDUE3.find((x) => x.startsWith(`${c}=`))!, left = row.split('=')[1]!.split(',').map((w) => w.replace(/\[.\|(.)\]/g, '$1')); return [...q.matchAll(/「(.+?)」/g)].every((m) => left.includes(m[1]!)); },
  lost3: (q, c) => ASKING.test(c) === q.includes('看得出'),
};
/** 照資料表裡的先後排好；四件事必須來自同一列 */
function ranked(list: readonly string[]): string[] { const row = L.ORDER3.map((x) => x.split('|')).find((x) => list.every((t) => x.includes(t)))!; return [...list].sort((a, b) => row.indexOf(a) - row.indexOf(b)); }
function open(q: string, c: string): boolean {
  const [from, to] = clocks(q) as [number, number], early = /(星期.)提早到(.+?)關門/.exec(q), day = c.slice(0, 3), t = clock(c), shut = early?.[1] === day ? clock(early[2]!) : to;
  if (t === from || t === shut) throw new Error('剛好在開門或關門的那一刻');
  return day !== /(星期.)休息/.exec(q)![1] && t > from && t < shut;
}
function lineUp(q: string, c: string, all: string[]): boolean {
  const body = q.split('。')[0]!, fits = orders(all).filter((o) => body.split('，').every((r) => { const [, a, b, less] = /^(..)比(..).*?(晚|矮|輕|慢)?(?:到)?$/.exec(r)!; return (o.indexOf(a!) < o.indexOf(b!)) === !less; }));
  if (fits.length !== 1) throw new Error('順序不只一種');
  const ask = q.split('。')[1]!, i = /最(晚|矮|輕)|最慢/.test(ask) ? 3 : /[二三]/.test(ask) ? SLOT[/[二三]/.exec(ask)![0]]! : 0;
  return fits[0]![i] === c;
}

const G5: Record<string, Judge> = {
  idiom1: (q, c) => IDIOMS.some((x) => q.includes(`「${x.mean}」`) && x.name === fill(/成語「(.+?)」/.exec(q)![1]!, [c])),
  idiom2: (q, c) => IDIOMS.some((x) => (x.name === c && q.includes(`「${x.mean}」`)) || (x.mean === c && q.startsWith(`「${x.name}」`))),
  idiom3: (q, c) => IDIOMS.some((x) => x.name === c && q.startsWith(x.scene)),
  joiner1: (q, c) => JOINS.get(lastQuote(q))!.a === c,
  joiner2: (q, c) => { const rule = /：「(.+?)。」/.exec(q)![1]!, no = c.startsWith('沒有'), can = !c.includes('不能'); return worlds(rule).filter(([a]) => a === !no).every(([, b]) => b === can); },
  joiner3: (q, c) => {
    const rule = /：「(.+?)。」/.exec(q)![1]!, given = /現在知道(.+?)。/.exec(q)![1]!, [a, b] = ruleOf(rule), about = given.endsWith(b) ? 1 : 0, truth = !(about ? given.includes(`不能${b}`) : given.includes(`沒有${a}`));
    const left = new Set(worlds(rule).filter((w) => w[about] === truth).map((w) => w[1 - about]));
    return c.includes('沒有關係') ? false : left.size > 1 ? c.startsWith('不能確定') : !c.startsWith('不能確定') && c.includes(about ? a : b) && !/一定(沒有|不能)/.test(c) === [...left][0];
  },
  logic1: (q, c) => crowd(q, c), logic2: (q, c) => crowd(q, c), logic3: (q, c) => crowd(q, c),
  mark1: (q, c) => { const [a, b] = q.split('括號裡應該')[0]!.split(HOLE) as [string, string]; return c.startsWith(/(如下|樣東西|寫著|寫的|訴我|願望|簡單|原因|特徵|一個字|一個|謎語|兩點)$/.test(a) ? '冒號' : a.includes('，') && b.includes('，') ? '分號' : '頓號'); },
  mark2: (q, c) => USES.some(([, use, text]) => q.startsWith(text) && use === c),
  mark3: (q, c) => USES.some(([mark, use, text]) => text === c && q.includes(`的${mark}，是${use}？`)),
  rhetoric1: (q, c) => RHETORIC.get(lastQuote(q)) === c,
  rhetoric2: (q, c) => RHETORIC.get(c) === /用了(..)？/.exec(q)![1],
  rhetoric3: (q, c) => (L.LIKE5.yes as readonly string[]).includes(c) === !q.includes('不是'),
  fact1: (q, c) => { const t = c.slice(0, -1); if (FACTS.has(t) === VIEWS.has(t)) throw new Error(t); return FACTS.has(t) === q.includes('事實'); },
  fact2: (q, c) => { const hit = [...q.matchAll(/([①②③④])([^①②③④。]+)。/g)].filter((m) => FACTS.has(m[2]!)).map((m) => m[1]).join(''); return hit === c; },
  notice1: (q, c) => { const [low, mid, kg] = nums(q) as [number, number, number], [age, bag] = nums(c) as [number, number]; return (age >= low && (age >= mid || c.includes('爸爸')) && bag <= kg) === !q.includes('不可以'); },
  notice2: (q, c) => { const [fee, full, half, , , day, out] = nums(q) as [number, number, number, number, number, number, number]; return nums(c)[0] === (day >= full ? fee : day >= half ? fee / 2 : 0) * out; },
  notice3: (q, c) => { const [base, more, fresh, day] = nums(q) as [number, number, number, number], isNew = q.includes('了一本新書'); return nums(c)[0] === day + (isNew ? fresh : base + (q.includes('這本書有人預約') ? 0 : more)); },
  table1: (q, c) => { const t = grid(q), [, name, ask] = /哪一村的(..)(最多|第二多|最少)/.exec(q)!, v = [...t.values()].map((x) => x[name!]!).sort((a, b) => b - a); return t.get(c)![name!] === v[{ 最多: 0, 第二多: 1, 最少: 3 }[ask!]!]; },
  table2: (q, c) => claim(grid(q), c) === !q.includes('錯誤'),
  table3: (q, c) => claim(grid(q), c) === undefined,
  lost1: (q, c) => { const t = /：「(.+)」少了/.exec(q)![1]!, has: Record<string, boolean> = { 標點: /，/.test(t), 量詞: /一[棵塊封張隻個把群本間層幅疊鍋陣位顆]/.test(t), 否定: /不/.test(t), 表示: /[上下裡外旁邊]/.test(t) }; return !has[c.slice(0, 2)]; },
  lost2: (q, c) => { const [, a, b] = /①(.+?)②(.+?)把哪/.exec(q)!; return [a!, b!].every((t) => JOINS.get(t)!.a === c) && [a!, b!].every((t) => !JOINS.get(t)!.w.includes(c)); },
  lost3: (q, c) => { const [, run, n, one] = /「(.+?)」。已知一共要買 (\d) 樣東西，其中一樣是(.+?)。/.exec(q)!, list = c.split('、'); if (list.join('') !== run) throw new Error('字不一樣'); return list.length === Number(n) && list.includes(one!); },
};
/** 三個人的小隊，每個人「有或沒有」共八種情形；兩句話在每一種情形都同真同假，才算意思相同 */
function crowd(q: string, c: string): boolean {
  const pair = L.QUANT5.map((x) => x.split('|') as [string, string]).find(([p, n]) => q.includes(p) || q.includes(n))!;
  const teams = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [n & 1, n & 2, n & 4].map(Boolean));
  const read = (s: string) => (t: boolean[]): boolean => {
    const [p, n] = pair, neg = s.includes(n), hit = t.map((x) => x === !neg), [me, ...rest] = hit as [boolean, ...boolean[]];
    if (/^除了/.test(s)) return s.includes('沒有一個') ? me && rest.every((x) => !x) : !me && rest.every(Boolean);
    if (/^只有(..)一個/.test(s) && !/^只有一個/.test(s)) return me && rest.every((x) => !x);
    if (s.includes('，其他')) { const [x, y] = s.split('，') as [string, string]; return t[0] === !x.includes(n) && t.slice(1).every((v) => v === !y.includes(n)); }
    if (/^並不是沒有/.test(s) || /^至少有一個|^有些/.test(s)) return hit.some(Boolean);
    if (/^不是每個/.test(s)) return !hit.every(Boolean);
    if (/^沒有一個/.test(s)) return !hit.some(Boolean);
    if (/^只有一個/.test(s)) return hit.filter(Boolean).length === 1;
    if (/^每個/.test(s)) return hit.every(Boolean);
    throw new Error(`讀不懂：${s}${p}`);
  };
  const x = read(lastQuote(q)), y = read(c);
  return teams.every((t) => x(t) === y(t));
}
function grid(q: string): Map<string, Record<string, number>> { return new Map([...q.matchAll(/(.村)：(..) (\d+) .、(..) (\d+) ./g)].map((m) => [m[1]!, { [m[2]!]: Number(m[3]), [m[4]!]: Number(m[5]) }])); }
/** 資料能不能確定一句話：對、錯，或 undefined（資料裡沒有） */
function claim(t: ReturnType<typeof grid>, c: string): boolean | undefined {
  const m = /^(.村)的(..)(?:(最多|最少)|比(.村)多)。$/.exec(c), me = m && t.get(m[1]!)?.[m[2]!];
  if (!m || me === undefined || me === null) return undefined;
  const v = [...t.values()].map((x) => x[m[2]!]!);
  return m[4] ? me > t.get(m[4])![m[2]!]! : me === (m[3] === '最多' ? Math.max(...v) : Math.min(...v));
}

function wrongs(g: number, skill: string, d: number, q: Question): string[] {
  const judge = SHARED[`${skill}${d}`]?.(g) ?? JUDGE467[g]?.[`${skill}${d}`] ?? (g === 3 ? G3 : G5)[`${skill}${d}`];
  if (!judge) return [`沒有判斷方法：${g}/${skill}/${d}`];
  try {
    const right = q.choices!.flatMap((c, i) => (judge(q.prompt, c, q.choices!) ? [i] : []));
    return right.length === 1 && right[0] === q.answer ? [] : [`${q.prompt} ${q.choices!.join('|')} 標準答案 ${q.choices![q.answer as number]}，重判 ${right.map((i) => q.choices![i]).join('、') || '沒有'}`];
  } catch (e) { return [`${q.prompt} ${q.choices!.join('|')} ${String(e)}`]; }
}

// ── 測試 ─────────────────────────────

const units = (JSON.parse(readFileSync('data/curriculum.json', 'utf-8')) as { subjects: { id: string; units: { id: string; grades: number[] }[] }[] }).subjects.find((s) => s.id === 'chinese')!.units;
const codes = (JSON.parse(readFileSync('data/curriculum-map.json', 'utf-8')) as { subject: string; grade: number; code: string }[]).filter((e) => e.subject === '國語文');
const idPattern = new RegExp((JSON.parse(readFileSync('data/question-schema.json', 'utf-8')) as { $defs: { question: { properties: { id: { pattern: string } } } } }).$defs.question.properties.id.pattern);
const NAMES = /艾德|貝莎|黛娜|珂拉|羅蘭|伊妲|瑪歌|休伯|雷蒙|妮娜|艾瑪|喬安|漢斯|莉絲|狄克|羅賓|席拉|蓋文|亞倫|班恩/g;
/** 同一個考點：人名換成代號，團體的稱呼不算 */
const point = (q: Question): string => { const seen: string[] = []; return `${q.prompt}→${q.choices![q.answer as number]}`.replace(NAMES, (n) => { if (!seen.includes(n)) seen.push(n); return '甲乙丙丁'[seen.indexOf(n)]!; }).replace(/隊員|村民|同學|客人|船員/g, '人'); };
/** 不合教育部標準字或臺灣用語的寫法，以及常見的簡體字 */
const BAD = /[濕污裏爲麽羣着衆綫牀啓峯秘们这说为国书电车东见长门问间马鸟鱼龙飞饭头买卖实对导将带应开张强归录怀态恋报担择换据断旧时显机杀权条来极树样桥]|台灣|立馬|視頻|土豆|奶酪|早上好|小夥伴|塑料/;

for (const grade of [3, 4, 5, 6, 7]) {
  describe(`smoke：${grade} 年級國語出題`, () => {
    test('技能夠多，單元與代碼都在課綱裡', () => {
      const skills = chineseSkills(grade);
      expect(skills.length).toBeGreaterThanOrEqual(13);
      expect(new Set(skills.map((s) => s.id)).size).toBe(skills.length);
      for (const s of skills) {
        expect([s.id, s.difficulties.length >= 2, /^[a-z]+$/.test(s.id)]).toEqual([s.id, true, true]);
        expect([s.id, units.some((u) => u.id === s.unitId && u.grades.includes(grade))]).toEqual([s.id, true]);
        for (const c of s.codes) expect([s.id, c, codes.some((e) => e.code === c && e.grade === grade)]).toEqual([s.id, c, true]);
      }
    });

    for (const s of chineseSkills(grade)) for (const d of s.difficulties) {
      test(`${s.name} 難度 ${d}：答案重判相符，選項合理`, () => {
        const bad: string[] = [], points = new Set<string>(), where = [0, 0, 0, 0];
        for (let i = 0; i < SEEDS; i++) {
          const q = chineseQuestion(grade, s.id, d, spread(i)), all = [q.prompt, ...q.choices!, q.explanation].join('\n'), long = q.choices!.map((c) => c.length);
          points.add(point(q)); where[q.answer as number]!++;
          bad.push(...wrongs(grade, s.id, d, q));
          if (new Set(q.choices).size !== 4) bad.push(`選項重複：${q.choices!.join('|')}`);
          if (/NaN|undefined|null|[_{}[\]|]|？？|。。|，，|「」|」」/.test(all) || BAD.test(all)) bad.push(`文字不對：${all}`);
          if (q.prompt.length > LIMIT[grade]!) bad.push(`太長：${q.prompt}`);
          if (q.explanation.length > 130 || q.explanation.length < 12) bad.push(`解析長度不對：${q.explanation}`);
          if (Math.max(...long) > 34) bad.push(`選項太長：${q.choices!.join('|')}`);
          if (/ {2}|[\u4e00-\u9fff]\d|\d[\u4e00-\u9fff]| [，。？、]/.test(q.prompt)) bad.push(`空格不對：${q.prompt}`);
          if (!questionSchema.safeParse(q).success || !idPattern.test(q.id)) bad.push(`格式不合：${q.id}`);
        }
        for (let i = SEEDS; i < SEEDS * 3 && points.size < KINDS; i++) points.add(point(chineseQuestion(grade, s.id, d, spread(i))));
        expect(bad.slice(0, 5)).toEqual([]);
        expect(points.size).toBeGreaterThanOrEqual(KINDS);
        expect(Math.min(...where)).toBeGreaterThan(SEEDS * 0.15); // 正解位置分散
      });
    }
  });
}

describe('smoke：人工資料表', () => {
  const none = (bad: string[]) => expect(bad.slice(0, 10)).toEqual([]);
  const twice = (list: readonly string[]) => list.filter((x, i) => list.indexOf(x) !== i);

  test('選字：同一組裡換成別的字，就不是表裡的詞；一個詞不會寫出兩種正解', () => {
    none([[W.GLYPH3, 3], [W.GLYPH5, 5], [V.GLYPH4, 4], [V.GLYPH6, 6], [V.GLYPH7, 7]].flatMap(([rows, g]) => glyphRows(rows as readonly string[]).flatMap((group) => [
      ...(group.length < 4 ? [`不到四個字：${group.map((x) => x.c).join('')}`] : []), ...twice(group.flatMap((x) => x.words)),
      ...group.flatMap((x) => x.words.flatMap((w) => [...(w.split(x.c).length === 2 ? [] : [`${w} 要剛好有一個${x.c}`]), ...group.filter((y) => y !== x && GLYPHS[g as number]!.has(w.replace(x.c, y.c))).map((y) => `${w} 換成 ${y.c} 也對`)])),
    ])));
  });
  test('多音字：一個詞只有一種讀音，詞裡都有那個字，注音寫法正確', () => {
    none([...W.SOUND3, ...W.SOUND5, ...V.SOUND4, ...V.SOUND6, ...V.SOUND7].flatMap((row) => { const c = row[0]!, rs = row.slice(2).split('|').map((x) => splitAt(x, '=')); return [...twice(rs.map(([z]) => z)), ...twice(rs.flatMap(([, w]) => w.split(','))), ...rs.flatMap(([z, w]) => [...(/^[ㄅ-ㄩ]{1,3}[ˊˇˋ]?$/.test(z) ? [] : [`${c} ${z}`]), ...w.split(',').filter((x) => !x.includes(c)).map((x) => `${x} 沒有${c}`)])]; }));
  });
  test('部首：其他部件不是部首，筆畫加得起來，冒牌字的部首確實不同', () => {
    none([...W.RADICAL3.flatMap((row) => { const [c, root, ...parts] = [...row.split(':')[0]!], [rest, all] = nums(row.split(':')[1]!) as [number, number]; return parts.includes(root!) || new Set(parts).size !== 3 || rest >= all ? [`${c}`] : []; }),
      ...W.LOOKALIKE3.flatMap((row) => { const part = row[0]!, [own, odd] = splitAt(row.slice(2), '/'), o = [...odd]; return [...o.filter((x, i) => i % 2 && x === part), ...o.filter((x, i) => !(i % 2) && own.includes(x)), ...(own.length < 3 ? [`${part} 不到三個字`] : [])]; })]);
  });
  test('量詞：可以用的和不能用的不重疊，每個錯的量詞都有正確的例子', () => {
    const main = new Set([...MEASURES.values()].map((x) => x.ok[0]!));
    none([...MEASURES].flatMap(([name, x]) => [...x.no.filter((m) => x.ok.includes(m)).map((m) => `${m}${name}`), ...x.no.filter((m) => !main.has(m)).map((m) => `${m} 沒有例子`), ...(x.no.length < 3 ? [name] : [])]));
  });
  test('相反詞：四個選項互不相同，沒有一組詞同時算相反又算相近', () => {
    none([W.OPPOSITE3, W.OPPOSITE5, V.OPPOSITE4, V.OPPOSITE6].flatMap((rows) => [...twice(rows.map((x) => x.split('/')[0]!)), ...rows.filter((row) => new Set(row.split(/[/,]/)).size !== 5), ...[...pairs(rows, 1)].filter((x) => pairs(rows, 2).has(x) || pairs(rows, 2).has(x.split('、').reverse().join('、')))]));
  });
  test('錯別字：每句四處，四處的字各不相同，錯字原本不在句子裡', () => {
    none(Object.values(TYPOS).flat().flatMap((x) => (x.marks.length === 4 && new Set(x.marks.flat()).size === 8 && x.marks.every(([ok, no]) => x.good.split(ok).length === 2 && !x.good.includes(no)) ? [] : [x.good])));
  });
  test('連接詞：錯的三組互不相同，不含正解；原因與轉折的句子不重複', () => {
    none([...[...JOINS].filter(([t, x]) => new Set([x.a, ...x.w]).size !== 4 || t.split(HOLE).length !== 3).map(([t]) => t), ...[...TURNS].flatMap(([when, t]) => (new Set([...t.so, ...t.but]).size === 6 && t.so.every((x) => !/還是|照樣|依然|卻/.test(x)) ? [] : [when]))]);
  });
  test('成語：錯字不會湊成另一個成語，不合的成語都在表裡，意思不重複', () => {
    const names = new Set(IDIOMS.map((x) => x.name));
    none([...twice(IDIOMS.map((x) => x.mean)), ...IDIOMS.flatMap((x) => (x.name.split(x.c).length === 2 && new Set([x.c, ...x.slips]).size === 4 && new Set([x.name, ...x.no]).size === 4 && x.no.every((n) => names.has(n)) && ![...x.name].some((c, i) => i < 3 && x.scene.includes(c + x.name[i + 1])) ? [] : [x.name]))]);
  });
  test('修辭：特徵只出現在該出現的那一類', () => {
    none([...RHETORIC].filter(([t, k]) => /？.+。$/.test(t) !== (k === '設問') || (k !== '譬喻' && /像|好比|彷彿|如同/.test(t)) || (k === '排比') !== (t.split(/[，。]/).filter((x) => x.length > 2 && x.slice(0, 1) !== '').length >= 3 && k !== '設問')).map(([t]) => t));
    none([...L.LIKE5.yes, ...L.LIKE5.no].filter((t) => !t.includes('像')));
  });
  test('標點、順序與消失題：每一列格式完整', () => {
    none([...L.ORDER3.filter((x) => new Set(x.split('|')).size !== 4), ...twice(L.ORDER3.flatMap((x) => x.split('|'))), ...L.VANISH3.filter((x) => ['m', 'v', 'c'].some((k) => x.split(`{${k}`).length !== 3)), ...L.VANISH5.filter((x) => ['m', 'n', 'p'].some((k) => x.split(`{${k}`).length < 3)),
      ...L.NOASK3.bare.filter((x) => ASKING.test(x)), ...L.NOASK3.asked.filter((x) => !ASKING.test(x)), ...L.VANISH5.filter((x) => /不/.test(x.replace(/\{.*?\}/g, ''))), ...L.QUANT5.filter((x) => new Set(x.split('|')).size !== 2)]);
  });
  test('分類題：一個例子只屬於一類，每一類夠多；消失題的每一段都有量詞、否定、方位', () => {
    const tables = [N.WORDS4, N.TWIN4, N.RHETORIC4, N.MARK4, N.LINK6, N.RHETORIC6, N.EXPLAIN6, N.ARGUE6, N.MAKE7, N.RHETORIC7, N.ARGUE7, N.RELATE7, N.TYPE7, N.MARK7, V.ROOT4] as Readonly<Record<string, readonly string[]>>[];
    none(tables.flatMap((t) => [...twice(Object.values(t).flat()), ...Object.entries(t).filter(([, l]) => l.length < 6).map(([k]) => `${k} 太少`)]));
    none([...N.VANISH4, ...N.VANISH6, ...N.VANISH7].filter((x) => ['m', 'n', 'p'].some((k) => x.split(`{${k}`).length < 3) || /[不沒]/.test(x.replace(/\{.*?\}/g, '')) || !/[，。]/.test(x)));
    none([...N.OLD7.filter((x) => { const [t, w, mean, no] = x.split('|') as [string, string, string, string]; return !t.includes(w) || new Set([mean, ...no.split(',')]).size !== 4; }), ...N.TIME7.filter((x) => new Set(x.split('|')).size !== 5)]);
  });
  test('消失題避開主線的情境', () => {
    const text = [...L.VANISH3, ...L.VANISH5, ...L.NOASK3.bare, ...L.NOASK3.asked, ...L.JOIN5, ...L.SPLIT5, ...W.RESIDUE3].join();
    expect(/橋|渡口|燈語|求救/.exec(text)?.[0]).toBeUndefined();
  });
});

describe('edge：題號還原與不存在的題目', () => {
  test('同一個種子永遠同一題，由題號可以還原整題', () => {
    for (const grade of [3, 4, 5, 6, 7]) for (const s of chineseSkills(grade)) for (const d of s.difficulties) for (const seed of [0, 7, 999, 1000, 999_999]) {
      const q = chineseQuestion(grade, s.id, d, seed);
      expect(chineseQuestion(grade, s.id, d, seed)).toEqual(q);
      expect(chineseById(q.id)).toEqual(q);
    }
  });
  test('別科的題號、沒有的難度與技能，都還原不出來', () => {
    for (const id of ['math-g3-gen-glyph-1-007', 'chinese-g3-gen-glyph-4-007', 'chinese-g3-gen-none-1-007', 'chinese-g5-gen-fact-3-007', 'chinese-g8-gen-glyph-1-007', '']) expect(chineseById(id)).toBeUndefined();
    expect(() => chineseQuestion(5, 'fact', 3, 1)).toThrow();
  });
  test('一次備好一疊，題號不重複，難度可以指定', () => {
    let n = 0;
    const rnd = () => (n = (n + 0.618034) % 1), pool = chineseBatch(3, 2, rnd), hard = chineseBatch(5, 1, rnd, [3]);
    expect(new Set(pool.map((q) => q.id)).size).toBe(pool.length);
    expect(hard.length).toBe(chineseSkills(5).filter((s) => s.difficulties.includes(3)).length);
    expect(hard.every((q) => q.difficulty === 3)).toBe(true);
  });
});
