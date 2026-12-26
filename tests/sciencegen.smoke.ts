/** Smoke：自然題產生器。答案由這裡另寫的解法從題幹與附圖重算，不使用出題程式的數字 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { questionSchema } from '../src/content/schema.ts';
import { scienceBatch, scienceById, scienceQuestion, scienceSkills } from '../src/engine/sciencegen.ts';
import { badSums, bearing, best, chart, faults, grid, mismatch, nums, one, opposite, read, truth, type Figure, type Judge, type Rule } from './figure-reader.ts';
import { SCIENCE4, WEATHER5 } from './sciencegen-judge4.ts';
import { SCIENCE6 } from './sciencegen-judge6.ts';
import { SCIENCE7 } from './sciencegen-judge7.ts';

const SEEDS = 300, LIMIT: Record<number, number> = { 3: 60, 4: 95, 5: 100, 6: 110, 7: 120 };
const spread = (i: number): number => (i * 3331 + 17) % 1_000_000;
const NAMES = ['甲', '乙', '丙', '丁'];
const PAIRS = NAMES.flatMap((a, i) => NAMES.slice(i + 1).map((b) => [a, b] as const));

// ── 讀圖 ─────────────────────────────────

/** 溫度計：液柱頂端夾在哪兩個數字之間，照比例換算 */
const temps = (f: Figure): { name: string; v: number }[] => f.rects.filter((r) => r.w === 8).map((r) => {
  const x = r.x + 4, marks = f.texts.filter((t) => /^\d+$/.test(t.s) && t.x > x && t.x < x + 50).map((t) => ({ y: t.y - 6, v: Number(t.s) })).sort((a, b) => a.v - b.v), [lo, hi] = [marks[0]!, marks[marks.length - 1]!], small = f.lines.filter((l) => l.x1 > x && l.x1 < x + 20 && l.y1 <= lo.y + 0.2 && l.y1 >= hi.y - 0.2);
  if (small.length !== 21) throw new Error('刻度不是 20 小格');
  const v = lo.v + ((lo.y - r.y) / (lo.y - hi.y)) * (hi.v - lo.v), cell = (hi.v - lo.v) / 20;
  if (Math.abs(v / cell - Math.round(v / cell)) > 0.05) throw new Error('液柱沒有對準刻度');
  return { name: f.texts.find((t) => Math.abs(t.x - x) < 0.2 && t.y > 170)!.s, v: Math.round(v) };
});
/** 旗子或影子從竿子指向哪一方：離竿子最遠的那一點 */
const pointing = (f: Figure, radius: number): string => {
  const pole = one(f.circles, (c) => c.r === radius), far = (radius === 7 ? [...f.paths[0]!.d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const) : f.lines.filter((l) => l.w === 10).map((l) => [l.x2, l.y2] as const)).sort((a, b) => Math.hypot(b[0] - pole.x, b[1] - pole.y) - Math.hypot(a[0] - pole.x, a[1] - pole.y))[0]!;
  return bearing(f, far[0] - pole.x, far[1] - pole.y);
};
/** 一排磁鐵：把所有可能的擺法都試一遍，留下合乎圖的 */
const magnets = (f: Figure, stick: (joined: boolean) => boolean = (j) => j): Record<string, string> => {
  const cells = f.rects.filter((r) => r.h === 34).sort((a, b) => a.x - b.x).map((r) => ({ ...r, s: f.texts.find((t) => t.x > r.x && t.x < r.x + r.w)!.s.trim() })), n = cells.length / 2, found: Record<string, string>[] = [];
  for (let k = 0; k < 2 ** n; k++) {
    const poles = Array.from({ length: n }, (_, i) => ((k >> i) & 1 ? ['N', 'S'] : ['S', 'N'])).flat();
    if (cells.some((c, i) => /^[NS]$/.test(c.s) && c.s !== poles[i])) continue;
    if (Array.from({ length: n - 1 }, (_, i) => i * 2 + 1).some((i) => (poles[i] !== poles[i + 1]) !== stick(cells[i + 1]!.x - cells[i]!.x - cells[i]!.w < 1))) continue;
    found.push(Object.fromEntries(cells.map((c, i) => [c.s, poles[i]!])));
  }
  if (found.length !== 1) throw new Error(`磁鐵有 ${found.length} 種可能`);
  return found[0]!;
};
const poles = (is: Record<string, string>) => (c: string): boolean => [...c.matchAll(/([甲乙①②③])端? ([NS]) 極/g)].every((m) => is[m[1]!] === m[2]);
/** 一處地層由下往上的花樣與名稱 */
const beds = (f: Figure): { fill: string; name: string }[][] => {
  const rocks = f.rects.filter((r) => r.fill.startsWith('url')), sides = [...new Set(rocks.map((r) => r.x))];
  return sides.map((x) => rocks.filter((r) => r.x === x).sort((a, b) => b.y - a.y).map((r) => ({ fill: r.fill, name: f.texts.find((t) => t.s.endsWith('層') && t.x > r.x && t.x < r.x + r.w && t.y > r.y && t.y < r.y + r.h)!.s })));
};
/** 檢索圖：從上面走下來會到哪一類 */
const lead = (f: Figure): { first: string; second: string[]; to: (yes: (question: string) => boolean) => { kind: string; used: string[] } } => {
  const asks = f.texts.filter((t) => t.s.endsWith('？')).sort((a, b) => a.y - b.y || a.x - b.x), first = asks[0]!.s, second = [asks[1]!.s, asks[2]!.s], kinds = f.texts.filter((t) => t.s.endsWith('類')).sort((a, b) => a.x - b.x).map((t) => t.s), marks = f.texts.filter((t) => t.s === '是' || t.s === '否').sort((a, b) => a.y - b.y || a.x - b.x).map((t) => t.s).join('');
  if (marks !== '是否是否是否') throw new Error('是和否的位置不對');
  return { first, second, to: (yes) => { const s = yes(first) ? 0 : 1; return { kind: kinds[s * 2 + (yes(second[s]!) ? 0 : 1)]!, used: [first, second[s]!] }; } };
};
/** 生物的特徵回答一個問題：說「有…」是，說「沒有…」否；兩種說法的配對寫在這裡 */
const TRAIT: Record<string, [string, string]> = { '有六隻腳嗎？': ['有六隻腳', '有四隻腳'], '住在水裡嗎？': ['住在水裡', '住在地上'], '會發光嗎？': ['會發光', '不會發光'], ...Object.fromEntries(['翅膀', '鱗片', '角', '尾巴', '長毛'].map((x) => [`有${x}嗎？`, [`有${x}`, `沒有${x}`]])) };
const says = (list: string[]) => (question: string): boolean => { const [yes, no] = TRAIT[question]!, a = list.includes(yes), b = list.includes(no); if (a === b) throw new Error(`沒說${question}`); return a; };

