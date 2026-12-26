/** 國語出題的共用句型：三、五年級用同一種問法，換成各自的資料表 */
import type { Draft, Level, Make, Rng } from './mathgen-core.ts';

export const G = (one: Make[], two: Make[], three: Make[]): Readonly<Record<Level, readonly Make[]>> => ({ 1: one, 2: two, 3: three });
export const some = <T,>(r: Rng, list: readonly T[], n: number): T[] => r.mix(list).slice(0, n);
/** 挖成空格 */
export const BLANK = '（　）';
const pair = (text: string, by: string): [string, string] => { const i = text.indexOf(by); return [text.slice(0, i), text.slice(i + by.length)]; };
/** 句子本身有引號時，外面不再加一層 */
export const quote = (text: string): string => (text.includes('「') ? text : `「${text}」`);
export const cut = (text: string): string[] => text.split('|');

// ── 選字 ─────────────────────────────

interface Glyph { c: string; words: string[] }
const glyphs = (row: string): Glyph[] => cut(row).map((g) => { const [c, w] = pair(g, '='); return { c, words: w.split(',') }; });

export function glyph(rows: readonly string[]): [Make, Make, Make, Make] {
  const groups = rows.map(glyphs);
  const swap = (word: string, from: string, to: string) => word.replace(from, to);
  /** 「清」用在「清水」 */
  const uses = (list: readonly Glyph[], r: Rng) => list.map((g) => `「${g.c}」用在「${r.of(g.words)}」`).join('，');
  return [
    (r) => {
      const all = r.of(groups), it = r.of(all), word = r.of(it.words), w = some(r, all.filter((g) => g !== it), 3);
      return { q: `「${swap(word, it.c, BLANK)}」括號裡應該填哪一個字？`, a: it.c, w: w.map((g) => g.c), s: `這個詞是「${word}」。${uses(w.slice(0, 2), r)}，字長得像，用的地方不同，要連著整個詞一起記。` };
    },
    (r) => {
      const four = some(r, r.of(groups), 4), [bad, ...ok] = four as [Glyph, ...Glyph[]], word = r.of(bad.words), other = r.of(ok);
      return { q: '下面哪一個詞語寫錯了字？', a: swap(word, bad.c, other.c), w: ok.map((g) => r.of(g.words)), s: `正確的寫法是「${word}」。「${other.c}」用在「${r.of(other.words)}」，兩個字很像，不能互換。` };
    },
    (r) => {
      const four = some(r, r.of(groups), 4), [ok, ...rest] = four as [Glyph, ...Glyph[]], word = r.of(ok.words);
      const wrong = rest.map((g) => ({ right: r.of(g.words), c: g.c, to: r.of(four.filter((x) => x !== g)).c }));
      return { q: '下面哪一個詞語完全沒有寫錯字？', a: word, w: wrong.map((x) => swap(x.right, x.c, x.to)), s: `「${word}」正確。其他三個應該寫成${wrong.map((x) => `「${x.right}」`).join('、')}。` };
    },
    (r) => {
      const [x, y, z] = some(r, r.of(groups), 3) as [Glyph, Glyph, Glyph], a = r.of(x.words), b = r.of(y.words), two = (p: Glyph, q: Glyph) => `${p.c}、${q.c}`;
      return { q: `①${swap(a, x.c, BLANK)}②${swap(b, y.c, BLANK)}。兩個括號依序應該填哪一組字？`, a: two(x, y), w: [two(y, x), ...r.mix([two(x, z), two(z, y), two(z, x)])], s: `兩個詞是「${a}」和「${b}」。「${z.c}」用在「${r.of(z.words)}」。先各自讀出整個詞，再決定用哪個字。` };
    },
  ];
}

// ── 多音字 ─────────────────────────────

interface Sound { c: string; rs: { z: string; words: string[] }[] }
const TONES = ['', 'ˊ', 'ˇ', 'ˋ'];
const bare = (z: string) => z.replace(/[ˊˇˋ]/g, ''), tone = (z: string) => /[ˊˇˋ]/.exec(z)?.[0] ?? '';

