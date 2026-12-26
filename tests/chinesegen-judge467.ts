/**
 * 四、六年級與國一國語題的判斷法。能從字面看出來的（疊字排法、關聯詞、標點、說明方法）照字面重判；
 * 推論題把所有情形列出來；讀圖表與信件的題重新解析題幹。只有詞類、造字、修辭這類要靠人判斷的，才回去查資料表。
 */
import * as L from '../src/engine/chinesegen-lines467.ts';
import { QUANT5 } from '../src/engine/chinesegen-lines.ts';
import { ROOT4 } from '../src/engine/chinesegen-words467.ts';

export type Judge = (q: string, c: string, all: string[]) => boolean;
type Table = Readonly<Record<string, readonly string[]>>;
const nums = (s: string): number[] => [...s.matchAll(/\d+/g)].map((m) => Number(m[0]));

// ── 分類題 ─────────────────────────────

const inTable = (t: Table) => (x: string): string => { const l = Object.keys(t).filter((k) => t[k]!.includes(x)); if (l.length !== 1) throw new Error(`分不出來：${x}`); return l[0]!; };
const rulesFirst = (rules: readonly (readonly [RegExp, string])[], t?: Table) => (x: string): string => { const hit = rules.find(([re]) => re.test(x)); if (hit) return hit[1]; if (!t) throw new Error(`看不出來：${x}`); return inTable(t)(x); };
/** 疊字：只看哪幾個字相同 */
export const twinOf = (x: string): string => { const [a, b, c, d] = [...x]; return d ? (a === b && c === d ? 'AABB' : a === c && b === d ? 'ABAB' : '?') : b === c ? 'ABB' : a === b ? 'AAB' : '?'; };
const LINKS: readonly (readonly [RegExp, string])[] = [[/^與其|^不是.+就是|^寧[可願]|還是.+？$|^或者|^要嘛/, '選擇'], [/^雖然|^儘管|，(卻|不過|然而|可是|其實)/, '轉折'], [/^(如果|要是|假如|倘若|假使)/, '假設'], [/^(只有|只要|除非|無論|不管)/, '條件'], [/不但|不僅|不只|何況/, '遞進'], [/因為|由於|因此|既然|以致/, '因果']];
const MARKS4: readonly (readonly [RegExp, string])[] = [[/_.+_/, '書名號（《》）'], [/([說喊答我們句著]|是|東西|兩種)_(「|筆|寫|書)/, '冒號（：）'], [/^[^_]*_[^_「」]{1,5}?(和|走|_)|^[春東]_/, '頓號（、）'], [/_/, '刪節號（……）']];
const SHOWS: readonly (readonly [RegExp, string])[] = [[/例如|像是|譬如/, '舉例說明'], [/分成|分為/, '分類說明'], [/[零一二三四五六七八九十百千兩]+(公|百|年|人|匹|本|天|階|次|座)/, '數字說明'], [/比|相比/, '比較說明']];
const PARTS: readonly (readonly [RegExp, string])[] = [[/^我(認為|主張|覺得)|^大家應該/, '提出主張'], [/^因為/, '說明理由'], [/^(例如|像)/, '舉出例子'], [/^/, '描寫景物']];
const TYPES: readonly (readonly [RegExp, string])[] = [[/有|無/, '有無句'], [/是|者也/, '判斷句']], PROOFS: readonly (readonly [RegExp, string])[] = [[/說：「/, '引用論證'], [/好比|如同|像流水|像航行|像一/, '比喻論證']], STYLE4: readonly (readonly [RegExp, string])[] = [[/？.+。$/, '設問'], [/像/, '譬喻']];

