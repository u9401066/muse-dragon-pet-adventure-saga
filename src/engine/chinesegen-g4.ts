/** 四年級國語的出題句型：字詞、部首、詞類、疊字、成語、簡單複句、標點、修辭，以及讀信件與海報 */
import type { Make, Rng, Skill } from './mathgen-core.ts';
import { BLANK, G, glyph, idiom, joiner, lostJoiner, opposite, some, sorts, sound, typo, vanish } from './chinesegen-core.ts';
import { KINDS5 } from './chinesegen-g5.ts';
import { IDIOM5 } from './chinesegen-lines.ts';
import { IDIOM4, IDIOM6, JOIN4, MARK4, RHETORIC4, TWIN4, VANISH4, WORDS4 } from './chinesegen-lines467.ts';
import { GLYPH4, OPPOSITE4, ROOT4, SOUND4, TYPO4 } from './chinesegen-words467.ts';

const [fill, wrong, right, twin] = glyph(GLYPH4), [read, same, odd, pair] = sound(SOUND4), [anti, set, like] = opposite(OPPOSITE4), [spot, mend, count] = typo(TYPO4), [char, mean, scene] = idiom([IDIOM4, IDIOM5, IDIOM6]);
const [rootOf, rootPick, rootTwo] = sorts(ROOT4, { one: (t) => `查字典的時候，「${t}」要查哪一個部首？`, pick: (k) => `下面哪一個字的部首是「${k}」？`, two: '這四個字，哪兩個字要查同一個部首？', name: (k) => `「${k}」部`, tell: { 水: '多半和水有關，常寫成「氵」', 手: '多半和手的動作有關，常寫成「扌」', 言: '多半和說話有關', 金: '多半和金屬有關', 竹: '多半和竹子有關，寫在字的上面', 衣: '多半和衣物有關，常寫成「衤」', 肉: '多半和身體有關，常寫成「月」', 心: '多半和心情有關，常寫成「忄」', 足: '多半和腳的動作有關', 糸: '多半和絲線有關' } });
const [kindOf, kindPick, kindTwo] = sorts(WORDS4, { one: (t) => `「${t}」是哪一種詞？`, pick: (k) => `下面哪一個詞語是${k}？`, two: '這四個詞語，哪兩個是同一種詞？', tell: { 名詞: '人、事、物或地方的名稱', 動詞: '表示動作', 形容詞: '說明人或東西的樣子、性質', 數量詞: '數字加上量詞，說明有多少' } });
const [twinOf, twinPick, twinTwo] = sorts(TWIN4, { one: (t) => `「${t}」的疊字是照哪一種方式排的？`, pick: (k) => `下面哪一個詞語是照 ${k} 的方式排的？`, two: '哪兩個詞語的疊字排法相同？', tell: { AABB: '兩個字各自重疊，像「高高興興」', ABB: '後面的字重疊，像「亮晶晶」', ABAB: '整個詞重複一次，像「休息休息」', AAB: '前面的字重疊，像「散散步」' } });
const [styleOf, stylePick, styleTwo] = sorts(RHETORIC4, { one: (t) => `「${t}」用了哪一種寫法？`, pick: (k) => `下面哪一句用了${k}？`, two: '哪兩句用了同一種寫法？', tell: { 譬喻: '把一樣東西比作另一樣相似的東西', 擬人: '把不是人的東西寫得像人一樣', 誇飾: '把事情說得超過實際', 設問: '自己先提問，自己再回答' } });
const [markOf, markPick, markTwo] = sorts(MARK4, { one: (t) => `${t.includes('「') ? t : `「${t}」`}括號裡應該用哪一種標點？`, pick: (k) => `哪一句的括號裡應該用${k}？`, two: '哪兩句的括號裡，要用同一種標點？', show: (t) => t.replaceAll('_', BLANK), tell: { '冒號（：）': '用來引出後面的話或要列出的東西', '頓號（、）': '用來隔開並列的同類詞語', '書名號（《》）': '用來標示書名', '刪節號（……）': '表示還沒說完、省略或聲音拉長' } });

// ── 信件 ─────────────────────────────

