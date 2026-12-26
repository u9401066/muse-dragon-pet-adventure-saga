/** 國語和英語的動手題：點錯字、把詞語排成句子、拼字、排先後。字詞與句子來自各科出題的資料表 */
import { IDIOM5, ORDER3, SWAP3 } from './chinesegen-lines.ts';
import { TYPO3, TYPO5 } from './chinesegen-words.ts';
import { SKIP } from './englishgen-core.ts';
import { ACTS, ALL_WORDS, an, cap, COUNT3, PEOPLE, plural, WORDS3, WORDS5, type Word } from './englishgen-words.ts';
import { ranked, stir, type HandMake, type HandSkill } from './hands-core.ts';
import { TURNED, WORDS3 as LINES3, WORDS5 as LINES5 } from './hands-lines.ts';
import type { Rng } from './mathgen-core.ts';


// ── 點出錯字 ─────────────────────────────

/** 「安靜的聽」有的課本寫「安靜地聽」，孩子點「的」也有道理，這種句子不出 */
const LOOSE = /(安靜|小心|專心|高興|謙虛|詳細)的/;
/** 錯幾個字：most 是最多幾個；told 是先告訴孩子有幾個 */
export const typo = (rows: readonly string[], least: number, most: number, told: boolean): HandMake => (r) => {
  const parts = r.of(rows).split(/\[(.)\|(.)\]/), marks = Math.floor(parts.length / 3), k = r.n(least, Math.min(most, marks)), bad = new Set(r.mix(Array.from({ length: marks }, (_, i) => i)).slice(0, k));
  let text = parts[0]!; const at: number[] = [], fix: string[] = [];
  for (let i = 0; i < marks; i++) {
    const [ok, no, rest] = parts.slice(i * 3 + 1, i * 3 + 4) as [string, string, string];
    if (bad.has(i)) { at.push(text.length); fix.push(`「${no}」要改成「${ok}」`); }
    text += (bad.has(i) ? no : ok) + rest;
  }
  return { kind: 'typo', q: told ? `這句話有 ${k} 個錯字，把${k > 1 ? '它們' : '它'}點出來。` : '這句話有錯字，可能不只一個。全部點出來。', text, many: told ? k : 0, accept: [at.join()], shown: at.map((i) => `「${text[i]}」`).join('、'), s: `${fix.join('，')}。檢查錯字時，一個詞一個詞慢慢讀。` };
};

// ── 把詞語排成句子 ─────────────────────────────

interface Line { tiles: string[]; end: string; ways: string[]; /** 解說裡可以舉的另一種排法 */ also?: string | undefined }
export const lines = (rows: readonly string[]): Line[] => rows.map((row) => {
  const [text, more = ''] = row.split('|') as [string, string | undefined], tiles = text.slice(0, -1).split('/'), list = more.split(',').filter(Boolean);
  const read = (way: string) => [...way.replace('~', '')].map((n) => tiles[Number(n) - 1]).join(''), nice = list.find((way) => way[0] !== '~');
  return { tiles, end: text.slice(-1), ways: [tiles.join(''), ...list.map(read)], also: nice && read(nice) };
});
export const sentence = (all: readonly Line[], lo: number, hi: number): HandMake => {
  const pool = all.filter((l) => l.tiles.length >= lo && l.tiles.length <= hi);
  return (r) => {
    const { tiles, end, ways, also } = r.of(pool);
    let mixed = stir(r, tiles); while (ways.includes(mixed.join(''))) mixed = stir(r, tiles);
    return { kind: 'tiles', q: '把這些詞語排成一句通順的話。', tiles: mixed, gap: '', end, accept: ways, shown: `${ways[0]}${end}`, s: also ? `也可以排成「${also}${end}」` : tiles.some((t) => t.includes('，')) ? '先看逗號，分出前半句和後半句，再一段一段排。' : '先找出誰或什麼東西，再找它在做什麼，最後放其他的詞。' };
  };
};
/** 用「把」和「被」換一個說法：兩種都算對 */
const swapped: HandMake = (r) => {
  const [who, verb, what] = r.of(SWAP3).split('|') as [string, string, string], done = `${verb}了`, ba = [who, '把', what, done], bei = [what, '被', who, done];
  return { kind: 'tiles', q: `「${who}${done}${what}。」用「把」或「被」換一個說法，意思要一樣。`, tiles: stir(r, [who, what, done, '把', '被']), gap: '', end: '。', slots: 4, accept: [ba.join(''), bei.join('')], shown: `${ba.join('')}。`, s: `也可以說「${bei.join('')}。」「把」的前面是做事的，「被」的前面是承受的。` };
};
/** 看意思拼出成語，多給兩個字 */
export const idiom = (rows: readonly string[]): HandMake => (r) => {
  const [name, hole, mean] = r.of(rows).split('|') as [string, string, string], extra = r.mix([...hole.slice(2)].filter((c) => !name.includes(c))).slice(0, 2);
  return { kind: 'tiles', q: `哪一個成語的意思是「${mean}」？把字排出來。`, tiles: stir(r, [...name, ...extra]), gap: '', end: '', slots: 4, accept: [name, ...(TURNED[name] ?? []).filter((way) => [...way].every((c) => name.includes(c) || extra.includes(c)))], shown: name, s: `「${name}」的意思是：${mean}。` };
};
const events: HandMake = (r) => ranked(r, '這四件事，哪一件先發生？照先後排好。', r.of(ORDER3).split('|'), '先找出最早發生的一件，再想：做完這件事，才會有哪一件？');

