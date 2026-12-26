/** 國一國語的出題句型：字詞、成語、造字、文言字詞、修辭、標點、敘述順序、論證、句型與推論 */
import type { Make, Rng, Skill } from './mathgen-core.ts';
import { G, cut, glyph, idiom, lostJoiner, some, sorts, sound, typo, vanish } from './chinesegen-core.ts';
import { KINDS5 } from './chinesegen-g5.ts';
import { ARGUE7, IDIOM7, JOIN7, MAKE7, MARK7, OLD7, RELATE7, RHETORIC7, TIME7, TYPE7, VANISH7 } from './chinesegen-lines467.ts';
import { bothOrOne, honest, notBoth, pairing, turned } from './chinesegen-logic.ts';
import { GLYPH7, SOUND7, TYPO7 } from './chinesegen-words467.ts';

const [fill, wrong, right, twin] = glyph(GLYPH7), [read, same, odd, pair] = sound(SOUND7), [spot, mend, count] = typo(TYPO7), [char, mean, scene] = idiom([IDIOM7]);
const [makeOf, makePick, makeTwo] = sorts(MAKE7, { one: (t) => `「${t}」是用哪一種造字方法造出來的？`, pick: (k) => `下面哪一個是${k}字？`, two: '這四個字，哪兩個的造字方法相同？', tell: { 象形: '照著東西的樣子畫下來', 指事: '用記號指出抽象的意思或位置', 會意: '把幾個字的意思合起來，變成新的意思', 形聲: '一部分表示意思，一部分表示聲音' } });
const [styleOf, stylePick, styleTwo] = sorts(RHETORIC7, { one: (t) => `「${t}」主要用了哪一種修辭？`, pick: (k) => `下面哪一句用了${k}？`, two: '哪兩句用了同一種修辭？', tell: { 頂真: '用上一句的結尾，當作下一句的開頭', 對偶: '上下兩句字數相同、詞性相對', 借代: '不直接說出名稱，用相關的東西代替', 倒反: '說的和真正的意思相反', 映襯: '把相反的兩件事放在一起對照', 層遞: '一層比一層大，或一層比一層深' } });
const [markOf, markPick, markTwo] = sorts(MARK7, { one: (t) => `${t.startsWith('「') ? t : `「${t}」`}句中的標點有什麼作用？`, pick: (k) => `下面哪一句的標點是「${k}」？`, two: '哪兩句的標點，用法完全相同？', tell: { '破折號轉換話題': '前後說的是兩件事，話題突然換了', '破折號補充說明': '後面是在解釋前面提到的人或事', '刪節號表示話沒說完': '說話的人停住了，後面的話沒有說出來', '刪節號表示列舉未完': '前面舉了幾樣，還有很多沒寫', '引號強調特別的意思': '這個詞在這裡有不同於平常的意思' } });
const [proofOf, proofPick, proofTwo] = sorts(ARGUE7, { one: (t) => `${t.includes('「') ? t : `「${t}」`}這段話用了哪一種論證方法？`, pick: (k) => `下面哪一段用了${k}？`, two: '哪兩段用了同一種論證方法？', tell: { 舉例論證: '用發生過的事來證明道理', 引用論證: '引用名言、諺語或古書來支持看法', 對比論證: '拿兩種相反的情形相比，道理就清楚了', 比喻論證: '用熟悉的東西打比方來說明道理' } });
const [tieOf, tiePick, tieTwo] = sorts(RELATE7, { one: (t) => `「${t}」這兩個詞是什麼關係？`, pick: (k) => `下面哪一組的兩個詞是「${k}」的關係？`, two: '哪兩組的關係相同？', tell: { 整體與部分: '後面的東西是前面的一部分', 原料與成品: '後面的東西是用前面的材料做成的', 工具與使用的人: '後面的人工作時常用前面的工具', 意思相反: '兩個詞的意思正好相反', 意思相近: '兩個詞的意思差不多' } });
const [typeOf, typePick, typeTwo] = sorts(TYPE7, { one: (t) => `「${t}」是哪一種句型？`, pick: (k) => `下面哪一句是${k}？`, two: '哪兩句是同一種句型？', tell: { 敘事句: '說明誰做了什麼事，重點在動作', 有無句: '說明有什麼或沒有什麼', 表態句: '說明人或東西是什麼樣子，重點在形容', 判斷句: '說明一樣東西是什麼、不是什麼' } });

