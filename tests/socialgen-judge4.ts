/** 四年級社會的另一套解法：只看題幹與附圖，不引用出題程式 */
import { best, grid, nums, one, table, total, truth, type Figure, type Rule } from './figure-reader.ts';
import { columns } from './figure-reader467.ts';

/** 「1 小時 5 分鐘」「8 時 20 分」都換成分鐘 */
const mins = (s: string): number => Number(/(\d+) (?:小時|時)/.exec(s)?.[1] ?? 0) * 60 + Number(/(\d+) 分/.exec(s)?.[1] ?? 0);
const unit = (f: Figure): string => /（(.+)）/.exec(one(f.texts, (t) => /（.+）/.test(t.s)).s)![1]!;
/** 年代線：上下兩個字是一組 */
const dates = (f: Figure) => f.texts.filter((t) => /^\d+$/.test(t.s)).map((y) => ({ year: Number(y.s), name: one(f.texts, (t) => t !== y && Math.abs(t.x - y.x) < 1).s })).sort((a, b) => a.year - b.year);
/** 物品最早在哪一年拍得到 */
const since = (f: Figure, thing: string): number => one(dates(f), (d) => d.name === thing).year;

// ── 族譜：由線往上找爸媽，再推稱呼 ──

interface One { name: string; man: boolean; x: number; y: number }
function tree(f: Figure) {
  const name = (x: number, y: number) => one(f.texts, (t) => Math.abs(t.x - x) < 1 && Math.abs(t.y - 6 - y) < 1).s, people: One[] = [...f.rects.map((r) => ({ name: name(r.x + r.w / 2, r.y + r.h / 2), man: true, x: r.x + r.w / 2, y: r.y + r.h / 2 })), ...f.ellipses.map((e) => ({ name: name(e.x, e.y), man: false, x: e.x, y: e.y }))], lines = (c: string) => f.lines.filter((l) => l.cls === c), who = (n: string) => one(people, (p) => p.name === n);
  const parents = (n: string): One[] => {
    const me = who(n), up = lines('kid').find((l) => Math.abs(l.x1 - me.x) < 1 && Math.abs(l.y2 - me.y + 15) < 1);
    if (!up) return [];
    const bar = one(lines('bar'), (l) => Math.abs(l.y1 - up.y1) < 1 && l.x1 - 1 < up.x1 && l.x2 + 1 > up.x1), stem = one(lines('down'), (l) => Math.abs(l.y2 - bar.y1) < 1 && l.x1 > bar.x1 - 1 && l.x1 < bar.x2 + 1), pair = lines('pair').find((l) => Math.abs(l.y1 - stem.y1) < 1 && l.x1 < stem.x1 && l.x2 > stem.x1);
    return pair ? people.filter((p) => Math.abs(p.y - pair.y1) < 1 && [pair.x1, pair.x2].some((x) => Math.abs(x - p.x) < 1)) : people.filter((p) => Math.abs(p.x - stem.x1) < 1 && Math.abs(p.y + 15 - stem.y1) < 1);
  };
  const kids = (n: string) => people.filter((p) => parents(p.name).some((q) => q.name === n)), sibs = (n: string) => people.filter((p) => p.name !== n && parents(n).length > 0 && parents(n).every((q) => parents(p.name).includes(q)));
  return { who, parents, kids, sibs };
}
/** a 應該叫 b 什麼（b 是爸爸或媽媽的手足） */
function aunt(f: Figure, a: string, b: string): string {
  const t = tree(f), pa = one(t.parents(a), (p) => t.sibs(p.name).some((s) => s.name === b)), x = t.who(b), older = x.x < pa.x;
  return pa.man ? (x.man ? (older ? '伯父' : '叔叔') : '姑姑') : x.man ? '舅舅' : '阿姨';
}
const cousinOf = (f: Figure, a: string, b: string, older: boolean): string => { const t = tree(f), up = one(t.parents(b), (p) => t.parents(a).some((q) => t.sibs(q.name).includes(p))), mine = one(t.parents(a), (q) => t.sibs(q.name).includes(up)); return `${up.man && mine.man ? '堂' : '表'}${t.who(b).man ? (older ? '哥' : '弟') : older ? '姊' : '妹'}`; };

// ── 地名、路線 ──