const strip = (t: string): string => t.replace(/^「(.+)」$/, '$1');
/** 三種問法共用一個「這是哪一類」的函式 */
function sorted(kind: (x: string) => string, one: RegExp, pick: RegExp): [Judge, Judge, Judge] {
  return [
    (q, c) => kind(one.exec(q)![1]!) === c, (q, c) => kind(c) === pick.exec(q)![1],
    (q, c) => { const part = [...q.matchAll(/[①②③④]([^①②③④]+)/g)].map((m) => m[1]!), last = part[3]!; const cutAt = /(這四個|哪兩)/.exec(last)!.index; part[3] = last.slice(0, cutAt); const [a, b] = [...c.replace('和', '')].map((n) => kind(part['①②③④'.indexOf(n)]!)); return a === b; },
  ];
}
const named = (id: string, j: [Judge, Judge, Judge]): Record<string, Judge> => ({ [`${id}1`]: j[0], [`${id}2`]: j[1], [`${id}3`]: j[2] });
const holes = (f: (x: string) => string) => (x: string) => f(strip(x).replaceAll('（　）', '_'));

// ── 消失題 ─────────────────────────────

const GONE: Record<string, string> = { m: '量詞', n: '否定的字', p: '表示位置的字' };
const shape = (row: string, drop: string): string => { const t = row.replace(/\{(.)(.*?)\}/g, (_, k: string, w: string) => (k === drop ? '' : w)); return drop === '標' ? t.replace(/[，。；]/g, '') : t; };
const lostKind = (rows: readonly string[]): Judge => (q, c) => { const t = /：「(.+)」少了/.exec(q)![1]!, hit = rows.flatMap((row) => ['標', 'm', 'n', 'p'].filter((k) => shape(row, k) === t)); if (hit.length !== 1) throw new Error('不只一種'); return c.startsWith(GONE[hit[0]!] ?? '標點'); };
const lostPair = (rows: readonly string[]): Judge => (q, c) => { const [, a, b] = /①(.+?)②(.+?)把哪/.exec(q)!, of = (t: string) => rows.map((x) => x.split('|')).find((x) => x[0]!.replaceAll('_', '（　）') === t)!; return [a!, b!].every((t) => of(t)[1] === c && !of(t)[2]!.split(',').includes(c)); };
const shopping: Judge = (q, c) => { const [, run, n, one] = /「(.+?)」。已知一共要買 (\d) 樣東西，其中一樣是(.+?)。/.exec(q)!, list = c.split('、'); return list.join('') === run && list.length === Number(n) && list.includes(one!); };

// ── 推論題：把所有情形列出來 ─────────────────────────────