// ── 文言字詞 ─────────────────────────────

const olds = OLD7.map((x) => { const [text, word, mean, no, from] = cut(x) as [string, string, string, string, string]; return { text, word, mean, no: no.split(','), from }; });
type Old = (typeof olds)[number];
const cite = (x: Old) => (/^(望|登|黃鶴樓|回鄉|桃花|五柳)/.test(x.from) ? `〈${x.from}〉` : `《${x.from}》`);
const oldMean: Make = (r) => { const x = r.of(olds); return { q: `「${x.text}」（${cite(x)}）句中的「${x.word}」是什麼意思？`, a: x.mean, w: x.no, s: `這裡的「${x.word}」是「${x.mean}」，和現在常說的「${x.no[0]}」不同。讀文言文時，要把字放回句子裡想。` }; };
const oldTwo: Make = (r) => {
  const [x, y] = some(r, olds, 2) as [Old, Old], two = (a: string, b: string) => `${a}／${b}`;
  return x.word === y.word ? null : { q: `①「${x.text}」的「${x.word}」②「${y.text}」的「${y.word}」。兩個字的意思，依序是哪一組？`, a: two(x.mean, y.mean), w: [two(x.no[0]!, y.mean), two(x.mean, y.no[0]!), two(x.no[0]!, y.no[0]!)], s: `①的「${x.word}」是「${x.mean}」，②的「${y.word}」是「${y.mean}」。「${x.no[0]}」和「${y.no[0]}」是現在的意思，放進句子裡就讀不通。` };
};
const oldCheck: Make = (r) => {
  const four = some(r, olds, 4) as [Old, ...Old[]], [x, ...rest] = four, ok = r.n(0, 1) === 1, say = (o: Old, yes: boolean) => `「${o.text}」的「${o.word}」：${yes ? o.mean : o.no[0]}`;
  return new Set(four.map((o) => o.text)).size < 4 ? null : { q: `下面哪一個字詞的解釋是${ok ? '正確' : '錯誤'}的？`, a: say(x, ok), w: rest.map((o) => say(o, !ok)), s: ok ? `「${x.word}」在這裡是「${x.mean}」。其他三個都用了現在的意思，正確的是${rest.map((o) => `「${o.word}」${o.mean}`).join('、')}。` : `「${x.word}」在這裡是「${x.mean}」，不是「${x.no[0]}」。其他三個解釋都正確。` };
};

// ── 敘述順序 ─────────────────────────────

const events = TIME7.map((x) => cut(x)), WAYS = { 順敘: [0, 1, 2, 3, 4], 倒敘: [4, 0, 1, 2, 3], 插敘: [1, 2, 0, 3, 4], 補敘: [1, 2, 3, 4, 0] } as const, NAMES = Object.keys(WAYS) as (keyof typeof WAYS)[];
const WHY = { 順敘: '照著事情發生的先後寫', 倒敘: '先寫結局，再回頭從開始寫起', 插敘: '寫到一半，插進以前發生的事，再接著寫下去', 補敘: '事情寫完了，才在最後補上以前發生的事' }, CIRCLE = '①②③④⑤';
const order = (k: keyof typeof WAYS) => WAYS[k].map((i) => CIRCLE[i]).join('');
const timeName: Make = (r) => { const e = r.of(events), k = r.of(NAMES); return { q: `事情發生的先後是：${e.map((t, i) => CIRCLE[i] + t.replace(/。$/, '')).join('；')}。作者照${order(k)}的順序寫，這是哪一種寫法？`, a: k, w: NAMES.filter((x) => x !== k), s: `${k}是${WHY[k]}。①發生得最早，⑤是結局，看①和⑤放在哪裡就知道。` }; };
const timePlan: Make = (r) => { const e = r.of(events), k = r.of(NAMES); return { q: `事情發生的先後是：${e.map((t, i) => CIRCLE[i] + t).join('；')}。如果要用${k}來寫，應該照哪一個順序？`, a: order(k), w: NAMES.filter((x) => x !== k).map(order), s: `${k}是${WHY[k]}，所以是${order(k)}。` }; };
const timeRead: Make = (r: Rng) => { const e = r.of(events), k = r.of(NAMES); return { q: `「${WAYS[k].map((i) => `${e[i]!.replace(/「(.+?)。?」/g, '『$1』').replace(/。$/, '')}。`).join('')}」這段文字用了哪一種敘述順序？`, a: k, w: NAMES.filter((x) => x !== k), s: `最早發生的是「${e[0]!.replace(/「(.+?)。?」/g, '『$1』')}」，結局是「${e[4]!.replace(/「(.+?)。?」/g, '『$1』')}」。${k}是${WHY[k]}。` }; };

