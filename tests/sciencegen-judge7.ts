/** 國一自然的另一套解法：只看題幹與附圖，不引用出題程式 */
import { best, chart, grid, nums, one, table, total, truth, type Figure, type Rule } from './figure-reader.ts';

const FOUR = ['甲', '乙', '丙', '丁'];
/** 畫面上的方向，角度由右邊起順時針 */
const SIDES = ['右方', '右下方', '下方', '左下方', '左方', '左上方', '上方', '右上方'];
const cellAt = (f: Figure): number => { const c = one(f.circles, (x) => x.r === 80), e = one(f.ellipses, () => true); return ((Math.round((Math.atan2(e.y - c.y, e.x - c.x) * 180) / Math.PI / 45) % 8) + 8) % 8; };
const back = (s: string): string => SIDES[(SIDES.indexOf(s) + 4) % 8]!;

const yes = (f: Figure, n: string, c: string): boolean => grid(f).at(n, c) === '有';
/** 表裡的細胞可能是哪一種 */
const kind = (f: Figure, n: string): string[] => (!yes(f, n, '細胞核') ? ['細菌', '乳酸菌'] : !yes(f, n, '細胞壁') ? ['人的口腔皮膜細胞', '人的白血球'] : yes(f, n, '葉綠體') ? ['葉肉細胞', '葉子的保衛細胞'] : ['洋蔥鱗葉的表皮細胞', '根的表皮細胞']);
const curve = (f: Figure) => { const c = chart(f), fine = f.polylines[0]!.map(([, y]) => y); return c.map((p, i) => ({ t: Number(p.name), y: -fine[i]! })); };
const organ = (d: readonly number[]): string => { const [air, , food, waste] = d as [number, number, number, number]; if (air > 0) return '肺'; if (waste < 0) return '腎臟'; return food > 0 ? '小腸' : '腿的肌肉'; };
const change = (s: string): number => (s === '不變' ? 0 : Number(/\d+/.exec(s)![0]) * (s.startsWith('多') ? 1 : -1));
const LEAF = ['光', '二氧化碳', '葉子顏色'], NEED: Record<string, string> = { 光: '光', 二氧化碳: '二氧化碳', 葉子顏色: '葉綠素' };
const leaf = (f: Figure, n: string): string[] => LEAF.filter((c) => ['沒有', '白色'].includes(grid(f).at(n, c))).map((c) => NEED[c]!);
const unlike = (f: Figure, a: string, b: string): string[] => LEAF.filter((c) => grid(f).at(a, c) !== grid(f).at(b, c)).map((c) => NEED[c]!);

// ── 遺傳：把兩邊的基因全部配一遍 ──

const mixAll = (a: string, b: string): string[] => [...a].flatMap((x) => [...b].map((y) => [x, y].sort().join('')));
const big = (g: string): boolean => /[A-Z]/.test(g);
/** 「豌豆的高莖（T）是顯性，矮莖（t）是隱性」 */
const trait = (p: string) => { const m = /^豌豆的(.+?)（(.)）是顯性，(.+?)（(.)）是隱性/.exec(p)!; return { shows: (g: string) => (big(g) ? m[1]! : m[3]!), all: [m[2]! + m[2]!, m[2]! + m[4]!, m[4]! + m[4]!], hidden: m[3]! }; };
const blood = (g: string): string => { const s = new Set([...g].filter((x) => x !== 'O')); return s.size === 2 ? 'AB' : s.size === 1 ? [...s][0]! : 'O'; };
const genes = (type: string): string[] => ['AA', 'AO', 'BB', 'BO', 'AB', 'OO'].filter((g) => blood(g) === type);
const kids = (a: string, b: string): string[] => ['A', 'B', 'AB', 'O'].filter((t) => mixAll(a, b).some((g) => blood(g) === t));