/** 做法的字屬於哪一個變因 */
const FACTOR: Record<string, string> = Object.fromEntries(Object.entries({
  水溫: '熱水 冷水', 水量: '半杯 滿杯', 攪拌: '攪拌 不攪拌', 陽光: '窗邊 暗處', 澆水: '天天澆 不澆水', 泥土: '黑土 沙土', 地方: '太陽下 樹蔭下 地窖裡', 晾法: '攤開 揉成團 對摺', 布料: '棉布 麻布', 斜坡: '高坡 矮坡', 車子: '大車 小車', 大小: '大塊 小塊', 碗: '木碗 鐵碗',
  地面: '木板 草地 砂地', 箱重: '空箱 裝滿', 放法: '平放 側放', 鍋子: '鐵鍋 陶鍋', 包布: '包布 不包布', 湯量: '半鍋 滿鍋', 糖塊: '整塊 敲碎', 風: '有風 沒有風',
}).flatMap(([k, v]) => v.split(' ').map((w) => [w, k])));
/** 只改了 name 這一樣的做法 */
const onlyChanges = (from: string, name: string) => (to: string): boolean => { const a = from.split('、'), b = to.split('、'), d = a.flatMap((x, i) => (x === b[i] ? [] : [i])); if (b.some((x, i) => FACTOR[x] !== FACTOR[a[i]!])) throw new Error(`做法對不起來：${to}`); return d.length === 1 && FACTOR[a[d[0]!]!] === name; };
const differ = (f: Figure, a: string, b: string, cols = grid(f).cols): string[] => cols.filter((c) => grid(f).at(a, c) !== grid(f).at(b, c));

// ── 另一套解法：三年級 ────────────────────

const days = (f: Figure) => { const t = grid(f), hi = t.row('最高溫'), lo = t.row('最低溫'), rain = t.row('雨量'), at = (d: string) => t.cols.indexOf(d); if (hi.some((h, i) => h <= lo[i]!)) throw new Error('最高溫沒有比較高'); return { cols: t.cols, hi, lo, rain, at }; };
/** 紀錄表：時刻的說法換成欄名，「的那一杯」不寫在表上 */
const runs = (f: Figure) => { const t = grid(f), when = (s: string) => t.cols.indexOf(s.replace('一開始', '開始').replace(/^第 (\d+) 分鐘$/, '$1 分')), v = (row: string) => t.row(row.replace('的那一杯', '')), rows = t.rows.map((r) => t.row(r)); return { t, when, v, rows, gap: rows[0]!.map((x, i) => Math.abs(x - rows[1]![i]!)) }; };
const grown = (v: number[]): number => v[v.length - 1]! - v[0]!;

