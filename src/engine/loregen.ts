/**
 * 知識題產生器：自然與社會。題材全部來自知識卡（data/knowledge），這裡只寫問法。
 * 主力是「消失的知識」：一件知識從世界上不見了，孩子從怪事推回少了什麼（lorelost），或推想會發生什麼（loreif）。
 * 其餘技能用同類卡片的屬性出線索題。每個錯誤選項都由卡片資料確定不成立才會放上去。
 */
import { knowledge, UNSURE, type Card, type Chain, type Kind, type Knowledge, type LostCard } from '../content/knowledge.ts';
import type { Question } from '../content/schema.ts';
import { maker, SEEDS } from './gen.ts';
import type { Level, Make, Rng, Skill } from './mathgen-core.ts';

type Sign = LostCard['signs'][number];

// ── 消失的知識 ───────────────────────────

const others = (r: Rng, cards: readonly LostCard[], x: LostCard, ok: (c: LostCard) => boolean) => {
  const rest = r.mix(cards.filter((c) => c !== x && ok(c)));
  return { near: rest.filter((c) => c.group === x.group), far: rest.filter((c) => c.group !== x.group) };
};
const home = (x: LostCard): string => `${x.name}回來以後，${x.back}。`;

/** 兩件怪事，少了什麼。must 個選項和答案同一類；close 時要有一個選項能解釋其中一件怪事 */
const lostTwo = ({ ask, cards }: Knowledge['lost'], close: boolean): Make => (r) => {
  const x = r.of(cards), [a, b] = r.mix(x.signs) as [Sign, Sign], both = (n: string) => a.also.includes(n) && b.also.includes(n), one = (n: string) => a.also.includes(n) || b.also.includes(n);
  const { near, far } = others(r, cards, x, (c) => !both(c.name) && (close || !one(c.name)));
  const half = [...near, ...far].filter((c) => one(c.name)).slice(0, 2), mates = near.filter((c) => !half.includes(c));
  if (close ? half.length + mates.length < 2 || (half.length === 0 && x.signs.some((s) => s.also.length)) : near.length < 1) return null;
  const w = [...half, ...mates.slice(0, close ? 3 : 1), ...far.filter((c) => !half.includes(c)), ...mates.slice(1)].slice(0, 3);
  const best = w[0]!, out = best && a.also.includes(best.name) ? b : a;
  return { q: `${a.text}。${b.text}。${ask}`, a: x.name, w: w.map((c) => c.name), s: `${x.why}。如果少的是${best.name}，「${out.text}」這件怪事就不會發生。${home(x)}` };
};
/** 兩件怪事各有別的解釋，合起來才只剩一個 */
const lostCross = ({ ask, cards }: Knowledge['lost']): Make => (r) => {
  const x = r.of(cards), [a, b] = r.mix(x.signs) as [Sign, Sign], of = (n: string) => cards.find((c) => c.name === n)!;
  const y = r.mix(a.also.filter((n) => !b.also.includes(n)))[0], z = r.mix(b.also.filter((n) => !a.also.includes(n)))[0];
  if (!y || !z) return null;
  const { near, far } = others(r, cards, x, (c) => c.name !== y && c.name !== z && !(a.also.includes(c.name) && b.also.includes(c.name)));
  const w = [of(y), of(z), [...near, ...far][0]!];
  return { q: `${a.text}。${b.text}。${ask}`, a: x.name, w: w.map((c) => c.name), s: `${x.why}。少了${y}，不會「${b.text}」；少了${z}，不會「${a.text}」。${home(x)}` };
};
/** 一件怪事有兩個解釋，再用「照樣正常」的事排除一個 */
const lostStill = ({ ask, cards }: Knowledge['lost']): Make => (r) => {
  const x = r.of(cards), a = r.of(x.signs), y = cards.find((c) => c.name === r.mix(a.also)[0]);
  if (!y?.still || y.still.needs.includes(x.name)) return null;
  const { near, far } = others(r, cards, x, (c) => c !== y && !a.also.includes(c.name));
  if (!near.length) return null;
  return { q: `${a.text}。不過，${y.still.text}。${ask}`, a: x.name, w: [y, ...[...near, ...far].slice(0, 2)].map((c) => c.name), s: `也許有人會猜${y.name}，可是「${y.still.text}」，所以${y.name}還在。少的是${x.name}：${x.why}。${home(x)}` };
};
/** 先在心裡想出少了什麼，再找出同一個原因的另一件怪事 */
const lostSame = ({ cards }: Knowledge['lost']): Make => (r) => {
  const x = r.of(cards), [a, b] = r.mix(x.signs) as [Sign, Sign], why = [x.name, ...a.also];
  const pick = (c: LostCard) => { const s = r.of(c.signs); return why.includes(c.name) || s.also.some((n) => why.includes(n)) ? [] : [{ c, s }]; };
  const { near, far } = others(r, cards, x, () => true), n = near.flatMap(pick).slice(0, 2), w = [...n, ...far.flatMap(pick)].slice(0, 3);
  if (n.length < 1 || w.length < 3 || !alike([b.text, ...w.map((v) => v.s.text)])) return null;
  return { q: `${a.text}。下面哪一件怪事，也是因為少了同一個東西？`, a: b.text, w: w.map((v) => v.s.text), s: `兩件都是少了${x.name}：${x.why}。${rest(w)}${home(x)}` };
};