export const SCIENCE7: Record<string, Rule[]> = {
  scope: [
    [/目鏡上寫著 (\d+) 倍，物鏡上寫著 (\d+) 倍/, (m) => Number(m[1]) * Number(m[2])], [/目鏡上寫著 (\d+) 倍。想把細胞一共放大 (\d+) 倍/, (m) => Number(m[2]) / Number(m[1])],
    [/放大的倍數最(大|小)/, (m, f) => { const t = grid(f); return t.rows[best(t.rows.map((n) => t.num(n, '目鏡') * t.num(n, '物鏡')), m[1] === '大')]!; }],
    [/看起來往(.+)游。牠實際上往哪裡游/, (m) => `往${back(m[1]!)}游`], [/想把細胞移到正中央，玻片應該往哪裡移/, (_, f) => `往${SIDES[cellAt(f)]}移`], [/這個細胞在玻片上，其實在視野中心的哪一邊/, (_, f) => `在${back(SIDES[cellAt(f)]!)}`],
    [/和 (\d+) 倍的物鏡，(整個視野裡平均分布著|視野的直徑上剛好排了) (\d+) 個細胞.+換成 (\d+) 倍的物鏡/, (m) => { const k = Number(m[4]) / Number(m[1]); return Number(m[3]) / (m[2]!.startsWith('整個') ? k * k : k); }],
  ],
  osmosis: [
    [/細胞裡的濃度大約是 (\d+)%，切成條泡進 (\d+)% 的糖水/, (m) => (Number(m[1]) > Number(m[2]) ? '變重，因為水進入細胞' : '變輕，因為水離開細胞')],
    [/哪一杯的糖水最(濃|淡)/, (m, f) => { const t = grid(f), v = t.rows.map((n) => (t.num(n, '泡以後') - t.num(n, '泡以前')) / t.num(n, '泡以前')), d = t.rows.map((n) => t.num(n, '泡以後') - t.num(n, '泡以前')), at = best(d, m[1] === '淡'); if (best(v, m[1] === '淡') !== at) throw new Error('用比例算會不一樣'); return t.rows[at]!; }],
    [/細胞裡的濃度最可能是多少/, (_, f) => { const [head, row] = table(f) as [string[], string[]], c = head.slice(1).map((x) => nums(x)[0]!), d = row.slice(1).map(change); if (d.some((x, i) => i > 0 && x >= d[i - 1]!)) throw new Error('越濃沒有越輕'); const i = d.findIndex((x) => x < 0); return `${c[i - 1]}% 到 ${c[i]}% 之間`; }],
  ],
  cellid: [
    [/看到的構造記在表裡。它們是.+，哪一個是(.+)？/, (m, f) => one(FOUR, (n) => kind(f, n).includes(m[1]!))],
    [/有一種生物有(.+?)，沒有(.+?)。照著圖走/, (m, f) => {
      const has = new Set(m[1]!.split('、')), no = new Set(m[2]!.split('、')), top = Math.min(...f.rects.filter((r) => r.w > 40).map((r) => r.y));
      let node = one(f.rects, (r) => r.y === top && r.w > 40);
      for (let n = 0; n < 2; n++) {
        const word = one(f.texts, (t) => t.y > node.y && t.y < node.y + node.h && t.x > node.x && t.x < node.x + node.w).s.replace(/^有|嗎$/g, ''), right = has.has(word) ? '是' : no.has(word) ? '否' : '？';
        const path = one(f.lines, (l) => Math.abs(l.y1 - node.y - node.h) < 1 && Math.abs(l.x1 - node.x - node.w / 2) < 1 && f.texts.some((t) => t.s === right && Math.abs(t.x - (l.x1 + l.x2) / 2) < 1 && Math.abs(t.y - 6 - (l.y1 + l.y2) / 2) < 1));
        const next = f.rects.find((r) => r.w > 40 && Math.abs(r.y - path.y2) < 1 && Math.abs(r.x + r.w / 2 - path.x2) < 1);
        if (!next) return one(f.texts, (t) => FOUR.includes(t.s) && Math.abs(t.x - path.x2) < 1).s;
        node = next;
      }
      throw new Error('檢索圖走不完');
    }],
    [/哪一個推論合理/, (_, f) => truth([[/^(.)可能是動物的細胞$/, (x) => kind(f, x[1]!).includes('人的口腔皮膜細胞')], [/^(.)能用葉綠體製造養分$/, (x) => yes(f, x[1]!, '葉綠體')], [/^(.)可能是植物的細胞$/, (x) => yes(f, x[1]!, '細胞壁') && yes(f, x[1]!, '細胞核')], [/^(.)最可能是一種細菌$/, (x) => !yes(f, x[1]!, '細胞核')]])],
  ],
  enzyme: [
    [/在幾度的時候作用最快/, (_, f) => { const c = curve(f); return c[best(c.map((p) => p.y), true)]!.t; }],
    [/到幾度就完全不能分解了/, (_, f) => { const c = curve(f), top = best(c.map((p) => p.y), true), floor = -f.lines.filter((l) => l.y1 === l.y2).reduce((a, l) => Math.max(a, l.y1), 0); return c.find((p, i) => i > top && Math.abs(p.y - floor) < 0.5)!.t; }],
    [/在 (\d+) 度作用最快；.+哪一管的澱粉分解最快/, (m, f) => { const t = grid(f); return one(t.rows, (n) => t.num(n, '先放在') < 80 && t.num(n, '加澱粉後') === Number(m[1])); }],
    [/哪一個說法正確/, (_, f) => { const c = curve(f), y = (t: string) => one(c, (p) => p.t === Number(t)).y, top = c[best(c.map((p) => p.y), true)]!.t, rising = (a: number, b: number) => c.filter((p) => p.t >= a && p.t <= b).every((p, i, l) => i === 0 || p.y > l[i - 1]!.y); return truth([[/^(\d+) 度時分解得比 (\d+) 度快$/, (x) => { const d = y(x[1]!) - y(x[2]!); if (Math.abs(d) < 4) throw new Error('圖上看不出誰快'); return d > 0; }], [/^(\d+) (?:度)?到 (\d+) 度，溫度越高分解越快$/, (x) => rising(Number(x[1]), Number(x[2]))], [/^溫度只要夠高/, () => rising(10, 80)], [/^超過 (\d+) 度以後，分解快慢不再改變$/, (x) => { const after = c.filter((p) => p.t >= Math.max(top, Number(x[1]))); return after.every((p) => p.y === after[0]!.y); }]]); }],
  ],
  vessel: [
    [/這個器官最可能是哪一個/, (_, f) => { const t = grid(f); return organ(t.cols.map((c) => t.num('流出', c) - t.num('流進', c))); }], [/哪一個是(肺|小腸|腎臟|腿的肌肉)？/, (m, f) => one(table(f).slice(1), (r) => organ(r.slice(1).map(change)) === m[1])[0]!],
    [/心跳 (\d+) 下，每下送出 (\d+) 毫升的血；跑步時每分鐘 (\d+) 下，每下送出 (\d+) 毫升/, (m) => { const [a, b, c, d] = m.slice(1).map(Number) as [number, number, number, number]; return c * d - a * b; }],
  ],
  starch: [
    [/哪一片葉子加碘液會變成藍黑色/, (_, f) => one(FOUR, (n) => leaf(f, n).length === 0)],
    // 除了要研究的那一樣，其他條件都要相同，而且都要夠，才看得出差別
    [/想證明光合作用需要(.+)，應該比較哪兩片/, (m, f) => (c) => { const [a, b] = c.split('和') as [string, string]; return unlike(f, a, b).join() === m[1] && (!leaf(f, a).length || !leaf(f, b).length); }],
    [/最後加碘液。哪一個結論有根據/, (_, f) => { for (const n of FOUR) if ((grid(f).at(n, '加碘液') === '藍黑色') !== (leaf(f, n).length === 0)) throw new Error('結果和條件不合'); return truth([[/^比較(.)和(.)，知道需要(.+)$/, (x) => unlike(f, x[1]!, x[2]!).join() === x[3] && grid(f).at(x[1]!, '加碘液') !== grid(f).at(x[2]!, '加碘液')]]); }],
  ],
  punnett: [
    [/「？」應該是哪一種/, (_, f, p) => { const [head, ...rows] = table(f) as string[][], t = trait(p); let out = ''; for (const r of rows) r.slice(1).forEach((c, i) => { const g = [r[0]!, head![i + 1]!].sort().join(''); if (c === '？') out = `${g}，${t.shows(g)}`; else if (c !== g) throw new Error('方格填錯了'); }); return out; }],
    [/基因 (\w+) 和 (\w+) 的豌豆互相授粉，得到 (\d+) 株子代。照機率算，(.+?)的大約有幾株/, (m, _f, p) => { const t = trait(p), all = mixAll(m[1]!, m[2]!); return (all.filter((g) => t.shows(g) === m[4]).length / all.length) * Number(m[3]); }],
    // 親代的樣子要對，而且算出來的比例要最接近
    [/(?:一株(.+?)和一株(.+?)|兩株都是(.+?))的豌豆互相授粉，子代有 (\d+) 株.+?(?:、(\d+) 株.+?|，沒有.+?)。親代的基因/, (m, _f, p) => (c) => { const t = trait(p), [a, b] = c.split(' 和 ') as [string, string], one = m[1] ?? m[3], two = m[2] ?? m[3], many = Number(m[4]), few = Number(m[5] ?? 0), sure = mixAll(a, b).filter((g) => !big(g)).length / 4; const looks = (t.shows(a) === one && t.shows(b) === two) || (t.shows(b) === one && t.shows(a) === two); return looks && Math.abs(few / (many + few) - sure) < 0.12; }],
  ],
  blood: [
    [/爸爸的基因是 (\w+)，媽媽的基因是 (\w+)，孩子可能是哪些血型/, (m) => { const k = kids(m[1]!, m[2]!); return k.length === 4 ? '四種血型都有可能' : `只可能是 ${k.join('、')} 型`; }],
    [/哪一對(有可能|不可能)生出 (\w+) 型的孩子/, (m) => (c) => { const [a, b] = c.match(/[ABO]+/g) as [string, string]; return genes(a).some((x) => genes(b).some((y) => kids(x, y).includes(m[2]!))) === (m[1] === '有可能'); }],
    [/爸爸是 (\w+) 型，媽媽是 (\w+) 型，第一個孩子是 (\w+) 型。下一個孩子是 (\w+) 型的機率/, (m) => { const p = new Set(genes(m[1]!).flatMap((x) => genes(m[2]!).filter((y) => kids(x, y).includes(m[3]!)).map((y) => mixAll(x, y).filter((g) => blood(g) === m[4]).length))); if (p.size !== 1) throw new Error('機率不能確定'); return ['不可能', '四分之一', '二分之一', '四分之三', '一定是'][[...p][0]!]!; }],
  ],
  pyramid: [
    [/在「(.+)」裡，(.+?)有 (\d+) 份能量，傳到(.+?)大約剩/, (m) => { const l = m[1]!.split('→'); return Number(m[3]) / 10 ** (l.indexOf(m[4]!) - l.indexOf(m[2]!)); }], [/在「(.+)」裡，(.+?)要得到 (\d+) 份能量，大約需要(.+?)有幾份/, (m) => { const l = m[1]!.split('→'); return Number(m[3]) * 10 ** (l.indexOf(m[2]!) - l.indexOf(m[4]!)); }],
    [/順序是哪一個/, (_, f) => { const t = grid(f); return [...t.rows].sort((a, b) => t.num(b, '能量') - t.num(a, '能量')).join('→'); }],
    [/哪一種最可能是(.+)？/, (m, f) => { const t = grid(f), l = [...t.rows].sort((a, b) => t.num(b, '能量') - t.num(a, '能量')); return l[['自己製造養分的生產者', '只吃生產者的動物', '吃植食動物的動物', '最上層的消費者'].indexOf(m[1]!)]!; }],
    [/要得到 (\d+) 份能量，可以直接吃.+要多用掉幾份/, (m) => Number(m[1]) * 100 - Number(m[1]) * 10], [/同樣是 (\d+) 份能量的.+多得到幾份能量/, (m) => Number(m[1]) / 10 - Number(m[1]) / 100],
  ],
  capture: [
    [/草地有 (\d+) 平方公尺，任意選 (\d) 個 1 平方公尺的樣區，數到的.+?是 ([\d、]+) 株/, (m) => { const v = m[3]!.split('、').map(Number); if (v.length !== Number(m[2])) throw new Error('樣區的個數不對'); return (total(v) / v.length) * Number(m[1]); }],
    [/先捉 (\d+) 隻做記號放走；幾天後再捉 (\d+) 隻，其中 (\d+) 隻有記號/, (m) => (Number(m[1]) * Number(m[2])) / Number(m[3])],
    [/^先捉 (\d+) 隻.+再捉 (\d+) 隻，看得到記號的有 (\d+) 隻，.+另有 (\d+) 隻的記號磨掉/, (m) => (Number(m[1]) * Number(m[2])) / (Number(m[3]) + Number(m[4]))],
  ],
};
