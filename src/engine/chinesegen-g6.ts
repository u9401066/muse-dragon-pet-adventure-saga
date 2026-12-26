/** 六年級國語的出題句型：字詞、成語、複句、修辭、說明與議論的寫法、推論，以及讀懂變化的數字 */
import type { Make, Rng, Skill } from './mathgen-core.ts';
import { G, glyph, idiom, opposite, some, sorts, sound, typo, vanish } from './chinesegen-core.ts';
import { KINDS5, lostList } from './chinesegen-g5.ts';
import { ARGUE6, EXPLAIN6, IDIOM6, LINK6, RHETORIC6, VANISH6 } from './chinesegen-lines467.ts';
import { allOf, chainOf, honest, pairing, thenAll } from './chinesegen-logic.ts';
import { GLYPH6, OPPOSITE6, SOUND6, TYPO6 } from './chinesegen-words467.ts';

const [fill, wrong, right, twin] = glyph(GLYPH6), [read, same, odd, pair] = sound(SOUND6), [anti, set, like] = opposite(OPPOSITE6), [spot, mend, count] = typo(TYPO6), [char, mean, scene] = idiom([IDIOM6]);
const [linkOf, linkPick, linkTwo] = sorts(LINK6, { one: (t) => `「${t}」前後兩件事是什麼關係？`, pick: (k) => `下面哪一句的前後是${k}關係？`, two: '哪兩句的前後關係相同？', tell: { 因果: '前後一個是原因，一個是結果', 轉折: '後面的意思和前面相反，或出人意料', 假設: '先假想一種情形，再說會怎麼樣', 條件: '說明要做到什麼，結果才會出現或都不變', 遞進: '後面比前面更進一步', 選擇: '在幾種做法或可能裡挑一種' } });
const [styleOf, stylePick, styleTwo] = sorts(RHETORIC6, { one: (t) => `「${t}」主要用了哪一種修辭？`, pick: (k) => `下面哪一句用了${k}？`, two: '哪兩句用了同一種修辭？', tell: { 排比: '連用三個以上句型相似的句子', 層遞: '一層比一層大，或一層比一層深', 映襯: '把相反的兩件事放在一起對照', 反問: '用問句說出早已肯定的意思，不需要回答', 誇飾: '把事情說得超過實際', 擬人: '把不是人的東西寫得像人一樣' } });
const [showOf, showPick, showTwo] = sorts(EXPLAIN6, { one: (t) => `「${t}」用了哪一種說明方法？`, pick: (k) => `下面哪一句用了${k}？`, two: '哪兩句用了同一種說明方法？', tell: { 舉例說明: '舉出一兩個例子，讓人容易明白', 數字說明: '用長度、重量、數量等數字，說得準確', 比較說明: '拿兩樣東西相比，看出不同', 分類說明: '照一個標準分成幾類，一類一類說' } });
const [partOf, partPick, partTwo] = sorts(ARGUE6, { one: (t) => `「${t}」放在議論的文章裡，這句話的作用是什麼？`, pick: (k) => `下面哪一句是在${k}？`, two: '哪兩句的作用相同？', tell: { 提出主張: '說出自己贊成或反對什麼', 說明理由: '說出為什麼這樣想', 舉出例子: '用發生過的事來支持看法', 描寫景物: '只寫出看到、聽到的樣子，沒有在說道理' } });

// ── 讀懂變化 ─────────────────────────────

