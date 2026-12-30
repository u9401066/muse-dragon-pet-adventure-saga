/** docs/pace.md 的版面。數字全部來自 scripts/pace.ts 走完全書的結果，這裡只算小計與排表格 */
import { readdirSync, readFileSync } from 'node:fs';
import type { Gear, Item } from '../src/content/schema.ts';
import { roadTales } from '../src/content/catalog.ts';
import { CAP, forgeable } from '../src/engine/gear.ts';
import { objectsOf } from '../src/engine/map.ts';
import { BERRY, stockOf } from '../src/save/actions.ts';
import type { DragonStage } from '../src/save/types.ts';
import { content, foes, itemById, quests, towns, zoneById, zones } from '../src/ui/content.ts';
import { KIDS } from './balance.ts';
import type { Stop } from './novel.ts';
import { ASSUME, PLAYS, within3, type Bout, type Chapter, type Run } from './pace.ts';

const ROOT = `${import.meta.dir}/..`, GRADES = [3, 4, 5, 6, 7] as const;
const GRADE = (g: number) => (g === 7 ? '國一' : `${'〇一二三四五六'[g]}年級`), STAGE: Record<DragonStage, string> = { egg: '蛋', hatchling: '幼龍', juvenile: '少年龍', young: '青年龍', adult: '成年龍', ancient: '古龍' };
const SUBJECT = { chinese: '國語', english: '英語', math: '數學', social: '社會', science: '自然' } as const, LEVEL = { retrieve: '找出訊息', infer: '推論', interpret: '詮釋整合', evaluate: '評鑑' } as const;
const subjects = Object.keys(SUBJECT) as (keyof typeof SUBJECT)[], levels = Object.keys(LEVEL) as (keyof typeof LEVEL)[];
export const mid = (n: readonly number[]): number => [...n].sort((a, b) => a - b)[n.length >> 1] ?? 0;
const sum = (n: readonly number[]) => n.reduce((a, b) => a + b, 0), pct = (n: number) => `${Math.round(n * 100)}%`, min = (sec: number) => Math.round(sec / 60);
const row = (...cells: (string | number)[]) => `| ${cells.join(' | ')} |`, name = (id: string) => itemById(id)?.name ?? id, short = (c: Chapter) => (c.n ? `${c.n}` : '序');
const table = (head: string[], rows: string[], right = true) => [row(...head), `|${head.map((_, i) => (i && right ? '---:' : '---')).join('|')}|`, ...rows].join('\n');
const list = (...lines: string[]) => lines.map((l) => `- ${l}`).join('\n'), chapters = (cs: readonly Chapter[]) => [...(cs.some((c) => !c.n) ? ['序章'] : []), ...(cs.some((c) => c.n) ? [`第 ${cs.filter((c) => c.n).map(short).join('、')} 章`] : [])].join('、') || '沒有';
const fights = (c: Chapter, ...where: Bout['where'][]) => c.bouts.filter((b) => where.includes(b.where));

