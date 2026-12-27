/** 一起蓋：出一份錢、樣子跟著換、舊存檔讀得進來，擺在街上也不擋路（docs/mends.md） */
import { describe, expect, test } from 'bun:test';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { checkPlaces, loadWorld } from '../scripts/check-quests.ts';
import '../src/ui/packs-all.ts';
import { MEND, mendObjects, mendSprites } from '../src/engine/mends.ts';
import { gatesOf, isBlocked, nearest, objectsOf, TILE } from '../src/engine/map.ts';
import { apply, type GameAction } from '../src/save/actions.ts';
import { saveSchema } from '../src/save/schema.ts';
import { batchSchema } from '../src/save/server.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { settledIn, viewOf } from '../src/ui/aims.ts';
import { content, mends, plotAt, quests, stoneAt, traceFiles, zoneById, zones } from '../src/ui/content.ts';
import { MendList, MendSheet } from '../src/ui/Mend.tsx';
import { artPacks } from '../scripts/art-packs.ts';
import { spritesOf } from '../src/ui/sprites.ts';
import { SHEETS, settle } from '../src/ui/world/props.ts';

const now = new Date('2026-12-27T04:00:00Z'), does = (s: SaveData, a: GameAction) => apply(s, a, now, content);
/** 已經認識希爾薇和小龍；還沒遇見以前，長明城還擺不出來（met.smoke.ts） */
const rich = (coins: number): SaveData => { const s = defaultSave(); s.progress.story['ch-g0-last-line'] = { beat: 5, at: null, ending: null, turns: [] }; return { ...s, player: { ...s.player, coins } }; };
const give = (s: SaveData, share: number) => does(s, { type: 'mend', zone: 'everlight', share });
const seen = (s: SaveData) => viewOf(zoneById('everlight'), s.progress).objects.filter((o) => o.id.startsWith(MEND)).map((o) => o.name);

