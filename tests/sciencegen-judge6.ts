/** 六年級自然的另一套解法：只看題幹與附圖，不引用出題程式 */
import { best, grid, one, table, total, truth, type Figure, type Rule } from './figure-reader.ts';
import { columns, inside, loops, spot, width } from './figure-reader467.ts';

const FOUR = ['甲', '乙', '丙', '丁'];
const clock = (s: string): number => { const [h, m] = s.split(':').map(Number) as [number, number]; return h * 60 + m; };
/** 「13 小時 5 分」是幾分鐘 */
const span = (s: string): number => Number(/(\d+) 小時/.exec(s)?.[1] ?? 0) * 60 + Number(/(\d+) 分/.exec(s)?.[1] ?? 0);

// ── 月相：由地球看月球，離太陽多少角度、在哪一邊 ──

/** 名字旁的月球相對於太陽，逆時針轉了幾度 */
function turned(f: Figure, name: string): number {
  const earth = one(f.circles, (c) => c.r === 15), label = one(f.texts, (t) => t.s === name), moon = f.circles.filter((c) => c.r === 9).sort((a, b) => Math.hypot(a.x - label.x, a.y - label.y + 6) - Math.hypot(b.x - label.x, b.y - label.y + 6))[0]!, sun = one(f.texts, (t) => t.s === '太陽光').x > earth.x ? 0 : 180;
  // 畫面的 y 往下，所以要變號才是逆時針
  const a = (Math.atan2(earth.y - moon.y, moon.x - earth.x) * 180) / Math.PI;
  return (((a - sun) % 360) + 360) % 360;
}
/** 上北下南、逆時針公轉時，轉了 0 到 180 度亮右邊；比例是 (1 − cos) ÷ 2 */
const LOOK: Record<string, number> = { 新月: 0, 完全看不見: 0, 右邊細細一彎: 45, 只有右邊細細一彎亮: 45, 上弦月: 90, 剛好右半邊亮: 90, 右邊亮了大半: 135, 只有左邊細細一點暗: 135, 滿月: 180, 整個圓圓的都亮: 180, 左邊亮了大半: 225, 只有右邊細細一點暗: 225, 下弦月: 270, 剛好左半邊亮: 270, 左邊細細一彎: 315, 只有左邊細細一彎亮: 315 };
const phase = (deg: number) => (c: string): boolean => { if (!(c in LOOK)) throw new Error(`沒有這種月相：${c}`); return Math.abs(LOOK[c]! - Math.round(deg) % 360) < 2; };

// ── 齒輪、槓桿、電磁鐵 ──

const wheels = (f: Figure) => f.circles.map((c) => ({ x: c.x, r: c.r, name: one(f.texts, (t) => FOUR.includes(t.s) && Math.abs(t.x - c.x) < 1).s, teeth: Number(/\d+/.exec(one(f.texts, (t) => t.s.includes('齒') && Math.abs(t.x - c.x) < 1).s)![0]) })).sort((a, b) => a.x - b.x);
/** 箭頭畫在甲的上方：尖端在右邊是順時針 */
const clockwise = (f: Figure): boolean => { const tip = f.polygons[0]![0]!; return tip[0] > wheels(f)[0]!.x; };
/** 繩子連在桿子的第幾格：左邊是負的 */
const hung = (f: Figure) => { const mark = f.texts.filter((t) => t.y < 50 && /^\d$/.test(t.s)); return f.lines.filter((l) => l.cls === 'rope').map((l) => { const m = one(mark, (t) => Math.abs(t.x - l.x1) < 1); return { at: Number(m.s) * (l.x1 < 170 ? -1 : 1), s: one(f.texts, (t) => t.y > 80 && Math.abs(t.x - l.x1) < 1 && /^(\d+|？)$/.test(t.s)).s }; }); };
const differ = (f: Figure, a: string, b: string, cols: readonly string[]): string[] => cols.filter((c) => grid(f).at(a, c) !== grid(f).at(b, c));
const NAME: Record<string, string> = { 中間放: '中間放的東西' };

