/** 長路（docs/long-roads.md）：走得完、進得去、出得來，存檔只增不減 */
import { stations } from '../src/ui/realm.ts';
import { describe, expect, test } from 'bun:test';
import { existsSync, readdirSync } from 'node:fs';
import { taleArt } from '../src/ui/art.ts';
import '../src/ui/packs-all.ts';
import { branches, WIDTH } from '../assets/maps/expedition/route.ts';
import { roadTaleSchema } from '../src/content/schema.ts';
import { apply } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { defaultSave } from '../src/save/types.ts';
import { nextTale } from '../src/engine/quest.ts';
import { content, kingdom, scriptOf, tales, talesAt } from '../src/ui/content.ts';
import { roadFile, roadKeys } from '../src/ui/road/art.ts';
import { atEnd, endOf, lastStation, regionOf, roadId, seen, stationAt, stationOf, stationX, trekOn, walk } from '../src/ui/road/walk.ts';

const IDLE = { x: 0, y: 0 }, five = kingdom.regions.map((_, i) => i);

describe('走長路', () => {
  test('要靠水的故事在水邊，乾地的故事不靠水', () => {
    // 舊河原的主河在北（-1），三燈灣的海在南（1）
    const side = (region: number, stop: number) => Math.sign(endOf(trekOn(region, undefined), stop - 1));
    for (const stop of [3, 6, 10]) expect(side(3, stop), `舊河原 ${stop}`).toBe(-1);
    for (const stop of [4, 9]) expect(side(3, stop), `舊河原 ${stop}`).toBe(1);
    for (const stop of [2, 4, 5, 6, 7, 8, 10]) expect(side(4, stop), `三燈灣 ${stop}`).toBe(1);
  });
  test('沿路走約五分鐘，從頭走到尾', () => {
    for (const r of five) {
      const t = trekOn(r, undefined); t.target = 'ahead';
      let time = 0; while (t.target && time < 400) { walk(t, 0.1, IDLE); time += 0.1; }
      expect(t.x).toBe(WIDTH); expect(Math.round(time)).toBe(300);
    }
  });
  test('五十條小路都走得進去，也走得回來', () => {
    for (const r of five) branches(r).forEach((p, i) => {
      const t = trekOn(r, undefined, p.x - 200); t.target = i;
      let got: number | null = null; for (let n = 0; n < 200 && got === null; n++) got = walk(t, 0.1, IDLE).arrived;
      expect(got).toBe(i); expect(atEnd(t, i)).toBe(true); expect(seen(t, i)).toBe(true);
      t.target = 'back'; for (let n = 0; n < 200 && t.target; n++) walk(t, 0.1, IDLE);
      expect(t.off).toBe(0);
    });
  });
  test('用搖桿也走得進小路，左右推就回到大路', () => {
    const [p] = branches(0), t = trekOn(0, undefined, p!.x), up = p!.y < 900 ? -1 : 1;
    for (let n = 0; n < 100; n++) walk(t, 0.1, { x: 0, y: up });
    expect(atEnd(t, 0)).toBe(true);
    for (let n = 0; n < 100; n++) walk(t, 0.1, { x: 1, y: 0 });
    expect(Math.abs(t.off)).toBeLessThanOrEqual(36); expect(t.x).toBeGreaterThan(p!.x);
  });
  test('從哪一站上路，就從哪一站離開', () => {
    for (const r of kingdom.regions) for (const [i, s] of r.stops.entries()) {
      const at = stationOf(s.name)!; expect(kingdom.regions[at.region]!.id).toBe(r.id); expect(at.stop).toBe(i);
      expect(lastStation(stationX(i))).toBe(i); expect(stationAt(stationX(i))).toBe(i);
    }
    expect(stationOf('長明城')).toBeNull(); expect(regionOf(roadId(3))).toBe(3); expect(regionOf('millstone')).toBe(-1);
  });
  test('每條路要用的圖都在', () => { for (const r of five) for (const k of roadKeys(r)) expect(existsSync(roadFile(k)), k).toBe(true); });
});