const GRADE3: Record<string, Rule[]> = {
  thermo: [
    [/現在的溫度是幾度/, (_, f) => temps(f)[0]!.v],
    [/氣溫(上升|下降) (\d+) 度，這時候/, (m, f) => temps(f)[0]!.v + (m[1] === '上升' ? 1 : -1) * Number(m[2])],
    [/中午比清晨高幾度/, (_, f) => one(temps(f), (t) => t.name === '中午').v - one(temps(f), (t) => t.name === '清晨').v],
    [/每分鐘(上升|下降) (\d+) 度。過了 (\d+) 分鐘/, (m, f) => temps(f)[0]!.v - (m[1] === '上升' ? 1 : -1) * Number(m[2]) * Number(m[3])],
    [/哪一杯水比較熱/, (_, f) => { const [a, b] = temps(f).sort((x, y) => y.v - x.v) as [{ name: string; v: number }, { name: string; v: number }]; return `${a.name}的水比較熱，高 ${a.v - b.v} 度`; }],
  ],
  weather: [
    [/哪一天下的雨最多/, (_, f) => days(f).cols[best(days(f).rain, true)]!],
    [/哪一天的最高溫最高/, (_, f) => days(f).cols[best(days(f).hi, true)]!],
    [/哪一天的最低溫最低/, (_, f) => days(f).cols[best(days(f).lo, false)]!],
    [/吹什麼風/, (_, f) => `${opposite(pointing(f, 7))}風`],
    [/哪一天的溫差最大/, (_, f) => { const d = days(f); return d.cols[best(d.hi.map((h, i) => h - d.lo[i]!), true)]!; }],
    [/雨量超過 (\d+) 毫米/, (m, f) => days(f).rain.filter((x) => x > Number(m[1])).length],
    [/不能下雨，最高溫要(超過|低於) (\d+) 度/, (m, f) => { const d = days(f); return one(d.cols, (_c, i) => d.rain[i] === 0 && (m[1] === '超過' ? d.hi[i]! > Number(m[2]) : d.hi[i]! < Number(m[2]))); }],
    [/看天氣表，哪一個說法/, (_, f) => { const d = days(f); return truth([
      [/^(...)的最高溫比(...)高 (\d+) 度$/, (m) => d.hi[d.at(m[1]!)]! - d.hi[d.at(m[2]!)]! === Number(m[3])], [/^(...)的溫差是 (\d+) 度$/, (m) => d.hi[d.at(m[1]!)]! - d.lo[d.at(m[1]!)]! === Number(m[2])],
      [/有 (\d) 天下雨$/, (m) => d.rain.filter((x) => x > 0).length === Number(m[1])], [/^(...)的雨量比(...)多 (\d+) 毫米$/, (m) => d.rain[d.at(m[1]!)]! - d.rain[d.at(m[2]!)]! === Number(m[3])]]); }],
  ],
  change: [
    [/^從(.+?)到(.+?)，(.+?)(?:上升|下降)了幾度/, (m, f) => { const t = runs(f), v = t.v(m[3]!); return Math.abs(v[t.when(m[2]!.trim())]! - v[t.when(m[1]!.trim())]!); }],
    [/^(.+)的時候，(.+)比(.+)高幾度/, (m, f) => { const t = runs(f), i = t.when(m[1]!); return t.v(m[2]!)[i]! - t.v(m[3]!)[i]!; }],
    [/^(.+)的氣溫，在哪一段時間上升最多/, (m, f) => { const t = runs(f), v = t.v(m[1]!), i = best(v.slice(1).map((x, k) => x - v[k]!), true); return `${t.t.cols[i]}到 ${t.t.cols[i + 1]}`; }],
    [/^從什麼時候開始.*相差超過 (\d+) 度/, (m, f) => { const t = runs(f), i = t.gap.findIndex((x) => x > Number(m[1])); if (t.gap.slice(i).some((x) => x <= Number(m[1]))) throw new Error('後來又變小'); return (c) => t.when(c) === i; }],
    [/紀錄，哪一個說法正確/, (_, f) => { const t = runs(f), size = (r: string) => Math.abs(grown(t.v(r))), other = (r: string) => t.t.rows.find((x) => x !== r.replace('的那一杯', ''))!; return truth([
      [/^(.+?)(?:上升|下降)的度數比較多$/, (m) => size(m[1]!) > size(other(m[1]!))], [/^(.+?)一共(?:上升|下降)了 (\d+) 度$/, (m) => size(m[1]!) === Number(m[2])],
      [/^(.+?)的時候，兩邊相差 (\d+) 度$/, (m) => t.gap[t.when(m[1]!)] === Number(m[2])], [/^(.+?)每一次都(?:上升|下降)一樣多$/, (m) => { const v = t.v(m[1]!); return new Set(v.slice(1).map((x, i) => x - v[i]!)).size === 1; }]]); }],
  ],
  fair: [
    [/可以知道什麼會不會影響/, (_, f) => one(differ(f, '甲', '乙'), () => true)],
    [/^想知道「(.+)」會不會影響.*應該比較哪兩/, (m, f) => one(PAIRS, ([a, b]) => differ(f, a, b).join() === m[1]).join('和')],
    [/^甲的做法是「(.+)」。想知道(.+)會不會影響/, (m) => onlyChanges(m[1]!, m[2]!)],
    [/說：「(.+)會影響.*這個比較有什麼問題/, (m, f) => { const d = differ(f, '甲', '乙'); return (c) => (c.endsWith('其實一樣') ? !d.includes(c.slice(0, -4)) : c.slice(0, -4) !== m[1] && d.includes(c.replace('也不一樣', ''))); }],
  ],
  magnet: [
    [/哪一組會(吸在一起|互相推開)/, (m, f) => one(f.texts.filter((t) => t.s.endsWith('組')), (g) => { const row = f.texts.filter((t) => /^[NS]$/.test(t.s) && t.y > g.y && t.y < g.y + 40 && Math.abs(t.x - g.x) < 82).sort((a, b) => a.x - b.x); if (row.length !== 4 || row[0]!.s === row[1]!.s || row[2]!.s === row[3]!.s) throw new Error('磁鐵畫錯'); return (row[1]!.s !== row[2]!.s) === (m[1] === '吸在一起'); }).s],
    [/^一根磁鐵沒有寫字。它的(.)端靠近另一根磁鐵時，(互相推開|吸在一起)/, (m, f) => {
      const row = f.rects.filter((r) => r.h === 34).sort((a, b) => a.x - b.x).map((r) => f.texts.find((t) => t.x > r.x && t.x < r.x + r.w)!.s), near = /^[甲乙]$/.test(row[1]!) ? row[1] : row[2], is = magnets(f);
      if (near !== m[1]) throw new Error('靠近的那一端和圖不同');
      const joined = f.rects.filter((r) => r.h === 34).sort((a, b) => a.x - b.x), touch = joined[2]!.x - joined[1]!.x - joined[1]!.w < 1;
      if (touch !== (m[2] === '吸在一起')) throw new Error('圖和題幹不同');
      return poles(is); }],
    [/木槽裡，(全部吸成一排|碰在一起的是相吸，分開的是互相推開)/, (_, f) => poles(magnets(f))],
  ],
  dissolve: [
    [/各加入 (\d+) 匙不同的粉，攪拌很久。哪一種粉(在杯底有剩|會全部溶解)/, (m, f) => { const t = grid(f), v = t.row('最多溶解'); if (v.includes(Number(m[1]))) throw new Error('剛好溶完'); return one(t.cols, (_c, i) => v[i]! < Number(m[1]) === (m[2] === '在杯底有剩')); }],
    [/^一杯水裡加入 (\d+) 匙(..)，/, (m, f) => Number(m[1]) - grid(f).num('最多溶解', m[2]!)],
    [/^(\d+) 匙(..)要全部溶解，至少要準備幾杯水/, (m, f) => { let n = 0; while (n * grid(f).num('最多溶解', m[2]!) < Number(m[1])) n++; return n; }],
    [/加了 (\d+) 匙(..)，杯底有剩。把水加熱到 (\d+ 度)再攪拌/, (m, f) => { const t = grid(f); if (Number(m[1]) <= t.num(m[2]!, '10 度')) throw new Error('一開始就溶完了'); return Number(m[1]) - t.num(m[2]!, m[3]!); }],
    [/看溶解的紀錄/, (_, f) => { const t = grid(f); return truth([
      [/^(.+度)的水，(..)能溶解的比(..)多$/, (m) => t.num(m[2]!, m[1]!) > t.num(m[3]!, m[1]!)], [/^水變熱時，(..)增加的匙數比(..)多$/, (m) => grown(t.row(m[1]!)) > grown(t.row(m[2]!))], [/^(.+度)的水，能把 (\d+) 匙(..)全部溶解$/, (m) => Number(m[2]) <= t.num(m[3]!, m[1]!)]]); }],
  ],
  grow: [
    [/^(.盆)從(第 . 週)到(第 . 週)，長高了幾公分/, (m, f) => grid(f).num(m[1]!, m[3]!) - grid(f).num(m[1]!, m[2]!)],
    [/哪一盆豆苗長高最多/, (_, f) => { const t = grid(f); return t.rows[best(t.rows.map((r) => grown(t.row(r))), true)]!; }],
    [/哪一段時間長得最快/, (_, f) => { const t = grid(f), v = t.row('高度'), i = best(v.slice(1).map((x, k) => x - v[k]!), true); return `${t.cols[i]}到${t.cols[i + 1]}`; }],
    [/有一天寫錯了/, (_, f) => { const t = grid(f), v = t.row('高度'); return one(t.cols, (_c, i) => v.filter((_x, k) => k !== i).every((x, k, l) => k === 0 || x > l[k - 1]!)); }],
    [/看豆苗的紀錄/, (_, f) => { const t = grid(f), last = '第 4 週'; return truth([
      [/^四週裡，(..)長高的比(..)多$/, (m) => grown(t.row(m[1]!)) > grown(t.row(m[2]!))], [/^第 4 週時，(..)比(..)高 (\d+) 公分$/, (m) => t.num(m[1]!, last) - t.num(m[2]!, last) === Number(m[3])], [/^第 1 週時，(..)比(..)高$/, (m) => t.num(m[1]!, '第 1 週') > t.num(m[2]!, '第 1 週')]]); }],
  ],
};

