/** 全書步調量測：走得完全書、報告是最新的、幾個核心計算正確。整套模擬太久，這裡只跑最快的一種 */
import { describe, expect, test } from 'bun:test';
import { KIDS, measure, TEAMS } from '../scripts/balance.ts';
import { blankOf, fresh, PLAYS, runAll, scenesOf, stopsOf, within3 } from '../scripts/pace.ts';
import { gapOf, lucky, mid, outdone, outline, runsOf } from '../scripts/pace-report.ts';
import { RIVAL } from '../src/engine/growth.ts';
import { told } from '../scripts/volume.ts';
import { foes, quests, scriptOf, towns } from '../src/ui/content.ts';
import { born, kinds } from '../src/ui/wild.ts';

const stops = stopsOf();

describe('smoke：全書步調', () => {
  test('docs/pace.md 是最新的（bun run pace）', () => expect(fresh(stops)).toBe(true));

  test('每一篇剛好走一次，接在後面的不會跑到前面', () => {
    const done = new Set<string>();
    for (const s of stops) {
      expect(done.has(s.leaf.id)).toBe(false);
      const needs = quests.find((q) => q.questId === s.leaf.id)?.needs ?? scriptOf(s.leaf.id).tale?.needs ?? [];
      expect([s.leaf.id, needs.filter((n) => n.startsWith('done:') && !done.has(n.split(':')[1]!))]).toEqual([s.leaf.id, []]);
      done.add(s.leaf.id);
    }
    expect(quests.filter((q) => !done.has(q.questId)).map((q) => q.questId)).toEqual([]);
  });

  test('只走主線、熟練的孩子走得完全書；銅幣與戰鬥對得起來', () => {
    const [run] = runAll([PLAYS[0]], [KIDS[2]!], {}, stops), { chapters } = run!;
    expect(chapters.map((c) => c.n)).toEqual(Array.from({ length: 21 }, (_, i) => i));
    let coins = 50;
    for (const c of chapters) {
      const total = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
      coins += total(c.coinsIn) - total(c.coinsOut);
      expect([c.n, c.coins]).toEqual([c.n, coins]);
      const mine = stops.filter((s) => s.kind === 'main' && s.chapter === c.n);
      expect(c.acts).toBe(mine.length);
      expect(c.bouts.filter((b) => b.where === 'main').map((b) => b.foe)).toEqual(mine.flatMap((s) => scenesOf(s).flatMap((e) => (e.t === 'fight' ? [e.foe] : []))));
      expect(c.bouts.every((b) => b.win >= 0 && b.win <= 1)).toBe(true);
      // 不會沒錢吃飯；中間沒有題目、選擇、動手或戰鬥的純閱讀，照普通孩子的速度不超過 20 分鐘
      expect([c.n, c.hungry]).toEqual([c.n, 0]);
      expect([c.n, (c.plain * 320) / 250 / 60 < 20]).toEqual([c.n, true]);
    }
    // 對手少長一半，從「只走主線的孩子讀完那一年級」的等級算起。升級變快變慢時，那張表要跟著改
    for (const [grade, par] of Object.entries(RIVAL.par)) { const end = chapters.filter((c) => c.grade === Number(grade)).at(-1)!.dragon; expect([grade, end, Math.abs(end - par!) <= 2]).toEqual([grade, end, true]); }
    // 走在路上，連續 40 秒以上一定看得到東西
    expect(chapters.flatMap((c) => c.legs.filter((l) => Math.round(l.blank) > 40).map((l) => `${l.from}→${l.to} ${Math.round(l.blank)} 秒`))).toEqual([]);
    // 換種子平均用的那幾個數字，和一章一章加起來的一樣
    expect(lucky(run!)).toMatchObject({ loss: chapters.reduce((n, c) => n + c.loss, 0), coins, same: 0 });
  });

  // ── docs/release-0.7.md 的門檻。改劇本、支線的前置、商品或對手時，改壞了會在這裡擋下 ──
  test('主線愈往上的年級，全卷和每一幕的故事文字都愈長；四年級連題目有二十萬六千字', async () => {
    const all = await told(), grows = (f: (r: (typeof all)[number]) => number) => all.slice(1).filter((r, i) => f(r) <= f(all[i]!)).map((r) => r.grade);
    expect([grows((r) => r.prose), grows((r) => r.prose / r.acts)]).toEqual([[], []]);
    expect(all.find((r) => r.grade === 4)!.all).toBeGreaterThanOrEqual(206_000);
  });

  test('國一主線最長沒有戰鬥的那一段，前後兩場主線戰鬥中間接得到的支線戰鬥不會變少；灰渡不打', () => {
    const g7 = stops.filter((s) => s.volume === 7), foe = (s: (typeof stops)[number]) => scenesOf(s).some((e) => e.t === 'fight'), acts = (l: typeof stops) => l.filter((s) => s.kind === 'main').length;
    // 照走的順序，用主線戰鬥切成一段一段
    const parts = g7.reduce<(typeof stops)[]>((all, s) => { if (s.kind === 'main' && foe(s)) all.push([]); else all.at(-1)!.push(s); return all; }, [[]]), long = parts.reduce((a, b) => (acts(b) > acts(a) ? b : a));
    // 目標是四場，現在有七場
    expect([acts(long), long.filter(foe).length >= 7]).toEqual([17, true]);
    // 連支線都沒有戰鬥的，最長是第十八章整章加第十九章第一幕，一共十幕；不能再變長。每一幕連同接在它後面的支線一起看，數法和 docs/pace.md 一樣
    const quiet = g7.reduce<boolean[]>((all, s) => { if (s.kind === 'main') all.push(foe(s)); else all[all.length - 1] ||= foe(s); return all; }, []);
    expect(gapOf(0, quiet.length, new Set(quiet.flatMap((f, i) => (f ? [i] : []))))).toBeLessThanOrEqual(10);
    const grey = g7.filter((s) => (quests.find((q) => q.questId === s.leaf.id)?.zone ?? towns.find((z) => z.story === s.leaf.id)?.id) === 'greyford');
    expect(grey.length).toBeGreaterThan(9);
    expect(grey.filter(foe).map((s) => s.leaf.id)).toEqual([]);
  });

  test('沒有一種對手連續出現三次；每一個年級至少五種新對手，故事、橋和野外合起來，每一種都會出現', () => {
    const met = stops.flatMap((s) => scenesOf(s).flatMap((e) => (e.t === 'fight' ? [{ foe: e.foe, name: e.foe, script: s.leaf.id, grade: s.volume, main: s.kind === 'main' }] : []))), seen = new Set<string>(), fresh_ = new Map<number, number>();
    expect(runsOf(met).filter((r) => r.times > 2)).toEqual([]);
    expect(runsOf(met.filter((m) => m.main)).filter((r) => r.times > 2)).toEqual([]);
    for (const m of met) if (!seen.has(m.foe)) { seen.add(m.foe); fresh_.set(m.grade, (fresh_.get(m.grade) ?? 0) + 1); }
    expect([3, 4, 5, 6, 7].filter((g) => (fresh_.get(g) ?? 0) < 5)).toEqual([]);
    // 只在野外住下的，不能搶先佔去劇本裡的第一次喚名。
    const wild = kinds.filter((k) => born(k.id)).map((k) => k.id);
    expect(wild.filter((id) => seen.has(id))).toEqual([]);
    expect([...new Set([...seen, 'bridge-colossus', ...wild])].sort()).toEqual(foes.map((f) => f.id).sort());
  });

  test('商店裡沒有買了會後悔的：不會一上架就輸給更便宜的同類', () => expect(outdone(stops).map((o) => `${o.item.name} 不如 ${o.by.name}`)).toEqual([]));

  test('大招那一題先看預告，不會比閉著眼睛出招差', () => {
    const { team } = TEAMS[1]!, win = (plans: boolean) => foes.reduce((n, f) => n + measure({ ...f, hp: f.hp * 2, power: Math.round(f.power * 1.4) }, team, { ...KIDS[1], plans }, 200).win, 0) / foes.length;
    expect(win(true)).toBeGreaterThan(win(false));
  });

  test('空檔、連續對手、路上的空白與中位數', () => {
    expect(gapOf(0, 6, new Set([1, 5]))).toBe(3);
    expect(gapOf(2, 5, new Set([1, 5]))).toBe(3);
    const b = (foe: string, script: string | null) => ({ foe, name: foe, script });
    // 同一篇裡分段打的算一次，不同篇才算連著遇到
    expect(runsOf([b('x', 'a'), b('x', 'a'), b('y', 'b')])).toEqual([]);
    expect(runsOf([b('x', 'a'), b('x', 'b'), b('y', 'c')])).toEqual([{ foe: 'x', name: 'x', times: 2 }]);
    const path = Array.from({ length: 10 }, (_, i) => ({ at: [i * 10, 0] as [number, number], ground: '=', step: 10, seconds: 5 }));
    expect(blankOf(path, [[30, 0]])).toEqual({ things: 1, blank: 30 });
    expect(mid([3, 1, 2])).toBe(2);
    expect(within3({ win: 0.5, again: [0.6, 0.8] })).toBeCloseTo(0.96);
    expect(within3({ win: 0.5, again: [] })).toBeCloseTo(0.875);
  });

  test('讀得到國一支線大綱的戰鬥，接的那一幕都在主線裡', () => {
    const { total, done, fights } = outline(), acts = new Set(stops.filter((s) => s.kind === 'main').map((s) => s.leaf.id));
    expect(total).toBeGreaterThan(0);
    expect(done).toBeLessThanOrEqual(total);
    expect(fights.filter((f) => !acts.has(f.after))).toEqual([]);
  });
});