describe('smoke：一起蓋', () => {
  test('出一份扣一份的錢，樣子跟著換；全部做好，旁邊再多兩樣', () => {
    const m = mends.find((e) => e.zone === 'everlight')!;
    let s = rich(1000);
    expect(seen(s)).toEqual([m.before.name]);
    for (const [i, step] of m.steps.entries()) {
      const was = s.player.coins;
      s = give(s, i).save;
      expect(was - s.player.coins).toBe(step.coins);
      expect(seen(s)).toEqual([step.name, ...(i === 2 ? m.extras.map((e) => e.name) : [])]);
    }
    expect(s.progress.helped.everlight).toBe(3);
    expect(give(s, 3).refused).toBe('unknown');
  });
  test('錢不夠不收、連按兩下只收一次、沒有這個地方就不收', () => {
    const cost = mends.find((e) => e.zone === 'everlight')!.steps[0]!.coins, once = give(rich(1000), 0);
    expect([give(rich(cost - 1), 0).refused, give(once.save, 0).refused, does(rich(1000), { type: 'mend', zone: 'nowhere', share: 0 }).refused]).toEqual(['poor', 'unknown', 'unknown']);
    expect(batchSchema.safeParse({ id: 'b1', actions: [{ type: 'mend', zone: 'everlight', share: 0 }] }).success).toBe(true);
  });
  test('以前的存檔沒有這一格，也讀得進來；鎮上的事還沒解決，就還看不到', () => {
    const { mended: _, ...progress } = defaultSave().progress;
    expect(saveSchema.parse({ ...defaultSave(), progress }).progress.mended).toEqual({});
    const z = zoneById('millstone'), p = defaultSave().progress;
    expect([settledIn(z, p), viewOf(z, p).objects.some((o) => o.id === MEND)]).toEqual([false, false]);
  });
  test('錢不夠只有「回去走走」；夠了才有「出 60 枚」；出過的列在手札', () => {
    const sheet = (s: SaveData) => renderToStaticMarkup(createElement(MendSheet, { zone: zoneById('everlight'), save: s, act: () => true, onClose: () => {} }));
    expect([sheet(rich(10)).includes('回去走走'), sheet(rich(10)).includes('先不要')]).toEqual([true, false]);
    expect([sheet(rich(500)).includes('先不要'), sheet(rich(500)).includes('出 60 枚')]).toEqual([true, true]);
    const list = (mended: Record<string, number>) => renderToStaticMarkup(createElement(MendList, { mended }));
    expect([list({}), list({ everlight: 2 }).includes('商鋪門口的故事角')]).toEqual(['', true]);
  });
  test('開口的人住在那裡、圖都畫好了、後面的份比前面的貴', () => {
    for (const m of mends) {
      expect([m.zone, objectsOf(zoneById(m.zone)).some((o) => o.name === m.by)]).toEqual([m.zone, true]);
      expect(mendSprites(m).filter((s) => !SHEETS[settle(s)])).toEqual([]);
      expect([...m.steps].sort((a, b) => a.coins - b.coins)).toEqual([...m.steps]);
    }
  });
  test('進鎮以前，每一階段的圖都在要載的清單和圖包裡，不會少一張', () => {
    const packs = Object.entries(artPacks()), towns = new Set(zones.map((z) => `map-${z.id}`)), lost: string[] = [];
    for (const m of mends) {
      const near = spritesOf(zoneById(m.zone)), sheets = mendSprites(m).map(settle);
      lost.push(...sheets.filter((s) => !near.includes(s)).map((s) => `${m.zone} 進鎮沒有載 ${s}`));
      // 圖包要知道這個鎮也會用到；不知道的話，圖會只放在別的鎮那一包，為了一張凳子得下載整個別的鎮
      lost.push(...sheets.filter((s) => !packs.some(([name, files]) => name !== 'map-rest' && (name === `map-${m.zone}` || !towns.has(name)) && files.includes(resolve(SHEETS[s]!.url)))).map((s) => `${m.zone} 的 ${s} 放錯圖包`));
    }
    expect(lost).toEqual([]);
  }, 60_000);
  test('走到旁邊真的選得到它：四邊至少兩邊，不會被地、石頭或旁邊的人搶走', () => {
    for (const m of mends) for (const paid of [0, 3]) {
      const z = zoneById(m.zone), near = [plotAt(z.id), stoneAt(z.id)].filter((e) => !!e).map((e, i) => ({ id: 'near' + i, kind: 'clue' as const, name: '旁邊', sprite: 'x', at: e.at as [number, number], talk: ['…'] })), here = { ...z, objects: [...z.objects, ...near, ...mendObjects(m, paid)] };
      const sides = [[0, 1], [-1, 0], [1, 0], [0, -1]].map(([c, r]) => [m.at[0] + c!, m.at[1] + r!] as const).filter(([c, r]) => !isBlocked(here, c, r) && (nearest(here.objects, gatesOf(z, null), (c + .5) * TILE, (r + .5) * TILE, new Set()) as { id?: string } | null)?.id === MEND);
      expect([m.zone, paid, sides.length >= 2]).toEqual([m.zone, paid, true]);
    }
  });
  test('擺在每個地方都不擋路、不擋門，也不和任務、痕跡、地、石頭搶位子', () => {
    const world = loadWorld();
    for (const m of mends) {
      const z = world.zones.find((e) => e.id === m.zone)!, mine = mendObjects(m, 3);
      const others = [...z.objects, ...quests.filter((q) => q.zone === z.id).flatMap((q) => q.adds ?? []), ...(traceFiles.find((t) => t.zone === z.id)?.traces ?? []), ...[plotAt(z.id), stoneAt(z.id)].filter((e) => !!e)].filter((o) => !('room' in o && o.room) && o.at);
      const hits = mine.flatMap(({ at }) => others.filter((o) => { const [w, h] = ('size' in o && o.size) || [1, 1], [c, r] = o.at!; return at[0] >= c! && at[0] < c! + w! && at[1] >= r! && at[1] < r! + h!; }));
      expect([m.zone, hits]).toEqual([m.zone, []]);
      expect([m.zone, mine.filter((o) => /[T~#WH]/.test(z.rows[o.at[1]]![o.at[0]]!)).map((o) => o.at)]).toEqual([m.zone, []]);
      z.objects.push(...mine);
    }
    expect(checkPlaces(world).problems.map((p) => `${p.where}：${p.what}`)).toEqual([]);
  }, 120_000);
});