const alike = (list: readonly string[]): boolean => Math.max(...list.map((t) => t.length)) - Math.min(...list.map((t) => t.length)) <= 7;
/** 其他三件怪事各少了什麼；最像的那件寫出來，才對得起來 */
const rest = (w: readonly { c: LostCard; s: Sign }[]): string => `「${w[0]!.s.text}」少的是${w[0]!.c.name}，另外兩件少的是${w[1]!.c.name}和${w[2]!.c.name}。`;
const gone = (x: LostCard): string => `如果「${x.name}」消失了，其他都不變，`;
/** 少了它，哪一件怪事會發生 */
const ifOne = ({ cards }: Knowledge['lost'], mates: number): Make => (r) => {
  const x = r.of(cards), a = r.of(x.signs), pick = (c: LostCard) => { const s = r.of(c.signs); return s.also.includes(x.name) ? [] : [{ c, s }]; };
  const { near, far } = others(r, cards, x, () => true), n = near.flatMap(pick).slice(0, mates), w = [...n, ...far.flatMap(pick)].slice(0, 3);
  if (n.length < Math.min(mates, 2) || w.length < 3 || !alike([a.text, ...w.map((v) => v.s.text)])) return null;
  return { q: `${gone(x)}下面哪一件怪事會發生？`, a: a.text, w: w.map((v) => v.s.text), s: `${x.why}，少了它才會這樣。${rest(w)}${home(x)}` };
};
/** 少了它，哪一件怪事不會發生 */
const ifNot = ({ cards }: Knowledge['lost']): Make => (r) => {
  const x = r.of(cards), yes = r.mix(x.signs).slice(0, 3);
  const { near, far } = others(r, cards, x, () => true), y = [...near, ...far.slice(0, 1)][0], b = y && r.of(y.signs);
  if (!y || !b || yes.length < 3 || b.also.includes(x.name) || !alike([b.text, ...yes.map((s) => s.text)])) return null;
  return { q: `${gone(x)}下面哪一件怪事「不會」發生？`, a: b.text, w: yes.map((s) => s.text), s: `「${b.text}」要少了${y.name}才會發生。${x.why}，所以少了${x.name}，另外三件都會發生。${home(x)}` };
};
/** 這一份卡片湊不湊得出「合起來才剩一個」「照樣正常」這兩種問法；材料太少就不出，免得一直是同一題 */
const enough = (cards: readonly LostCard[]) => {
  const apart = (a: Sign, b: Sign) => a.also.some((n) => !b.also.includes(n));
  const still = (x: LostCard, a: Sign) => a.also.filter((n) => { const y = cards.find((c) => c.name === n); return y?.still && !y.still.needs.includes(x.name) && cards.some((c) => c !== x && c !== y && c.group === x.group && !a.also.includes(c.name)); }).length;
  return { cross: cards.some((x) => x.signs.some((a) => x.signs.some((b) => a !== b && apart(a, b) && apart(b, a)))), still: cards.reduce((n, x) => n + x.signs.reduce((m, a) => m + still(x, a), 0), 0) >= 8 };
};
const lostSkills = ({ lost }: Knowledge): Skill[] => {
  const { unitId, codes } = lost.cards[0]!, can = enough(lost.cards);
  return [
    { id: 'lorelost', unitId, codes, name: '少了什麼', make: { 1: [lostTwo(lost, false)], 2: [lostTwo(lost, true)], 3: [lostSame(lost), ...(can.cross ? [lostCross(lost)] : []), ...(can.still ? [lostStill(lost)] : [])] } },
    { id: 'loreif', unitId, codes, name: '少了它會怎樣', make: { 1: [ifOne(lost, 1)], 2: [ifOne(lost, 3)], 3: [ifNot(lost)] } },
  ];
};

