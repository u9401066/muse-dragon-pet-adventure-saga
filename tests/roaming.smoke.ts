/** 野外的失名者接上大地圖：走過來、碰到、打完怎麼收，和存檔、戰鬥怎麼接（src/ui/roaming.ts、flow.ts） */
import { afterEach, expect, test } from 'bun:test';
import type { Pt } from '../src/engine/realm.ts';
import { TUNE } from '../src/engine/roam/index.ts';
import { apply, taipeiDate } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { content } from '../src/ui/content.ts';
import { billOf, nextOf, practising, prizeOf, rival, startOf, type Fight } from '../src/ui/flow.ts';
import { DODGE, dodgeTeller } from '../src/ui/dodge.ts';
import { rateOf, Wilds } from '../src/ui/roaming.ts';
import { BACK, Detour, type Hold } from '../src/ui/world/detour.ts';
import { attire, trial } from '../src/ui/world/link.ts';

const sky = { rain: 0, wind: { dx: 0, dy: 0, force: 0 } } as never;
const book = (edit: (d: SaveData) => void = () => {}): SaveData => { const d = defaultSave('小測', 3); d.sync.book = 'roam-test'; d.settings.encounters = true; d.settings.encounterRate = 'often'; d.progress.restored = ['stone-ox']; edit(d); return parseSave(d); };
const might = { level: 3, hp: 50, power: 10, maxDifficulty: 2 as const };
const fight = (more = {}): Fight => ({ foe: 'old-treant', object: null, next: null, script: null, wild: { at: [577, 648], might, ...more } });
afterEach(() => { trial.soon = false; attire.resting = false; });

/** 站到一隻的附近，再朝牠走過去。圖當作都到了 */
function stroll(save: { now: SaveData }, secs = 25) {
  trial.soon = true;
  const w = new Wilds(() => save.now), nest = w.roam['nests'].all.find((n) => { const g = w.roam['lodgers'].guest(n, false, 0); return !n.wet && g && !g.asleep && g.kind.time === 'any'; })!, [hx, hy] = nest.home;
  Object.assign(w, { ready: () => true });
  const from = Array.from({ length: 48 }, (_, i): Pt => [hx + Math.cos((i / 24) * Math.PI) * 11, hy + Math.sin((i / 24) * Math.PI) * 11]).find((p) => [0.2, 0.4, 0.6, 0.8, 1].every((f) => w.walks(hx + (p[0] - hx) * f, hy + (p[1] - hy) * f, false)))!;
  const me = { x: from[0], y: from[1] }, news: string[] = [];
  const step = (vx: number, vy: number, held = false) => { me.x += vx / 60; me.y += vy / 60; const { x, y } = me, view = { left: x - 4, right: x + 4, top: y - 8, bottom: y + 7 }; for (const e of w.step(1 / 60, { x, y, vx, vy, view, clear: view, held, guided: false, left: Infinity, sky, slow: false })) news.push(e.type); };
  const go = (n: number) => { for (let i = 0; i < n * 60 && !w.roam.fighting; i++) { const to = w.chaser ?? { x: hx, y: hy }, d = Math.hypot(to.x - me.x, to.y - me.y) || 1; step((1.375 * (to.x - me.x)) / d, (1.375 * (to.y - me.y)) / d); } };
  go(secs);
  return { w, me, news, step, go };
}

test('真的走過去：牠抬頭、碰到就停住等開打；贏了住處空下來、留一隻道謝，第一次的那一隻回家住下來', () => {
  const save = { now: book() }, { w, news } = stroll(save), b = w.roam.fighting!;
  expect(b).toBeTruthy(); expect(news.at(-1)).toBe('touch');
  const met = fight({ at: b.nest.home, might: w.might(b.kind.id) });
  save.now = apply(save.now, prizeOf({ ...met, foe: b.kind.id }), new Date(), content).save;
  expect(save.now.progress.settled[b.kind.id]!.at.every((v, i) => Math.abs(v - b.nest.home[i]!) < 0.06)).toBe(true);
  w.finish('won');
  expect([w.roam.fighting, w.roam.bodies.has(b.nest.key), w.thanks.length]).toEqual([null, false, 1]);
  expect(w.thanks[0]!.home).toBeTruthy(); expect(w.walkingHome(b.kind.id)).toBe(true);
  expect(w.near(...w.thanks[0]!.home!)?.id).toBe(b.kind.id);
});

test('先離開、輸了都回家去；不是在打的時候叫，什麼都不會變', () => {
  for (const how of ['left', 'lost'] as const) {
    const { w } = stroll({ now: book() }), b = w.roam.fighting!;
    w.finish(how); expect([w.roam.fighting, b.mood, w.thanks.length]).toEqual([null, 'home', 0]);
    w.finish('won'); expect(w.thanks.length).toBe(0);
  }
});