const TRAITS = QUANT5.map((x) => x.split('|') as [string, string]);
/** 一段話裡出現的特徵，照字的先後；「不會游泳」裡面的「會游泳」不重複算 */
const traitsIn = (t: string): { i: number; yes: boolean; at: number }[] => {
  const all = TRAITS.flatMap(([p, n], i) => [[n, false], [p, true]].flatMap(([w, yes]) => { const out: { i: number; yes: boolean; at: number; end: number }[] = []; for (let at = t.indexOf(w as string); at >= 0; at = t.indexOf(w as string, at + 1)) out.push({ i, yes: yes as boolean, at, end: at + (w as string).length }); return out; }));
  return all.filter((x) => !all.some((y) => y !== x && y.at <= x.at && y.end >= x.end && y.end - y.at > x.end - x.at)).sort((a, b) => a.at - b.at);
};
type World = Map<number, boolean>;
const worlds = (ids: readonly number[]): World[] => Array.from({ length: 2 ** ids.length }, (_, n) => new Map(ids.map((id, k) => [id, ((n >> k) & 1) === 1])));
const holds = (w: World, t: { i: number; yes: boolean }): boolean => w.get(t.i) === t.yes;
/** 「甲的人都乙」 */
const everyone = (t: string) => { const [a, b] = traitsIn(t) as [ReturnType<typeof traitsIn>[number], ReturnType<typeof traitsIn>[number]]; return (w: World) => !holds(w, a) || holds(w, b); };
const uniq = (l: readonly number[]) => [...new Set(l)];
const person: Judge = (q, c) => {
  const parts = q.split('。'), rules = q.startsWith('守衛') ? [/「(.+?)」/.exec(q)![1]!] : /：(.+?)。/.exec(q)![1]!.split('；'), given = traitsIn(q.startsWith('守衛') ? /我們知道(.+?)。/.exec(q)![1]! : parts[1]!)[0]!;
  if (/沒有關係|無關/.test(c)) return false;
  const ids = uniq(rules.flatMap((t) => traitsIn(t).map((x) => x.i))), left = worlds(ids).filter((w) => rules.every((t) => everyone(t)(w)) && holds(w, given)), said = traitsIn(c), yes = left.filter((w) => holds(w, said[0]!)).length;
  return c.startsWith('不能確定') ? yes > 0 && yes < left.length : yes === left.length;
};
const follows: Judge = (q, c) => { const rules = /：(.+?)。根據/.exec(q)![1]!.split('；'), ids = uniq(rules.flatMap((t) => traitsIn(t).map((x) => x.i))); return worlds(ids).filter((w) => rules.every((t) => everyone(t)(w))).every((w) => everyone(c)(w)); };
/** 「甲，而且／或者乙」，前後可以再接「就」 */
const formula = (t: string) => { const [a, b] = traitsIn(t); return b === undefined ? (w: World) => holds(w, a!) : /而且/.test(t) ? (w: World) => holds(w, a!) && holds(w, b) : (w: World) => holds(w, a!) || holds(w, b); };
const lie: Judge = (q, c) => { const t = /「(.+?)」/.exec(q)![1]!, f = formula(t), g = formula(c); return worlds(uniq(traitsIn(t).map((x) => x.i))).every((w) => f(w) || g(w)); };
const imply = (t: string) => { const [a, b] = t.split(/，就(?:一定|是)/) as [string, string], f = formula(a), g = formula(b); return (w: World) => !f(w) || g(w); };
const equal: Judge = (q, c) => { const t = /「(.+?)」/.exec(q)![1]!, f = imply(t), g = imply(c); return worlds(uniq(traitsIn(t).map((x) => x.i))).every((w) => f(w) === g(w)); };
const gate: Judge = (q, c) => { const rule = formula(/規定：(.+?)的人/.exec(q)![1]!), row = /。(.+?)。只有/.exec(q)![1]!.split('；').find((x) => x.startsWith(c))!, has = traitsIn(row); return rule(new Map(has.map((x) => [x.i, x.yes]))) === !q.includes('只有誰不可以'); };
const orders = <T,>(l: readonly T[]): T[][] => (l.length < 2 ? [[...l]] : l.flatMap((x, i) => orders(l.filter((_, k) => k !== i)).map((o) => [x, ...o])));
const paired: Judge = (q, c, all) => {
  const items = /四樣是(.+?)）/.exec(q)?.[1]!.split('、') ?? (q.includes('星期') ? ['星期一', '星期二', '星期三', '星期四'] : ['東塔', '西塔', '南塔', '北塔']), clues = q.split('。')[1]!.split('，');
  const fit = orders(items).filter((o) => clues.every((t) => { const who = all.findIndex((n) => t.startsWith(n)), said = items.filter((x) => t.includes(x)); return said.includes(o[who]!) === !/不|沒有/.test(t.slice(all[who]!.length)); }));
  if (fit.length !== 1) throw new Error(`配法有 ${fit.length} 種`);
  return fit[0]![all.indexOf(c)] === items.find((x) => q.split('。')[2]!.split('（')[0]!.includes(x));
};
const liars: Judge = (q, c, all) => {
  const said = [...q.matchAll(/(..)說：「(.+?)。」/g)].map((m) => [m[1]!, m[2]!] as const), want = q.includes('一個人說真話') ? 1 : 3;
  const honest = (who: string) => said.filter(([me, t]) => (t === '不是我' ? who !== me : t.startsWith('不是') ? who !== t.slice(2) : who === t.slice(1))).length;
  if (all.filter((x) => honest(x) === want).length !== 1) throw new Error('不只一個人');
  return honest(c) === want;
};

// ── 信件、海報、變化 ─────────────────────────────

