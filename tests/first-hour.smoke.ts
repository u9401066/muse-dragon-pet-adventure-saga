/** 第一個小時：第一場戰鬥的題目、離線的小龍、前情提要、底部列與走路提示 */
import { expect, test } from 'bun:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { firstFight } from '../src/engine/first.ts';
import { isLost } from '../src/engine/gen.ts';
import { gradeOf } from '../src/engine/reach.ts';
import { apply, tended } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { roamTick } from '../src/save/server.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { content, cropById, firstQuestions, foes, homeZone, lookup, plots, plotAt, zoneById, zones } from '../src/ui/content.ts';
import { unmet } from '../src/engine/quest.ts';
import { viewOf } from '../src/ui/aims.ts';
import { handy } from '../src/ui/Nearby.tsx';
import { missedCount, pagesOf } from '../src/ui/pages.ts';
import { Companions } from '../src/ui/Guide.tsx';
import { Recap } from '../src/ui/Recap.tsx';
import { Status } from '../src/ui/Status.tsx';
import { afterNext, HELLOS, helloFrom, passingBy, recapDue } from '../src/ui/welcome.ts';
import { practiceSet } from '../assets/gentle/quiz.ts';
import { flagOfTip, tipNow, TIPS } from '../src/ui/first-tips.ts';
import { lookOf, pass, REST_MS, SHOW_MS, START, TIP, walks, type Hint } from '../src/ui/walk-tip.ts';
import { gauge } from '../src/ui/gauge.ts';
import '../src/ui/packs-all.ts';

const T0 = new Date('2026-12-24T04:00:00Z'), later = (h: number) => new Date(T0.getTime() + h * 3600_000);
const fresh = (): SaveData => parseSave(defaultSave());
const needy = (n: number): SaveData => { const s = fresh(); return { ...s, sync: { ...s.sync, app: '0.6.18' }, dragon: { ...s.dragon, lastTick: T0.toISOString(), needs: { hunger: n, energy: n, mood: n, bond: 12 } } }; };

test('第一場只出三年級、一看就會、沒有消失的東西的題；贏過一次才照平常的比例', () => {
  const s = fresh();
  expect(firstFight(s)).toBe(true);
  // 輸了重打還是第一場
  expect(firstFight(apply(s, { type: 'lose', foe: foes[0]!.id, back: 0 }, T0, content).save)).toBe(true);
  expect(firstFight({ ...s, progress: { ...s.progress, restored: [foes[0]!.id] } })).toBe(false);
  // 贏過路上的影子也算
  expect(firstFight(apply(s, { type: 'win', foe: foes[0]!.id, road: true }, T0, content).save)).toBe(false);
  const met = new Set<string>();
  for (const foe of foes) {
    const deck = firstQuestions(foe, {});
    expect(practiceSet(deck).length, foe.id).toBeGreaterThanOrEqual(15);
    for (const q of deck) {
      const at = lookup(q.id)!; met.add(at.subject);
      expect([gradeOf(q.id), q.difficulty, q.type, q.status, isLost(q.id), 'figure' in q && !!q.figure], q.id).toEqual([3, 1, 'choice', 'published', false, false]);
      expect(q.prompt.length, q.id).toBeLessThan(40);
    }
    // 答對過的先不出，剩太少才放回來
    const old = Object.fromEntries(deck.slice(0, 3).map((q) => [q.id, 1]));
    expect(firstQuestions(foe, old).some((q) => old[q.id])).toBe(false);
    expect(firstQuestions(foe, Object.fromEntries(deck.map((q) => [q.id, 1])))).toHaveLength(deck.length);
  }
  expect([...met].sort()).toEqual(['chinese', 'english', 'math', 'science', 'social']);
});
test('離開的時候小龍最多降到 40 上下；連續玩才照平常的速度；餓著的舊存檔打開就好起來', () => {
  for (const h of [1.5, 8, 24, 720]) {
    const { needs } = apply(needy(90), { type: 'tick' }, later(h), content).save.dragon;
    for (const k of ['hunger', 'energy', 'mood'] as const) expect(needs[k], `${h} ${k}`).toBeGreaterThanOrEqual(40);
  }
  expect(apply(needy(90), { type: 'tick' }, later(720), content).save.dragon.needs).toMatchObject({ hunger: 40, energy: 40, bond: 12 });
  // 一直開著玩：每十五分鐘結算一次，照平常的速度降
  let play = needy(42);
  for (let i = 1; i <= 16; i++) play = apply(play, { type: 'tick' }, later(i / 4), content).save;
  expect(play.dragon.needs.hunger).toBe(26);
  // 餓著關掉，回來時已經有人照顧過
  expect(apply(needy(5), { type: 'tick' }, later(2), content).save.dragon.needs).toMatchObject({ hunger: 40, energy: 40, mood: 40, bond: 12 });
  // 排程也不會把牠放到餓
  let away = needy(90);
  for (let i = 1; i <= 96; i++) away = roamTick(away, later(i / 2), content, () => 0.5);
  for (const k of ['hunger', 'energy', 'mood'] as const) expect(away.dragon.needs[k]).toBeGreaterThanOrEqual(39);
  // 0.6.18 以前寫的存檔：剛剛才結算過也一起照顧，只有這一次
  const s = needy(8), old = { ...s, sync: { ...s.sync, app: '' } };
  expect(tended(old).dragon.needs).toEqual({ hunger: 40, energy: 40, mood: 40, bond: 12 });
  expect(tended(s)).toBe(s);
});

