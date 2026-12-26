/** 六年級社會的另一套解法：只看題幹與附圖，不引用出題程式 */
import { best, grid, nums, one, table, total, truth, type Figure, type Rule } from './figure-reader.ts';

// ── 地層、投票資格 ──

/** 由上到下每一層的東西 */
const beds = (f: Figure): string[] => f.texts.filter((t) => t.s !== '挖開的地層').sort((a, b) => a.y - b.y).map((t) => t.s);
const climbing = (v: readonly number[]): boolean => v.every((x, i) => i === 0 || x > v[i - 1]!);
interface Voter { man: boolean; age: number; tax: boolean }
/** 「24 歲的男性，沒有繳稅」 */
const voter = (s: string): Voter => ({ age: nums(s)[0]!, man: s.includes('男性'), tax: !s.includes('沒有') });
const laws = (f: Figure) => table(f).slice(1).map((r) => ({ from: nums(r[0]!)[0]!, ok: (v: Voter) => (r[1] === '男女都可以' || v.man) && v.age >= nums(r[2]!)[0]! && (r[3] === '不限' || v.tax) }));
const mayVote = (f: Figure, year: number, v: Voter): boolean => laws(f).filter((l) => l.from <= year).pop()?.ok(v) ?? false;

// ── 說法：同一件事的不同講法記成同一個記號 ──

const SAME = ['天剛亮 清晨時分', '太陽下山後 夜裡點著燈', '下著大雨 大家都淋溼了', '一滴雨也沒下 天上沒有雲', '三十五人 三十多人', '不到十人 只有八個人', '石橋旁 河邊的橋頭', '山頂上 最高的山頭', '順利談成 雙方握手同意', '不歡而散 吵完就走了'].map((s) => s.split(' '));
const PROOF: Record<string, string> = { 日出時的鐘聲記在帳上: '天剛亮', 帳上記著點燈用的油錢: '太陽下山後', 書記的紙被雨水打溼: '下著大雨', 日記說那天沒有一片雲: '一滴雨也沒下', 簽名簿上有三十五個名字: '三十五人', 簽名簿上只有八個名字: '不到十人', 會後修了河邊的橋頭: '石橋旁', 會後到山頂收椅子: '山頂上', 約定上有雙方的印章: '順利談成', 約定上沒有人蓋章: '不歡而散' };
const gist = (s: string): string => one(SAME, (g) => g.includes(PROOF[s] ?? s))[0]!;

// ── 預算、工程 ──

const slices = (f: Figure) => { const m = new Map(f.texts.map((t) => { const [n, p] = t.s.split(' ') as [string, string]; return [n, nums(p)[0]!] as const; })); if (total([...m.values()]) !== 100) throw new Error('比率加起來不是 100'); return m; };
const twoYears = (f: Figure) => { const [head, a, b] = table(f) as [string[], string[], string[]], names = head.slice(1, -1), all = [a, b].map((r) => nums(r[r.length - 1]!)[0]!) as [number, number], pct = (y: 0 | 1, n: string) => nums([a, b][y]![names.indexOf(n) + 1]!)[0]!; for (const y of [0, 1] as const) if (total(names.map((n) => pct(y, n))) !== 100) throw new Error('比率加起來不是 100'); return { names, pct, more: (n: string) => (pct(1, n) * all[1] - pct(0, n) * all[0]) / 100 }; };
const day = (s: string): number => { const [m, d] = nums(s) as [number, number]; return m * 100 + d; };
/** 每一項工程犯了哪些規定 */
const works = (f: Figure) => { const t = grid(f); return t.rows.map((n) => ({ n, early: day(t.at(n, '開工')) < day(t.at(n, '議會通過')), over: t.num(n, '花掉') > t.num(n, '通過金額') })); };

// ── 土地利用、飛行規定 ──

const USE: Record<string, string> = { 農田: '田', 樹林: '林', 房屋: '屋', 工廠: '廠', 池塘: '塘' };
/** 左右兩張圖，照位置一格一格讀 */
const maps = (f: Figure) => { const c = f.texts.filter((t) => t.s.length === 1).sort((a, b) => a.y - b.y || a.x - b.x), l = c.filter((t) => t.x < 170), r = c.filter((t) => t.x > 170); if (l.length !== r.length || l.some((t, i) => Math.abs(r[i]!.x - t.x - 174) > 1 || r[i]!.y !== t.y)) throw new Error('兩張圖對不齊'); return { old: l.map((t) => t.s), now: r.map((t) => t.s) }; };
const count = (m: readonly string[], u: string): number => m.filter((x) => x === USE[u]).length;
const flight = (p: string) => { const [, high, far, end] = /不能高過 (\d+) 公尺，要離學舍 (\d+) 公尺以上，(\d+) 時以後不准飛/.exec(p)!.map(Number) as [number, number, number, number]; return { high, far, end }; };
const broken = (r: { high: number; far: number; end: number }, high: number, far: number, at: number): string[] => [high > r.high ? '飛得太高' : '', far < r.far ? '離學舍太近' : '', at >= r.end ? '飛得太晚' : ''].filter(Boolean);
const plans = (f: Figure) => { const t = grid(f); return t.rows.map((n) => ({ n, v: [t.num(n, '飛多高'), t.num(n, '離學舍'), t.num(n, '什麼時候')] as const })); };