const mailAsk: Judge = (q, c) => { const m = /親愛的(..)：(星期.)我們要去(.+?)(?:划船|摘蘋果|放風箏|看木偶戲|釣魚|撿貝殼|野餐)，.+記得帶(.+?)。.+。(..)上/.exec(q)!, ask = q.slice(q.indexOf('」') + 1); return c === m[/誰寫的/.test(ask) ? 5 : /寫給誰/.test(ask) ? 1 : /星期幾/.test(ask) ? 2 : /哪裡/.test(ask) ? 3 : 4]; };
const mailMissing: Judge = (q, c) => ({ 稱呼: !q.includes('親愛的'), 祝福的話: !q.includes('祝你'), 寫信人的名字: !/。..上/.test(q), 日期: !/ 月 /.test(q) })[c]!;
const mailOrder: Judge = (q, c) => { const part = Object.fromEntries([...q.matchAll(/([①②③④])([^①②③④]+)/g)].map((m) => [m[1]!, m[2]!])), rank = (t: string) => (/^親愛的/.test(t) ? 0 : /記得帶/.test(t) ? 1 : /^祝你/.test(t) ? 2 : 3); return [...c].map((n) => rank(part[n]!)).join('') === '0123'; };
const board = (q: string) => { const m = /每週(.)下午 (\d+) 時到 (\d+) 時，滿 (\d+) 歲可以參加，限 (\d+) 人，每人 (\d+) 元/.exec(q)!; return { day: m[1]!, hours: Number(m[3]) - Number(m[2]), age: Number(m[4]), seats: Number(m[5]), fee: Number(m[6]) }; };
const posterFind: Judge = (q, c) => { const p = board(q); return c === (/幾歲/.test(q) ? `${p.age} 歲` : /幾個人/.test(q) ? `${p.seats} 人` : /多少元/.test(q) ? `${p.fee} 元` : `${p.hours} 小時`); };
const posterWho: Judge = (q, c) => { const p = board(q), [age, money] = nums(c) as [number, number]; return age >= p.age && c.includes(`星期${p.day}有空`) && money >= p.fee; };
const posterCost: Judge = (q, c) => { const n = nums(q); if (q.includes('比較便宜')) { const [x, y, k] = n as [number, number, number]; return nums(c)[0] === Math.abs(x - y) * k; } const [x, , off, k] = n as [number, number, number, number]; return nums(c)[0] === (x - off) * k; };
const villages = (q: string) => new Map([...q.matchAll(/(.村)去年 (\d+) .、今年 (\d+) ./g)].map((m) => [m[1]!, [Number(m[2]), Number(m[3])] as const]));
/** 資料能不能確定一句話：對、錯，或 undefined（資料裡沒有） */
const sure = (q: string, c: string): boolean | undefined => {
  const t = villages(q), all = [...t.values()], up = (p: string) => t.get(p)![1] - t.get(p)![0];
  let m: RegExpExecArray | null;
  if ((m = /^(.村)(今年|去年)的..最多。$/.exec(c))) { const k = m[2] === '今年' ? 1 : 0; return t.get(m[1]!)![k] === Math.max(...all.map((x) => x[k])); }
  if ((m = /^(.村)的..增加最多。$/.exec(c))) return up(m[1]!) === Math.max(...all.map(([a, b]) => b - a));
  if ((m = /^(.村)今年的..比去年少。$/.exec(c))) return up(m[1]!) < 0;
  if ((m = /^(.村)增加的..比(.村)多。$/.exec(c))) return up(m[1]!) > 0 && up(m[1]!) > up(m[2]!);
  return undefined;
};
const grew: Judge = (q, c) => { const v = [...villages(q)].map(([p, [a, b]]) => [p, b - a] as const), best = (q.includes('增加最多') ? Math.max : Math.min)(...v.map((x) => x[1])); return v.find(([p]) => p === c)![1] === best; };

// ── 文言字詞、敘述順序 ─────────────────────────────

const OLD = L.OLD7.map((x) => { const [text, word, mean, no] = x.split('|') as [string, string, string, string]; return { text, word, mean, now: no.split(',')[0]! }; }), senseOf = (t: string, w: string) => OLD.find((x) => x.text === t && x.word === w)!.mean;
/** 敘述順序：看最早的事和結局放在哪裡 */
const way = (at: readonly number[]): string => { const s = at.join(''); return s === '01234' ? '順敘' : at[0] === 4 ? '倒敘' : at[4] === 0 ? '補敘' : at.indexOf(0) > 0 && at.indexOf(0) < 4 ? '插敘' : '?'; };
const ROUND = '①②③④⑤', TELLING = L.TIME7.map((x) => x.split('|').map((t) => t.replace(/[「」。]/g, '')));
const told: Judge = (q, c) => { const t = q.slice(1, q.lastIndexOf('」')).replace(/[『』。]/g, ''), row = TELLING.find((x) => x.every((e) => t.includes(e)))!; return way(row.map((e, i) => [t.indexOf(e), i] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])) === c; };