/** 從第 from 幕到第 to 幕前，最長連續幾幕沒有戰鬥。has 是有戰鬥的幕 */
export function gapOf(from: number, to: number, has: ReadonlySet<number>): number {
  let best = 0, now = 0;
  for (let i = from; i < to; i++) { now = has.has(i) ? 0 : now + 1; best = Math.max(best, now); }
  return best;
}
/** 連著遇到同一種對手的段落。同一篇裡分幾段打的大戰算一次 */
export function runsOf(bouts: readonly Pick<Bout, 'foe' | 'script' | 'name'>[]): { foe: string; name: string; times: number }[] {
  const out: { foe: string; name: string; times: number; script: string | null }[] = [];
  for (const b of bouts) {
    const last = out.at(-1);
    if (last?.foe !== b.foe) out.push({ foe: b.foe, name: b.name, times: 1, script: b.script });
    else if (!b.script || last.script !== b.script) { last.times++; last.script = b.script; }
  }
  return out.filter((r) => r.times > 1).map(({ foe, name, times }) => ({ foe, name, times }));
}
/** 國一支線大綱：一共幾條、已經寫進遊戲幾條，以及還沒寫的戰鬥接在哪一幕後面 */
export function outline(): { total: number; done: number; fights: { foe: string; after: string }[] } {
  const parts = readFileSync(`${ROOT}/docs/quests-g7.md`, 'utf8').split(/\n#### /).slice(1);
  const made = (p: string) => quests.some((q) => q.questId === /`(q7-[\w-]+)`/.exec(p)?.[1]);
  return { total: parts.length, done: parts.filter(made).length, fights: parts.filter((p) => !made(p)).flatMap((p) => { const foe = /失名者：`([\w-]+)`/.exec(p)?.[1], after = /前置：`done:([\w-]+)`/.exec(p)?.[1]; return foe && after ? [{ foe, after }] : []; }) };
}
/** 每一樣東西從哪裡來。lost 是一個來源也沒有的，quiet 是打贏也不掉材料的對手 */
export function sources(stops: readonly Stop[]): { items: Item[]; lost: Item[]; quiet: string[] } {
  const files = ['gear.json', 'items.json', ...readdirSync(`${ROOT}/src/content/goods`).filter((f) => f.endsWith('.json')).sort().map((f) => `goods/${f}`)];
  const items = files.flatMap((f) => (JSON.parse(readFileSync(`${ROOT}/src/content/${f}`, 'utf8')) as { items: Item[] }).items), got = new Set<string>([BERRY]), take = (ids: readonly string[] = []) => ids.forEach((id) => got.add(id));
  for (const s of ['finn', 'lantern', 'inn']) { const shop = content.shop(s); take(shop?.stock); take(Object.values(shop?.local ?? {}).flat()); }
  for (const f of foes) { const id = content.leaves?.(f.id); if (id) got.add(id); }
  for (const s of stops) take(content.ending(s.leaf.id, s.leaf.ending)?.items);
  for (const t of roadTales) take((t as { gifts?: readonly string[] }).gifts);
  for (const z of zones) for (const o of [...objectsOf(z), ...quests.filter((q) => q.zone === z.id).flatMap((q) => q.adds ?? [])]) take(content.chest(z.id, o.id)?.items);
  return { items, lost: items.filter((i) => !got.has(i.id)), quiet: foes.filter((f) => !content.leaves?.(f.id)).map((f) => f.name) };
}
/**
 * 買了會後悔的：一上架，就有更早或同一章在賣、更便宜、同一格、同一種能力、數值不輸它的。詛咒的不算。
 * 整數的能力（星星、提示、星莓）單件最多 2，後面的不可能再高，所以要輸了才算，一樣的不算。
 */
export function outdone(stops: readonly Stop[]): { item: Gear; n: number; by: Gear }[] {
  const reached = new Map<string, number>(), first = new Map<string, number>();
  for (const s of stops) if (s.kind === 'main') { const z = quests.find((q) => q.questId === s.leaf.id)?.zone ?? towns.find((t) => t.story === s.leaf.id)?.id; if (z && !reached.has(z)) reached.set(z, s.chapter); }
  for (const [z, n] of reached) for (const o of objectsOf(zoneById(z))) if (o.shop) for (const id of stockOf(content.shop(o.shop)!, z)) first.set(id, Math.min(first.get(id) ?? 99, n));
  const gear = [...first].flatMap(([id, n]) => { const item = itemById(id); return item?.kind === 'gear' && !item.curse && item.price ? [{ item, n }] : []; });
  return gear.flatMap(({ item, n }) => {
    const { slot, price, perk: { kind, amount } } = item, least = amount + (forgeable(item) ? 0 : 1), by = gear.find((g) => g.item !== item && g.n <= n && g.item.price! < price! && g.item.slot === slot && g.item.perk.kind === kind && g.item.perk.amount >= least);
    return by ? [{ item, n, by: by.item }] : [];
  });
}
/** 拿到的時候，前面的章已經買得到同一格、同一種能力、而且不輸它的東西 */
export function stale(all: Run): { id: string; n: number; by: string }[] {
  const reached = new Map<string, number>([['everlight', 0]]), first = new Map<string, number>();
  for (const c of all.chapters) for (const l of c.legs) { const z = zones.find((x) => x.name === l.to); if (z && !reached.has(z.id)) reached.set(z.id, c.n); }
  for (const z of zones) for (const o of objectsOf(z)) {
    const shop = o.shop ? content.shop(o.shop) : undefined, n = reached.get(z.id);
    if (shop && n !== undefined) for (const id of [...shop.stock, ...(shop.local?.[z.id] ?? [])]) first.set(id, Math.min(first.get(id) ?? 99, n));
  }
  return all.chapters.flatMap((c) => c.got.filter((g) => g.from !== 'buy').flatMap((g) => {
    const i = itemById(g.id);
    if (i?.kind !== 'gear' || i.curse) return [];
    const by = [...first].filter(([id, n]) => n < c.n && id !== i.id).map(([id]) => itemById(id)).filter((x) => x?.kind === 'gear' && x.slot === i.slot && x.perk.kind === i.perk.kind && x.perk.amount >= i.perk.amount)[0];
    return by ? [{ id: g.id, n: c.n, by: by.name }] : [];
  }));
}

/** 沒有新技能、心石、進化，拿到的裝備也沒有一件比身上的好 */
const gifts = (c: Chapter) => c.learned.length + c.hearts + c.evolved.length, flat = (r: Run) => r.chapters.filter((c) => !gifts(c) && !c.got.some((g) => g.up));
/** 連題目和選擇都算在讀，沒有動手也沒有打，超過 45 分鐘的段落 */
const lullsOf = (r: Run) => r.chapters.flatMap((c) => c.calm).filter((x) => x.sec > 45 * 60).sort((a, b) => b.sec - a.sec);
/** 走一趟裡有運氣成分的數字。只看一個亂數種子會看錯，所以要換幾個種子平均 */
export function lucky(r: Run): Record<'loss' | 'coins' | 'most' | 'rich' | 'bare' | 'flat' | 'easy' | 'same' | 'lulls', number> {
  const wins = r.chapters.flatMap((c) => fights(c, 'main')).map((b) => b.win), mates = new Map<string, number>();
  for (const c of r.chapters) for (const b of fights(c, 'practice')) mates.set(b.foe, (mates.get(b.foe) ?? 0) + 1);
  const times = [...mates.values()].sort((a, b) => b - a);
  return {
    loss: sum(r.chapters.map((c) => c.loss)), coins: r.chapters.at(-1)!.coins, most: Math.max(...r.chapters.map((c) => c.coins)), rich: r.chapters.filter((c) => c.coins >= c.wish.cost).length,
    bare: r.chapters.filter((c) => c.n && !c.got.some((g) => g.up)).length, flat: flat(r).length, easy: wins.filter((w) => w > 0.95).length / wins.length, same: sum(times.slice(0, 3)) / Math.max(1, sum(times)), lulls: lullsOf(r).length,
  };
}

export function report(runs: readonly Run[], stops: readonly Stop[], /** 每個種子一列，順序和 runs 一樣；第一列就是 runs 自己 */ luck: readonly ReturnType<typeof lucky>[][]): string {
  const of = (play: number, kid = 1) => runs.find((r) => r.play === PLAYS[play] && r.kid === KIDS[kid])!, main = of(0), half = of(1), all = of(2), three = [main, half, all];
  const inGrade = (r: Run, g: number) => r.chapters.filter((c) => c.grade === g), each = (f: (i: number) => (string | number)[]) => main.chapters.map((c, i) => row(short(c), ...f(i)));
  const out: string[] = [], add = (...s: string[]) => s.forEach((x) => out.push(x, ''));

  // 戰鬥的分布
  const acts = stops.filter((s) => s.kind === 'main'), has = (r: Run, ...w: Bout['where'][]) => new Set(r.chapters.flatMap((c) => fights(c, ...w).map((b) => b.act)));
  const range = (pick: (s: Stop) => boolean): [number, number] => { const i = acts.flatMap((a, n) => (pick(a) ? [n] : [])); return [i[0]!, i.at(-1)! + 1]; };
  const inMain = has(main, 'main'), withSide = has(all, 'main', 'side'), plan = outline(), lands = plan.fights.map((f) => acts.findIndex((a) => a.leaf.id === f.after)), planned = new Set([...withSide, ...lands]), g7 = range((s) => s.volume === 7);
  const count = (r: Run, w: Bout['where']) => sum(r.chapters.map((c) => fights(c, w).length));
  const hole = ((): [number, number] => { const long = gapOf(...g7, withSide); for (let i = g7[0]; ; i++) if (gapOf(i, i + long, withSide) === long) return [i, i + long]; })(), place = (i: number) => `第 ${acts[i]!.chapter} 章第 ${i - range((s) => s.chapter === acts[i]!.chapter)[0] + 1} 幕`;
  // 難度
  const win = (r: Run, g: number) => inGrade(r, g).flatMap((c) => fights(c, 'main')).map((b) => b.win), wins = (r: Run) => r.chapters.flatMap((c) => fights(c, 'main')).map((b) => b.win), span = (w: readonly number[]) => (w.length ? `${pct(Math.min(...w))}–${pct(mid(w))}` : '—');
  const easy = (r: Run) => wins(r).filter((w) => w > 0.95).length / wins(r).length;
  const whole = (r: Run, g: number) => inGrade(r, g).flatMap((c) => fights(c, 'main')).filter((b) => !b.part), quick = (r: Run) => { const b = [6, 7].flatMap((g) => whole(r, g)); return b.filter((x) => x.bite >= 1).length / b.length; }, most = (r: Run) => Math.max(...[6, 7].flatMap((g) => whole(r, g)).map((x) => x.bite)), longest = (r: Run) => Math.max(...[5, 6].flatMap((g) => inGrade(r, g)).flatMap((c) => fights(c, 'main')).map((b) => b.asked));
  /** 還在學的孩子打主線的每一場 */
  const tough = (p: number) => of(p, 0).chapters.flatMap((c) => fights(c, 'main').map((b) => ({ ...b, n: short(c) })));
  // 養成
  const grown = (r: Run) => r.chapters.flatMap((c) => c.evolved.map((e) => `${STAGE[e]}第 ${short(c)} 章`)).join('、') || '沒有', maxed = (r: Run) => { const c = r.chapters.find((x) => x.airs.every((a) => a >= 5)); return c ? `第 ${short(c)} 章` : '沒有'; };
  // 經濟
  const last = (r: Run) => r.chapters.at(-1)!, idle = (r: Run) => { const i = r.chapters.findIndex((_, n) => r.chapters.slice(n).every((x) => x.coins >= x.wish.cost)); return i < 0 ? '沒有' : `第 ${short(r.chapters[i]!)} 章`; };
  const spans_ = (r: Run) => r.chapters.flatMap((c) => c.bouts.filter((b) => b.where === 'bridge')), inShade = (r: Run) => sum(r.chapters.map((c) => c.coinsIn['野外答題'] ?? 0));
  const total = (r: Run, key: 'coinsIn' | 'coinsOut') => { const o: Record<string, number> = {}; for (const c of r.chapters) for (const [k, n] of Object.entries(c[key])) o[k] = (o[k] ?? 0) + n; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join('、') || '—'; };
  // 物品
  const src = sources(stops), old = stale(all), full = (r: Run, k: 'slash' | 'breath' | 'guard' | 'time') => { const c = r.chapters.find((x) => (x.perks[k] ?? 0) >= CAP[k] - 1e-9); return c ? `第 ${short(c)} 章` : '沒有到頂'; };
  // 走路、題目、時間
  const legs = main.chapters.flatMap((c) => c.legs.map((l) => ({ c, ...l }))), long = legs.filter((l) => Math.round(l.blank) > 40), hours = (r: Run) => sum(r.chapters.flatMap((c) => Object.values(c.seconds))) / 3600, share = (r: Run, use: 'read' | 'fight' | 'walk' | 'care') => sum(r.chapters.map((c) => c.seconds[use])) / 3600 / hours(r);
  const asks = (c: Chapter) => sum(Object.values(c.asks.battle)), told = (c: Chapter) => sum(Object.values(c.asks.story)), again = sum(three.flatMap((r) => r.chapters.map((c) => c.asks.repeat))), back = sum(three.flatMap((r) => r.chapters.map((c) => c.asks.back))), drawn = sum(three.flatMap((r) => r.chapters.map((c) => c.asks.drawn)));

  // 換幾個種子：每一格是「平均（最少–最多）」
  const spread = (i: number, key: keyof ReturnType<typeof lucky>, show = (n: number) => `${Math.round(n)}`) => { const n = luck.map((l) => l[i]![key]), lo = show(Math.min(...n)), hi = show(Math.max(...n)); return lo === hi ? lo : `${show(sum(n) / n.length)}（${lo}–${hi}）`; };
  const runAt = (p: number, k: number) => runs.indexOf(of(p, k)), tenth = (n: number) => `${Math.round(n * 10) / 10}`;

  const more = plan.total > plan.done;
  add('# 全書步調量測',
    '由 `bun run pace` 產生，請勿手改。照遊戲真正的規則把整本書從頭走到尾，對照 [release-0.7.md](release-0.7.md) 第 2 到第 10 項。只量測，不改遊戲。建議寫在 [pace-plan.md](pace-plan.md)。',
    more ? `**國一支線只併入一部分**：大綱在 [quests-g7.md](quests-g7.md)，${plan.total} 條裡已經併入 ${plan.done} 條。還沒寫的 ${plan.total - plan.done} 條有 ${plan.fights.length} 場戰鬥，下面的數字都沒有算到。` : `**國一支線 ${plan.total} 條已經全部併入**，大綱在 [quests-g7.md](quests-g7.md)。`,
    '## 結論', list(
      `**場數**：主線 ${count(main, 'main')} 場，支線再加 ${count(all, 'side')} 場。國一最長連續 ${gapOf(...g7, withSide)} 幕沒有戰鬥${more ? `；大綱剩下的 ${plan.fights.length} 場寫完，是 ${gapOf(...g7, planned)} 幕` : ''}。`,
      `**難度**：普通的孩子，主線戰鬥有 ${three.map((r) => pct(easy(r))).join('、')} 勝率超過目標上限 95%，最低的一場是 ${pct(Math.min(...three.flatMap(wins)))}。六年級以後，一口龍息最多打掉 ${three.map((r) => pct(most(r))).join('、')} 的血量，一口就打完的有 ${three.map((r) => pct(quick(r))).join('、')}。五、六年級最長的一場要答 ${three.map((r) => longest(r)).join('、')} 題。`,
      `**還在學的孩子**：主線最難的一場只有 ${pct(Math.min(...wins(of(0, 0))))}，四年級以後的中位數是 ${pct(mid([4, 5, 6, 7].flatMap((g) => win(of(0, 0), g))))}。每一場在前三次裡至少贏一次的機會，最低是 ${PLAYS.map((_, p) => pct(Math.min(...tough(p).map(within3)))).join('、')}（目標 80%）。`,
      `**養成**：只走主線最後是 ${last(main).dragon} 級的${STAGE[last(main).stage]}，全部都做是 ${last(all).dragon} 級的${STAGE[last(all).stage]}。${three.some((r) => last(r).stage === 'ancient') ? '' : '沒有人走得到古龍。'}`,
      `**經濟**：讀完全書，三種玩法各剩 ${three.map((r) => last(r).coins).join('、')} 枚。錢多到能買下所有想要的東西，從${three.map(idle).join('、')}開始。沒錢吃飯共 ${sum(three.flatMap((r) => r.chapters.map((c) => c.hungry)))} 次。`,
      `**裝備**：減傷加成到頂的時間是${three.map((r) => full(r, 'guard')).join('、')}，第六章以後還換上 ${three.map((r) => [...r.wore.values()].filter(([n]) => n >= 6).length).join('、')} 件。`,
      `**走路**：${legs.length} 段主線路程裡，${long.length} 段有超過 40 秒的空白，最長 ${Math.round(Math.max(...legs.map((l) => l.blank)))} 秒。除了野外碰到的失名者，自動跳出來的事件是 0。`,
      `**題目**：故事裡的戰鬥真的抽了 ${drawn} 題，同一章內重複 ${again} 題。`,
      `**時間**：閱讀佔 ${three.map((r) => pct(share(r, 'read'))).join('、')}，戰鬥佔 ${three.map((r) => pct(share(r, 'fight'))).join('、')}。閱讀是主體。`,
      `**運氣**：下面每一張表都只走一趟，用同一個亂數種子。輸幾場、剩幾枚、哪一章沒有更好的裝備，換一個種子就不一樣。換 ${luck.length} 個種子平均，還在學的孩子全書輸 ${PLAYS.map((_, p) => spread(runAt(p, 0), 'loss')).join('、')}場。比較前後要看最後一節〈換幾個種子〉。`,
    ), '三個數字連著寫的，依序是只走主線、主線＋一半支線、全部都做。');

  add('## 假設', list(
    `**三種孩子**沿用 \`scripts/balance.ts\`。易、中、難題的答對率：${KIDS.map((k) => `${k.name} ${k.right.map(pct).join('／')}`).join('；')}。這是固定值；遊戲會照孩子的程度換題目的年級，所以真正的差距應該更小，下面抽到幾年級的題也不能當真。`,
    `**三種玩法**：${PLAYS.map((p) => `${p.name}（支線 ${pct(p.side)}、野外碰到的失名者打 ${pct(p.road)}、箱子 ${pct(p.chest)}，每天練習 ${p.practice} 場、幫忙 ${p.chores} 次${p.plot ? '，種地' : ''}）`).join('；')}。`,
    '**順序**照 `scripts/novel.ts`，分歧一律走電子小說的那條路。支線等主線走到那個城鎮才做；路邊故事分到主線走那一區的那一章，沒有的就平均分在那一卷。',
    `**閱讀**每分鐘 ${ASSUME.speed.join('／')} 字（還在學／普通／熟練），英文每分鐘 ${ASSUME.sea} 個字。沒有算重讀、停下來想和聽朗讀。`,
    `**秒數**：戰鬥一題 ${ASSUME.question}、一場的開頭與結尾 ${ASSUME.bout}、閱讀題 ${ASSUME.ask}、選擇 ${ASSUME.pick}、動手題 ${ASSUME.work}、餵食 ${ASSUME.feed}、幫忙 ${ASSUME.chore}、買東西 ${ASSUME.buy}、進化 ${ASSUME.evolve}。`,
    `**一天玩 ${ASSUME.day} 分鐘**。每天的練習、幫忙、心石與食物都照天數算，這個數字會直接影響養成與銅幣。`,
    `**走路**：城外每秒 66 像素、地圖一單位 48 像素，各種路面的快慢照 \`src/engine/realm.ts\`；鎮上每秒 ${ASSUME.town} 像素。去過的地方搭驛馬。`,
    `**看得到的東西**：路線 ${ASSUME.sight} 單位內的城鎮、小站、觀察牌、路旁見聞、路邊故事的路口、做完事留下的痕跡。路樹、房屋、水面這些風景不算。`,
    '**戰鬥**：三種孩子都是星星夠就出招。普通與熟練的孩子在大招那一題會先看預告：一招打得完、或念得完一句，就出招；不行就先立盾。輸過的對手保留六分之一念回的真名，隨小龍等級長出來的血量與攻擊，第二次剩一半，第三次起剩四分之一（`src/engine/growth.ts` 的 `rivalAt`）；真名也少分一句（`versesOf`）。沒有算孩子自己猜出整個真名提早打完。沒有算營火的餘燼、夥伴幫忙和木籤，所以實際會再容易一點。詛咒物品與議價沒有模擬。',
    `**花費**：先買比身上好的裝備，手上留 30 枚吃飯；材料夠就到路砧打；每章最多買 ${ASSUME.decor.join('／')} 件擺設（三種玩法），幫鎮上一起蓋的東西最多出 ${ASSUME.mend.join('／')} 份，出完至少留 ${ASSUME.spare} 枚；手上有 ${ASSUME.taste} 枚就把新城鎮的吃的各買一份。換裝看全身加總，到頂的能力再加也不算。`,
  ));

  add('## 戰鬥的數量（第 2 項）', '「路上」是在野外碰到、真的打了的，只走主線的孩子碰到就先離開。「練習」是手札裡的再次挑戰。', table(['章', '章名', '主線幕', '主線戰', '支線戰（一半／全部）', '鎮上（全部）', '路上（一半／全部）', '練習（一半／全部）', '最長無戰（主線）', '最長無戰（含支線）'], each((i) => {
    const c = main.chapters[i]!, r = range((s) => s.chapter === c.n), f = (x: Run, w: Bout['where']) => fights(x.chapters[i]!, w).length;
    return [c.title.replace(/^.*　/, ''), c.acts, f(main, 'main'), `${f(half, 'side')}／${f(all, 'side')}`, f(all, 'town'), `${f(half, 'road')}／${f(all, 'road')}`, `${f(half, 'practice')}／${f(all, 'practice')}`, gapOf(...r, inMain), gapOf(...r, withSide)];
  })), '跨章計算，每一卷最長連續幾幕沒有戰鬥：', table(['卷', '主線幕', '主線戰', '支線戰', '只算主線', '含支線'], GRADES.map((g) => { const r = range((s) => s.volume === g && s.chapter > 0); return row(GRADE(g), r[1] - r[0], sum(inGrade(main, g).map((c) => fights(c, 'main').length)), sum(inGrade(all, g).map((c) => fights(c, 'side').length)), gapOf(...r, inMain), gapOf(...r, withSide)); })),
  more ? `國一支線大綱還沒寫的 ${plan.fights.length} 場，照每一條的前置會落在：${lands.map((i, n) => (i < 0 ? `找不到 \`${plan.fights[n]!.after}\`` : `第 ${acts[i]!.chapter} 章第 ${i - range((s) => s.chapter === acts[i]!.chapter)[0] + 1} 幕之後`)).join('、')}。全部寫完，國一最長連續沒有戰鬥是 **${gapOf(...g7, planned)} 幕**。現在最長的 ${gapOf(...g7, withSide)} 幕是${place(hole[0])}到${place(hole[1] - 1)}，還沒寫的有 ${lands.filter((i) => i >= hole[0] - 1 && i < hole[1] - 1).length} 場接得到。` : `國一最長的 ${gapOf(...g7, withSide)} 幕是${place(hole[0])}到${place(hole[1] - 1)}。`);

  const size = (g: number, big: boolean) => inGrade(all, g).flatMap((c) => fights(c, 'main', 'side')).filter((b) => b.big === big);
  add('## 戰鬥的難度（第 3 項）', '目標：普通 75%–95%，熟練的也要動腦筋，大傢伙明顯比小的難。每一格是那一章主線戰鬥的「最低–中位」勝率，用孩子走到那裡時真正的等級、龍、氣息、技能與裝備算。', table(['章', ...PLAYS.flatMap((p) => KIDS.map((k) => `${p.name}<br>${k.name}`))], each((i) => PLAYS.flatMap((_, p) => KIDS.map((_, k) => span(fights(of(p, k).chapters[i]!, 'main').map((b) => b.win)))))),
    `還在學的孩子輸了再打一次。每種玩法列出最難的 5 場（照第一次的勝率）。第一次勝率在 ${pct(ASSUME.sure)} 以上的不列：`, table(['玩法', '章', '對手', '第一次', '第二次', '第三次', '前三次至少贏一次'], PLAYS.flatMap((p, x) => tough(x).filter((b) => b.again.length).sort((a, b) => a.win - b.win).slice(0, 5).map((b) => row(p.name, b.n, b.name, pct(b.win), ...b.again.map(pct), pct(within3(b))))), false),
    '一場答幾題（主線戰鬥的「中位／最長」），以及全書輸了幾場（含野外、練習與心石試煉）：', table(['玩法', '孩子', ...GRADES.map(GRADE), '輸了幾場'], PLAYS.flatMap((p, x) => KIDS.map((k, y) => row(p.name, k.name, ...GRADES.map((g) => { const n = inGrade(of(x, y), g).flatMap((c) => fights(c, 'main')).map((b) => b.asked); return `${mid(n)}／${Math.max(...n)}`; }), sum(of(x, y).chapters.map((c) => c.loss)))))),
    '一口龍息（三顆星）打掉對手滿血的幾成，普通的孩子，主線戰鬥的「中位／最高」。超過 100% 就是一口打完。[growth.md](growth.md) 的目標是六年級以後不超過七成。分段打的大戰不算：', table(['玩法', ...GRADES.map(GRADE)], three.map((r) => row(r.play.name, ...GRADES.map((g) => { const b = whole(r, g).map((x) => x.bite); return `${pct(mid(b))}／${pct(Math.max(...b))}`; })))),
    '大傢伙（真名十六個字）和一般對手比。全部都做，普通的孩子，主線與支線：', table(['卷', '一般：場數', '勝率中位', '題數', '大傢伙：場數', '勝率中位', '題數'], GRADES.map((g) => row(GRADE(g), ...[false, true].flatMap((b) => { const s = size(g, b); return [s.length, s.length ? pct(mid(s.map((x) => x.win))) : '—', s.length ? mid(s.map((x) => x.asked)) : '—']; })))),
    '同一個普通的孩子，大招那一題看不看預告，主線戰鬥的勝率中位。「不看」是有星星就出招，從來不立盾。看了要比不看好，預告才有意思。分段打的大戰不算：', table(['玩法', ...GRADES.map((g) => `${GRADE(g)}<br>看／不看`)], three.map((r) => row(r.play.name, ...GRADES.map((g) => { const b = whole(r, g); return `${pct(mid(b.map((x) => x.win)))}／${pct(mid(b.map((x) => x.blind ?? x.win)))}`; })))),
    '<details><summary>主線每一場的勝率（還在學／普通／熟練）</summary>', table(['章', '對手', '程度', '只走主線', '題數', '全部都做', '題數'], main.chapters.flatMap((c, i) => fights(c, 'main').map((b, j) => {
      const at = (p: number) => KIDS.map((_, k) => fights(of(p, k).chapters[i]!, 'main')[j]!), one = at(0), two = at(2), rate = (x: Bout[]) => x.map((y) => pct(y.win)).join('／');
      return row(short(c), `${b.name}${b.big ? '（大）' : ''}${b.part ? '（分段）' : ''}`, b.level, rate(one), one[1]!.asked, rate(two), two[1]!.asked);
    })), false), '</details>');

  add('## 養成（第 4 項）', '普通的孩子，每章結束時的樣子。「長進」是這一章學會的技能、心石、進化合計幾件。五種氣息是各自練到第幾級，最高 5 級。', table(['章', ...PLAYS.flatMap((p) => [`${p.name}<br>希爾薇／小龍`, '階段', '長進', '五種氣息'])], each((i) => three.flatMap((r) => { const c = r.chapters[i]!; return [`${c.sylvie}／${c.dragon}`, STAGE[c.stage], `${gifts(c)}${c.evolved.length ? '（進化）' : ''}`, c.airs.join('・')]; }))),
    list(...three.map((r) => `${r.play.name}：進化${grown(r)}。心石 ${sum(r.chapters.map((c) => c.hearts))} 顆。五種氣息全滿：${maxed(r)}。看不到長進的章（沒有新技能、心石、進化，拿到的裝備也沒有一件比身上的好）：${chapters(flat(r))}。讀完還差：${last(r).waiting.join('、') || '不差'}。`)));

  add('## 經濟（第 5 項）', '普通的孩子。「還想要」是章末買得到、比身上好的裝備、還沒買的擺設、鎮上一起蓋的東西還沒出的份，加上身上的裝備在路砧打到底，全部要幾枚。', table(['章', ...PLAYS.flatMap((p) => [`${p.name}<br>收入`, '花掉', '剩下', '還想要'])], each((i) => three.flatMap((r) => { const c = r.chapters[i]!; return [sum(Object.values(c.coinsIn)), sum(Object.values(c.coinsOut)), c.coins, c.wish.cost]; }))),
    list(...three.map((r) => `${r.play.name}：收入 ${total(r, 'coinsIn')}。花費 ${total(r, 'coinsOut')}。沒錢吃飯 ${sum(r.chapters.map((c) => c.hungry))} 次。錢夠買下全部的章：${chapters(r.chapters.filter((c) => c.coins >= c.wish.cost))}，章末身上最多 ${Math.max(...r.chapters.map((c) => c.coins))} 枚。章末沒有更好的裝備可買：${chapters(r.chapters.filter((c) => !c.wish.gear))}。`)));

  const real = (id: string) => { const i = itemById(id); return i?.kind === 'gear' && !i.curse; }, gear = (r: Run) => [...new Set(r.chapters.flatMap((c) => c.got.map((g) => g.id)).filter(real))], life = (r: Run) => [...r.wore.values()].filter(([, b]) => b < Infinity).map(([a, b]) => b - a);
  const KIND: Record<Item['kind'], string> = { gear: '裝備', food: '食物', decor: '擺設', tool: '用品', material: '材料', keepsake: '見聞' };
  add('## 裝備與物品（第 6 項）', '普通的孩子。件數依序是主線／支線／撿到／買；加成是身上裝備、套裝與技能合計，依序是只走主線／一半支線／全部都做。', table(['章', ...PLAYS.map((p) => p.name), '劍技', '龍息', '減傷', '作答時間'], each((i) => [...three.map((r) => (['main', 'side', 'chest', 'buy'] as const).map((f) => r.chapters[i]!.got.filter((g) => g.from === f).length).join('／')), ...(['slash', 'breath', 'guard', 'time'] as const).map((k) => three.map((r) => pct(r.chapters[i]!.perks[k] ?? 0)).join('／'))])),
    list(`加成的上限是劍技 ${pct(CAP.slash)}、龍息 ${pct(CAP.breath)}、減傷 ${pct(CAP.guard)}、作答時間 ${pct(CAP.time)}。三種玩法到頂的時間：劍技${three.map((r) => full(r, 'slash')).join('、')}；減傷${three.map((r) => full(r, 'guard')).join('、')}；龍息${three.map((r) => full(r, 'breath')).join('、')}；作答時間${three.map((r) => full(r, 'time')).join('、')}。`,
      `第六章以後換上的新裝備：${three.map((r) => [...r.wore.values()].filter(([n]) => n >= 6).length).join('、')} 件。`,
      ...three.map((r) => `${r.play.name}：拿到 ${gear(r).length} 件，其中 ${gear(r).filter((id) => !r.wore.has(id)).length} 件從來沒有比身上的好。被換掉的平均穿 ${(sum(life(r)) / Math.max(1, life(r).length)).toFixed(1)} 章。沒有新裝備：${chapters(r.chapters.filter((c) => !c.got.length))}；有新裝備，但是沒有一件比身上的好：${chapters(r.chapters.filter((c) => c.got.length && !c.got.some((g) => g.up)))}。`),
      `物品共 ${src.items.length} 種：${(Object.keys(KIND) as Item['kind'][]).map((k) => `${KIND[k]} ${src.items.filter((i) => i.kind === k).length}`).join('、')}。找不到任何來源的：${src.lost.map((i) => `${i.name}（\`${i.id}\`）`).join('、') || '沒有'}。`,
      `一上架就輸給更便宜的同類商品（買了會後悔）：${outdone(stops).map((o) => `${o.item.name}（第 ${o.n} 章，不如${o.by.name}）`).join('、') || '沒有'}。`,
      `打贏也不掉材料的對手 ${src.quiet.length} 種：${src.quiet.join('、') || '沒有'}。`),
    `拿到時，前面的章已經買得到同一格、同一種能力、不輸它的東西（全部都做，${old.length} 件；詛咒的不算）：`, old.map((o) => `${name(o.id)}（第 ${o.n} 章，不如${o.by}）`).join('、') || '沒有。');

  const seen = sum(all.chapters.map((c) => c.notices)), hit = sum(all.chapters.map((c) => c.touched)), boots = Math.max(...all.chapters.map((c) => c.quick)), walk = sum(all.chapters.map((c) => c.seconds.walk));
  add('## 走路與事件（第 7 項）', '主線第一次走到每個城鎮的那一段。「直走」是不搭驛馬、從上一個城鎮走過去的秒數。「最長空白」是連續幾秒路邊沒有看得到的東西。', table(['章', '從', '到', '先搭驛馬到', '走幾秒', '直走', '看得到幾件', '最長空白', '判定'], legs.map((l) => row(short(l.c), l.from, l.to, l.ride ?? '—', Math.round(l.seconds), Math.round(l.direct), l.things, Math.round(l.blank), Math.round(l.blank) > 40 ? '**太空**' : '✓')), false),
    list(`鎮上最長的一段走 ${Math.round(Math.max(...main.chapters.map((c) => c.townWalk)))} 秒。`, `野外的失名者自己走過來，碰到就開打：全部都做、一直沿著路走，一共有 ${seen} 隻過來，碰到 ${hit} 隻；算進全部走路時間是每十分鐘過來 ${(seen / (walk / 600)).toFixed(1)} 隻。其他的沒追上：走進城鎮、小站和故事路口附近，牠就回家；牠的腳程又是固定的，孩子穿上走得快的裝備（這一趟最快加 ${pct(boots)}），牠更不容易碰到。`, '除了碰到失名者，走路時自動蓋住畫面的事件是 0 次。會自己跳出來的只有前情提要、一卷的結尾、進化完成和出錯。',
      `野外照預設的「偶爾」，規則真的跑 \`src/engine/roam\`，只算白天、不下雨、題目都載好。野外和練習的題算同一個每日數字，答愈多給愈少；只在野外遇見的種類，第一次喚回名字才有銅幣、星莓和材料，算在「打贏」裡。野外第一次答對的題目照平常給一枚，到今天的前 40 題為止，全書合計 ${three.map(inShade).join('、')} 枚，經濟表裡另外列成「野外答題」。`,
      `橋頭第一次喚名會停下來：三種玩法各遇到 ${three.map((r) => spans_(r).length).join('、')} 座，勝率${KIDS.map((k, i) => ` ${k.name} ${pct(Math.min(...spans_(of(2, i)).map((b) => b.win)))}`).join('、')}（最低的一座，全部都做），沒有獎勵。`));

  const ratio = (r: Run) => { const o = subjects.map((k) => sum(r.chapters.map((c) => c.asks.battle[k] ?? 0))); return `${sum(o)} 題，${subjects.map((k, i) => `${SUBJECT[k]} ${pct(o[i]! / sum(o))}`).join('、')}`; };
  add('## 題目（第 8 項）', '主線＋一半支線，普通的孩子。「動手」含戰鬥裡與故事裡的；「動手佔幾成」是佔這一章全部題目的比例。', table(['章', '戰鬥題', ...Object.values(SUBJECT), '閱讀題', ...Object.values(LEVEL), '動手', '動手佔幾成'], each((i) => { const c = half.chapters[i]!, a = asks(c), t = told(c), h = c.asks.hand + c.asks.work, part = (n: number | undefined, of: number) => (of ? pct((n ?? 0) / of) : '—'); return [a, ...subjects.map((k) => part(c.asks.battle[k], a)), t, ...levels.map((k) => part(c.asks.story[k], t)), h, part(h, a + t + c.asks.work)]; })),
    list(...three.map((r) => `${r.play.name}：全書戰鬥題 ${ratio(r)}。戰鬥題缺了某一科：${chapters(r.chapters.filter((c) => c.n > 0 && subjects.some((k) => !c.asks.battle[k])))}。`), `同一章裡重複：故事裡的戰鬥照真正的抽題跑，三種玩法合計 ${drawn} 題，重複 ${again} 題。另外 ${back} 題是答錯以後刻意再出一次的，不算重複。`));

  const met = new Map<string, number>(), seenIn = (g: number, id: string) => runsKept(inGrade(all, g).flatMap((c) => fights(c, 'main', 'side')).filter((b) => b.foe === id));
  for (const c of all.chapters) for (const b of fights(c, 'main', 'side')) if (!met.has(b.foe)) met.set(b.foe, c.grade);
  const order = (r: Run, ...w: Bout['where'][]) => runsOf(r.chapters.flatMap((c) => fights(c, ...w))), say = (l: ReturnType<typeof runsOf>) => l.map((r) => `${r.name}連 ${r.times} 次`).join('、') || '沒有';
  add('## 對手（第 9 項）', '主線與支線的喚名戰，全部都做。同一篇裡分幾段打的算一次。', table(['對手', '程度', ...GRADES.map(GRADE), '全書'], foes.map((f) => ({ f, n: GRADES.map((g) => seenIn(g, f.id)) })).sort((a, b) => sum(b.n) - sum(a.n) || a.f.level - b.f.level).map(({ f, n }) => row(f.name, f.level, ...n, sum(n)))),
    list(`每一卷第一次出現的對手：${GRADES.map((g) => `${GRADE(g)} ${[...met.values()].filter((x) => x === g).length} 種`).join('、')}。`, `只在過橋或野外遇見的：${foes.filter((f) => !met.has(f.id)).map((f) => f.name).join('、') || '沒有'}。`, `連著遇到同一種，只算主線：${say(order(main, 'main'))}。`, `連著遇到同一種，含支線：${say(order(all, 'main', 'side'))}。`));

  const lulls = lullsOf(main), slow = (k: number) => (Math.max(...of(0, k).chapters.map((c) => c.plain)) / 60).toFixed(1), calmest = (k: number) => min(Math.max(...of(0, k).chapters.flatMap((c) => c.calm.map((x) => x.sec))));
  add('## 時間（第 10 項）', '普通的孩子，每章幾分鐘。「讀」含故事裡的題目與動手題；「養」含餵食、學技能、心石試煉、幫忙與買東西。', table(['章', ...PLAYS.flatMap((p) => [`${p.name}<br>讀`, '打', '走', '養'])], each((i) => three.flatMap((r) => { const s = r.chapters[i]!.seconds; return [min(s.read), min(s.fight), min(s.walk), min(s.care)]; }))),
    `全書時數：${three.map((r) => `${r.play.name} ${Math.round(hours(r))} 小時`).join('，')}。`,
    `連續多久只有同一種事（分鐘）。「只有讀」中間沒有題目、選擇、動手題或戰鬥；「在故事裡」遇到題目也算還在讀，做別的事滿 ${ASSUME.blink} 秒才算換了一件。超過 ${ASSUME.day} 分鐘，表示隔天打開還在同一件事裡。`,
    `「沒有動手」是連題目和選擇都算在讀，中間沒有動手題、沒有戰鬥，也沒有做別的事滿 ${ASSUME.blink} 秒。只走主線超過 45 分鐘的有 ${lulls.length} 段：${lulls.map((l) => (l.from === l.to ? `〈${l.from}〉` : `〈${l.from}〉到〈${l.to}〉`) + ` ${min(l.sec)} 分鐘`).join('、') || '沒有'}。`,
    table(['章', '只有讀，最久', '沒有動手，最久<br>只走主線', ...PLAYS.map((p) => `在故事裡，最久<br>${p.name}`), '戰鬥，最久<br>全部都做'], each((i) => [(main.chapters[i]!.plain / 60).toFixed(1), min(Math.max(0, ...main.chapters[i]!.calm.map((x) => x.sec))), ...three.map((r) => min(r.chapters[i]!.streak.read)), min(all.chapters[i]!.streak.fight)])),
    `讀得慢的孩子會更久。只走主線，「只有讀」最久：${KIDS.map((k, i) => `${k.name} ${slow(i)}`).join('、')} 分鐘；「沒有動手」最久：${KIDS.map((k, i) => `${k.name} ${calmest(i)}`).join('、')} 分鐘，超過 45 分鐘的有 ${KIDS.map((_, i) => lullsOf(of(0, i)).length).join('、')} 段。20 分鐘的目標只用普通孩子的速度檢查。`);

  add('## 換幾個種子', `同一套規則，換 ${luck.length} 個亂數種子各走一趟。每一格是「平均（最少–最多）」，只有一個數字的是每一趟都一樣。改規則以前和以後要比這一張；差別落在範圍裡，就不能說變好或變差。`,
    table(['玩法', '孩子', '輸了幾場', '讀完剩幾枚', '章末最多幾枚', '錢夠買下全部的章數', '沒有更好裝備的章數', '看不到長進的章數', '主線勝率超過 95% 的場次', '練習最多的三種佔幾成', '超過 45 分鐘沒動手的段數'], PLAYS.flatMap((p, x) => KIDS.map((k, y) => {
      const i = runAt(x, y); return row(p.name, k.name, spread(i, 'loss'), spread(i, 'coins'), spread(i, 'most'), spread(i, 'rich', tenth), spread(i, 'bare', tenth), spread(i, 'flat', tenth), spread(i, 'easy', pct), p.practice ? spread(i, 'same', pct) : '—', spread(i, 'lulls', tenth));
    }))));
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}
/** 幾場：同一篇裡分幾段打的只算一次 */
function runsKept(bouts: readonly Bout[]): number {
  const parts = new Set<string>();
  return bouts.filter((b) => !b.part || !b.script || (!parts.has(b.script) && !!parts.add(b.script))).length;
}