export const GRADE7: readonly Skill[] = [
  { id: 'glyph', unitId: 'chinese-IV-words', codes: ['Ab-IV-3'], name: '形近字與同音字', make: G([fill], [wrong, right], [twin]) },
  { id: 'sound', unitId: 'chinese-IV-words', codes: ['Ab-IV-6'], name: '多音字', make: G([read], [same, odd], [pair]) },
  { id: 'idiom', unitId: 'chinese-IV-words', codes: ['Ab-IV-6'], name: '成語', make: G([char], [mean], [scene]) },
  { id: 'typo', unitId: 'chinese-IV-words', codes: ['Ab-IV-3'], name: '找錯別字', make: G([spot], [mend], [count]) },
  { id: 'make', unitId: 'chinese-IV-words', codes: ['Ab-IV-3'], name: '造字的方法', make: G([makeOf], [makePick], [makeTwo]) },
  { id: 'tie', unitId: 'chinese-IV-words', codes: ['Ac-IV-3'], name: '詞語的關係', make: G([tieOf], [tiePick], [tieTwo]) },
  { id: 'old', unitId: 'chinese-IV-classical', codes: ['Ab-IV-6', 'Ab-IV-7'], name: '文言字詞', make: G([oldMean], [oldTwo], [oldCheck]) },
  { id: 'type', unitId: 'chinese-IV-words', codes: ['Ac-IV-3'], name: '句型', make: G([typeOf], [typePick], [typeTwo]) },
  { id: 'mark', unitId: 'chinese-IV-words', codes: ['Ac-IV-1'], name: '標點的作用', make: G([markOf], [markPick], [markTwo]) },
  { id: 'rhetoric', unitId: 'chinese-IV-reading', codes: ['Ad-IV-1'], name: '修辭', make: G([styleOf], [stylePick], [styleTwo]) },
  { id: 'time', unitId: 'chinese-IV-reading', codes: ['Ba-IV-1'], name: '敘述的順序', make: G([timeName], [timePlan], [timeRead]) },
  { id: 'proof', unitId: 'chinese-IV-reading', codes: ['Bd-IV-1', 'Bd-IV-2'], name: '論證的方法', make: G([proofOf], [proofPick], [proofTwo]) },
  { id: 'logic', unitId: 'chinese-IV-reading', codes: ['Ac-IV-3'], name: '而且與或者', make: G([bothOrOne], [notBoth], [turned]) },
  { id: 'clue', unitId: 'chinese-IV-reading', codes: ['Ac-IV-3'], name: '線索與真話', make: G([pairing(4, 1)], [honest(3)], [honest(1)]) },
  { id: 'lost', unitId: 'chinese-IV-words', codes: ['Ac-IV-1', 'Ac-IV-3'], name: '少了什麼', make: G([vanish(VANISH7, KINDS5, '有一種字或標點從這段話裡全部消失了')], [lostJoiner(JOIN7)], []) },
];