const read = (s: SaveData, story: SaveData['progress']['story'], at = T0): SaveData => ({ ...s, sync: { ...s.sync, updatedAt: at.toISOString() }, progress: { ...s.progress, story } });
test('讀過任何一頁就有前情提要；「接下來」不說兩次', () => {
  const page = read(fresh(), { [homeZone.story]: { beat: 0, at: 'n2', ending: null, turns: [] } }), blank = read(fresh(), {});
  expect([recapDue(page, later(8)), recapDue(page, later(1)), recapDue(blank, later(8))]).toEqual([true, false, false]);
  expect(afterNext('接下來去石磨鎮，按「離開」上路')).toBe('去石磨鎮，按「離開」上路');
  expect(afterNext('去找希爾薇')).toBe('去找希爾薇');
});
test('隔天回來，小龍跑過來；當天、還沒遇見小龍時不說。每一句都不提隔多久、不責備', () => {
  const met = read(fresh(), { [homeZone.story]: { beat: homeZone.beats.length, at: null, ending: 'e', turns: [] } });
  expect(helloFrom(met, later(24))).toContain('小龍');
  for (const name of ['阿銀', '光', '一二三四五六七八九十一二', '小傢伙']) expect(helloFrom({ ...met, dragon: { ...met.dragon, name, named: true } }, later(24))).toContain(name);
  expect(helloFrom(met, later(7))).toBeUndefined();
  expect(helloFrom(read(fresh(), { [homeZone.story]: { beat: 0, at: 'n2', ending: null, turns: [] } }), later(48))).toBeUndefined();
  const told = Array.from({ length: HELLOS.length }, (_, d) => helloFrom(met, later(24 * (d + 1))));
  expect(new Set(told).size).toBe(HELLOS.length);
  for (const line of told) expect(line).not.toMatch(/想你|好久|久|終於|怎麼|等你|難過|哭|餓|天沒/);
});
test('路過可以看看：最多兩行好消息，沒有就是空的', () => {
  const s = read(fresh(), { [homeZone.story]: { beat: homeZone.beats.length, at: null, ending: 'e', turns: [] } });
  expect(passingBy(s, null, T0)).toEqual([]);
  const [a, b, c] = plots, grow = (n: number): SaveData => ({ ...s, progress: { ...s.progress, plots: Object.fromEntries([a!, b!, c!].map((p) => [p.zone, { crop: p.crops[0]!, from: 0 }])), subjects: { ...s.progress.subjects, math: { ...s.progress.subjects.math, answered: n } } } });
  expect(passingBy(grow(1), null, T0)).toEqual([]);
  const ripe = passingBy(grow(200), b!.zone, T0);
  expect(ripe).toHaveLength(2); expect(ripe[0]).toContain(cropById(b!.crops[0]!).name);
  const both: SaveData = { ...grow(200), dragon: { ...s.dragon, breaths: ['fire', 'wood', 'ice'] } }, news = passingBy(both, null, T0);
  expect(news).toHaveLength(2); expect(news[1]).toBe('長明塔底：爐膛門和年輪門今天醒著。');
  // 今天已經拿過心石的門不提，也不說它睡著了
  const slept: SaveData = { ...s, dragon: { ...s.dragon, breaths: ['fire'] }, progress: { ...s.progress, trials: { fire: { layer: 0, won: 1, last: '2026-12-24' } } } };
  expect(passingBy(slept, null, T0)).toEqual([]);
});

