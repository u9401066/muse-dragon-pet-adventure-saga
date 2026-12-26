/** 國語的推論題：全部與部分、而且與或者、配對線索、誰說了真話。答案都由程式把所有情形列出來再決定 */
import type { Make, Rng } from './mathgen-core.ts';
import { cut, some } from './chinesegen-core.ts';
import { QUANT5 } from './chinesegen-lines.ts';

/** 可以放在一起的特徵：[有, 沒有] */
const TRAITS = QUANT5.map(cut) as [string, string][];
const three = (r: Rng) => some(r, TRAITS, 3) as [[string, string], [string, string], [string, string]];

// ── 凡是……都…… ─────────────────────────────

/** 一條規則：已知一頭，問另一頭；有兩種問得出來，兩種不能確定 */
export const allOf: Make = (r) => {
  const [[x, nx], [y, ny]] = three(r), who = r.who(), k = r.n(0, 3), given = [x, ny, y, nx][k]!, about = k === 0 || k === 3 ? [y, ny] : [x, nx];
  const sure = [y, nx, '', ''][k]!, a = sure ? `${who}一定${sure}` : `不能確定${who}${about[0]}還是${about[1]}`;
  return { q: `守衛說：「凡是${x}的人，都${y}。」我們知道${who}${given}。哪一個說法正確？`, a, w: [`${who}一定${about[0]}`, `${who}一定${about[1]}`, `不能確定${who}${about[0]}還是${about[1]}`, `守衛的話和${who}沒有關係`].filter((t) => t !== a).slice(0, 3),
    s: [`${who}${x}，照守衛的話就一定${y}。`, `如果${who}${x}，就會${y}；可是${who}${ny}，所以一定${nx}。`, `${y}的人不一定都${x}，守衛沒有這樣說，所以不能確定。`, `守衛只說到${x}的人；${nx}的人${y}還是${ny}，他沒有說。`][k]! };
};
/** 兩條規則接起來：甲都乙、乙都丙 */
export const chainOf: Make = (r) => {
  const [[x, nx], [y], [z, nz]] = three(r), who = r.who(), k = r.n(0, 3), given = [x, nz, z, nx][k]!, about = k === 0 || k === 3 ? [z, nz] : [x, nx], sure = [z, nx, '', ''][k]!, unsure = `不能確定${who}${about[0]}還是${about[1]}`, a = sure ? `${who}一定${sure}` : unsure;
  return { q: `已經知道：凡是${x}的人，都${y}；凡是${y}的人，都${z}。${who}${given}。哪一個說法正確？`, a, w: [`${who}一定${about[0]}`, `${who}一定${about[1]}`, unsure, `${who}一定${about[0]}，而且和${y}無關`].filter((t) => t !== a).slice(0, 3),
    s: `把兩句接起來：${x}的人都${y}，所以也都${z}。${[`${who}${x}，所以一定${z}。`, `${who}${nz}，所以一定${nx}。`, `反過來不一定：${z}的人，不一定都${x}。`, `${nx}的人會怎麼樣，這兩句話沒有說。`][k]}` };
};
/** 兩條規則推出第三句 */
export const thenAll: Make = (r) => {
  const [[x, nx], [y, ny], [z, nz]] = three(r), all = (p: string, q: string) => `${p}的人都${q}。`, no = r.n(0, 1) === 1;
  // 甲都乙、乙都丙 ⇒ 甲都丙；甲都乙、丙都不乙 ⇒ 甲都不丙
  const good = no ? [all(x, nz), all(z, nx)] : [all(x, z), all(nz, nx)], bad = no ? [all(x, z), all(z, x), all(nx, z), all(nz, x)] : [all(z, x), all(nx, nz), all(x, nz), all(nx, z)], a = r.of(good);
  return { q: `已經知道：${all(x, y).slice(0, -1)}；${no ? all(z, ny) : all(y, z)}根據這兩句話，哪一句一定對？`, a, w: some(r, bad, 3), s: no ? `${x}的人都${y}，${z}的人都${ny}，兩群人不可能重疊，所以${a}其他三句都可能不對。` : `${x}的人都${y}，${y}的人又都${z}，接起來就是${x}的人都${z}；反過來說，${nz}的人就${nx}。其他三句把方向弄反了，或說得太多。` };
};