const PLANS = ['划船', '摘蘋果', '放風箏', '看木偶戲', '釣魚', '撿貝殼', '野餐'], SPOTS = ['湖邊', '山坡上', '南村', '老風車旁', '廣場', '果園'], TAKE = ['水壺', '帽子', '繩子', '毯子', '雨衣', '籃子'], WEEK = ['一', '二', '三', '四', '五', '六', '日'], WISH = ['祝你平安', '祝你天天開心', '祝你身體健康', '祝你一切順利'];
const mail = (r: Rng) => { const [to, from] = r.people(2) as [string, string], day = `星期${r.of(WEEK)}`, spot = r.of(SPOTS), plan = r.of(PLANS), take = r.of(TAKE), wish = r.of(WISH), date = `${r.n(1, 12)} 月 ${r.n(1, 28)} 日`; return { to, from, day, spot, plan, take, wish, date, body: `${day}我們要去${spot}${plan}，請你一起來。記得帶${take}。` }; };
const mailAsk: Make = (r) => {
  const m = mail(r), k = r.n(0, 4), other = (l: readonly string[], x: string) => some(r, l.filter((y) => y !== x), 3), days = WEEK.map((d) => `星期${d}`), crowd = r.people(6).filter((n) => n !== m.from && n !== m.to);
  const [ask, a, w] = ([['這封信是誰寫的？', m.from, [m.to, ...crowd.slice(0, 2)]], ['這封信是寫給誰的？', m.to, [m.from, ...crowd.slice(0, 2)]], ['他們約在星期幾？', m.day, other(days, m.day)], ['他們要在哪裡見面？', m.spot, other(SPOTS, m.spot)], ['收信的人要帶什麼？', m.take, other(TAKE, m.take)]] as const)[k]!;
  return { q: `「親愛的${m.to}：${m.body}${m.wish}。${m.from}上，${m.date}。」${ask}`, a, w: [...w], s: `信的開頭寫收信的人${m.to}，最後寫寄信的人${m.from}；中間寫了時間、地點和要準備的東西。答案是${a}。` };
};
const PARTS = ['稱呼', '祝福的話', '寫信人的名字', '日期'];
const mailMissing: Make = (r) => {
  const m = mail(r), k = r.n(0, 3), bits = [`親愛的${m.to}：`, m.body, `${m.wish}。`, `${m.from}上`, `，${m.date}`];
  return { q: `有一封信寫著：「${bits.filter((_, i) => i !== [0, 2, 3, 4][k]).join('').replace('。，', '。')}」這封信少了哪一個部分？`, a: PARTS[k]!, w: PARTS.filter((_, i) => i !== k), s: `一封信要有稱呼、內容、祝福的話、寫信人的名字和日期。這封信少了${PARTS[k]}，${['不知道是寫給誰的', '結尾少了問候', '不知道是誰寫的', '不知道是哪一天寫的'][k]}。` };
};
const mailOrder: Make = (r) => {
  const m = mail(r), bits = [`親愛的${m.to}：`, m.body, `${m.wish}。`, `${m.from}上，${m.date}`], at = r.mix([0, 1, 2, 3]), say = (o: readonly number[]) => o.map((i) => '①②③④'[at.indexOf(i)]).join(''), a = say([0, 1, 2, 3]);
  return { q: `${at.map((i, n) => `${'①②③④'[n]}${bits[i]}`).join('')}把這四個部分排成一封信，哪一個順序正確？`, a, w: [say([0, 2, 1, 3]), say([3, 0, 1, 2]), say([0, 1, 3, 2])], s: `信要先寫稱呼，再寫內容，接著是祝福的話，最後才是名字和日期，所以是${a}。` };
};

// ── 海報 ─────────────────────────────