// ── 食物網：箭頭從哪一個方塊指到哪一個方塊 ──

function eats(f: Figure): { food: string; eater: string }[] {
  const nodes = f.rects.map((r) => ({ r, name: one(f.texts, (t) => t.x > r.x && t.x < r.x + r.w && t.y > r.y && t.y < r.y + r.h).s })), gap = (x: number, y: number, r: { x: number; y: number; w: number; h: number }) => Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - r.h)), at = (x: number, y: number) => { const n = [...nodes].sort((a, b) => gap(x, y, a.r) - gap(x, y, b.r))[0]!; if (gap(x, y, n.r) > 10) throw new Error('箭頭沒有碰到方塊'); return n.name; };
  if (f.lines.length !== f.polygons.length) throw new Error('有的線沒有箭頭');
  return f.lines.map((l, i) => { const tip = f.polygons[i]![0]!; return { food: at(l.x1, l.y1), eater: at(tip[0], tip[1]) }; });
}
const same = (a: string, b: readonly string[]): boolean => a.split('和').sort().join() === [...b].sort().join();
const bond = (a: number, b: number): string => { const k = [a, b].map(Math.sign).sort().join(); const w = { '1,1': '互利共生', '0,1': '片利共生', '-1,1': '寄生', '-1,-1': '競爭' }[k]; if (!w) throw new Error(`沒有這種關係：${k}`); return w; };
const cell = (s: string): number => (s === '一樣' ? 0 : Number(/\d+/.exec(s)![0]) * (s.startsWith('多') ? 1 : -1));
const lampNums = (f: Figure) => { const t = grid(f); return t.rows.map((n) => ({ n, light: (t.num(n, '用掉的能量') * t.num(n, '變成光')) / 100, heat: (t.num(n, '用掉的能量') * (100 - t.num(n, '變成光'))) / 100 })); };
/** 氣壓高的一邊吹向低的一邊；在中心的哪一邊，看偏左右多還是偏上下多 */
const wind = (f: Figure, name: string): string => { const l = loops(f), p = spot(f, name), out = l.filter((e) => inside(e, p) < 1).pop()!, inn = l.find((e) => inside(e, p) > 1)!, dx = p.x - (out.x + inn.x) / 2, dy = p.y - inn.y, side = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '東' : '西') : dy > 0 ? '南' : '北', back = { 東: '西', 西: '東', 南: '北', 北: '南' }[side]!; return inn.h > out.h ? `由${back}往${side}吹` : `由${side}往${back}吹`; };
export const SCIENCE6: Record<string, Rule[]> = {
  season: [
    [/太陽 (\S+) 升起，(\S+) 落下。這一天的(夜晚|白天)一共有多長/, (m) => (c) => { const d = clock(m[2]!) - clock(m[1]!); return span(c) === (m[3] === '白天' ? d : 1440 - d); }],
    [/哪一天是(夏至|冬至)/, (m, f) => { const [, ...rows] = table(f); return rows[best(rows.map((r) => clock(r[2]!) - clock(r[1]!)), m[1] === '夏至')]![0]!; }],
    [/四個地方都在赤道以北.+白天有多長，(哪一個地方(?:最靠近赤道|在最北邊)|到了 12 月，哪裡的白天最(?:長|短))/, (m, f) => { const [head, row] = table(f) as [string[], string[]]; return head[best(row.slice(1).map(clock), /北邊|短/.test(m[1]!)) + 1]!; }],
  ],
  phase: [
    [/月球在(.)的位置時，在地球上看到的是什麼月相/, (m, f) => phase(turned(f, m[1]!))],
    [/月球今天在(.)的位置，大約再過 (\d) 個星期/, (m, f) => phase((turned(f, m[1]!) + Number(m[2]) * 90) % 360)],
    [/抬頭看，月亮(.+)。這時候月球在圖上的哪一個位置/, (m, f) => (c) => phase(turned(f, c))(m[1]!)],
  ],
  lever: [
    [/^桿子現在是平的/, (_, f) => { const w = hung(f), ask = one(w, (x) => x.s === '？'), rest = w.filter((x) => x !== ask); if (rest.some((x) => Math.sign(x.at) === Math.sign(ask.at))) throw new Error('兩個重物在同一邊'); return total(rest.map((x) => Number(x.s) * Math.abs(x.at))) / Math.abs(ask.at); }],
    [/哪一組的桿子會(保持水平|往左邊沉下去|往右邊沉下去)/, (m, f) => { const t = grid(f); return one(t.rows, (n) => { const d = t.num(n, '左邊重量') * t.num(n, '左邊格數') - t.num(n, '右邊重量') * t.num(n, '右邊格數'); return (d === 0 ? '保持水平' : d > 0 ? '往左邊沉下去' : '往右邊沉下去') === m[1]; }); }],
    [/^桿子的(左|右)邊掛了兩個重物.+平衡，(\d+) 公克/, (m, f) => { const w = hung(f); if (w.length !== 2 || w.some((x) => x.at < 0 !== (m[1] === '左'))) throw new Error('重物掛錯邊'); return total(w.map((x) => Number(x.s) * Math.abs(x.at))) / Number(m[2]); }],
  ],
  gear: [
    [/甲照箭頭的方向轉動。(.)齒輪會怎麼轉/, (m, f) => { const w = wheels(f), i = w.findIndex((x) => x.name === m[1]); if (w.some((x, k) => k > 0 && Math.abs(x.x - w[k - 1]!.x - x.r - w[k - 1]!.r) > 0.3)) throw new Error('齒輪沒有咬在一起'); return `${clockwise(f) === (i % 2 === 0) ? '順時針' : '逆時針'}，轉得比甲${w[i]!.teeth < w[0]!.teeth ? '快' : '慢'}`; }],
    [/甲轉 (\d+) 圈的時候，乙會轉幾圈/, (m, f) => { const [a, b] = wheels(f); return (a!.teeth * Number(m[1])) / b!.teeth; }],
    [/轉動 (\d+) 齒的甲齒輪.+甲轉 (\d+) 圈時，乙剛好轉 (\d+) 圈/, (m) => (Number(m[1]) * Number(m[2])) / Number(m[3])],
  ],
  coil: [
    [/想知道「(.+)」會不會影響磁力/, (m, f) => (c) => { const [a, b] = c.split('和') as [string, string], d = differ(f, a, b, grid(f).cols); return d.length === 1 && (NAME[d[0]!] ?? d[0]) === m[1]; }],
    [/改成 (\d+) 圈、(\d+) 個電池/, (m, f) => { const t = grid(f), v = t.rows.map((n) => t.num(n, '吸起幾個') / (t.num(n, '圈數') * t.num(n, '電池'))); if (v.some((x) => Math.abs(x - v[0]!) > 1e-9)) throw new Error('表裡的數字不照規律'); return Math.round(v[0]! * Number(m[1]) * Number(m[2])); }],
    [/四個電磁鐵吸迴紋針的結果如表/, (_, f) => truth([[/^比較(.)和(.)，知道(.+)會影響磁力$/, (x) => { const d = differ(f, x[1]!, x[2]!, ['圈數', '電池', '中間放']); return d.length === 1 && d[0]!.replace('中間放', '鐵釘') === x[3] && grid(f).num(x[1]!, '吸起幾個') !== grid(f).num(x[2]!, '吸起幾個'); }]])],
  ],
  energy: [
    [/用掉 (\d+) 份能量，其中 (\d+) 份變成.+變成.+的有幾份/, (m) => Number(m[1]) - Number(m[2])], [/有 (\d+) 份能量變成.+，(\d+) 份變成.+一共用掉幾份/, (m) => Number(m[1]) + Number(m[2])],
    [/哪一種燈每分鐘發出的(熱|光)最多/, (m, f) => { const l = lampNums(f); return l[best(l.map((x) => (m[1] === '熱' ? x.heat : x.light)), true)]!.n; }],
    [/需要 (\d+) 份光，用(.燈)比用(.燈)可以少用幾份/, (m, f) => { const p = (n: string) => (Number(m[1]) * 100) / grid(f).num('變成光', n); return Math.round(p(m[3]!) - p(m[2]!)); }],
  ],
  isobar: [
    [/甲地的氣壓是多少百帕/, (_, f) => one(loops(f), (e) => Math.abs(inside(e, spot(f, '甲')) - 1) < 0.01).h],
    [/甲地的風大致怎麼吹/, (_, f) => wind(f, '甲')], [/哪一個地方的風大致(由.往.吹)/, (m, f) => `${one(FOUR, (n) => wind(f, n) === m[1])}地`],
    [/哪裡的風最(大|小)/, (m, f) => `${FOUR[best(FOUR.map((n) => width(f, n)), m[1] === '小')]}地`],
  ],
  measure: [
    [/一共量了 (\d) 次，得到 (.+?) (?:公分|秒|公克|毫升)。用平均/, (m) => { const v = m[2]!.split('、').map(Number); if (v.length !== Number(m[1])) throw new Error('次數不對'); return total(v) / v.length; }],
    [/5 次，得到 (.+?) (?:公分|秒|公克|毫升)，後來發現有一次讀錯/, (m) => { const v = m[1]!.split('、').map(Number).sort((a, b) => a - b), odd = v[1]! - v[0]! > v[4]! - v[3]! ? v[0]! : v[4]!, rest = v.filter((x) => x !== odd); if (rest.length !== 4 || Math.max(...rest) - Math.min(...rest) > 6) throw new Error('看不出哪一次看錯'); return total(rest) / 4; }],
    [/標準砝碼是 (\d+) 公克.+誰的(平均最接近標準|三次結果最一致)/, (m, f) => { const [, ...rows] = table(f), v = rows.map((r) => r.slice(1).map(Number)); return rows[best(v.map((x) => (m[2]!.startsWith('平均') ? Math.abs(total(x) / 3 - Number(m[1])) : Math.max(...x) - Math.min(...x))), false)]![0]!; }],
  ],
  foodweb: [
    [/在這張圖裡，哪些動物會吃(.+)？/, (m, f) => (c) => same(c, eats(f).filter((e) => e.food === m[1]).map((e) => e.eater))], [/在這張圖裡，(.+)會吃什麼/, (m, f) => (c) => same(c, eats(f).filter((e) => e.eater === m[1]).map((e) => e.food))],
    [/每一段都和圖相符/, (_, f) => (c) => { const l = c.split('→'), e = eats(f); return l.length > 2 && l.slice(1).every((a, i) => e.some((x) => x.food === l[i] && x.eater === a)); }],
    [/如果(.+)突然全部消失/, (m, f) => { const e = eats(f), left = [...new Set(e.map((x) => x.eater))].filter((a) => a !== m[1]); return one(left, (a) => e.filter((x) => x.eater === a).every((x) => x.food === m[1])); }],
  ],
  partner: [
    [/牠們最可能是哪一種關係/, (_, f) => { const t = grid(f), [a, b] = t.rows.map((n) => t.num(n, '一起養') - t.num(n, '分開養')) as [number, number]; return bond(a, b); }],
    [/哪一組的關係最像(.+)？/, (m, f) => one(table(f).slice(1), (r) => bond(cell(r[1]!), cell(r[2]!)) === m[1])[0]!],
    [/一直養在一起。圖是牠們/, (_, f) => { const v = columns(f), d = (n: string) => v.get(`${n}一起`)! - v.get(`${n}單獨`)!, names = [...new Set([...v.keys()].map((k) => k.slice(0, 2)))]; return truth([[/^把(.+)移走，(.+)會長得比較(多|少)$/, (x) => (x[3] === '多' ? d(x[2]!) < 0 : d(x[2]!) > 0)], [/的關係像(.+)$/, (x) => bond(d(names[0]!), d(names[1]!)) === x[1]]]); }],
  ],
};