export function sound(rows: readonly string[]): [Make, Make, Make, Make] {
  const list: Sound[] = rows.map((row) => ({ c: row[0]!, rs: cut(row.slice(2)).map((g) => { const [z, w] = pair(g, '='); return { z, words: w.split(',') }; }) }));
  const say = (s: Sound) => s.rs.map((x) => `「${x.words.slice(0, 2).join('、')}」讀${x.z}`).join('，');
  /** 至少有兩種讀音各有兩個詞，才能比較相同與不同 */
  const rich = list.filter((s) => s.rs.filter((x) => x.words.length >= 2).length >= 2);
  return [
    (r) => {
      const it = r.of(list), hit = r.of(it.rs), rest = it.rs.filter((x) => x !== hit).map((x) => x.z), word = r.of(hit.words);
      const crossed = rest.flatMap((z) => [bare(hit.z) + tone(z), bare(z) + tone(hit.z)]), toned = r.mix(TONES).map((t) => bare(hit.z) + t);
      return { q: `「${word}」的「${it.c}」怎麼讀？`, a: hit.z, w: [...rest, ...r.mix([...crossed, ...toned])].filter((z) => z !== hit.z), s: `「${it.c}」是多音字：${say(it)}。要看它在哪個詞裡，再決定讀音。` };
    },
    (r) => {
      const it = r.of(list), hit = r.of(it.rs), others = it.rs.filter((x) => x !== hit).flatMap((x) => x.words);
      if (hit.words.length < 2 || others.length < 3) return null;
      const [ref, same] = some(r, hit.words, 2) as [string, string];
      return { q: `「${ref}」的「${it.c}」，和下面哪一個「${it.c}」讀音相同？`, a: same, w: some(r, others, 3), s: `「${ref}」和「${same}」的「${it.c}」都讀${hit.z}。${say(it)}。` };
    },
    (r) => {
      const it = r.of(rich), hit = r.of(it.rs), rest = it.rs.filter((x) => x !== hit);
      if (hit.words.length < 3) return null;
      const odd = r.of(rest), word = r.of(odd.words);
      return { q: `下面哪一個「${it.c}」，讀音和其他三個不同？`, a: word, w: some(r, hit.words, 3), s: `「${word}」的「${it.c}」讀${odd.z}，其他三個都讀${hit.z}。` };
    },
    (r) => {
      const it = r.of(rich), two = it.rs.filter((x) => x.words.length >= 2), same: string[] = [], diff: string[] = [], put = (a: string, b: string) => r.mix([a, b]).join('、');
      for (const x of two) x.words.forEach((a, i) => x.words.slice(i + 1).forEach((b) => same.push(put(a, b))));
      it.rs.forEach((x, i) => it.rs.slice(i + 1).forEach((y) => x.words.forEach((a) => y.words.forEach((b) => diff.push(put(a, b))))));
      const ask = r.n(0, 1) === 0, [a, w] = ask ? [same, diff] : [diff, same];
      return w.length < 3 ? null : { q: `下面哪一組的兩個「${it.c}」，讀音${ask ? '相同' : '不同'}？`, a: r.of(a), w: some(r, w, 3), s: `${say(it)}。先讀出每個詞，再比較兩個「${it.c}」。` };
    },
  ];
}

// ── 反義與近義 ─────────────────────────────