const CLASSES = ['陶土班', '木工班', '射箭班', '烘焙班', '編籃班', '合唱班', '騎馬班'];
const poster = (r: Rng, name = r.of(CLASSES)) => { const day = r.of(WEEK), from = r.n(1, 3), to = from + r.n(1, 2), age = r.n(7, 10), fee = r.n(3, 12) * 10, seats = r.n(6, 15); return { name, day, from, to, age, fee, seats, text: `${name}：每週${day}下午 ${from} 時到 ${to} 時，滿 ${age} 歲可以參加，限 ${seats} 人，每人 ${fee} 元。` }; };
const posterFind: Make = (r) => {
  const p = poster(r), k = r.n(0, 3), units = [`${p.age} 歲`, `${p.seats} 人`, `${p.fee} 元`, `${p.to - p.from} 小時`], asks = ['最小要幾歲才能參加？', '最多可以收幾個人？', '一個人要付多少元？', '一次上課多久？'], nums = [p.age, p.seats, p.fee, p.to - p.from], unit = [' 歲', ' 人', ' 元', ' 小時'][k]!;
  const w = [...new Set([...nums, nums[k]! + 1, nums[k]! + 2, p.to].filter((n) => n !== nums[k]))].slice(0, 3).map((n) => `${n}${unit}`);
  return { q: `海報寫著：「${p.text}」${asks[k]}`, a: units[k]!, w, s: `海報上有好幾個數字，要看清楚每個數字說的是什麼：${p.age} 歲是年齡，${p.seats} 人是名額，${p.fee} 元是費用，時間從 ${p.from} 時到 ${p.to} 時。` };
};
const posterWho: Make = (r) => {
  const p = poster(r), busy = r.of(WEEK.filter((d) => d !== p.day)), [a, b, c, d] = r.people(4) as [string, string, string, string], old = () => r.n(p.age, p.age + 3);
  const say = (n: string, y: number, day: string, m: number) => `${n}，${y} 歲，星期${day}有空，帶了 ${m} 元`;
  return { q: `「${p.text}」哪一個人可以參加？`, a: say(a, old(), p.day, p.fee + r.n(0, 2) * 10), w: [say(b, p.age - 1, p.day, p.fee + 10), say(c, old(), busy, p.fee + 10), say(d, old(), p.day, p.fee - 10)], s: `三個條件都要合：滿 ${p.age} 歲，星期${p.day}有空，至少帶 ${p.fee} 元。只有${a}三項都符合。` };
};
const posterCost: Make = (r) => {
  const [m, n] = some(r, CLASSES, 2) as [string, string], x = poster(r, m), y = poster(r, n), k = r.n(2, 4), cut = r.of([10, 20]), off = (p: typeof x) => Math.max(...[p.fee * k - cut * k]), cost = off(x), other = off(y);
  if (Math.min(x.fee, y.fee) <= cut + 10 || x.fee === y.fee) return null;
  const more = Math.abs(x.fee - y.fee) * k;
  return r.n(0, 1) ? { q: `${m}每人 ${x.fee} 元，${n}每人 ${y.fee} 元；兩個人以上一起報名，每人少 ${cut} 元。${k} 個人一起報名${m}，一共要付多少元？`, a: `${cost} 元`, w: [`${x.fee * k} 元`, `${x.fee * k - cut} 元`, `${other} 元`], s: `${k} 個人一起報名，每人少 ${cut} 元，變成 ${x.fee - cut} 元；${k} 個人是 ${cost} 元。少的是「每人」${cut} 元，不是一共少 ${cut} 元。` }
    : { q: `${m}每人 ${x.fee} 元，${n}每人 ${y.fee} 元。${k} 個人要報名比較便宜的那一班，會比報名另一班少付多少元？`, a: `${more} 元`, w: [`${more / k} 元`, `${Math.min(x.fee, y.fee) * k} 元`, `${more + 10} 元`], s: `每人相差 ${more / k} 元，${k} 個人就差 ${more} 元。問的是「少付多少」，不是「一共付多少」。` };
};

export const GRADE4: readonly Skill[] = [
  { id: 'glyph', unitId: 'chinese-II-words', codes: ['Ab-II-2'], name: '形近字與同音字', make: G([fill], [wrong, right], [twin]) },
  { id: 'sound', unitId: 'chinese-II-words', codes: ['Ab-II-2'], name: '多音字', make: G([read], [same, odd], [pair]) },
  { id: 'opposite', unitId: 'chinese-II-words', codes: ['Ab-II-6'], name: '相反詞與相近詞', make: G([anti], [set], [like]) },
  { id: 'typo', unitId: 'chinese-II-words', codes: ['Ab-II-2'], name: '找錯別字', make: G([spot], [mend], [count]) },
  { id: 'root', unitId: 'chinese-II-words', codes: ['Ab-II-3', 'Ab-II-10'], name: '部首', make: G([rootOf], [rootPick], [rootTwo]) },
  { id: 'idiom', unitId: 'chinese-II-words', codes: ['Ab-II-6'], name: '成語', make: G([char], [mean], [scene]) },
  { id: 'kind', unitId: 'chinese-II-words', codes: ['Ab-II-8'], name: '詞類', make: G([kindOf], [kindPick], [kindTwo]) },
  { id: 'twin', unitId: 'chinese-II-words', codes: ['Ab-II-7'], name: '疊字的排法', make: G([twinOf], [twinPick], [twinTwo]) },
  { id: 'joiner', unitId: 'chinese-II-measure', codes: ['Ac-II-3'], name: '連接詞', make: G([joiner(JOIN4)], [lostJoiner(JOIN4)], []) },
  { id: 'mark', unitId: 'chinese-II-measure', codes: ['Ac-II-3'], name: '標點符號', make: G([markOf], [markPick], [markTwo]) },
  { id: 'rhetoric', unitId: 'chinese-II-reading', codes: ['Bb-II-4'], name: '句子的寫法', make: G([styleOf], [stylePick], [styleTwo]) },
  { id: 'mail', unitId: 'chinese-II-reading', codes: ['Be-II-1'], name: '讀信與寫信', make: G([mailAsk], [mailMissing], [mailOrder]) },
  { id: 'poster', unitId: 'chinese-II-reading', codes: ['Be-II-1'], name: '讀懂海報', make: G([posterFind], [posterWho], [posterCost]) },
  { id: 'lost', unitId: 'chinese-II-measure', codes: ['Ac-II-3', 'Ab-II-8'], name: '少了什麼', make: G([vanish(VANISH4, KINDS5, '有一種字或標點從這段話裡全部消失了')], [lostJoiner(JOIN4)], []) },
];