// ── 另一套解法：五年級 ────────────────────

const LITMUS: Record<string, string> = { '紅色紅色': '酸性', '紅色藍色': '中性', '藍色藍色': '鹼性' };
const KIND: Record<string, string> = { 白醋: '酸性', 檸檬汁: '酸性', 糖水: '中性', 食鹽水: '中性', 石灰水: '鹼性', 小蘇打水: '鹼性', 肥皂水: '鹼性' };
/** 「甲白醋、乙糖水、丙石灰水」和每一杯的酸鹼相符 */
const named = (is: (cup: string) => string) => (c: string): boolean => c.split('、').every((x) => KIND[x.slice(1)] === is(x[0]!));
const acids = (f: Figure) => (cup: string): string => LITMUS[grid(f).at(`${cup}杯`, '紅色試紙') + grid(f).at(`${cup}杯`, '藍色試紙')]!;
const clock = (s: string): number => { const [h, m] = s.split(':').map(Number) as [number, number]; return h * 60 + m; };
const verdict = (f: Figure): Judge => [/^比較(.)和(.)，知道(.+?)(會|不會)影響結果$/, (m) => { const t = grid(f), end = t.cols[t.cols.length - 1]!, d = differ(f, m[1]!, m[2]!, t.cols.slice(0, -1)); return d.join() === m[3] && (t.num(m[1]!, end) !== t.num(m[2]!, end)) === (m[4] === '會'); }];