const typos = (all: readonly string[]): string[] => all.filter((row) => !LOOSE.test(row.replace(/\[(.)\|.\]/g, '$1')));
const T3 = typos(TYPO3), T5 = typos(TYPO5);

export const CHINESE3: readonly HandSkill[] = [
  { id: 'typo', unitId: 'chinese-II-words', name: '點出錯字', make: { 1: [typo(T3, 1, 1, true)], 2: [typo(T3, 2, 2, true)], 3: [typo(T3, 1, 3, false)] } },
  { id: 'words', unitId: 'chinese-II-reading', name: '把詞語排成句子', make: { 1: [sentence(lines(LINES3), 4, 5)], 2: [sentence(lines(LINES3), 6, 9), swapped], 3: [] } },
  { id: 'order', unitId: 'chinese-II-reading', name: '排出先後', make: { 1: [events], 2: [], 3: [] } },
];
export const CHINESE5: readonly HandSkill[] = [
  { id: 'typo', unitId: 'chinese-III-vocab', name: '點出錯字', make: { 1: [typo(T5, 1, 1, true)], 2: [typo(T5, 2, 2, true)], 3: [typo(T5, 1, 4, false)] } },
  { id: 'words', unitId: 'chinese-III-reading', name: '把詞語排成句子', make: { 1: [sentence(lines(LINES5), 4, 6)], 2: [sentence(lines(LINES5), 7, 9)], 3: [] } },
  { id: 'idiom', unitId: 'chinese-III-vocab', name: '拼出成語', make: { 1: [], 2: [idiom(IDIOM5)], 3: [] } },
];

// ── 英語：把字排成句子。題目有中文，所以字序只有一種；不放可以前後移動的詞 ─────────────────

export const said = (r: Rng, zh: string, en: string, extra: readonly string[], s: string): ReturnType<HandMake> => {
  const end = en.slice(-1), tiles = en.slice(0, -1).split(' ');
  if (extra.some((x) => tiles.includes(x))) return null;
  return { kind: 'tiles', q: `把英文字排成這個意思：「${zh}」`, tiles: stir(r, [...tiles, ...extra]), gap: ' ', end, ...(extra.length ? { slots: tiles.length } : {}), accept: [en.slice(0, -1)], shown: en, s };
};
const BE = { I: 'am', s: 'is', p: 'are' } as const;
const FEEL = [['happy', '開心'], ['sad', '難過'], ['tired', '累'], ['hungry', '餓'], ['thirsty', '口渴'], ['angry', '生氣'], ['tall', '高']] as const;
const LOOK = [['big', '大'], ['small', '小'], ['new', '新'], ['old', '舊']] as const;
export const HUE = WORDS3.filter((w) => w.theme === 'color');
export const NOUNS = COUNT3.filter((n) => !['boy', 'girl', 'baby', 'star', 'tree', 'door', 'elephant', 'bear', 'ant'].includes(n.en)), THINGS = NOUNS.filter((n) => /[本枝把頂件輛張]/.test(n.m) || ['ball', 'cup', 'box', 'bag', 'eraser', 'doll', 'robot', 'kite'].includes(n.en));
export const DO = ACTS.filter((a) => !/\b(in|to|up)\b/.test(`${a.v} ${a.rest}`) || a.rest === 'to music');
/** 說「會不會」才自然的事 */
export const SKILL = DO.filter((a) => /^(play|sing|draw|write|ride|bake|cook|make|jump|fly|speak|paint|catch|fix|use)$/.test(a.v));
/** 搬到句子中間時改成小寫開頭 */
export const low = (en: string): string => (en === 'I' ? en : en[0]!.toLowerCase() + en.slice(1));
export const COUNTS = [['two', '兩'], ['three', '三'], ['four', '四'], ['five', '五'], ['six', '六'], ['seven', '七'], ['eight', '八'], ['nine', '九'], ['ten', '十']] as const;