test('小龍躺著、還沒打過第一場、設定關掉：走過去也不開打；設定沿用原本的四檔', () => {
  attire.resting = true; expect(stroll({ now: book() }, 14).w.roam.fighting).toBeNull(); attire.resting = false;
  expect(stroll({ now: book((d) => { d.progress.restored = []; }) }, 14).w.roam.fighting).toBeNull();
  const off = stroll({ now: book((d) => { d.settings.encounters = false; }) }, 5); expect([off.w.roam.bodies.size, off.news.length]).toEqual([0, 0]);
  expect([rateOf(book()), rateOf(book((d) => { delete d.settings.encounterRate; })), rateOf(book((d) => { d.settings.encounters = false; }))]).toEqual(['often', 'rare', 'off']);
});

test('關掉觀察卡以後兩秒：走過去也不開打；時間到了才算', () => {
  const { w, go } = stroll({ now: book() }, 0);
  for (let i = 0; i < 40 && !w.chaser; i++) go(0.5);
  expect(w.chaser).toBeTruthy(); w.pause(60);
  go(6); expect(w.roam.fighting).toBeNull();
  w.pause(0); go(20); expect(w.roam.fighting).toBeTruthy();
});

test('牠抬著頭的時候小龍病倒、選了先別過來、關掉設定：馬上放開；好了以後走過去照樣打得到', () => {
  const stops: ((d: SaveData) => void)[] = [() => { attire.resting = true; }, (d) => { d.daily.date = taipeiDate(new Date()); d.daily.wild.calm = true; }, (d) => { d.settings.encounters = false; }];
  for (const [i, stop] of stops.entries()) {
    const save = { now: book() }, { w, me, step, go } = stroll(save, 0), from = { ...me };
    for (let k = 0; k < 60 && !w.roam.coming; k++) go(0.25);
    expect([i, w.roam.coming?.mood]).toEqual([i, 'notice']);
    save.now = book(stop); step(0, 0); step(0, 0);
    expect([i, w.roam.coming, w.chaser, w.roam.fighting]).toEqual([i, null, null, null]);
    attire.resting = false; save.now = book(); Object.assign(me, from); step(0, 0); go(25);
    expect([i, !!w.roam.fighting]).toEqual([i, true]);
  }
});

test('蓋著面板的時候整個停住；戰鬥沒有開成又回到路上，過一下就放開，不會一直卡著', () => {
  const { w, step } = stroll({ now: book() });
  expect(w.roam.fighting).toBeTruthy();
  for (let i = 0; i < 600; i++) step(0, 0, true);
  expect(w.roam.fighting).toBeTruthy();
  for (let i = 0; i < 180; i++) step(0, 0);
  expect(w.roam.fighting).toBeNull();
});

test('野外的一場怎麼收：輸了坐營火，贏了、離開、接著走都留在路上；練習輸贏都留在原地', () => {
  const at = (f: Fight, how: Parameters<typeof nextOf>[1]) => nextOf(f, how, false).to, all = ['won', 'left', 'on', 'lost', 'rest', 'retry', 'again'] as const;
  expect(all.map((h) => at(fight(), h))).toEqual(['map', 'map', 'map', 'camp', 'town', 'fight', 'fight']);
  expect(all.map((h) => at(fight({ mate: true }), h))).toEqual(['map', 'map', 'map', 'map', 'town', 'fight', 'fight']);
  const facts = { ember: true, restored: [], back: 0.6 };
  expect(billOf(fight(), false, facts)).toEqual([{ type: 'kindle' }, { type: 'lose', foe: 'old-treant', back: 0.6, road: true }]);
  expect(billOf(fight({ mate: true }), false, { ...facts, ember: false })).toEqual([]);
  expect([practising(fight()), practising(fight({ mate: true }))]).toEqual([false, true]);
  expect(prizeOf(fight({ wet: true }))).toEqual({ type: 'win', foe: 'old-treant', road: true, at: [577, 648], wet: true });
  expect(prizeOf(fight({ mate: true }))).toEqual({ type: 'win', foe: 'old-treant', practice: true });
});

test('對手照孩子的程度調，不接故事裡輸過的那一場；存檔裡故事的紀錄一個都不動', () => {
  const save = book((d) => { d.progress.losses = { 'old-treant': { times: 2, kept: 0.3 } }; d.progress.ember = true; }), foe = rival(fight(), save);
  expect(foe).toMatchObject({ id: 'old-treant', level: 3, hp: 50, power: 10 });
  expect(startOf(fight(), foe, save, '石牛')).toEqual({ ember: true, kept: 0, times: 0, ally: '石牛', verses: 1 });
  const lost = billOf(fight(), false, { ember: false, restored: [], back: 0.9 }).reduce((s, a) => apply(s, a, new Date(), content).save, save);
  expect(lost.progress.losses).toEqual(save.progress.losses); expect(lost.daily.wild.lost).toBe(1);
  const won = apply(save, prizeOf(fight()), new Date(), content).save;
  expect([won.progress.losses, won.progress.restored]).toEqual([save.progress.losses, save.progress.restored]);
});