// ── 而且、或者 ─────────────────────────────

const CAN = ['進入檔案室', '登上渡船', '參加遠征', '領取通行證', '借走地圖', '走進王宮', '擔任守夜人', '參加會議'];
/** 一個條件兩個部分，四個人剛好四種情形 */
export const bothOrOne: Make = (r) => {
  const [[x, nx], [y, ny]] = three(r), can = r.of(CAN), and = r.n(0, 1) === 1, p = r.people(4), state = r.mix([[1, 1], [1, 0], [0, 1], [0, 0]]) as [number, number][], hit = state.findIndex(([a, b]) => (and ? a && b : !a && !b));
  return { q: `規定：${x}${and ? '，而且' : '，或者'}${y}的人，才可以${can}。${p.map((n, i) => `${n}${state[i]![0] ? x : nx}、${state[i]![1] ? y : ny}`).join('；')}。只有誰${and ? '可以' : '不可以'}${can}？`, a: p[hit]!, w: p.filter((_, i) => i !== hit),
    s: `${and ? '「而且」表示兩項都要符合，少一項就不行' : '「或者」表示符合其中一項就可以，兩項都不符合才不行'}。${p[hit]}${and ? '兩項都符合' : '兩項都不符合'}，其他三個人${and ? '至少少了一項' : '至少符合一項'}。` };
};
/** 「而且」「或者」的相反 */
export const notBoth: Make = (r) => {
  const [[x, nx], [y, ny]] = three(r), who = r.who(), and = r.n(0, 1) === 1, two = (p: string, q: string) => `${who}${p}，而且${q}。`, one = (p: string, q: string) => `${who}${p}，或者${q}。`;
  return { q: `有人說：「${who}${x}，${and ? '而且' : '或者'}${y}。」後來發現這句話是假的。那麼，下面哪一句一定對？`, a: and ? one(nx, ny) : two(nx, ny), w: [two(and ? nx : x, ny), two(nx, y), and ? two(x, ny) : two(x, y)],
    s: and ? `「而且」要兩項都對才算對，只要有一項不對，整句就是假的，所以只能確定至少有一項不對，不能確定是哪一項。` : `「或者」只要一項對就算對，整句是假的，就表示兩項都不對：${nx}，而且${ny}。` };
};
/** 如果……就……的另一種說法 */
export const turned: Make = (r) => {
  const [[x, nx], [y, ny], [z, nz]] = three(r), who = r.who(), and = r.n(0, 1) === 1, j = and ? '而且' : '或者', k = and ? '或者' : '而且';
  return { q: `「只要${who}${x}，${j}${y}，就一定${z}。」哪一句的意思和它完全相同？`, a: `如果${who}${nz}，就是${nx}，${k}${ny}。`, w: [`如果${who}${z}，就是${x}，${j}${y}。`, `如果${who}${nx}，${k}${ny}，就一定${nz}。`, `如果${who}${nz}，就是${nx}，${j}${ny}。`],
    s: `把「如果甲，就乙」倒過來，要兩邊都換成相反的：「如果不是乙，就不是甲」。「${x}，${j}${y}」的相反是「${nx}，${k}${ny}」，連「${j}」也要換成「${k}」。` };
};

// ── 配對線索 ─────────────────────────────