const feel: HandMake = (r) => { const p = r.of(PEOPLE), [en, zh] = r.of(FEEL), no = r.n(0, 1) === 1; return said(r, `${p.zh}${no ? '不' : '很'}${zh}。`, `${p.en} ${BE[p.n]} ${no ? 'not ' : ''}${en}.`, [], `先說誰，再說 ${BE[p.n]}${no ? '，not 放在它後面' : ''}，最後說怎麼樣。`); };
const have: HandMake = (r) => {
  const p = r.of(PEOPLE.filter((x) => x.n !== 's')), n = r.of(NOUNS), [en, zh] = r.of(COUNTS);
  return said(r, `${p.zh}有${zh}${n.m}${n.zh}。`, `${p.en} have ${en} ${plural(n.en)}.`, [], `先說誰，再說 have（有），接著說幾個、什麼東西。${plural(n.en)} 是兩個以上的 ${n.en}。`);
};
const thing: HandMake = (r) => { const n = r.of(THINGS), c = r.of([...HUE.map((w) => [w.en, w.zh] as const), ...LOOK.map(([en, zh]) => [en, `${zh}的`] as const)]), that = r.n(0, 1) === 1; return said(r, `${that ? '那' : '這'}是一${n.m}${c[1]}${/的$/.test(c[1]) ? '' : '的'}${n.zh}。`, `${that ? 'That' : 'This'} is ${an(`${c[0]} ${n.en}`)}.`, [], `英文先說樣子，再說東西：${c[0]} 放在 ${n.en} 前面。`); };
const asking: HandMake = (r) => { const p = r.of(PEOPLE.filter((x) => x.n !== 'I' && x.en !== 'We')), [en, zh] = r.of(FEEL); return said(r, `${p.zh}${zh}嗎？`, `${cap(BE[p.n])} ${low(p.en)} ${en}?`, [], `問「是不是」的時候，${cap(BE[p.n])} 要搬到最前面。`); };
const can: HandMake = (r) => {
  const p = r.of(PEOPLE), a = r.of(SKILL), k = r.n(0, 2);
  if (k === 2) return p.en === 'I' || p.en === 'We' ? null : said(r, `${p.zh}會${a.zh}嗎？`, `Can ${low(p.en)} ${a.v} ${a.rest}?`, [], '問會不會的時候，Can 要搬到最前面。');
  return said(r, `${p.zh}${k ? '不' : ''}會${a.zh}。`, `${p.en} ${k ? 'cannot' : 'can'} ${a.v} ${a.rest}.`, [], `${k ? 'cannot（不會）' : 'can（會）'}放在動作前面，動作用原來的樣子。`);
};
/** 多一個用不到的字，要會分 am、is、are */
const extraBe: HandMake = (r) => { const p = r.of(PEOPLE), [en, zh] = r.of(FEEL), no = r.n(0, 1) === 1, be = BE[p.n]; return said(r, `${p.zh}${no ? '不' : '很'}${zh}。`, `${p.en} ${be} ${no ? 'not ' : ''}${en}.`, r.mix(['am', 'is', 'are'].filter((x) => x !== be)).slice(0, 1), `I 用 am；一個人或一個東西用 is；you 和兩個以上用 are。這裡用 ${be}。`); };