const GRADE5: Record<string, Rule[]> = {
  speed: [
    [/^四隊都走 \d+ 公尺.*走得最(快|慢)/, (m, f) => grid(f).cols[best(grid(f).row('時間（分）'), m[1] === '慢')]!],
    [/^四隊都走了 \d+ 分鐘.*走得最(快|慢)/, (m, f) => grid(f).cols[best(grid(f).row('距離（公尺）'), m[1] === '快')]!],
    [/從頭到尾(越走越快|越走越慢|走得一樣快)/, (m, f) => `${one(NAMES, (n) => { const y = f.texts.find((t) => t.s === n)!.y - 6, x = f.circles.filter((c) => Math.abs(c.y - y) < 1).map((c) => c.x).sort((a, b) => a - b), d = x.slice(1).map((v, i) => v - x[i]!); if (d.length !== 5) throw new Error('點數不對'); return d.slice(1).every((v, i) => (m[1] === '越走越快' ? v - d[i]! > 4 : m[1] === '越走越慢' ? d[i]! - v > 4 : Math.abs(v - d[i]!) < 0.5)); })}蟲`],
    [/^四隊走的距離和時間都不一樣/, (_, f) => { const t = grid(f), s = t.row('時間（分）'); return t.cols[best(t.row('距離（公尺）').map((x, i) => x / s[i]!), true)]!; }],
    [/離開村子的距離紀錄/, (_, f) => { const v = chart(f), at = (n: string) => v.find((x) => x.name === n)!.v, leg = (a: string, b: string) => at(b) - at(a), all = v.slice(1).map((x, i) => x.v - v[i]!.v); return truth([
      [/^(\d+) 到 (\d+) 分停在原地沒有前進$/, (m) => leg(m[1]!, m[2]!) === 0], [/^(\d+) 到 (\d+) 分走得最快$/, (m) => leg(m[1]!, m[2]!) === Math.max(...all) && all.filter((x) => x === Math.max(...all)).length === 1],
      [/^(\d+) 到 (\d+) 分走了 (\d+) 公尺$/, (m) => leg(m[1]!, m[2]!) === Number(m[3])], [/^從頭到尾走得一樣快$/, () => new Set(all).size === 1]]); }],
  ],
  control: [
    [/想研究「(.+)」會不會影響.*應該拿哪兩次來比較/, (m, f) => one(PAIRS, ([a, b]) => differ(f, a, b).join() === m[1]).join('和')],
    [/哪一個結論(有|「沒有」)根據/, (m, f) => truth([verdict(f)], m[1] === '有')],
    [/^甲是「(.+?)」，乙是「(.+?)」，.*要知道(.+?)有沒有影響/, (m) => { const both = m[1]!.split('、').filter((x, i) => x !== m[2]!.split('、')[i]); if (both.length !== 2 || !both.some((x) => FACTOR[x] === m[3])) throw new Error('甲乙的差別不對'); return onlyChanges(m[1]!, m[3]!); }],
  ],
  spring: [
    [/掛 (\d+) 顆時，彈簧長幾公分/, (m, f) => { const v = grid(f).row('彈簧長度'); return v[0]! + (v[1]! - v[0]!) * Number(m[1]); }],
    [/改掛一塊石頭，彈簧長 (\d+) 公分/, (m, f) => { const v = grid(f).row('彈簧長度'); return (Number(m[1]) - v[0]!) / (v[1]! - v[0]!); }],
    [/六次裡有一次讀錯了/, (_, f) => { const t = grid(f), v = t.row('彈簧長度'), n = t.cols.map(Number); return `掛 ${one(n, (_x, i) => { const left = n.map((x, k) => [x, v[k]!] as const).filter((_p, k) => k !== i), [a, b] = [left[0]!, left[1]!]; return left.every(([x, y]) => (y - a[1]) * (b[0] - a[0]) === (b[1] - a[1]) * (x - a[0])); })} 顆時`; }],
    [/^兩條彈簧掛一樣重的鐵球/, (_, f) => { const t = grid(f), d = t.rows.map((r) => grown(t.row(r))), i = best(d, true); return `${t.rows[i]}伸長比較多，多 ${Math.abs(d[0]! - d[1]!)} 公分`; }],
  ],
  shadow: [
    [/太陽在竿子的哪一個方位/, (_, f) => `${opposite(pointing(f, 8))}方`],
    [/哪一個時刻太陽的高度角最(大|小)/, (m, f) => `${grid(f).cols[best(grid(f).row('影長（公分）'), m[1] === '小')]}時刻`],
    [/竿影的長度，由(長到短|短到長)/, (m, f) => { const t = grid(f), v = t.row('高度角（度）'), length = v.map((x) => 1 / Math.tan((x * Math.PI) / 180)); return t.cols.map((_, i) => i).sort((a, b) => (m[1] === '長到短' ? length[b]! - length[a]! : length[a]! - length[b]!)).map((i) => t.cols[i]).join('、'); }],
    [/哪一列是 (6|12) 月/, (m, f) => { const t = grid(f), june = m[1] === '6', by = t.cols.map((c) => (c === '日出方位' ? t.rows.findIndex((r) => t.at(r, c) === (june ? '東方偏北' : '東方偏南')) : c === '正午高度角' ? best(t.col(c), june) : best(t.rows.map((r) => clock(t.at(r, c))), !june))); if (new Set(by).size !== 1) throw new Error('兩欄指向不同的月份'); return t.rows[by[0]!]!; }],
    [/關於竿影的說法/, (_, f) => { const t = grid(f), col = (s: string) => t.cols.find((c) => c === s.replace(/^(上午|中午|下午) /, ''))!, up = (s: string) => t.num('高度角', col(s)); return truth([
      [/^(.+ 時)，竿影指向(.+)方$/, (m) => opposite(t.at('方位', col(m[1]!))) === m[2]], [/^(.+ 時)的竿影比(.+ 時)長$/, (m) => up(m[1]!) < up(m[2]!)],
      [/^從(.+ 時)到(.+ 時)，竿影越來越(短|長)$/, (m) => { const v = t.row('高度角').slice(t.cols.indexOf(col(m[1]!)), t.cols.indexOf(col(m[2]!)) + 1); return v.slice(1).every((x, i) => (m[3] === '短' ? x > v[i]! : x < v[i]!)); }]]); }],
  ],
  star: [
    [/圖中的星星高度角是幾度/, (_, f) => starUp(f)],
    [/這顆星的方位和高度角是多少/, (_, f) => `${f.texts.find((t) => t.s.startsWith('面向'))!.s.slice(2)}，${starUp(f)} 度`],
    [/往上疊 (\d) 個(半?)拳頭，剛好到甲星；乙星比甲星(高|低) (\d+) 度/, (m) => Number(m[1]) * 10 + (m[2] ? 5 : 0) + (m[3] === '高' ? 1 : -1) * Number(m[4])],
    [/^面向(.+)方，.*往上疊 (\d) 個(半?)拳頭（/, (m, f) => one(grid(f).rows, (r) => grid(f).at(r, '方位') === m[1] && grid(f).num(r, '高度角（度）') === Number(m[2]) * 10 + (m[3] ? 5 : 0))],
    [/記錄同一顆星晚上的位置/, (_, f) => { const t = grid(f), up = t.row('高度角'), at = (c: string) => t.num('高度角', c), ends = [t.at('方位', '7 時'), t.at('方位', '11 時')]; return truth([
      [/^(\d+ 時)的時候，這顆星最高$/, (m) => at(m[1]!) === Math.max(...up)], [/^從 (\d+ 時)到 (\d+ 時)，它的高度角(增加|減少) (\d+) 度$/, (m) => at(m[2]!) - at(m[1]!) === (m[3] === '增加' ? 1 : -1) * Number(m[4])],
      [/^這四個小時，它從(.+)方移到(.+)方$/, (m) => ends[0] === m[1] && ends[1] === m[2]], [/^它整晚都停在同一個位置$/, () => new Set(up).size === 1 && ends[0] === ends[1]]]); }],
  ],
  pitch: [
    [/只有長短不同.*聲音最(高|低)/, (m, f) => `${NAMES[best(NAMES.map((n) => { const l = f.lines.find((x) => Math.abs(x.y1 - f.texts.find((t) => t.s === n)!.y + 6) < 1)!; return l.x2 - l.x1; }), m[1] === '低')]}弦`],
    [/(對著瓶口吹氣|用小木棒輕敲瓶身)，哪一瓶的聲音最(高|低)/, (m, f) => { const water = f.rects.filter((r) => r.cls === 'water').sort((a, b) => a.x - b.x).map((r) => r.h), air = water.map((h) => 200 - h); return `${NAMES[m[1] === '對著瓶口吹氣' ? best(air, m[2] === '低') : best(water, m[2] === '低')]}瓶`; }],
    [/其他條件如表。哪一條弦的聲音最(高|低)/, (m, f) => { const t = grid(f), good = m[1] === '高' ? ['短', '細', '緊'] : ['長', '粗', '鬆']; return one(t.rows, (r) => ['長短', '粗細', '鬆緊'].every((c, i) => t.at(r, c) === good[i])); }],
    [/想讓聲音變(高|低)又變(大|小)/, (m) => (c) => (/短|緊|細/.test(c) ? '高' : /長|鬆|粗/.test(c) ? '低' : '') === m[1] && (c.endsWith('用力撥') ? '大' : '小') === m[2]],
  ],
  sorting: [
    [/^用圖裡的問題替.*有一種生物(.+)，牠屬於哪一類/, (m, f) => lead(f).to(says(m[1]!.split('、'))).kind],
    [/被分到(.類)的生物，一定有哪些特徵/, (m, f) => { const t = lead(f), hit = [0, 1, 2, 3].map((k) => { const yes = (q: string) => (q === t.first ? k < 2 : k % 2 === 0); return { ...t.to(yes), yes }; }), it = one(hit, (h) => h.kind === m[1]); return (c) => c.split('，').length === 2 && it.used.every((q) => c.split('，').includes(TRAIT[q]![it.yes(q) ? 0 : 1])); }],
    [/一種生物(.+)。下面哪一種會和牠分在同一類/, (m, f) => { const t = lead(f), kind = t.to(says(m[1]!.split('、'))).kind; return (c) => t.to(says(c.split('、'))).kind === kind; }],
  ],
  acid: [
    [/^紫色高麗菜汁.*哪一杯是(..)/, (m, f) => one(grid(f).cols, (c) => { const s = grid(f).at('顏色', c); return (/紅/.test(s) ? '酸性' : s === '紫色' ? '中性' : /藍|綠|黃/.test(s) ? '鹼性' : '') === m[1]; })],
    [/^四杯液體各用紅色、藍色石蕊試紙測試.*哪一杯是(..)/, (m, f) => one(grid(f).rows, (r) => acids(f)(r[0]!) === m[1])],
    [/用兩種石蕊試紙測試/, (_, f) => named(acids(f))],
    [/(紅|藍)色石蕊試紙只有碰到(.)才變.；再用(紅|藍)色試紙測(.)，(變.|沒有變色)/, (m) => {
      const orders = [['酸性', '中性', '鹼性'], ['酸性', '鹼性', '中性'], ['中性', '酸性', '鹼性'], ['中性', '鹼性', '酸性'], ['鹼性', '酸性', '中性'], ['鹼性', '中性', '酸性']], turns = (paper: string, kind: string) => (paper === '紅' ? kind === '鹼性' : kind === '酸性');
      const ok = one(orders, (o) => o.every((k, i) => turns(m[1]!, k) === (NAMES[i] === m[2])) && turns(m[3]!, o[NAMES.indexOf(m[4]!)]!) === (m[5] !== '沒有變色'));
      return named((cup) => ok[NAMES.indexOf(cup)]!); }],
  ],
  strata: [
    [/^這處地層沒有翻轉過。哪一層最(早|晚)形成/, (m, f) => { const up = beds(f)[0]!; return (m[1] === '早' ? up[0]! : up[up.length - 1]!).name; }],
    [/^這處地層沒有翻轉過。(.層)、(.層)、(.層)，由(早到晚|晚到早)/, (m, f) => { const list = beds(f)[0]!.map((b) => b.name).filter((n) => m.slice(1, 4).includes(n)); return (m[4] === '早到晚' ? list : list.reverse()).join('、'); }],
    [/花樣相同的是同一層.*哪一層最(早|晚)形成/, (m, f) => { const old = m[1] === '早', sites = beds(f).map((s) => (old ? s : [...s].reverse())), shared = sites[0]!.filter((b) => sites[1]!.some((c) => c.fill === b.fill)); if (!shared.length) throw new Error('沒有相同的層'); return one(sites, (s, i) => !sites[1 - i]!.some((b) => b.fill === s[0]!.fill))[0]!.name; }],
    [/粗紅線是(?:斷層|岩漿)/, (_, f) => { const y = one(f.paths, (p) => p.w === 9).d.match(/-?[\d.]+/g)!.map(Number), rocks = f.rects.filter((r) => r.fill.startsWith('url')).sort((a, b) => b.y - a.y), up = beds(f)[0]!, k = rocks.filter((r) => Math.min(y[1]!, y[3]!) < r.y + r.h - 1).length; return `${up[k - 1]!.name}之後，${up[k]!.name}之前`; }],
  ],
  mass: [
    [/^杯子重 (\d+) 公克，裝了 (\d+) 公克的水，再加入 (\d+) 公克/, (m) => Number(m[1]) + Number(m[2]) + Number(m[3])],
    [/^在 (\d+) 公克的水裡加入 (\d+) 公克/, (m) => Number(m[1]) + Number(m[2])],
    [/^(\d+) 公克的水加入 (\d+) 公克的食鹽，.*還有 (\d+) 公克沒有溶解/, (m) => { const gone = Number(m[2]) - Number(m[3]); if (gone / Number(m[1]) > 0.37) throw new Error('溶不了這麼多鹽'); return Number(m[1]) + gone; }],
    [/^杯子重 (\d+) 公克，裝了 (\d+) 公克的水。加入一些.*共重 (\d+) 公克/, (m) => Number(m[3]) - Number(m[1]) - Number(m[2])],
    [/^(\d+) 公克的水溶解了 (\d+) 公克的食鹽。.*蒸發掉 (\d+) 公克/, (m) => Number(m[1]) - Number(m[3]) + Number(m[2])],
    [/^(\d+) 公克的水溶解了 (\d+) 公克的食鹽，.*倒成 (\d) 杯/, (m) => Number(m[2]) / Number(m[3])],
  ],
};
/** 星星的高度角：從腳下的點看，離地平線幾度；刻度的數字也要在對的位置 */
function starUp(f: Figure): number {
  const eye = one(f.circles, (c) => c.r === 5), star = one(f.polygons, (p) => p.length === 10), x = star.reduce((s, p) => s + p[0], 0) / 10 - eye.x, y = eye.y - star.reduce((s, p) => s + p[1], 0) / 10, deg = (Math.atan2(y, Math.abs(x)) * 180) / Math.PI;
  for (const t of f.texts.filter((s) => /^(30|60)$/.test(s.s))) if (Math.sign(t.x - eye.x) !== Math.sign(x) || Math.abs((Math.atan2(eye.y - t.y + 6, Math.abs(t.x - eye.x)) * 180) / Math.PI - Number(t.s)) > 1) throw new Error('刻度的數字不對');
  if (Math.abs(deg - Math.round(deg / 5) * 5) > 0.7) throw new Error(`角度不清楚：${deg}`);
  return Math.round(deg / 5) * 5;
}