const PLACES = ['東村', '西村', '南村', '北村'], TOPICS: readonly (readonly [string, string])[] = [['人口', '人'], ['羊群', '隻'], ['果樹', '棵'], ['藏書', '本'], ['馬車', '輛'], ['訪客', '人']];
interface Change { name: string; unit: string; was: number[]; now: number[]; text: string }
const change = (r: Rng): Change => { const [name, unit] = r.of(TOPICS), was = some(r, [40, 55, 60, 75, 80, 95, 110, 130], 4), up = some(r, [-20, -15, 5, 10, 25, 30, 35, 45], 4), now = was.map((x, i) => x + up[i]!); return { name, unit, was, now, text: `${PLACES.map((p, i) => `${p}去年 ${was[i]} ${unit}、今年 ${now[i]} ${unit}`).join('；')}。` }; };
const gaps = (c: Change) => c.now.map((x, i) => x - c.was[i]!), most = (v: readonly number[]) => v.indexOf(Math.max(...v)), least = (v: readonly number[]) => v.indexOf(Math.min(...v));
const grew: Make = (r) => {
  const c = change(r), g = gaps(c), up = r.n(0, 1) === 1, i = up ? most(g) : least(g);
  if (new Set(c.now).size < 4 || i === most(c.now) || i === least(c.now)) return null;
  return { q: `各村的${c.name}：${c.text}今年比去年${up ? '增加最多' : '減少最多'}的是哪一村？`, a: PLACES[i]!, w: PLACES.filter((_, k) => k !== i), s: `要用今年減去年：${PLACES.map((p, k) => `${p}${g[k]! > 0 ? '多' : '少'} ${Math.abs(g[k]!)}`).join('、')}，所以是${PLACES[i]}。今年數量最多的，不一定增加最多。` };
};
const claims = (c: Change): { say: string; ok: boolean }[] => {
  const g = gaps(c), out: { say: string; ok: boolean }[] = [];
  for (const i of [0, 1, 2, 3]) {
    out.push({ say: `${PLACES[i]}今年的${c.name}最多`, ok: most(c.now) === i }, { say: `${PLACES[i]}去年的${c.name}最多`, ok: most(c.was) === i }, { say: `${PLACES[i]}的${c.name}增加最多`, ok: most(g) === i }, { say: `${PLACES[i]}今年的${c.name}比去年少`, ok: g[i]! < 0 });
    for (const k of [0, 1, 2, 3]) if (k !== i) out.push({ say: `${PLACES[i]}增加的${c.name}比${PLACES[k]}多`, ok: g[i]! > g[k]! && g[i]! > 0 });
  }
  return out;
};
const trend: Make = (r) => {
  const c = change(r), g = gaps(c), all = claims(c).filter((x) => !/增加的/.test(x.say) || PLACES.every((p, i) => !x.say.includes(p) || g[i]! > 0)), want = r.n(0, 1) === 1;
  if (new Set(c.now).size < 4) return null;
  const x = r.of(all.filter((y) => y.ok === want));
  return { q: `各村的${c.name}：${c.text}下面哪一個說法${want ? '正確' : '錯誤'}？`, a: `${x.say}。`, w: some(r, all.filter((y) => y.ok !== want), 3).map((y) => `${y.say}。`), s: `先算每一村的變化：${PLACES.map((p, k) => `${p}${g[k]! > 0 ? '多' : '少'} ${Math.abs(g[k]!)}`).join('、')}。「數量最多」和「增加最多」是兩件事，要分開看。` };
};
const guess: Make = (r) => {
  const c = change(r), g = gaps(c), i = most(g), low = r.of([0, 1, 2, 3].filter((k) => g[k]! < 0).concat(least(c.now))), k = r.n(0, 3);
  if (new Set(c.now).size < 4) return null;
  const no = r.of([`${PLACES[i]}的${c.name}增加最多，是因為天氣好`, `${PLACES[k]}明年的${c.name}一定會再${g[k]! > 0 ? '增加' : '減少'}`, `${PLACES[low]}的人不喜歡現在的${c.name}`, `${PLACES[k]}前年的${c.name}比去年多`]);
  return { q: `各村的${c.name}：${c.text}下面哪一個推論，這些數字「不能」支持？`, a: `${no}。`, w: some(r, claims(c).filter((x) => x.ok), 3).map((x) => `${x.say}。`), s: `資料只有去年和今年的數量，沒有寫原因、心情，也沒有前年和明年。其他三個說法，比一比、減一減就能確定。` };
};

export const GRADE6: readonly Skill[] = [
  { id: 'glyph', unitId: 'chinese-III-vocab', codes: ['Ab-III-2'], name: '形近字與同音字', make: G([fill], [wrong, right], [twin]) },
  { id: 'sound', unitId: 'chinese-III-vocab', codes: ['Ab-III-2'], name: '多音字', make: G([read], [same, odd], [pair]) },
  { id: 'opposite', unitId: 'chinese-III-vocab', codes: ['Ab-III-2'], name: '相反詞與相近詞', make: G([anti], [set], [like]) },
  { id: 'idiom', unitId: 'chinese-III-vocab', codes: ['Ab-III-2'], name: '成語', make: G([char], [mean], [scene]) },
  { id: 'typo', unitId: 'chinese-III-vocab', codes: ['Ab-III-2'], name: '找錯別字', make: G([spot], [mend], [count]) },
  { id: 'link', unitId: 'chinese-III-rhetoric', codes: ['Ac-III-3'], name: '句子前後的關係', make: G([linkOf], [linkPick], [linkTwo]) },
  { id: 'rhetoric', unitId: 'chinese-III-rhetoric', codes: ['Bb-III-3'], name: '修辭', make: G([styleOf], [stylePick], [styleTwo]) },
  { id: 'explain', unitId: 'chinese-III-reading', codes: ['Bc-III-4'], name: '說明的方法', make: G([showOf], [showPick], [showTwo]) },
  { id: 'argue', unitId: 'chinese-III-reading', codes: ['Bd-III-3'], name: '主張、理由和例子', make: G([partOf], [partPick], [partTwo]) },
  { id: 'logic', unitId: 'chinese-III-rhetoric', codes: ['Ac-III-3'], name: '從規則推出結論', make: G([allOf], [chainOf], [thenAll]) },
  { id: 'clue', unitId: 'chinese-III-reading', codes: ['Bd-III-3'], name: '線索與真話', make: G([pairing(3, 2)], [pairing(4, 1)], [honest(3)]) },
  { id: 'trend', unitId: 'chinese-III-reading', codes: ['Bc-III-4'], name: '讀懂變化', make: G([grew], [trend], [guess]) },
  { id: 'lost', unitId: 'chinese-III-rhetoric', codes: ['Ac-III-3'], name: '少了什麼', make: G([vanish(VANISH6, KINDS5, '有一種字或標點從這段話裡全部消失了')], [lostList], []) },
];