const verb = (p: (typeof PEOPLE)[number], a: (typeof ACTS)[number]): string => (p.n === 's' ? a.s : a.v);
const daily: HandMake = (r) => { const p = r.of(PEOPLE), a = r.of(DO); return said(r, `${p.zh}每天${a.zh}。`, `${p.en} ${verb(p, a)} ${a.rest} every day.`, [], `先說誰，再說做什麼，every day（每天）放在最後。`); };
const doing: HandMake = (r) => { const p = r.of(PEOPLE), a = r.of(DO); return said(r, `${p.zh}正在${a.zh}。`, `${p.en} ${BE[p.n]} ${a.ing} ${a.rest}.`, [], `正在做的事用 ${BE[p.n]} 加上 ${a.ing}。`); };
const past: HandMake = (r) => {
  const p = r.of(PEOPLE), a = r.of(DO), no = r.n(0, 1) === 1;
  return no ? said(r, `${p.zh}昨天沒有${a.zh}。`, `${p.en} did not ${a.v} ${a.rest} yesterday.`, [], `昨天沒做的事用 did not，後面的動作用原來的樣子 ${a.v}。`) : said(r, `${p.zh}昨天${a.zh}了。`, `${p.en} ${a.past} ${a.rest} yesterday.`, a.past === a.v ? [] : [a.v], `昨天做的事用過去式：${a.v} 要換成 ${a.past}。`);
};
const askDo: HandMake = (r) => {
  const p = r.of(PEOPLE.filter((x) => x.n !== 'I' && x.en !== 'We')), a = r.of(DO), was = r.n(0, 1) === 1, d = p.n === 's' ? 'Does' : 'Do';
  return was ? said(r, `${p.zh}昨天${a.zh}了嗎？`, `Did ${low(p.en)} ${a.v} ${a.rest} yesterday?`, a.past === a.v ? [] : [a.past], `前面有 Did，後面的動作就用原來的樣子 ${a.v}。`) : said(r, `${p.zh}每天${a.zh}嗎？`, `${d} ${low(p.en)} ${a.v} ${a.rest} every day?`, [a.s], `前面有 ${d}，後面的動作就用原來的樣子 ${a.v}。`);
};
const whatDo: HandMake = (r) => { const p = r.of(PEOPLE.filter((x) => x.n !== 'I' && x.en !== 'We')), be = BE[p.n]; return r.n(0, 1) ? said(r, `${p.zh}正在做什麼？`, `What ${be} ${low(p.en)} doing?`, [r.of(['do', 'does', 'did'])], `問正在做什麼：What 放最前面，接著是 ${be}，最後用 doing。`) : said(r, `${p.zh}昨天做了什麼？`, `What did ${low(p.en)} do yesterday?`, [r.of(['doing', 'does'])], '問昨天做了什麼：What did 放前面，後面用 do。'); };

// ── 聽完拼字 ─────────────────────────────

/** 念起來和別的英文字一樣，只聽聲音分不出來，一定要給中文 */
const TWINS = new Set(['eye', 'write', 'read', 'flower', 'bear', 'blue', 'red', 'weak', 'deer', 'pear', 'hair', 'ant', 'toe', 'tea', 'bee', 'new', 'know', 'nose', 'sell', 'buy', 'cheap', 'whale', 'horse', 'plane', 'sweet', 'ring', 'rain', 'bored', 'throw', 'wait', 'steak', 'ball', 'bread', 'key', 'beach', 'gym', 'bean', 'sun', 'boy', 'close', 'wet', 'break', 'wave', 'knight', 'prince', 'gate', 'rest', 'check', 'stairs', 'floor', 'sword', 'poor', 'bell', 'weight', 'waste', 'guest', 'fair']);
/** among：和哪些字比過，中文意思都不一樣 */
export const spellable = (pool: readonly Word[], among: readonly Word[] = ALL_WORDS): Word[] => pool.filter((w) => /^[a-z]{3,10}$/.test(w.en) && !SKIP.has(w.en) && among.filter((x) => x.zh === w.zh).length === 1);
export const spell = (words: readonly Word[], lo: number, hi: number, more: number, among?: readonly Word[]): HandMake => {
  const pool = spellable(words, among).filter((w) => w.en.length >= lo && w.en.length <= hi);
  return (r) => {
    const { en, zh } = r.of(pool), extra = r.mix([...'abcdefghiklmnoprstuwy'].filter((c) => !en.includes(c))).slice(0, more);
    return { kind: 'tiles', q: '把這個英文字拼出來。', tiles: stir(r, [...en, ...extra]), gap: '', end: '', slots: en.length, hear: en, hint: `「${zh}」，${en.length} 個字母，第一個是 ${en[0]}`, twin: TWINS.has(en), accept: [en], shown: `${en}（${zh}）`, s: `${en} 是「${zh}」，一共 ${en.length} 個字母：${[...en].join('-')}。` };
  };
};

export const ENGLISH3: readonly HandSkill[] = [
  { id: 'spell', unitId: 'english-II-words', name: '聽完拼字', make: { 1: [spell(WORDS3, 3, 4, 1)], 2: [spell(WORDS3, 5, 5, 2)], 3: [spell(WORDS3, 6, 10, 2)] } },
  { id: 'words', unitId: 'english-II-basics', name: '把英文字排成句子', make: { 1: [feel, thing], 2: [have, asking, can], 3: [extraBe] } },
];
export const ENGLISH5: readonly HandSkill[] = [
  { id: 'spell', unitId: 'english-III-words', name: '聽完拼字', make: { 1: [spell(WORDS5, 3, 5, 2)], 2: [spell(WORDS5, 6, 7, 2)], 3: [spell(WORDS5, 8, 10, 2)] } },
  { id: 'words', unitId: 'english-III-tense', name: '把英文字排成句子', make: { 1: [daily, doing], 2: [past], 3: [askDo, whatDo] } },
];