// ── 表決、時差 ──

const VETO = /要有 (\d+) 國以上贊成；(\d+) 個創始國只要有一國反對/;
/** 某城比王都快幾小時（慢是負的） */
const fast = (f: Figure, n: string): number => { if (n === '王都') return 0; const s = grid(f).at(n, '和王都相比'); return nums(s)[0]! * (s.startsWith('快') ? 1 : -1); };
/** 「前一天 23 時」從當天 0 時算起是幾小時 */
const hour = (c: string): number => nums(c)[0]! + (c.startsWith('前一天') ? -24 : c.startsWith('隔天') ? 24 : 0);

export const SOCIAL6: Record<string, Rule[]> = {
  dig: [
    [/哪一樣最(早|晚)埋進土裡/, (m, f) => { const b = beds(f); return m[1] === '早' ? b[b.length - 1]! : b[0]!; }], [/挖開一處遺址.+哪一個說法正確/, (_, f) => (c) => { const m = /^(.+)比(.+)早埋進土裡$/.exec(c)!, b = beds(f); if (!b.includes(m[1]!) || !b.includes(m[2]!)) throw new Error('圖上沒有'); return b.indexOf(m[1]!) > b.indexOf(m[2]!); }],
    [/照生活的年代由(早到晚|晚到早)排/, (m, f) => { const t = grid(f), age = (n: string) => (t.at(n, '鐵器') === '有' ? 3 : t.at(n, '陶器') === '有' ? 2 : 1), l = [...t.rows].sort((a, b) => age(a) - age(b)); if (new Set(t.rows.map(age)).size !== 3) throw new Error('分不出先後'); return (m[1] === '早到晚' ? l : l.reverse()).map((n) => n.replace('遺址', '')).join('、'); }],
    [/其中有一筆數字抄錯了/, (_, f) => { const r = table(f).slice(1), v = r.map((x) => nums(x[1]!)[0]!); return one(r, (_x, i) => climbing(v.filter((_y, k) => k !== i)))[0]!; }],
  ],
  suffrage: [
    [/。(\d+) 年投票的時候，哪一個人(可以|不可以)投票/, (m, f) => (c) => mayVote(f, Number(m[1]), voter(c)) === (m[2] === '可以')],
    [/誰本來不能投票，因為 (\d+) 年修改規定/, (m, f) => (c) => { const y = Number(m[1]); return !mayVote(f, y - 1, voter(c)) && mayVote(f, y, voter(c)); }],
    [/是(男性|女性)，(\d+) 年出生，長大以後一直(有|沒有)繳稅。從哪一年起/, (m, f) => { const born = Number(m[2]); for (let y = born; y < born + 100; y++) if (mayVote(f, y, { man: m[1] === '男性', age: y - born, tax: m[3] === '有' })) return y; throw new Error('一輩子不能投票'); }],
  ],
  witness: [
    [/說法在哪一項互相矛盾/, (_, f) => one(table(f).slice(1), (r) => gist(r[1]!) !== gist(r[2]!))[0]!],
    [/誰的說法和另外三個人合不起來/, (_, f) => { const r = table(f).slice(1), k = r.map((x) => x.slice(1).map(gist)); return one(r, (_x, i) => { const rest = k.filter((_y, j) => j !== i); return rest.every((y) => y.join() === rest[0]!.join()) && k[i]!.join() !== rest[0]!.join(); })[0]!; }],
    [/三樣證據：(.+?)。誰的說法和三樣證據都相符/, (m, f) => { const p = m[1]!.split('；').map(gist); return one(table(f).slice(1), (r) => r.slice(1).every((x) => p.includes(gist(x))))[0]!; }],
  ],
  spending: [
    [/預算是 (\d+) 萬元，.+?比率。(..)和(..)一共花/, (m, f) => (Number(m[1]) * (slices(f).get(m[2]!)! + slices(f).get(m[3]!)!)) / 100], [/預算是 (\d+) 萬元，.+?比率。(..)花多少/, (m, f) => (Number(m[1]) * slices(f).get(m[2]!)!) / 100],
    [/哪一項的「錢數」增加最多/, (_, f) => { const t = twoYears(f); return t.names[best(t.names.map(t.more), true)]!; }],
    [/兩年的預算比率和總數。哪一個說法正確/, (_, f) => { const t = twoYears(f); return truth([[/^(..)的比率(增加|減少)，錢數(增加|減少)$/, (x) => t.pct(1, x[1]!) > t.pct(0, x[1]!) === (x[2] === '增加') && t.more(x[1]!) > 0 === (x[3] === '增加')], [/^(..)的錢數(增加|減少)了 (\d+) 萬元$/, (x) => t.more(x[1]!) === Number(x[3]) * (x[2] === '增加' ? 1 : -1)]]); }],
  ],
  audit: [
    [/哪一項不合規定/, (_, f) => one(works(f), (w) => w.early || w.over).n],
    [/查一查「(.+)」這項工程/, (m, f) => { const w = one(works(f), (x) => x.n === m[1]); return w.early && w.over ? '日期和錢都不合' : w.early ? '只有開工的日期不合' : w.over ? '只有花的錢不合' : '都合規定'; }],
    [/看四項工程的紀錄，哪一個說法正確/, (_, f) => truth([[/^有 (\d) 項工程(太早開工|花的錢超過|完全合規定)$/, (x) => works(f).filter((w) => (x[2] === '太早開工' ? w.early : x[2] === '花的錢超過' ? w.over : !w.early && !w.over)).length === Number(x[1])]])],
  ],
  landuse: [
    [/每一格是 (\d+) 公頃。.+年，(..)(增加|減少)了幾公頃/, (m, f) => { const p = maps(f), d = count(p.now, m[2]!) - count(p.old, m[2]!); return Number(m[1]) * d * (m[3] === '增加' ? 1 : -1); }],
    [/年的(農田|樹林)，到了 .+最多變成什麼/, (m, f) => { const p = maps(f), to = Object.keys(USE).filter((u) => u !== m[1]); return to[best(to.map((u) => p.old.filter((c, i) => c === USE[m[1]!] && p.now[i] === USE[u]).length), true)]!; }],
    [/比較 \d+ 年和 \d+ 年，哪一個說法正確/, (_, f) => { const p = maps(f), kinds = Object.keys(USE); return truth([[/^(..)的面積(增加|減少)了$/, (x) => { const d = count(p.now, x[1]!) - count(p.old, x[1]!); return x[2] === '增加' ? d > 0 : d < 0; }], [/年面積最大的是(..)$/, (x) => kinds[best(kinds.map((u) => count(p.now, u)), true)] === x[1]], [/^(超過|不到)一半的土地改了用途$/, (x) => { const n = p.old.filter((c, i) => c !== p.now[i]).length * 2; return x[1] === '超過' ? n > p.old.length : n < p.old.length; }]]); }],
  ],
  permit: [
    [/四個人提出飛行的申請/, (_, f, p) => one(plans(f), (x) => broken(flight(p), ...x.v).length === 0).n],
    [/想在 (\d+) 時飛到 (\d+) 公尺高，離學舍 (\d+) 公尺/, (m, _f, p) => broken(flight(p), Number(m[2]), Number(m[3]), Number(m[1])).join('，也')],
    [/後來居民開會，把(距離|高度)改成(?:不能高過)? (\d+) 公尺/, (m, f, p) => { const r = flight(p), next = m[1] === '距離' ? { ...r, far: Number(m[2]) } : { ...r, high: Number(m[2]) }; return one(plans(f), (x) => broken(r, ...x.v).length === 0 && broken(next, ...x.v).length > 0).n; }],
  ],
  council: [
    [/聯盟有 (\d+) 國，每國一票，要有(超過一半|三分之二以上)/, (m, f) => { const t = grid(f), all = Number(m[1]); if (t.rows.some((n) => t.num(n, '贊成') + t.num(n, '反對') > all)) throw new Error('票數太多'); return one(t.rows, (n) => (m[2] === '超過一半' ? t.num(n, '贊成') * 2 > all : t.num(n, '贊成') * 3 >= all * 2)); }],
    [/四個提案的結果如表，哪一案通過了/, (_, f, p) => { const t = grid(f), need = Number(VETO.exec(p)![1]); return one(t.rows, (n) => t.num(n, '贊成') >= need && t.at(n, '反對的創始國') === '沒有'); }],
    [/有一案 (\d+) 國贊成、(.+?)，(?:反對的裡面有 (\d+) 個創始國|反對的都不是創始國)?.*結果怎樣/, (m, _f, p) => { const few = Number(m[1]) < Number(VETO.exec(p)![1]), no = m[3] !== undefined; return !few && !no ? '通過，兩個條件都合' : few && no ? '沒有通過，兩個條件都不合' : few ? '沒有通過，只因為票數不夠' : '沒有通過，只因為創始國反對'; }],
  ],
  zones: [
    [/如表。(..)現在是當天 (\d+) 時，(..)這時候是什麼時候/, (m, f) => (c) => hour(c) === Number(m[2]) + fast(f, m[3]!) - fast(f, m[1]!)],
    [/飛船在(..)時間當天 (\d+) 時起飛，飛了 (\d+) 小時到(..)。/, (m, f) => (c) => hour(c) === Number(m[2]) + Number(m[3]) + fast(f, m[4]!) - fast(f, m[1]!)],
    [/四個城要一起開會.+的 (\d+) 時到 (\d+) 時之間/, (m, f) => (c) => { const t = nums(c)[0]!, all = ['王都', ...grid(f).rows].map((n) => t + fast(f, n)); return all.length === 4 && all.every((h) => h >= Number(m[1]) && h <= Number(m[2])); }],
  ],
};