// ── 同類卡片的線索 ───────────────────────

interface Clue { text: string; fits: (c: Card) => boolean; known: (c: Card) => boolean }
const has = (c: Card, a: string): boolean => c.attrs[a] !== UNSURE;
const say = (k: Kind, c: Card, a: string): string => k.attrs[a]!.say[c.attrs[a]!]!;
const riddle = (k: Kind, clues: readonly Clue[]): string => `${k.open}，${clues.map((c) => c.text).join('，')}。${k.ask}`;
const clueOf = (k: Kind, a: string): ((x: Card) => Clue) => (x) => ({ text: say(k, x, a), known: (c) => has(c, a), fits: (c) => c.attrs[a] === x.attrs[a] });
/** 不是某個值；讓線索不直接說出答案 */
const notClue = (r: Rng, k: Kind, a: string) => (x: Card): Clue | null => {
  const t = k.attrs[a]!, v = r.of(Object.keys(t.say).filter((s) => s !== x.attrs[a]));
  return t.not ? { text: t.not.replace('{值}', v), known: (c) => has(c, a), fits: (c) => has(c, a) && c.attrs[a] !== v } : null;
};
/** 有一條線索從另一條就能推出來，等於沒給 */
const idle = (k: Kind, clues: readonly Clue[]): boolean => clues.some((a) => clues.some((b) => a !== b && !k.cards.some((c) => a.known(c) && b.known(c) && a.fits(c) && !b.fits(c))));