const Q = /^(.+?)(?:是用哪|是哪|的疊字|用了哪|主要用|放在議|這兩個|前後兩|這段話|句中的|括號裡)/;
const quoted = (kind: (x: string) => string, pick: RegExp, one = Q) => sorted((x) => kind(strip(x)), one, pick);
export const JUDGE467: Readonly<Record<number, Readonly<Record<string, Judge>>>> = {
  4: {
    ...named('root', quoted(inTable(ROOT4), /部首是「(.)」/, /，「(.)」要查/)), ...named('kind', quoted(rulesFirst([[/^[一兩二三四五六七八九十]/, '數量詞']], L.WORDS4), /是(名詞|動詞|形容詞|數量詞)？/)), ...named('twin', quoted(twinOf, /照 (\w+) 的/)), ...named('mark', quoted(holes(rulesFirst(MARKS4)), /應該用(.+)？$/, /^(.+?)括號裡應該/)), ...named('rhetoric', quoted(rulesFirst(STYLE4, L.RHETORIC4), /用了(..)？/, /^(.+)用了哪/)),
    joiner2: lostPair(L.JOIN4), mail1: mailAsk, mail2: mailMissing, mail3: mailOrder, poster1: posterFind, poster2: posterWho, poster3: posterCost, lost1: lostKind(L.VANISH4), lost2: lostPair(L.JOIN4),
  },
  6: {
    ...named('link', quoted(rulesFirst(LINKS), /前後是(..)關係/)), ...named('rhetoric', quoted(inTable(L.RHETORIC6), /用了(..)？/)), ...named('explain', quoted(rulesFirst(SHOWS), /用了(.+)？/)), ...named('argue', quoted(rulesFirst(PARTS), /是在(.+)？/)),
    logic1: person, logic2: person, logic3: follows, clue1: paired, clue2: paired, clue3: liars, trend1: grew, trend2: (q, c) => sure(q, c) === !q.includes('錯誤'), trend3: (q, c) => sure(q, c) === undefined, lost1: lostKind(L.VANISH6), lost2: shopping,
  },
  7: {
    ...named('make', quoted(inTable(L.MAKE7), /是(..)字？/)), ...named('tie', quoted(inTable(L.RELATE7), /「(.+)」的關係/)), ...named('type', quoted(rulesFirst(TYPES, L.TYPE7), /是(...)？/)), ...named('mark', quoted((x) => inTable(L.MARK7)(Object.values(L.MARK7).flat().find((t) => strip(t) === x || t === x)!), /標點是「(.+)」/)), ...named('rhetoric', quoted(inTable(L.RHETORIC7), /用了(..)？/)), ...named('proof', quoted(rulesFirst(PROOFS, L.ARGUE7), /用了(.+)？/)),
    old1: (q, c) => senseOf(/^「(.+?)」（/.exec(q)![1]!, /句中的「(.+?)」/.exec(q)![1]!) === c, old2: (q, c) => [...q.matchAll(/「(.+?)」的「(.+?)」/g)].map((m) => senseOf(m[1]!, m[2]!)).join('／') === c, old3: (q, c) => { const m = /^「(.+?)」的「(.+?)」：(.+)$/.exec(c)!; return (senseOf(m[1]!, m[2]!) === m[3]) === q.includes('正確'); },
    time1: (q, c) => way([...(/照([①②③④⑤]+)的順序/.exec(q)![1]!)].map((x) => ROUND.indexOf(x))) === c, time2: (q, c) => way([...c].map((x) => ROUND.indexOf(x))) === /要用(..)來寫/.exec(q)![1], time3: told,
    logic1: gate, logic2: lie, logic3: equal, clue1: paired, clue2: liars, clue3: liars, lost1: lostKind(L.VANISH7), lost2: lostPair(L.JOIN7),
  },
};