// ── 測試 ─────────────────────────────────

const units = (JSON.parse(readFileSync('data/curriculum.json', 'utf-8')) as { subjects: { id: string; units: { id: string; grades: number[] }[] }[] }).subjects.find((s) => s.id === 'science')!.units;
const codes = (JSON.parse(readFileSync('data/curriculum-map.json', 'utf-8')) as { subject: string; grade: number; code: string }[]).filter((e) => e.subject === '自然科學');
const idPattern = new RegExp((JSON.parse(readFileSync('data/question-schema.json', 'utf-8')) as { $defs: { question: { properties: { id: { pattern: string } } } } }).$defs.question.properties.id.pattern);

const RULES: Record<number, Record<string, Rule[]>> = { 3: GRADE3, 4: SCIENCE4, 5: { ...GRADE5, ...WEATHER5 }, 6: SCIENCE6, 7: SCIENCE7 }, GRADES = [3, 4, 5, 6, 7];
/** 地圖把這兩個代碼排在四、五年級；六年級題庫的月相題和晝夜題也用它們 */
const MOVED: Record<string, string> = { phase: 'INc-II-10', season: 'INc-III-13' };
/** 後來加的題：可變的數字少一些，正解也不可以老是最長 */
const later = (grade: number, id: string): boolean => ![3, 5].includes(grade) || id in WEATHER5;