export function opposite(rows: readonly string[]): [Make, Make, Make] {
  const list = rows.map((row) => { const [word, ant, syn, rel] = row.split('/') as [string, string, string, string]; return { word, ant, syn, rel: rel.split(',') }; });
  type Row = (typeof list)[number];
  const anti = (x: Row) => `${x.word}、${x.ant}`, near = (x: Row) => `${x.word}、${x.syn}`;
  return [
    (r) => { const x = r.of(list); return { q: `「${x.word}」的相反詞是哪一個？`, a: x.ant, w: [x.syn, ...x.rel], s: `「${x.word}」和「${x.ant}」意思相反。「${x.syn}」和「${x.word}」意思相近，不要看反了。` }; },
    (r) => {
      const four = some(r, list, 4), [x, ...rest] = four as [Row, ...Row[]], ask = r.n(0, 1) === 0;
      return ask ? { q: '下面哪一組詞語，意思「不是」相反的？', a: near(x), w: rest.map(anti), s: `「${x.word}」和「${x.syn}」意思相近，「${x.word}」的相反詞是「${x.ant}」。其他三組的意思都相反。` }
        : { q: '下面哪一組詞語，意思正好相反？', a: anti(x), w: rest.map(near), s: `「${x.word}」和「${x.ant}」正好相反。其他三組意思都相近，例如「${rest[0]!.word}」和「${rest[0]!.syn}」。` };
    },
    (r) => {
      const five = some(r, list, 5), [lead, x, ...rest] = five as [Row, Row, ...Row[]], ask = r.n(0, 1) === 0, [f, g] = ask ? [anti, near] : [near, anti];
      return { q: `「${lead.word}」和「${ask ? lead.ant : lead.syn}」的關係，和下面哪一組相同？`, a: f(x), w: rest.map(g), s: `「${lead.word}」和「${ask ? lead.ant : lead.syn}」意思${ask ? '相反' : '相近'}，「${f(x)}」也是。其他三組都是意思${ask ? '相近' : '相反'}的詞。` };
    },
  ];
}

// ── 錯別字 ─────────────────────────────

export function typo(rows: readonly string[]): [Make, Make, Make] {
  const list = rows.map((row) => ({ row, marks: [...row.matchAll(/\[(.)\|(.)\]/g)].map((m) => ({ ok: m[1]!, no: m[2]! })) }));
  const write = (row: string, bad: ReadonlySet<number>) => { let i = -1; return row.replace(/\[(.)\|(.)\]/g, (_, ok: string, no: string) => { i++; return bad.has(i) ? no : ok; }); };
  const one = (r: Rng) => { const x = r.of(list), i = r.n(0, x.marks.length - 1); return { text: write(x.row, new Set([i])), hit: x.marks[i]!, rest: x.marks.filter((_, k) => k !== i) }; };
  return [
    (r) => { const { text, hit, rest } = one(r); return { q: `「${text}」句中哪一個字寫錯了？`, a: hit.no, w: r.mix(rest.map((m) => m.ok)), s: `「${hit.no}」要改成「${hit.ok}」。其他三個字都沒有寫錯。檢查錯字時，要把每個詞完整的讀一遍。` }; },
    (r) => { const { text, hit, rest } = one(r); return { q: `「${text}」怎麼改，才會完全正確？`, a: `「${hit.no}」改成「${hit.ok}」`, w: r.mix(rest.map((m) => `「${m.ok}」改成「${m.no}」`)), s: `錯的字是「${hit.no}」，應該寫成「${hit.ok}」。其他的字本來就對，改了反而錯。` }; },
    (r) => {
      const x = r.of(list), k = r.n(1, 4), at = some(r, x.marks.map((_, i) => i), k), bad = x.marks.filter((_, i) => at.includes(i));
      return { q: `「${write(x.row, new Set(at))}」這句話裡一共有幾個錯字？`, a: `${k} 個`, w: [1, 2, 3, 4].filter((n) => n !== k).map((n) => `${n} 個`), s: `${bad.map((m) => `「${m.no}」要改成「${m.ok}」`).join('，')}，一共 ${k} 個。一個詞一個詞的檢查，才不會漏掉。` };
    },
  ];
}

// ── 連接詞 ─────────────────────────────