/** count 條線索猜一個。tight 時每個錯誤選項都只違反一條，而且三條各排除一個 */
const clues = (k: Kind, count: number, tight: boolean): Make => (r) => {
  const x = r.of(k.cards), keys = r.mix(Object.keys(k.attrs).filter((a) => has(x, a))).slice(0, count);
  const made = keys.map((a, i) => (tight && i === 0 ? notClue(r, k, a)(x) : null) ?? clueOf(k, a)(x));
  // 全是「不是這個、不是那個」猜起來沒意思，至少要有一條說它是什麼
  if (made.length < count || made.every((m) => /不|沒有/.test(m.text)) || idle(k, made)) return null;
  const rest = r.mix(k.cards.filter((c) => c !== x && made.every((m) => m.known(c)))).map((c) => ({ c, miss: made.flatMap((m, i) => (m.fits(c) ? [] : [i])) })).filter((o) => o.miss.length > 0);
  const w = tight ? made.flatMap((_, i) => rest.find((o) => o.miss.length === 1 && o.miss[0] === i) ?? []) : rest.slice(0, 3);
  // 每條線索單獨看都還不夠
  if (w.length < 3 || (count > 1 && made.some((_, i) => w.every((o) => o.miss.includes(i)))) || (count === 2 && made.some((_, i) => !w.some((o) => o.miss.length === 1 && o.miss[0] === i)))) return null;
  const why = new Map<string, string[]>();
  for (const o of w) { const t = say(k, o.c, keys[o.miss[0]!]!); why.set(t, [...(why.get(t) ?? []), o.c.name]); }
  return { q: riddle(k, made), a: x.name, w: w.map((o) => o.c.name), s: `${count === 1 ? '符合的' : `${'一兩三'[count - 1]}條都符合的`}是${x.name}。${[...why].map(([t, names]) => `${names.join('、')}${t}`).join('，')}，所以都不對。${x.tip}` };
};
/** 依某個屬性來分，三個一樣，一個不同 */
const odd = (k: Kind): Make => (r) => {
  const a = r.of(Object.keys(k.attrs)), known = r.mix(k.cards.filter((c) => has(c, a))), x = known[0]!, rest = known.filter((c) => c.attrs[a] !== x.attrs[a]);
  const v = r.mix(rest.map((c) => c.attrs[a]!))[0], same = rest.filter((c) => c.attrs[a] === v).slice(0, 3);
  if (same.length < 3) return null;
  return { q: `看「${k.attrs[a]!.by}」來分，下面哪一個和另外三個不同類？`, a: x.name, w: same.map((c) => c.name), s: `${same.map((c) => c.name).join('、')}一樣，${say(k, same[0]!, a)}；${x.name}不一樣，${say(k, x, a)}。${x.tip}` };
};
const fillable = (k: Kind): string[] => Object.keys(k.attrs).filter((a) => k.attrs[a]!.fill);
/** 其他值，以及是誰的 */
const values = (r: Rng, k: Kind, a: string, x: Card, first: string[] = []): string[] => [...first, ...r.mix(Object.keys(k.attrs[a]!.say).filter((v) => v !== x.attrs[a] && !first.includes(v)))].slice(0, 3);
const owner = (k: Kind, a: string, vs: readonly string[]): string => { const c = vs.flatMap((v) => k.cards.find((o) => o.attrs[a] === v) ?? [])[0]; return c ? `${c.name}才是「${c.attrs[a]}」。` : ''; };
const fill = (k: Kind): Make => (r) => {
  const a = r.of(fillable(k)), x = r.of(k.cards.filter((c) => has(c, a))), w = values(r, k, a, x);
  return { q: k.attrs[a]!.fill!.replace('{名}', x.name), a: x.attrs[a]!, w, s: `${x.name}${say(k, x, a)}。${owner(k, a, w)}${x.tip}` };
};
/** 甲配乙，照同樣的關係，丙配什麼 */
const pair = (k: Kind): Make => (r) => {
  const a = r.of(fillable(k)), [y, x] = r.mix(k.cards.filter((c) => has(c, a))) as [Card, Card], b = y.attrs[a]!;
  if (b === x.attrs[a] || Object.keys(k.attrs).some((o) => o !== a && b in k.attrs[o]!.say)) return null;
  return { q: `「${y.name}」配「${b}」。照同樣的關係，「${x.name}」要配什麼？`, a: x.attrs[a]!, w: values(r, k, a, x, [b]), s: `這是在配「${k.attrs[a]!.by}」：${y.name}${say(k, y, a)}，${x.name}${say(k, x, a)}。${x.tip}` };
};
/** 已經分好兩組，找出是依什麼分的 */
const sort = (k: Kind): Make => (r) => {
  const a = r.of(Object.keys(k.attrs)), known = r.mix(k.cards.filter((c) => has(c, a))), p = known[0]!, q = known.find((c) => c.attrs[a] !== p.attrs[a])!;
  const p2 = known.find((c) => c !== p && c.attrs[a] === p.attrs[a]), q2 = known.find((c) => c !== q && c.attrs[a] === q?.attrs[a]);
  if (!q || !p2 || !q2) return null;
  const four = [p, p2, q, q2], w = r.mix(Object.keys(k.attrs).filter((o) => o !== a && four.every((c) => has(c, o)) && !(p.attrs[o] === p2.attrs[o] && q.attrs[o] === q2.attrs[o] && p.attrs[o] !== q.attrs[o])));
  // 四個都一樣的分法一看就知道不對，優先用分出來會不一樣的
  const real = w.filter((o) => new Set(four.map((c) => c.attrs[o])).size > 1);
  if (real.length < 2) return null;
  return { q: `甲組：${p.name}、${p2.name}。乙組：${q.name}、${q2.name}。這是看什麼來分的？`, a: k.attrs[a]!.by, w: [...real, ...w.filter((o) => !real.includes(o))].slice(0, 3).map((o) => k.attrs[o]!.by), s: `甲組${say(k, p, a)}，乙組${say(k, q, a)}。如果看「${k.attrs[real[0]!]!.by}」，就分不出這兩組。` };
};
const kindSkill = (k: Kind): Skill => {
  const link = fillable(k).length > 0 ? [fill(k)] : [], more = link.length > 0 ? [pair(k)] : [odd(k)], three = (level: 2 | 3) => (k.triple.includes(level) ? [clues(k, 3, level === 3), clues(k, 3, level === 3)] : []);
  return { id: k.id, unitId: k.unitId, codes: k.codes, name: k.name, make: { 1: [clues(k, 1, false), clues(k, 2, false), odd(k), ...link], 2: [...(k.triple.includes(2) ? three(2) : [clues(k, 2, false)]), ...more], 3: k.hard ? [...three(3), sort(k)] : [] } };
};

// ── 因果接龍 ─────────────────────────────