for (const grade of GRADES) {
  describe(`smoke：${grade} 年級自然出題`, () => {
    test('單元與代碼都在課綱裡', () => {
      const skills = scienceSkills(grade);
      expect(skills.length).toBeGreaterThanOrEqual(7);
      expect(new Set(skills.map((s) => s.id)).size).toBe(skills.length);
      for (const s of skills) {
        expect([s.id, s.difficulties]).toEqual([s.id, [1, 2, 3]]);
        expect([s.id, units.some((u) => u.id === s.unitId && u.grades.includes(grade))]).toEqual([s.id, true]);
        for (const c of s.codes) expect([s.id, c, codes.some((e) => e.code === c && e.grade === grade) || (grade === 6 && MOVED[s.id] === c)]).toEqual([s.id, c, true]);
      }
    });

    for (const s of scienceSkills(grade)) for (const d of s.difficulties) {
      test(`${s.name} 難度 ${d}：由題幹與圖重算相符，選項與圖合理`, () => {
        const bad: string[] = [], seen = new Set<string>(), where = [0, 0, 0, 0]; let longest = 0;
        for (let i = 0; i < SEEDS; i++) {
          const q = scienceQuestion(grade, s.id, d, spread(i)), lines = [q.prompt, ...q.choices!, q.explanation], all = lines.join('\n');
          // 人名、選項順序不同不算不同的題目
          seen.add(q.prompt.replace(/^(看|圖是)?[\u4e00-\u9fff]{2}(?=記的|比較|量|照|要選|想研究|離開)/, '') + [...q.choices!].sort().join('|') + (q.figure ?? '')); where[q.answer as number]!++; if (q.choices!.every((c, k) => k === q.answer || c.length < q.choices![q.answer as number]!.length)) longest++;
          bad.push(...mismatch(RULES[grade]![s.id] ?? [], q), ...badSums(q.explanation).map((c) => `解析算錯：${c}（${q.prompt}）`), ...(q.figure ? faults(read(q.figure)).map((c) => `圖：${c}（${q.prompt}）`) : []));
          if (new Set(q.choices).size !== 4) bad.push(`選項重複：${q.choices!.join('|')}`);
          if (/NaN|undefined|null|Infinity|[-−]\d|\.\d{3}/.test(all) || q.choices!.some((c) => nums(c)[0] === 0 && !/ [分時]|^掛 0 顆/.test(c))) bad.push(`數字不合理：${all}`);
          if (/[濕污濶台]|單元|年級|學科/.test(all)) bad.push(`用字：${all}`);
          if (q.prompt.length > LIMIT[grade]!) bad.push(`太長：${q.prompt}`);
          for (const t of lines) if (/ {2}|[\u4e00-\u9fff][\dA-Z]|[\dA-Z][\u4e00-\u9fff]|(?<!=) [，。？、]/.test(t)) bad.push(`空格不對：${t}`);
          if (!questionSchema.safeParse(q).success || !idPattern.test(q.id)) bad.push(`格式不合：${q.id}`);
        }
        expect(bad.slice(0, 5)).toEqual([]);
        expect(seen.size).toBeGreaterThan(later(grade, s.id) ? 30 : 120); // 每種難度遠多於 12 種考點組合
        expect(Math.min(...where)).toBeGreaterThan(SEEDS * 0.15); // 正解位置分散
        if (later(grade, s.id)) expect(longest).toBeLessThan(SEEDS * 0.45);
      });
    }
  });
}