/** 「句子（_ 是空格）|正確的一組|填進去說不通的三組」 */
export const joins = (rows: readonly string[]): { text: string; a: string; w: string[] }[] => rows.map((row) => { const [text, a, w] = cut(row) as [string, string, string]; return { text, a, w: w.split(',') }; });
const HINT: Readonly<Record<string, string>> = {
  '因為……所以': '前面是原因，後面是它帶來的結果', '雖然……但是': '後面的結果和前面想的相反',
  '只要……就': '做到前面的條件，後面的結果就會出現', '不但……還': '前後兩件事都有，後面再加上一樣', '不是……就是': '只有兩種可能，一定是其中一種', '與其……不如': '比較以後，選擇後面那一件',
  '縱使……也': '就算前面的情形發生，結果還是不變', '非但……反而': '沒有得到預期的結果，還得到相反的結果', '之所以……是': '先說結果，再說原因',
  '無論……都': '不管前面是哪一種情形，結果都一樣', '即使……也': '就算前面的情形發生，結果還是不變', '除非……否則': '不做到前面那件事，就會有後面的結果', '既然……就': '前面已經是事實，所以應該照後面去做', '寧可……也不': '兩件事都不好受，情願選前面，絕不選後面',
};
export const hint = (j: string): string => HINT[j] ?? '';
export const joiner = (rows: readonly string[]): Make => {
  const list = joins(rows);
  return (r) => { const x = r.of(list), [one, two] = x.a.split('……') as [string, string]; return { q: `「${x.text.replaceAll('_', BLANK)}」兩個括號依序應該填哪一組？`, a: x.a, w: r.mix(x.w), s: `「${x.a}」表示${hint(x.a)}：「${x.text.replace('_', one).replace('_', two)}」換成其他三組，前後的意思就接不起來。` }; };
};

// ── 成語 ─────────────────────────────

/** 第一份是要考的成語，其他幾份只用來查意思。每一列：「成語|挖空的字:錯字三個|意思|情形|不合的三個成語」 */
export function idiom([rows, ...more]: readonly [readonly string[], ...(readonly string[])[]]): [Make, Make, Make] {
  const read = (line: string) => { const [name, hole, mean, scene, no] = cut(line) as [string, string, string, string, string]; return { name, c: hole[0]!, slips: [...hole.slice(2)], mean, scene, no: no.split(',') }; };
  const list = rows.map(read), meaning = new Map([...list, ...more.flat().map(read)].map((x) => [x.name, x.mean]));
  return [
    (r) => { const x = r.of(list); return { q: `「${x.mean}」，可以用成語「${x.name.replace(x.c, BLANK)}」來說。括號裡是哪一個字？`, a: x.c, w: r.mix(x.slips), s: `成語寫作「${x.name}」，意思是${x.mean}。「${x.slips[0]}」和「${x.c}」容易混淆，不能互換。` }; },
    (r) => {
    const x = r.of(list), ask = r.n(0, 1) === 0;
    return ask ? { q: `哪一個成語的意思是「${x.mean}」？`, a: x.name, w: r.mix(x.no), s: `「${x.name}」的意思就是${x.mean}。「${x.no[0]}」是${meaning.get(x.no[0]!)}，意思不同。` }
      : { q: `「${x.name}」是什麼意思？`, a: x.mean, w: r.mix(x.no).map((n) => meaning.get(n)!), s: `「${x.name}」是${x.mean}。「${meaning.get(x.no[0]!)}」說的是「${x.no[0]}」。` };
  },
    (r) => { const x = r.of(list); return { q: `${x.scene}。用哪一個成語形容這個情形最合適？`, a: x.name, w: r.mix(x.no), s: `「${x.name}」是${x.mean}，和這個情形相合。「${x.no[0]}」是${meaning.get(x.no[0]!)}，在這裡用不上。` }; },
  ];
}

/** 同一組連接詞從兩句話裡不見了 */
export const lostJoiner = (rows: readonly string[]): Make => {
  const same = joins(rows);
  return (r) => {
    const a = r.of([...new Set(same.map((x) => x.a))]), [x, y] = some(r, same.filter((z) => z.a === a), 2) as [(typeof same)[number], (typeof same)[number]], open = (t: string) => t.replaceAll('_', BLANK);
    const [one, two] = a.split('……') as [string, string];
    return { q: `有一組連接詞從兩句話裡不見了：①${open(x.text)}②${open(y.text)}把哪一組補回空格，兩句都說得通？`, a, w: r.mix(x.w), s: `「${a}」表示${hint(a)}。補回來，第一句就是「${x.text.replace('_', one).replace('_', two)}」，前後的關係又清楚了。` };
  };
};