const step = (c: Chain, r: Rng) => {
  const paths = c.links.flatMap((p) => c.links.filter((q) => q.from === p.to).map((q) => [p, q] as const)), [p, q] = r.of(paths), up = r.n(0, 1) === 1;
  const word = (node: string, more: boolean) => c.nodes[node]![more ? 'more' : 'less'], mid = up === p.same, end = mid === q.same;
  return { p, q, up, mid, end, word };
};
/** 知道開頭，推中間和結果 */
const forward = (c: Chain): Make => (r) => {
  const { p, q, up, mid, end, word } = step(c, r), show = (m: boolean, e: boolean) => `${word(p.to, m)}，${word(q.to, e)}`;
  return { q: `${word(p.from, up)}，其他條件都不變。接下來最可能怎樣？`, a: show(mid, end), w: [show(!mid, !end), show(mid, !end), show(!mid, end)], s: `一步一步推：${word(p.from, up)}，所以${word(p.to, mid)}；這樣一來，${word(q.to, end)}。中間弄反一次，後面就會跟著錯。` };
};
/** 知道結果，補開頭和中間那一環 */
const backward = (c: Chain): Make => (r) => {
  const { p, q, up, mid, end, word } = step(c, r), show = (s: boolean, m: boolean) => `因為${word(p.from, s)}，所以${word(p.to, m)}`;
  return { q: `後來，${word(q.to, end)}，其他條件都沒有變。下面哪一個說明，前後都說得通？`, a: show(up, mid), w: [show(!up, !mid), show(up, !mid), show(!up, mid)], s: `${word(p.from, up)}，所以${word(p.to, mid)}，後來${word(q.to, end)}。每一步都要接得上，才算說得通。` };
};
const chainSkill = (c: Chain): Skill => ({ id: c.id, unitId: c.unitId, codes: c.codes, name: c.name, make: { 1: [], 2: [forward(c)], 3: [backward(c)] } });

// ── 兩科 ─────────────────────────────────

function loreOf(subject: 'science' | 'social') {
  const files = knowledge.filter((k) => k.subject === subject);
  const base = maker(subject, Object.fromEntries(files.map((k) => [k.grade, [...lostSkills(k), ...k.kinds.map(kindSkill), ...k.chains.map(chainSkill)]])), 'loregen');
  /** 消失題一種技能橫跨好幾個單元，單元與課綱代碼照那件知識的卡（解析最後一句就是它） */
  const place = (q: Question): Question => {
    const card = /-gen-lore(lost|if)-/.test(q.id) ? files.find((k) => q.id.startsWith(`${subject}-g${k.grade}-`))?.lost.cards.find((c) => q.explanation.endsWith(home(c))) : undefined;
    return card ? { ...q, unitId: card.unitId, curriculumCodes: card.codes } : q;
  };
  /** 有路邊故事的卡：哪個技能會問到它，解析用哪一句收尾 */
  const told = files.flatMap((k) => [
    ...k.lost.cards.flatMap((c) => (c.story ? ['lorelost', 'loreif'].map((skill) => ({ grade: k.grade, skill, story: c.story!, end: home(c) })) : [])),
    ...k.kinds.flatMap((x) => x.cards.flatMap((c) => (c.story ? [{ grade: k.grade as number, skill: x.id, story: c.story, end: c.tip }] : []))),
  ]);
  /** 這一題問的事，在哪一則路邊故事裡 */
  const taleOf = (q: Question): string | undefined => { const [, g, skill] = /-g(\d)-gen-([a-z]+)-/.exec(q.id) ?? []; return told.find((t) => t.grade === Number(g) && t.skill === skill && q.explanation.endsWith(t.end))?.story; };
  /** 讀過的故事會回來：從讀過的裡面隨意挑兩則，各備一題（docs/vanished.md） */
  const recall = (grade: number, read: (story: string) => boolean, rnd: () => number): Question[] => {
    const want = [...new Set(told.filter((t) => t.grade === grade && read(t.story)).map((t) => t.story))], out: Question[] = [];
    for (let n = 0; n < 2 && want.length > 0; n++) {
      const story = want.splice(Math.floor(rnd() * want.length), 1)[0]!;
      const from = told.filter((t) => t.grade === grade && t.story === story);
      for (let i = 0; i < 400; i++) {
        const { skill } = from[i % from.length]!, levels = base.skills(grade).find((s) => s.id === skill)!.difficulties as Level[];
        const q = base.question(grade, skill, levels[Math.floor(rnd() * levels.length)]!, Math.floor(rnd() * SEEDS));
        if (taleOf(q) === story) { out.push(place(q)); break; }
      }
    }
    return out;
  };
  return {
    taleOf, recall,
    skills: base.skills,
    question: (...args: Parameters<typeof base.question>): Question => place(base.question(...args)),
    byId: (id: string): Question | undefined => { const q = base.byId(id); return q && place(q); },
    batch: (...args: Parameters<typeof base.batch>): Question[] => base.batch(...args).map(place),
  };
}
export const loreScience = loreOf('science');
export const loreSocial = loreOf('social');