describe('edge：題號還原與不存在的題目', () => {
  test('同一個種子永遠同一題，由題號可以還原整題', () => {
    for (const grade of GRADES) for (const s of scienceSkills(grade)) for (const d of s.difficulties) for (const seed of [0, 7, 1000, 999_999]) {
      const q = scienceQuestion(grade, s.id, d, seed);
      expect(scienceQuestion(grade, s.id, d, seed)).toEqual(q);
      expect(scienceById(q.id)).toEqual(q);
    }
  });

  test('別科、寫法不同、不存在的題號都還原不出來', () => {
    for (const id of ['science-g3-hub-001', 'social-g3-gen-thermo-1-007', 'science-g3-gen-thermo-1-0007', 'science-g3-gen-thermo-4-007', 'science-g3-gen-none-1-007', 'science-g4-gen-thermo-1-007', '']) expect(scienceById(id)).toBeUndefined();
    expect(scienceSkills(2)).toEqual([]);
    expect(() => scienceQuestion(3, 'thermo', 1, -1)).toThrow();
    expect(() => scienceQuestion(4, 'thermo', 1, 1)).toThrow();
  });

  test('一次備好一疊，題號不重複，難度可以指定', () => {
    let n = 0;
    const rnd = () => (n = (n + 0.618034) % 1), pool = scienceBatch(3, 2, rnd), hard = scienceBatch(5, 1, rnd, [3]);
    expect(new Set(pool.map((q) => q.id)).size).toBe(scienceSkills(3).length * 6);
    expect([hard.length, hard.every((q) => q.difficulty === 3)]).toEqual([scienceSkills(5).length, true]);
  });
});