describe('存檔', () => {
  const go = (save: ReturnType<typeof defaultSave>, x: number, max: number, deep: number) => apply(save, { type: 'move', zone: 'road/windcut', at: [x, 0], road: { region: 'windcut', x, max, depths: [deep, 0, 0, 0, 0, 0, 0, 0, 0, 0] } }, new Date('2026-12-25T04:00:00Z'), content).save;
  test('回頭走不會讓走過的路重新起霧', () => {
    const save = go(go(defaultSave(), 5000, 5000, 200), 100, 100, 0);
    expect(save.progress.roads.windcut).toEqual({ x: 100, off: 0, max: 5000, depths: [200, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
    expect(save.player.mapPos).toEqual({ zone: 'road/windcut', at: [100, 0] });
  });
  test('更新前的存檔沒有長路，讀進來是空的', () => {
    const old = JSON.parse(JSON.stringify(defaultSave())); delete old.progress.roads;
    expect(parseSave(old).progress.roads).toEqual({});
  });
});

describe('路邊故事', () => {
  const base = { taleId: 'w3-sample', title: '試寫', grade: 3, region: 'windcut', stop: 1, curriculum: ['國 Ab-II-1'], status: 'published', note: '試寫一則。', startNode: 'e', nodes: { e: { type: 'ending', endingId: 'end', title: '完', entry: '日'.repeat(50) } }, remark: { title: '小註', text: '字'.repeat(80), sources: ['https://example.org/'] } };
  test('路口的故事與小站的故事，代號開頭和欄位要對得上', () => {
    const why = (o: object) => roadTaleSchema.safeParse({ ...base, ...o }).error?.issues.some((i) => i.path[0] === 'taleId') ?? false;
    expect(why({})).toBe(false); expect(why({ taleId: 's3-sample', stop: undefined, station: 'free-tea', region: 'crown' })).toBe(false);
    expect(why({ station: 'free-tea' })).toBe(true); expect(why({ taleId: 's3-sample' })).toBe(true);
  });
  test('沒有殘卷的故事不收', () => { expect(roadTaleSchema.safeParse(base).success).toBe(false); });
  test('一個路口只有一則；小站可以再來，回訪的要接在前面聽過的故事後面', () => {
    for (const t of tales) if (t.station) { const s = stations.find((x) => x.id === t.station); expect({ id: t.taleId, region: s?.region, grade: s?.grade }).toEqual({ id: t.taleId, region: t.region, grade: t.grade }); }
    const spots = tales.filter((t) => t.stop || !t.needs?.length).map((t) => `${t.region}/${t.stop ?? t.station}`); expect(new Set(spots).size).toBe(spots.length);
    for (const t of tales) if (t.station && t.needs?.length) expect(t.needs.some((f) => tales.some((e) => e.station === t.station && f === `done:${e.taleId}`)), t.taleId).toBe(true);
    for (const t of tales) {
      expect(scriptOf(t.taleId).beats[0]!.at).toBe(t.startNode);
      for (const n of Object.values(t.nodes)) if (n.type === 'ending') expect(content.ending(t.taleId, n.endingId)?.quest).toBe(true);
    }
  });
});

test('小站的回訪：第一則聽完才輪到下一則，都聽完就只歇腳', () => {
  const p = defaultSave().progress, tell = (id: string) => { p.story[id] = { beat: 0, at: null, ending: 'end', turns: [] }; };
  const list = [{ id: 'later', needs: ['done:first'] }, { id: 'first' }];
  expect(nextTale(list, p)?.id).toBe('first'); tell('first'); expect(nextTale(list, p)?.id).toBe('later'); tell('later'); expect(nextTale(list, p)).toBeNull();
  // 目錄裡要帶著條件，還沒下載故事也知道輪到誰
  for (const t of tales) if (t.station) expect(talesAt(t.station).find((e) => e.id === t.taleId)?.needs).toEqual(t.needs);
  expect(nextTale(talesAt('hundred-ponds'), defaultSave().progress)?.id).toBe('s5-what-a-coincidence');
});

test('長路小說頁會從劇情節點找到原圖', () => {
  const folder = `${import.meta.dir}/../assets/scenes`;
  const files = readdirSync(folder).filter((f) => /^[ws][35]-.*--.*\.webp$/.test(f));
  expect(files.length).toBeGreaterThan(0);
  for (const file of files) {
    const [tale, node] = file.slice(0, -5).split('--');
    const story = scriptOf(tale!);
    expect(story.nodes[node!], file).toBeDefined();
    expect(taleArt(story.id, node!), file).toEndWith('/' + file);
  }
});