// ── 消失題 ─────────────────────────────

/** 把一段話裡某一種標記 {k…} 的字全部拿掉；k 是空的就保留全部 */
export const without = (row: string, k: string): string => row.replace(/\{(.)([^}]*)\}/g, (_, kind: string, word: string) => (kind === k ? '' : word)).replace(/[，。；]/g, (m) => (k === '標' ? '' : m));
export const only = (row: string, k: string): string[] => [...row.matchAll(/\{(.)([^}]*)\}/g)].filter((m) => m[1] === k).map((m) => m[2]!);
export function vanish(rows: readonly string[], kinds: Readonly<Record<string, string>>, lead: string): Make {
  const keys = Object.keys(kinds);
  return (r): Draft => {
    const row = r.of(rows), k = r.of(keys), gone = k === '標' ? ['，', '。'] : [...new Set(only(row, k))];
    return { q: `${lead}：「${without(row, k)}」少了哪一種？`, a: kinds[k]!, w: keys.filter((x) => x !== k).map((x) => kinds[x]!),
      s: `${k === '標' ? '整段話沒有停頓，不知道該在哪裡斷開' : `不見的是${gone.map((g) => `「${g}」`).join('、')}，其他三種都還在`}。補回來以後，又讀得通了：「${without(row, '')}」` };
  };
}

// ── 分類題 ─────────────────────────────

const ROUND = ['①', '②', '③', '④'];
export interface Sorting { /** 問一個例子是哪一類 */ one: (text: string) => string; /** 問哪一個例子屬於這一類 */ pick: (kind: string) => string; /** 四個例子裡哪兩個同類 */ two: string; tell: Readonly<Record<string, string>>; show?: (text: string) => string; name?: (kind: string) => string }
/** 「類別 → 例子」的資料表，做成三種問法：是哪一類、哪一個是這一類、哪兩個同一類 */
export function sorts(table: Readonly<Record<string, readonly string[]>>, how: Sorting): [Make, Make, Make] {
  const kinds = Object.keys(table), show = how.show ?? ((t: string) => t), name = how.name ?? ((k: string) => k), why = (k: string) => `${name(k)}：${how.tell[k]}`;
  return [
    (r) => { const k = r.of(kinds), t = r.of(table[k]!), w = some(r, kinds.filter((x) => x !== k), 3); return { q: how.one(show(t)), a: k, w, s: `${why(k)}。${why(w[0]!)}。` }; },
    (r) => { const k = r.of(kinds), rest = some(r, kinds.filter((x) => x !== k), 3); return { q: how.pick(k), a: show(r.of(table[k]!)), w: rest.map((x) => show(r.of(table[x]!))), s: `${why(k)}。其他三個分別是${rest.map(name).join('、')}。` }; },
    (r) => {
      const [k, x, y] = some(r, kinds, 3) as [string, string, string], four = r.mix([...some(r, table[k]!, 2).map((t) => ({ t, k })), { t: r.of(table[x]!), k: x }, { t: r.of(table[y]!), k: y }]);
      const say = (l: readonly number[]) => l.map((i) => ROUND[i]).join('和'), hit = [0, 1, 2, 3].filter((i) => four[i]!.k === k), all = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].map(say), other = [0, 1, 2, 3].filter((i) => !hit.includes(i));
      return { q: `${four.map((z, i) => ROUND[i] + show(z.t)).join('')}${how.two}`, a: say(hit), w: some(r, all.filter((z) => z !== say(hit)), 3), s: `${say(hit)}都是${why(k)}。${other.map((i) => `${ROUND[i]}是${name(four[i]!.k)}`).join('，')}。` };
    },
  ];
}