const plain = (s: string): string => s.replaceAll('的', '');
const words = (f: Figure): Record<string, string> => Object.fromEntries(table(f).slice(1).map((r) => [r[0]!, plain(r[1]!)]));
/** 地名合不合一段描述：除了第一個字（植物或石頭），每個字的意思都要出現 */
const roads = (f: Figure) => { const node = f.circles.filter((c) => c.r === 16).map((c) => ({ ...c, name: one(f.texts, (t) => Math.abs(t.x - c.x) < 1 && Math.abs(t.y - 6 - c.y) < 1).s })), at = (x: number, y: number) => one(node, (n) => Math.hypot(n.x - x, n.y - y) < 1).name; return f.lines.map((l) => { const s = one(f.texts, (t) => /^階?\d+$/.test(t.s) && Math.abs(t.x - (l.x1 + l.x2) / 2) < 1 && Math.abs(t.y - 6 - (l.y1 + l.y2) / 2) < 1).s; return { ends: [at(l.x1, l.y1), at(l.x2, l.y2)], t: nums(s)[0]!, stairs: s.startsWith('階') }; }); };
const walk = (f: Figure, way: string): number => { const l = way.split('→'); return total(l.slice(1).map((b, i) => { const r = one(roads(f), (x) => x.ends.includes(b) && x.ends.includes(l[i]!)); return r.stairs ? Infinity : r.t; })); };
/** 從甲到戊、每個點最多走一次的所有走法裡最快的 */
const fastest = (f: Figure): string => { const all: string[][] = [], go = (p: string[]) => { const here = p[p.length - 1]!; if (here === '戊') { all.push(p); return; } for (const r of roads(f)) if (r.ends.includes(here)) { const next = r.ends.find((x) => x !== here)!; if (!p.includes(next)) go([...p, next]); } }; go(['甲']); const w = all.map((p) => p.join('→')); return w[best(w.map((x) => walk(f, x)), false)]!; };
const TOOL: Record<string, string> = { 坐輪椅: '斜坡', 看不見: '點字牌', 聽不見: '手語翻譯', 帶嬰兒: '哺乳室' };
const free = (f: Figure) => { const [head, ...rows] = table(f) as [string[], ...string[][]]; return { days: head.slice(1), who: rows.map((r) => r[0]!), ok: rows.map((r) => r.slice(1).map((x) => x === '可以' || x === '願意')), rows }; };
const field = (f: Figure, m: string[], more = 0, water = '一年雨量') => { const t = grid(f); return (n: string) => t.num(n, water) + more >= Number(m[1]) && t.num(n, '冬天最冷') >= Number(m[2]); };