test('走路提示十秒淡掉，站著不動一陣子才再說一次，之後不再說', () => {
  const run = (h: Hint, ms: number, moved = false) => { for (let t = 0; t < ms; t += 250) h = pass(h, 250, moved); return h; };
  expect(lookOf(START)).toBe('show');
  expect(lookOf(run(START, SHOW_MS - 500))).toBe('fade');
  let h = run(START, SHOW_MS);
  expect(lookOf(h)).toBeNull();
  // 走著的時候不說；停下來重新數
  h = run(run(h, REST_MS - 1000), 500, true); expect(lookOf(run(h, REST_MS - 1000))).toBeNull();
  h = run(h, REST_MS); expect(lookOf(h)).toBe('show');
  expect(lookOf(run(h, SHOW_MS + REST_MS * 5))).toBeNull();
});
test('自己走過，或序章讀完了，就不再教走路；剛翻開的書還要教', () => {
  const p = fresh().progress, first = homeZone.story, read = (ending: string | null) => ({ ...p, story: { [first]: { beat: 0, at: null, ending, turns: [] } } });
  expect([walks(p, first), walks({ ...p, flags: [TIP] }, first), walks(read(null), first), walks(read('end'), first)]).toEqual([false, true, false, true]);
});
test('第一場的提示最多三句，各說一次；贏過以後就沒有', () => {
  const s = fresh(), say = (save: SaveData, answers: number, right: number) => tipNow(save, 4, { answers, right })?.id;
  const told = (...ids: string[]): SaveData => ({ ...s, progress: { ...s.progress, flags: ids.map((i) => flagOfTip(i as 'name')) } });
  expect(TIPS).toHaveLength(3);
  expect([say(s, 0, 0), say(s, 1, 0), say(s, 1, 1), say(told('name'), 1, 1), say(told('name', 'star'), 1, 1)]).toEqual([undefined, undefined, 'name', 'star', undefined]);
  // 紅色預告過了就看不到，先說它
  expect([say(s, 2, 1), say(told('warn'), 2, 0), say(told('warn', 'name', 'star'), 3, 3)]).toEqual(['warn', undefined, undefined]);
  expect(say({ ...s, progress: { ...s.progress, restored: [foes[0]!.id] } }, 1, 1)).toBeUndefined();
});
test('第一場戰鬥以前不數錯題；打過以後照數', () => {
  const wrong = firstQuestions(foes[0]!, {}).slice(0, 2).map((q) => q.id), s = fresh(), had = { ...s, progress: { ...s.progress, wrongBook: wrong } };
  expect(missedCount(had)).toBe(0);
  expect(missedCount(apply(had, { type: 'lose', foe: foes[0]!.id, back: 0 }, T0, content).save)).toBe(2);
});
test('FPS 平常收著，版號連點五下才出現；回報照樣帶', () => {
  expect(gauge.shown).toBe(false);
  for (let i = 0; i < 4; i++) expect(gauge.tap(i * 200)).toBe(false);
  // 停太久，從頭數
  expect(gauge.tap(9000)).toBe(false);
  for (let i = 1; i < 4; i++) gauge.tap(9000 + i * 200);
  expect([gauge.tap(9900), gauge.shown]).toEqual([true, true]);
  for (let i = 0; i < 5; i++) gauge.tap(20_000 + i * 200);
  expect(gauge.shown).toBe(false);
  gauge.note(57.6); expect(gauge.line()).toBe('FPS：58');
  // 每個畫面都看得到版號，不能跟著 FPS 一起收起來
  expect(readFileSync('src/ui/App.tsx', 'utf8')).toMatch(/className="stamp"[^\n]*VERSION/);
  expect(readFileSync('src/ui/Safe.tsx', 'utf8')).toContain('gauge.line()');
});