const perms = (l: readonly number[]): number[][] => (l.length < 2 ? [[...l]] : l.flatMap((x, i) => perms(l.filter((_, k) => k !== i)).map((o) => [x, ...o]))), ORDERS = perms([0, 1, 2, 3]);
const SETS: readonly { lead: string; items: readonly string[]; is: string; ask: (x: string) => string }[] = [
  { lead: '四個人的工作各不相同', items: ['鐵匠', '醫生', '木匠', '廚師', '畫家', '船夫'], is: '是', ask: (x) => `${x}是誰` }, { lead: '四個人各帶了一樣東西', items: ['地圖', '繩子', '油燈', '水壺', '斧頭', '號角'], is: '帶了', ask: (x) => `帶${x}的是誰` }, { lead: '四個人住在四座不同的塔', items: ['東塔', '西塔', '南塔', '北塔'], is: '住在', ask: (x) => `住在${x}的是誰` }, { lead: '四個人各在不同的日子值班', items: ['星期一', '星期二', '星期三', '星期四'], is: '值班的日子是', ask: (x) => `${x}值班的是誰` },
];
const NOT: Readonly<Record<string, string>> = { 是: '不是', 帶了: '沒有帶', 住在: '不住在', 值班的日子是: '不在' };
/** count 條線索剛好只留下一種配法，少一條就不夠；sure 是可以直接說出答案的線索數 */
export const pairing = (count: number, sure: number): Make => (r) => {
  const set = r.of(SETS), p = r.people(4), items = some(r, set.items, 4), at = r.of(ORDERS), all: { say: string; ok: (o: number[]) => boolean; plain: boolean }[] = [], tail = set.is.startsWith('值班') ? '值班' : '';
  for (const i of [0, 1, 2, 3]) {
    const mine = at[i]!;
    all.push({ say: tail ? `${p[i]}在${items[mine]}值班` : `${p[i]}${set.is}${items[mine]}`, ok: (o) => o[i] === mine, plain: true });
    for (const k of [0, 1, 2, 3]) if (k !== mine) {
      all.push({ say: `${p[i]}${NOT[set.is]}${items[k]}${tail}`, ok: (o) => o[i] !== k, plain: false });
      const [a, b] = r.mix([mine, k]) as [number, number];
      all.push({ say: tail ? `${p[i]}在${items[a]}或${items[b]}值班` : `${p[i]}${set.is}${items[a]}或${items[b]}`, ok: (o) => o[i] === a || o[i] === b, plain: false });
    }
  }
  const pick = r.mix([...some(r, all.filter((c) => c.plain), sure), ...some(r, all.filter((c) => !c.plain), count - sure)]), left = (l: typeof all) => ORDERS.filter((o) => l.every((c) => c.ok(o))).length;
  if (left(pick) !== 1 || pick.some((c) => left(pick.filter((x) => x !== c)) === 1)) return null;
  const known = pick.filter((c) => c.plain).map((c) => c.say), i = r.n(0, 3);
  if (known.some((t) => t.startsWith(p[i]!))) return null;
  return { q: `${set.lead}。${pick.map((c) => c.say).join('，')}。${set.ask(items[at[i]!]!)}？${set.items.length > 4 ? `（四樣是${items.join('、')}）` : ''}`, a: p[i]!, w: p.filter((_, k) => k !== i), s: `每一樣只能配一個人，把不可能的一個一個劃掉，最後只剩一種配法：${p.map((n, k) => `${n}—${items[at[k]!]}`).join('、')}。` };
};

// ── 誰說了真話 ─────────────────────────────

const DEEDS = ['打翻墨水', '拿走鑰匙', '吃掉蜂蜜蛋糕', '弄熄爐火', '畫花了牆壁', '打開柵欄', '藏起地圖', '敲響大鐘'];
/** 四個人各說一句，truth 個人說真話；剛好只有一個人可能是做的人 */
export const honest = (truth: 1 | 3): Make => (r) => {
  const p = r.people(4), deed = r.of(DEEDS), said = p.map((_, i) => { const k = r.of([0, 1, 2, 3].filter((x) => x !== i)), no = r.n(0, 2); return no === 0 ? { say: `是${p[k]}`, ok: (c: number) => c === k } : no === 1 ? { say: `不是${p[k]}`, ok: (c: number) => c !== k } : { say: '不是我', ok: (c: number) => c !== i }; });
  if (new Set(said.map((x) => x.say)).size < 3) return null;
  const fit = [0, 1, 2, 3].filter((c) => said.filter((x) => x.ok(c)).length === truth);
  if (fit.length !== 1) return null;
  const c = fit[0]!, tell = p.filter((_, i) => said[i]!.ok(c)), lie = p.filter((_, i) => !said[i]!.ok(c));
  return { q: `有一個人${deed}。${p.map((n, i) => `${n}說：「${said[i]!.say}。」`).join('')}四個人裡只有一個人說${truth === 1 ? '真話' : '謊話'}。是誰${deed}的？`, a: p[c]!, w: p.filter((_, i) => i !== c), s: `一個一個假設看看。如果是${p[c]}，只有${(truth === 1 ? tell : lie).join('')}說${truth === 1 ? '真話' : '謊話'}，剛好符合；換成別人，說${truth === 1 ? '真話' : '謊話'}的就不是一個人。` };
};