test('住下來的有這一版不認得的種類（從新版退回來）：不畫、不丟錯，存檔裡的還在', () => {
  const at: [number, number] = [577, 648], save = { now: book((d) => { d.progress.settled = { 'stone-ox': { at, on: '2026-12-01', wet: false }, '以後才有的': { at: [580, 650], on: '2026-12-02', wet: false } }; }) };
  const w = new Wilds(() => save.now);
  expect(w.homes.map((h) => h.id)).toEqual(['stone-ox']); for (const { id } of w.homes) expect(w.kind(id).name).toBeTruthy();
  expect(Object.keys(save.now.progress.settled)).toEqual(['stone-ox', '以後才有的']);
  // 小龍不在身邊，不給練習的按鈕
  expect(w.near(...w.homes[0]!.at)?.id).toBe('stone-ox');
  attire.resting = true; expect(w.near(...w.homes[0]!.at)).toBeNull();
});

test('和夥伴練習完也有一段安靜，不會一場接一場；檢查用的模式只留三秒緩衝', () => {
  const w = new Wilds(() => book()), was = w.roam.quiet;
  w.practised(); expect(w.roam.quiet).toBe(Math.max(was, 20));
  trial.soon = true; const t = new Wilds(() => book()); t.practised(); expect(t.roam.quiet).toBe(0);
});

test('帶路時躲開：有一隻過來才是換手，放手一秒半接回去；兩次都找不到路才放棄；平常一推就不帶了', () => {
  const to: Pt = [10, 10], base: Hold = { pushed: false, guiding: true, chased: false, to, held: false }, asked: Pt[] = [];
  const make = (ways: boolean[]) => { const d = new Detour(); return { d, go: (dt: number, more: Partial<Hold> = {}) => d.step(dt, { ...base, ...more }, (p) => { asked.push(p); return ways.shift() ?? false; }) }; };
  const plain = make([]); expect([plain.go(16), plain.go(16, { pushed: true }), plain.d.on, asked.length]).toEqual([null, 'halt', false, 0]);
  const away = { guiding: false }, swap = make([true]);
  expect([swap.go(16, { pushed: true, chased: true }), swap.d.on, swap.go(BACK, { ...away, pushed: true }), swap.go(BACK - 1, away), swap.go(BACK, { ...away, held: true }), swap.go(1, away), swap.d.on]).toEqual(['swap', true, null, null, null, 'back', false]);
  expect(asked).toEqual([to]);
  const lost = make([false, false]); lost.go(16, { pushed: true, chased: true });
  expect([lost.go(BACK, away), lost.d.on, lost.go(10, away), lost.go(BACK, away), lost.d.on, lost.go(BACK, away)]).toEqual(['again', true, null, 'lost', false, null]);
});

test('怎麼躲只說一次：希爾薇在就她說，離隊時小龍說，都不在或已經遇過就不說；說過以後第二隻不再多等', () => {
  const end = { beat: 9, at: null, ending: 'a', turns: [] }, gone = (...ids: string[]) => book((d) => { for (const id of ids) d.progress.story[id] = end; });
  const met = book((d) => { d.progress.story['ch-g3-millstone-wall'] = end; });
  expect(dodgeTeller(met)).toBe('sylvie');
  expect(dodgeTeller(gone('ch-g3-millstone-wall', 'm6-fold-corner'))).toBe('dragon');
  expect(dodgeTeller(gone('ch-g3-millstone-wall', 'm7-fog-bell-silent'))).toBe('sylvie');
  expect(dodgeTeller(gone('ch-g3-millstone-wall', 'm6-fold-corner', 'm7-fog-bell-silent'))).toBe(null);
  // 還沒遇見任何人
  expect(dodgeTeller(defaultSave('新', 3))).toBe(null);
  // 舊存檔：有一隻住下來，或今天在野外打過
  expect(dodgeTeller({ ...met, progress: { ...met.progress, settled: { 'stone-ox': { at: [577, 648], on: '2026-12-01', wet: false } } } })).toBe(null);
  expect(dodgeTeller({ ...met, daily: { ...met.daily, wild: { ...met.daily.wild, lost: 1 } } })).toBe(null);
  // 說過就記在存檔，存了再讀還在
  const told = parseSave(JSON.parse(JSON.stringify(apply(met, { type: 'flag', flag: DODGE }, new Date(), content).save)));
  expect(dodgeTeller(told)).toBe(null);
  const wait = (now: SaveData) => { const { w, go } = stroll({ now }, 0); for (let k = 0; k < 900 && !w.chaser; k++) go(1 / 60); const b = w.chaser!; expect(w.lesson).toBe(now === met); let n = 0; while (b.mood === 'notice' && n++ < 400) go(1 / 60); expect(b.mood).toBe('come'); return b.seen; };
  expect(wait(met)).toBeCloseTo(TUNE.lesson.glance, 0); expect(wait(told)).toBeLessThan(1.5);
});