test('種過的作物後來沒有了：前情提要、鎮上都照常打開，那塊地可以重種', () => {
  const s = read(fresh(), { [homeZone.story]: { beat: homeZone.beats.length, at: null, ending: 'e', turns: [] } }), zone = plots[0]!.zone;
  const old: SaveData = { ...s, progress: { ...s.progress, plots: { [zone]: { crop: 'star-berry', from: 0 } } } };
  expect(passingBy(old, zone, T0)).toEqual([]);
  expect(viewOf(zoneById(zone), old.progress).objects.find((o) => o.id === 'my-plot')?.sprite).toBe('trace-plot-0');
  const crop = plotAt(zone)!.crops[0]!, sown = apply(old, { type: 'plant', zone, crop }, T0, content);
  expect([sown.refused, sown.save.progress.plots[zone]?.crop, apply(sown.save, { type: 'plant', zone, crop }, T0, content).refused]).toEqual([null, crop, 'unknown']);
});
test('序章以前就上路的舊存檔：早就認識希爾薇和小龍，在哪裡打開都看得到她們', () => {
  const old = parseSave(JSON.parse(readFileSync('dev-saves/legacy/v2-midgame.json', 'utf-8'))), now = new Date(Date.parse(old.sync.updatedAt) + 86_400_000);
  const saw = (s: SaveData, zone = homeZone) => pagesOf({ shelf: { save: s, act: () => {} }, walk: { where: 'zone', zone }, trip: {}, overlay: null, show: () => {} } as never).scene.alone;
  expect(helloFrom(old, now)).toContain('小龍');
  expect(renderToStaticMarkup(h(Recap, { save: old, here: 'millstone', place: '石磨鎮', next: '', onClose: () => {} }))).toContain('你們停在石磨鎮');
  expect([saw(old), saw(old, zoneById('millstone'))]).toEqual([false, false]);
  const door: SaveData = { ...old, dragon: { ...old.dragon, breaths: ['fire'] } };
  expect(passingBy(door, 'millstone', now).join()).toContain('長明塔底');
  // 回頭補看序章，她們不會忽然不見
  const back: SaveData = { ...old, progress: { ...old.progress, story: { ...old.progress.story, [homeZone.story]: { beat: 0, at: 'n2', ending: null, turns: [] } } } };
  expect([saw(back), !!helloFrom(back, now)]).toEqual([false, true]);
  // 新的一本照舊：遇見以前只有自己；城裡的委託不算上路
  const page = { beat: 0, at: 'n2', ending: null, turns: [] };
  expect([saw(fresh()), saw(read(fresh(), { [homeZone.story]: page })), unmet(homeZone, read(fresh(), { [homeZone.story]: page, 'q3-error-wall': page }).progress, zones)]).toEqual([true, true, true]);
});
test('還沒遇見希爾薇和小龍：狀態頁不提裝備，也不能取名字；遇見以後都有', () => {
  const page = (alone: boolean) => renderToStaticMarkup(h(Companions, { save: fresh(), alone })), has = (html: string) => ['裝備和技能帶來的力量', '打開行囊', '替牠取名字'].map((t) => html.includes(t));
  expect([has(page(true)), has(page(false))]).toEqual([[false, false, false], [true, true, true]]);
});
test('旁邊有行動按鈕時，旅伴先不說「幫我選一招」', () => {
  const walk = { where: 'zone', near: null, guiding: false, place: null, beside: null, wayside: null, chasing: false, friend: null } as const, some = {} as never;
  expect([handy(walk), handy({ ...walk, near: some }), handy({ ...walk, near: some, guiding: true })]).toEqual([false, true, false]);
  expect([handy({ ...walk, where: 'kingdom' }), ...(['place', 'beside', 'wayside', 'chasing', 'friend'] as const).map((k) => handy({ ...walk, where: 'kingdom', [k]: some }))]).toEqual([false, true, true, true, true, true]);
  const says = (quiet: boolean) => renderToStaticMarkup(h(Status, { save: fresh(), alone: false, heed: { sylvie: true, dragon: false, hungry: false, grow: false }, open: false, quiet, onOpen: () => {}, onTold: () => {} }));
  expect([says(true).includes('幫我選一招'), says(false).includes('幫我選一招')]).toEqual([true, false]);
});