export const SOCIAL4: Record<string, Rule[]> = {
  harvest: [
    [/一年下雨 (\d+) 毫米，冬天最冷 (\d+) 度。四種種子/, (m, f) => { const t = grid(f); return one(t.rows, (n) => t.num(n, '一年至少要下雨') <= Number(m[1]) && t.num(n, '最冷不能低於') <= Number(m[2])); }],
    [/至少要 (\d+) 毫米的雨，最冷不能低於 (\d+) 度，還要 (\d+) 公頃以上的平地/, (m, f) => one(grid(f).rows, (n) => field(f, m)(n) && grid(f).num(n, '平地') >= Number(m[3]))],
    [/要 (\d+) 毫米的水，最冷不能低於 (\d+) 度。.+多出相當於 (\d+) 毫米/, (m, f) => one(grid(f).rows, (n) => !field(f, m)(n) && field(f, m, Number(m[3]))(n))],
  ],
  bars: [
    [/最多的村子比最少的村子多幾(.)？/, (m, f) => { if (unit(f) !== m[1]) throw new Error('單位和圖不合'); const v = [...columns(f).values()]; return Math.max(...v) - Math.min(...v); }],
    [/剛好是(.+村)的 (\d) 倍/, (m, f) => { const c = columns(f); return one([...c.keys()], (n) => c.get(n) === c.get(m[1]!)! * Number(m[2])); }],
    [/產量圖，哪一個說法正確/, (_, f) => { const c = columns(f), v = (n: string) => c.get(n)!; return truth([[/^(.+村)的產量最多$/, (x) => [...c.keys()][best([...c.values()], true)] === x[1]], [/^(.+村)加(.+村)比(.+村)(多|少)$/, (x) => { const d = v(x[1]!) + v(x[2]!) - v(x[3]!); return x[4] === '多' ? d > 0 : d < 0; }], [/^(.+村)的產量是 (\d+) .$/, (x) => v(x[1]!) === Number(x[2])]]); }],
  ],
  travel: [
    [/去(.+村)(再回到王都，來回|，單程)坐火車比坐馬車少花多久/, (m, f) => (c) => { const t = grid(f); return mins(c) === (mins(t.at(m[1]!, '坐馬車')) - mins(t.at(m[1]!, '坐火車'))) * (m[2]!.includes('來回') ? 2 : 1); }],
    [/去哪個村子省下的時間最多/, (_, f) => { const t = grid(f); return t.rows[best(t.rows.map((n) => mins(t.at(n, '坐馬車')) - mins(t.at(n, '坐火車'))), true)]!; }],
    [/早上 (.+?)出門。坐火車要先走 (\d+) 分鐘到車站，搭 (.+?)的火車，坐 (\d+) 分鐘；.+要 (\d+) 分鐘/, (m) => { const go = mins(m[1]!), train = mins(m[3]!) + Number(m[4]), cart = go + Number(m[5]); if (go + Number(m[2]) > mins(m[3]!)) throw new Error('趕不上火車'); return `${train < cart ? '坐火車' : '坐馬車'}先到，早 ${Math.abs(train - cart)} 分鐘`; }],
  ],
  dating: [
    [/拍得到(.+?)，村裡的人卻說那時候還沒有(.+?)。/, (m, f) => (c) => { const y = nums(c)[0]!; return y >= since(f, m[1]!) && y < since(f, m[2]!); }],
    [/三張照片由早到晚/, (_, f, p) => [...p.matchAll(/(.)照片有(.+?)，沒有(.+?)[；。]/g)].map((m) => { if (since(f, m[2]!) >= since(f, m[3]!)) throw new Error('照片的線索矛盾'); return { n: m[1]!, y: since(f, m[2]!) }; }).sort((a, b) => a.y - b.y).map((x) => x.n).join('、')],
    [/日記寫於 (\d+) 年.+哪一句(不可能|才可能)出現/, (m, f) => (c) => { const d = one(dates(f), (x) => c.includes({ 自來水: '水龍頭', 電話: '打電話' }[x.name] ?? x.name)); return Number(m[1]) >= d.year === (m[2] === '才可能'); }],
  ],
  kin: [
    [/大到小。(.+)的(爸爸|媽媽|兒子|女兒)是誰/, (m, f) => { const t = tree(f), boy = /爸|兒子/.test(m[2]!); return one(/爸|媽/.test(m[2]!) ? t.parents(m[1]!) : t.kids(m[1]!), (p) => p.man === boy).name; }],
    [/大到小。([^比]+?)應該叫(.+?)什麼？/, (m, f) => aunt(f, m[1]!, m[2]!)], [/大到小。(.+?)比(.+?)(大|小)兩歲，/, (m, f) => cousinOf(f, m[2]!, m[1]!, m[3] === '大')],
  ],
  placename: [
    [/「(.)(.)」這個地名說的是什麼地方/, (m, f) => (c) => c.startsWith(m[1]!) && plain(c).endsWith(words(f)[m[2]!]!)],
    [/以前那裡有(.+?)，(?:長了很多|到處是)(.).+我家在(上面|下面)那一半/, (m, f) => { const w = words(f), k = (v: string) => one(Object.keys(w), (x) => w[x] === plain(v)); return `${k(m[3]!)}${m[2]}${k(m[1]!)}`; }],
    [/先經過(.+?)，再走過(.+?)，最後到了(.+?)。」/, (m, f) => (c) => { const w = words(f); return c.split('、').every((n, i) => w[n[1]!] === plain(m[i + 1]!)); }],
  ],
  access: [
    [/輪椅寬 (\d+) 公分/, (m, f) => { const t = grid(f); return one(t.rows, (n) => t.num(n, '門寬') >= Number(m[1]) && (t.at(n, '階梯') === '沒有' || t.at(n, '斜坡') === '有')); }], [/從甲到戊，不能走階梯/, (_, f) => fastest(f)],
    [/聚會有三種客人/, (_, f, p) => (c) => { const need = Object.keys(TOOL).filter((k) => p.includes(k)).map((k) => TOOL[k]!), m = /^(.會館)，加上(.+)$/.exec(c)!; if (need.length !== 3) throw new Error('不是三種客人'); return need.every((n) => n === m[2] || grid(f).at(m[1]!, n) === '有'); }],
  ],
  agree: [
    [/選哪一天，大家都能來/, (_, f) => { const t = free(f); return one(t.days, (_d, i) => t.ok.every((r) => r[i])); }],
    [/哪一個活動合適/, (_, f) => { const t = free(f), n = t.days.length - 1, cost = t.rows[4]!.slice(1).map(Number); return one(t.days.slice(0, n), (_d, i) => t.rows.slice(0, 4).every((r, k) => t.ok[k]![i] && Number(r[n + 1]) >= cost[i]!)); }],
    [/只能請一個人改時間/, (_, f) => (c) => { const t = free(f), m = /^請(.+)空出(星期.)$/.exec(c)!, i = t.days.indexOf(m[2]!); return t.ok.every((r, k) => r[i] || t.who[k] === m[1]); }],
  ],
};
