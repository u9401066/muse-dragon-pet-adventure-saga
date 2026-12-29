/** Smoke／edge：存檔載入、遷移、結算、寫入衝突（SPEC §2.17、§6） */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { FINALE, GATE, GUARD, REGALIA } from '../assets/battle/worn/regalia.ts';
import type { Gear, Item } from '../src/content/schema.ts';
import { storyChapterSchema } from '../src/content/schema.ts';
import { CAP, NO_PERKS, forged, forgeMax, forgeWorth, perksOf } from '../src/engine/gear.ts';
import { levelOf, nextStage, xpAt } from '../src/engine/growth.ts';
import { apply, berries, countOf, taipeiDate, type Content, type GameAction } from '../src/save/actions.ts';
import { Book, type Backend } from '../src/save/book.ts';
import { parseSave } from '../src/save/schema.ts';
import { adoptPet, dragonIn, roamTick, settleBatch, workTick, type Batch } from '../src/save/server.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';

const read = (name: string): unknown => JSON.parse(readFileSync(`dev-saves/${name}.json`, 'utf-8'));
const T0 = new Date('2026-12-24T12:00:00Z');
const later = (hours: number) => new Date(T0.getTime() + hours * 3600_000);
const ITEMS: Item[] = [
  { id: 'star-berry', name: '星莓', kind: 'food', price: 8, text: '。', effect: { hunger: 35, mood: 5 } },
  { id: 'loaf', name: '麥包', kind: 'food', price: 6, text: '。', effect: { hunger: 10, mood: 0 } },
  { id: 'blade', name: '劍', kind: 'gear', slot: 'weapon', price: 45, text: '。', perk: { kind: 'slash', amount: 0.1 } },
  { id: 'relic', name: '紀念品', kind: 'gear', slot: 'charm', price: null, text: '。', perk: { kind: 'stars', amount: 1 } },
  { id: 'flint', name: '火石', kind: 'material', price: null, text: '。', from: 'stone' }, { id: 'bark', name: '樹皮', kind: 'material', price: null, text: '。', from: 'wild' },
  ...['a', 'b', 'c', 'd'].map((x): Item => ({ id: `nest-${x}`, name: x, kind: 'decor', price: 20, text: '。' })),
];
const content: Content = {
  question: (id) => (id === 'none' ? undefined : { subject: 'math', difficulty: 2, answer: 1 }),
  foe: (id) => (id === 'ox' ? { level: 3, kind: 'stone' } : id === 'crab' ? { level: 3, kind: 'sea' } : undefined),
  ending: (_, e) => (e === 'good' ? { coins: 30, items: ['blade'] } : undefined),
  item: (id) => ITEMS.find((i) => i.id === id),
  shop: (id) => (id === 'finn' ? { id, name: '攤子', keeper: 'finn', who: '芬恩', greeting: '嗨', thanks: '謝謝', haggle: true, stock: ['star-berry', 'blade', 'nest-a', 'relic'] } : undefined),
  chest: (zone, o) => (zone === 'z' && o === 'box' ? { coins: 15, items: ['star-berry'] } : undefined),
  haggle: () => ({ id: 'h', band: 'low', says: 'Hi', prompt: '？', choices: ['a', 'b', 'c'], answer: 2, explanation: '。' }),
};
const run = (s: SaveData, now: Date, ...list: GameAction[]) => list.reduce((a, x) => apply(a, x, now, content).save, s);

/** 舊版的分支欄位已停用，載入時略過 */
const bare = (s: SaveData) => Object.fromEntries(Object.entries(s.dragon).filter(([k]) => k !== 'lineage'));

test('落敗會記得：保留三分之一真名，餘燼用過就沒有，贏了就清掉', () => {
  const lost = run(defaultSave('小騎士', 3), T0, { type: 'lose', foe: 'ox', back: 0.9 }, { type: 'lose', foe: 'ox', back: 0.3 }, { type: 'ember' });
  expect(lost.progress.losses.ox).toEqual({ times: 2, kept: 0.3 });
  expect(lost.progress.ember).toBe(true);
  expect(lost.player.coins).toBe(defaultSave('小騎士', 3).player.coins);
  const won = run(lost, T0, { type: 'kindle' }, { type: 'win', foe: 'ox' });
  expect(won.progress.ember).toBe(false);
  expect(won.progress.losses.ox).toBeUndefined();
  // 不存在的對手、超過範圍的比例都不接受；解咒戰另外記
  expect(run(lost, T0, { type: 'lose', foe: 'nobody', back: 1 }).progress.losses.nobody).toBeUndefined();
  const curse = run(lost, T0, { type: 'lose', foe: 'curse:relic', back: 9 });
  expect(curse.progress.losses['curse:relic']!.kept).toBeCloseTo(1 / 3);
  expect(parseSave(JSON.parse(JSON.stringify(curse))).progress.losses.ox!.times).toBe(2);
});

test('立即存檔：沒有新動作也會寫一次', async () => {
  let wrote = 0;
  const b: Backend = { where: 'device', read: async () => null, write: async () => { wrote += 1; }, remove: async () => {}, aside: null };
  const book = new Book(b, 0, defaultSave('小騎士', 3), content, () => {});
  expect(await book.saveNow()).toBe(true);
  expect(wrote).toBe(1);
  book.close();
});

describe('smoke：存檔', () => {
  test('dev-saves 都能載入；v1 遷移後原有進度不變', () => {
    for (const n of ['newbie', 'midgame', 'guest']) expect(parseSave(read(n)).version).toBe(3);
    const v2 = read('legacy/v2-midgame') as SaveData;
    expect(parseSave(v2)).toMatchObject({ version: 3, dragon: bare(v2), inventory: v2.inventory, progress: { ...v2.progress, flags: [...v2.progress.flags, 'volume-5'], opened: [], restored: v2.progress.restored.map((id) => (id === 'paper-kite' ? 'parchment-wyvern' : id)) } });
    expect(parseSave({ ...v2, progress: { ...v2.progress, restored: ['stone-ox', 'gate-lion'] } }).progress.restored).toEqual(['stone-ox', 'gate-gargoyle']);
    const old = read('legacy/v1-midgame') as SaveData, now = parseSave(old);
    expect(now).toMatchObject({ version: 3, equipment: { weapon: null }, nest: [], daily: { haggled: null }, dragon: bare(old), sylvie: old.sylvie, inventory: old.inventory, player: { coins: 640, mapPos: null }, progress: { lighthouses: 1, seen: {}, wrongBook: old.progress.wrongBook } });
  });
  test('換版不掉進度：space 第一次安裝的版本（46ac2c3）存的檔，每一項都還在', () => {
    const old = read('legacy/v3-first-install') as SaveData, now = parseSave(old), lost: string[] = [];
    const walk = (was: unknown, is: unknown, at: string): void => {
      if (was && typeof was === 'object') for (const [k, v] of Object.entries(was)) walk(v, (is as Record<string, unknown> | undefined)?.[k], `${at}.${k}`);
      // 龍的路線改成氣息，舊欄位不再使用
      else if (was !== is && at !== '.dragon.lineage') lost.push(at);
    };
    walk(old, now, '');
    expect(lost).toEqual([]);
    expect([now.player.coins, now.progress.restored.length, now.progress.story['ch-g5-silent-granary']!.beat]).toEqual([638, 3, 1]);
    // 新版存下去再讀回來也一樣
    expect(parseSave(JSON.parse(JSON.stringify(now)))).toEqual(now);
  });
  test('壞檔與較新版本會丟出錯誤，不會變成空白存檔', () => {
    for (const bad of [null, {}, 'x', { version: 2 }, { version: 3 }, { version: 4 }, { ...defaultSave(), dragon: null }]) expect(() => parseSave(bad)).toThrow();
  });
  test('答題與勝利能升級，餵龍只改龍巢與庫存', () => {
    const s = defaultSave('測試', 3, T0);
    const a = apply(s, { type: 'answer', id: 'q1', choice: 1 }, T0, content);
    expect(a.gains.xp).toBe(10);
    const w = apply(a.save, { type: 'win', foe: 'ox' }, T0, content);
    expect(w.gains).toMatchObject({ xp: 30, berries: 2, level: 2 });
    expect([berries(w.save), w.save.sylvie.battleXp]).toEqual([5, 30]);
    const f = apply(w.save, { type: 'feed' }, T0, content);
    expect([f.save.dragon.needs.hunger, berries(f.save), f.save.dragon.xp]).toEqual([100, 4, 40]);
    expect(parseSave(JSON.parse(JSON.stringify(f.save)))).toEqual(f.save);
    expect(s).toEqual(defaultSave('測試', 3, T0));
  });
});

describe('edge：結算', () => {
  const s = defaultSave('測試', 3, T0);
  test('重複答對遞減；答錯記進旅人手札，答對後劃掉', () => {
    const xp = [1, 2, 3, 4].reduce<{ s: SaveData; got: number[] }>((m) => { const r = apply(m.s, { type: 'answer', id: 'q', choice: 1 }, T0, content); return { s: r.save, got: [...m.got, r.gains.xp] }; }, { s, got: [] });
    expect(xp.got).toEqual([10, 5, 2, 2]);
    const miss = run(s, T0, { type: 'answer', id: 'q', choice: 0 }, { type: 'answer', id: 'q', choice: 0 });
    expect(miss.progress.wrongBook).toEqual(['q']);
    expect(run(miss, T0, { type: 'answer', id: 'q', choice: 1 }).progress.wrongBook).toEqual([]);
  });
  test('走完一章，希爾薇也成長，重讀不再加', () => {
    const end = { type: 'ending', chapter: 'c', ending: 'e' } as const, giver: Content = { ...content, ending: () => ({ coins: 0, items: [] }) };
    const once = apply(s, end, T0, giver).save, twice = apply(once, end, T0, giver).save;
    expect(once.sylvie.battleXp).toBe(150);
    expect(once.sylvie.level).toBe(2);
    expect(twice.sylvie).toEqual(once.sylvie);
  });
  test('story 的順序是完成的先後，重讀不會改變', () => {
    const giver: Content = { ...content, ending: () => ({ coins: 0, items: [] }) }, go = (t: SaveData, ...a: Parameters<typeof apply>[1][]) => a.reduce((x, y) => apply(x, y, T0, giver).save, t);
    const both = go(s, { type: 'story', chapter: 'a', beat: 0, at: 'n1' }, { type: 'story', chapter: 'b', beat: 0, at: 'n1' }, { type: 'ending', chapter: 'b', ending: 'e' }, { type: 'ending', chapter: 'a', ending: 'e' });
    expect(Object.keys(both.progress.story)).toEqual(['b', 'a']);
    expect(Object.keys(go(both, { type: 'ending', chapter: 'b', ending: 'e' }).progress.story)).toEqual(['b', 'a']);
  });
  test('獎勵不能重複領；查不到的內容不給獎勵', () => {
    const won = run(s, T0, { type: 'win', foe: 'ox' }, { type: 'survey', place: '甲' }, { type: 'ending', chapter: 'c', ending: 'good' });
    const again: GameAction[] = [{ type: 'survey', place: '甲' }, { type: 'ending', chapter: 'c', ending: 'good' }];
    for (const a of again) expect(apply(won, a, T0, content).gains).toMatchObject({ xp: 0, berries: 0, coins: 0 });
    const p1 = apply(won, { type: 'win', foe: 'ox' }, T0, content), p2 = apply(p1.save, { type: 'win', foe: 'ox' }, T0, content);
    expect([p1.gains.berries, p2.gains.berries, p1.gains.xp]).toEqual([1, 0, 0]);
    // 隔天是龍巢推薦的那一位：練習 1 顆，久別再加 1 顆
    expect(apply(p2.save, { type: 'win', foe: 'ox' }, later(24), content).gains.berries).toBe(2);
    expect(apply(s, { type: 'win', foe: '沒有' }, T0, content)).toMatchObject({ refused: 'unknown', save: s });
  });
  test('沒有星莓、吃飽了、條件不足都會拒絕；照顧不給冒險經驗，親密增量每日封頂', () => {
    expect(apply({ ...s, inventory: [] }, { type: 'feed' }, T0, content).refused).toBe('no-berry');
    expect(apply(run(s, T0, { type: 'feed' }), { type: 'feed' }, T0, content).refused).toBe('full');
    expect(apply(s, { type: 'evolve', hearts: ['fire'] }, T0, content).refused).toBe('not-ready');
    let d = { ...s, daily: { ...s.daily, date: taipeiDate(T0), careXp: 28 } };
    for (const type of ['feed', 'train', 'play', 'pet'] as const) {
      const care = apply(d, { type }, T0, content);
      expect(care.refused).toBeNull();
      expect(care.gains).toMatchObject({ xp: 0, level: null });
      expect(care.save.dragon.xp).toBe(d.dragon.xp);
      expect(care.save.daily.careXp).toBe(28);
      expect(care.save.dragon.needs).not.toEqual(d.dragon.needs);
    }
    for (let i = 0; i < 20; i++) d = run(d, T0, { type: 'pet' });
    expect([d.dragon.needs.bond, d.dragon.needs.mood]).toEqual([15, 100]);
  });
  test('離線一個月小龍也不餓；時鐘倒退不扣也不補；每日以臺北時間換日', () => {
    expect(run(s, later(720), { type: 'tick' }).dragon.needs.hunger).toBe(40);
    expect(run(s, later(-50), { type: 'tick' }).dragon.needs).toEqual(s.dragon.needs);
    expect([taipeiDate(new Date('2026-12-24T15:59:00Z')), taipeiDate(new Date('2026-12-24T16:00:00Z'))]).toEqual(['2026-12-24', '2026-12-25']);
  });
  test('睡覺回復精力、睡飽自動醒；睡著不吃不玩；太累不玩', () => {
    const tired = { ...s, dragon: { ...s.dragon, needs: { ...s.dragon.needs, energy: 10 } } };
    expect(apply(tired, { type: 'play' }, T0, content).refused).toBe('tired');
    expect(apply(s, { type: 'sleep' }, T0, content).refused).toBe('not-tired');
    const nap = run(tired, T0, { type: 'sleep' });
    for (const type of ['feed', 'play', 'train'] as const) expect(apply(nap, { type }, T0, content).refused).toBe('sleeping');
    expect(run(nap, later(2), { type: 'tick' }).dragon).toMatchObject({ sleeping: true, needs: { energy: 50 } });
    expect(run(nap, later(5.5), { type: 'tick' }).dragon).toMatchObject({ sleeping: false, needs: { energy: 74 } });
    expect(run(nap, later(720), { type: 'tick' }).dragon.needs.energy).toBe(40);
  });
  test('找龍每次停留只加一次親密；工作只進希爾薇且每日封頂', () => {
    const away = run(s, T0, { type: 'roam', room: 'mo-fa-ta', line: '在書架後面探頭' });
    expect(apply(away, { type: 'found', room: 'ai-kou' }, T0, content).refused).toBe('not-here');
    const one = apply(away, { type: 'found', room: 'mo-fa-ta' }, T0, content);
    expect([one.gains.xp, apply(one.save, { type: 'found', room: 'mo-fa-ta' }, T0, content).refused]).toEqual([0, 'not-here']);
    const moved = run(one.save, later(0.1), { type: 'roam', room: 'ai-kou', line: '豎起耳朵' });
    const again = apply(moved, { type: 'found', room: 'ai-kou' }, later(0.1), content);
    expect(again.gains.xp).toBe(0);
    expect(again.save.dragon.xp).toBe(s.dragon.xp);
    expect(again.save.dragon.needs.bond).toBe(s.dragon.needs.bond + 2);
    const w = run(s, T0, { type: 'work', source: '議事廳', events: ['taskDone', 'taskDone', 'taskDone'] }, { type: 'work', source: '書房', events: ['taskDone'] });
    expect([w.sylvie.knightXp, w.dragon.xp, w.workXpLog.length]).toEqual([60, 0, 1]);
  });
  test('等級換算與少年龍條件臨界', () => {
    expect([levelOf(0), levelOf(xpAt(10) - 1), levelOf(xpAt(10))]).toEqual([1, 9, 10]);
    const ready = structuredClone(s);
    ready.dragon.xp = xpAt(10);
    expect(nextStage(ready)?.ready).toBe(false);
    ready.dragon.hearts = { fire: 1 };
    expect(nextStage(ready)?.ready).toBe(false);
    ready.dragon.essence = { fire: 60 };
    expect(nextStage(ready)?.ready).toBe(true);
    expect(run(ready, T0, { type: 'evolve', hearts: ['fire'] }).dragon.stage).toBe('juvenile');
    ready.dragon.xp--;
    expect(nextStage(ready)?.ready).toBe(false);
  });
});

describe('edge：物品、裝備、商店', () => {
  const s = { ...defaultSave('測試', 3, T0) };
  const go = (x: SaveData, a: GameAction) => apply(x, a, T0, content);
  test('銅幣不夠、已有裝備、非賣品都買不到；失敗時存檔不變', () => {
    const poor = go({ ...s, player: { ...s.player, coins: 7 } }, { type: 'buy', shop: 'finn', item: 'star-berry' });
    expect([poor.refused, poor.save.player.coins, berries(poor.save)]).toEqual(['poor', 7, 3]);
    const one = go(s, { type: 'buy', shop: 'finn', item: 'blade' });
    expect([one.refused, one.save.player.coins, countOf(one.save, 'blade')]).toEqual([null, 5, 1]);
    expect(go({ ...one.save, player: { ...s.player, coins: 999 } }, { type: 'buy', shop: 'finn', item: 'blade' }).refused).toBe('owned');
    for (const item of ['relic', 'loaf', '沒有']) expect(go(s, { type: 'buy', shop: 'finn', item }).refused).toBe('unknown');
  });
  test('穿著的裝備不能賣；脫下後半價賣出；買賣不能套利', () => {
    const worn = run(s, T0, { type: 'buy', shop: 'finn', item: 'blade' }, { type: 'equip', item: 'blade' });
    expect(perksOf(worn.equipment, content.item)).toEqual({ ...NO_PERKS, slash: 0.1 });
    expect(go(worn, { type: 'sell', item: 'blade' }).refused).toBe('owned');
    const sold = run(worn, T0, { type: 'equip', item: 'blade' }, { type: 'sell', item: 'blade' });
    expect([sold.player.coins, countOf(sold, 'blade'), sold.equipment.weapon]).toEqual([27, 0, null]);
    expect(go(s, { type: 'equip', item: 'blade' }).refused).toBe('unknown');
  });
  test('路砧：材料與銅幣剛好扣掉，兩次為止；銅幣不夠、材料不是材料、有記號的都擋下', () => {
    const rich = { ...go(s, { type: 'buy', shop: 'finn', item: 'blade' }).save };
    rich.player = { ...rich.player, coins: 80 }; rich.inventory = [...rich.inventory, { item: 'flint', count: 5 }, { item: 'bark', count: 2 }];
    const temper = (x: SaveData, ...w: string[]) => go(x, { type: 'temper', item: 'blade', with: w });
    expect(temper({ ...rich, player: { ...rich.player, coins: 19 } }, 'flint', 'bark').refused).toBe('poor');
    for (const w of [['flint'], ['flint', 'loaf'], ['flint', 'star-berry'], ['flint', 'flint', 'flint']]) expect(temper(rich, ...w).refused).toBe('unknown');
    expect(go(rich, { type: 'temper', item: 'relic', with: ['flint', 'flint'] }).refused).toBe('unknown');
    const one = temper(rich, 'flint', 'bark');
    expect([one.refused, one.save.player.coins, countOf(one.save, 'flint'), countOf(one.save, 'bark')]).toEqual([null, 60, 4, 1]);
    const worn = (x: SaveData) => perksOf({ ...x.equipment, weapon: 'blade' }, (id) => forged(content.item(id), x.progress.tempered)).slash;
    expect(temper({ ...one.save, inventory: one.save.inventory.map((i) => (i.item === 'flint' ? { ...i, count: 2 } : i)) }, 'flint', 'flint', 'flint', 'bark').refused).toBe('unknown');
    const two = temper(one.save, 'flint', 'flint', 'flint', 'flint');
    expect([worn(rich), worn(one.save), worn(two.save), two.save.player.coins, countOf(two.save, 'flint')]).toEqual([0.1, 0.13, 0.16, 0, 0]);
    expect(temper({ ...two.save, inventory: rich.inventory }, 'flint', 'flint', 'flint', 'flint').refused).toBe('unknown');
    expect(go(two.save, { type: 'sell', item: 'blade' }).refused).toBe('marked');
    expect(parseSave(JSON.parse(JSON.stringify(two.save))).progress.tempered).toEqual({ blade: 2 });
  });
  test('路砧：各地做的裝備可以多鑲一次邊，鑲完就到底；最早那幾件兩次就到底', () => {
    const blade = content.item('blade') as Gear;
    expect([forgeMax(blade), ...['g3-1-01', 'g5-4-02', 's3-1-01', 'g7-4-09'].map((plan) => forgeMax({ ...blade, plan }))]).toEqual([2, 3, 3, 3, 3]);
    const plate = { ...content.item('blade') as Gear, id: 'plate', plan: 'g6-1-01' }, world: Content = { ...content, item: (id) => (id === 'plate' ? plate : content.item(id)) };
    const old = { ...s, player: { ...s.player, coins: 200 }, inventory: [{ item: 'plate', count: 1 }, { item: 'flint', count: 12 }], progress: { ...s.progress, tempered: { plate: 2 } } };
    const edge = (x: SaveData, n: number) => apply(x, { type: 'temper', item: 'plate', with: Array(n).fill('flint') }, T0, world), done = edge(old, 6);
    expect([edge(old, 4).refused, done.refused, done.save.player.coins, done.save.progress.tempered.plate]).toEqual(['unknown', null, 0, 3]);
    expect(edge({ ...done.save, player: old.player }, 6).refused).toBe('unknown');
    expect(parseSave(JSON.parse(JSON.stringify(done.save))).progress.tempered).toEqual({ plate: 3 });
  });
  test('路砧：被上限擋住、加不到寫的數字，就說清楚實際加多少；到了上限說沒有差別', () => {
    // 刻過銘的盾，第三次寫著 33% → 39%。全身已經 34% 時只剩 1% 的空間；32% 時剛好加到一半
    const shield = { ...content.item('blade') as Gear, slot: 'shield', perk: { kind: 'guard', amount: 0.22 } } as Gear, say = (before: number, after: number) => forgeWorth(shield, 2, before, after);
    expect([say(0.2, 0.255), say(0.32, CAP.guard), say(0.34, CAP.guard), say(0.348, CAP.guard), say(CAP.guard, CAP.guard)].map((w) => [w.kind, w.gain])).toEqual([['full', 6], ['little', 3], ['little', 1], ['little', 0], ['none', 0]]);
    expect(say(0.32, CAP.guard).written).toBe(6);
  });
  test('議價一天一次，答對當天九折，隔天恢復原價', () => {
    const won = run(s, T0, { type: 'haggle', choice: 2 });
    expect(go(won, { type: 'haggle', choice: 2 }).refused).toBe('unknown');
    expect(go(won, { type: 'buy', shop: 'finn', item: 'blade' }).save.player.coins).toBe(50 - 41);
    expect(apply(won, { type: 'buy', shop: 'finn', item: 'blade' }, later(24), content).save.player.coins).toBe(5);
    expect(go(run(s, T0, { type: 'haggle', choice: 0 }), { type: 'buy', shop: 'finn', item: 'blade' }).save.player.coins).toBe(5);
  });
  test('箱子只能開一次；擺設最多三件；用品用掉就沒有；不同食物效果不同', () => {
    const box = go(s, { type: 'open', zone: 'z', object: 'box' });
    expect([box.save.player.coins, berries(box.save), go(box.save, { type: 'open', zone: 'z', object: 'box' }).refused]).toEqual([65, 4, 'unknown']);
    const deco: SaveData = { ...s, inventory: ['a', 'b', 'c', 'd'].map((x) => ({ item: `nest-${x}`, count: 1 })) };
    const full = run(deco, T0, ...['a', 'b', 'c'].map((x): GameAction => ({ type: 'place', item: `nest-${x}` })));
    expect([full.nest.length, go(full, { type: 'place', item: 'nest-d' }).refused, go(full, { type: 'sell', item: 'nest-a' }).refused]).toEqual([3, 'full-nest', 'owned']);
    expect(go(s, { type: 'use', item: 'star-berry' }).refused).toBe('unknown');
    const hungry: SaveData = { ...s, dragon: { ...s.dragon, needs: { ...s.dragon.needs, hunger: 40 } }, inventory: [{ item: 'loaf', count: 1 }] };
    const fed = go(hungry, { type: 'feed', item: 'loaf' }).save;
    expect([fed.dragon.needs.hunger, countOf(fed, 'loaf')]).toEqual([50, 0]);
  });
});

describe('edge：寫入', () => {
  const make = () => {
    const box: { v: unknown; fail: number; ghost: boolean } = { v: null, fail: 0, ghost: false };
    const backend: Backend = {
      where: 'device', aside: null, read: async () => box.v, remove: async () => { box.v = null; },
      write: async (_, d) => { if (box.ghost) { box.ghost = false; box.v = d; throw new Error('逾時'); } if (box.fail-- > 0) throw new Error('斷線'); box.v = JSON.parse(JSON.stringify(d)); },
    };
    let tick = 0;
    const open = (s: SaveData) => new Book(backend, 0, s, content, () => {}, () => new Date(T0.getTime() + tick++), 60_000);
    return { box, open };
  };
  test('兩頁同一刻按存檔，後寫者等玩家選擇後才覆寫', async () => {
    const { box, open } = make(), first = open(defaultSave('測試', 3, T0));
    expect(await first.saveNow()).toBe(true);
    const a = open(parseSave(box.v)), b = open(parseSave(box.v));
    a.act({ type: 'sound', on: false });
    b.act({ type: 'voice', on: false });
    expect(await Promise.all([a.saveNow(), b.saveNow()])).toEqual([true, false]);
    const stored = parseSave(box.v);
    expect([stored.sync.rev, stored.settings.sound, stored.settings.voice]).toEqual([2, false, true]);
    expect(b.state).toBe('conflict');
    expect(b.other).toEqual(stored);
    await b.keepMine();
    expect(parseSave(box.v).settings.voice).toBe(false);
    for (const x of [first, a, b]) x.close();
  });
  test('兩台裝置同時玩會停下來詢問，選擇後才覆寫', async () => {
    const { box, open } = make(), first = open(defaultSave('測試', 3, T0));
    first.act({ type: 'pet' }); await first.flush();
    const a = open(parseSave(box.v)), b = open(parseSave(box.v));
    a.act({ type: 'win', foe: 'ox' }); await a.flush();
    b.act({ type: 'pet' }); await b.flush();
    expect([a.state, b.state, b.other?.dragon.xp]).toEqual(['saved', 'conflict', 30]);
    expect(parseSave(box.v).dragon.xp).toBe(30);
    await b.keepMine();
    expect([b.state, parseSave(box.v).dragon.xp, parseSave(box.v).sync.rev]).toEqual(['saved', 0, 3]);
    for (const x of [first, a, b]) x.close();
  });
  test('寫入失敗會保留進度重試；其實已寫入時不誤判為衝突', async () => {
    const { box, open } = make(), book = open(defaultSave('測試', 3, T0));
    box.fail = 1; book.act({ type: 'pet' }); await book.flush();
    expect([book.state, box.v]).toEqual(['failed', null]);
    box.ghost = true; await book.flush();
    expect(book.state).toBe('failed');
    book.act({ type: 'win', foe: 'ox' }); await book.flush();
    expect([book.state, parseSave(box.v).dragon.xp]).toEqual(['saved', 30]);
    book.close();
  });
});

describe('edge：伺服器結算（Muse space）', () => {
  const s = defaultSave('測試', 3, T0);
  test('送出中又多一筆，換檔和立即存檔都要等到最後一批', async () => {
    const wait = Promise.withResolvers<void>(), sizes: number[] = [];
    let row: unknown = null;
    const book = new Book({ where: 'cloud', aside: null, read: async () => row, write: async () => {}, remove: async () => {},
      send: async (_, batch) => {
        sizes.push(batch.actions.length);
        await wait.promise;
        return row = settleBatch(row, batch, T0, content).save;
      } }, 0, s, content, () => {}, () => T0, 60_000);
    for (let i = 0; i < 200; i++) book.act({ type: 'sound', on: false });
    const auto = book.flush();
    book.act({ type: 'voice', on: false });
    const leave = book.saveNow();
    expect(book.state).toBe('saving');
    wait.resolve();
    await auto;
    expect(await leave).toBe(true);
    expect(sizes).toEqual([200, 1]);
    expect(parseSave(row).settings.voice).toBe(false);
    expect(book.save).toEqual(parseSave(row));
    book.close();
  });
  test('中間一批已結算才斷線，原批重送，尾筆不漏也不重複加經驗', async () => {
    let row: unknown = null;
    const sent: Batch[] = [];
    const book = new Book({ where: 'cloud', aside: null, read: async () => row, write: async () => {}, remove: async () => {},
      send: async (_, batch) => {
        sent.push(batch);
        row = settleBatch(row, batch, T0, content).save;
        if (sent.length === 2) throw Error('回覆中斷');
        return row;
      } }, 0, s, content, () => {}, () => T0, 60_000);
    for (let i = 0; i < 400; i++) book.act(i === 200 ? { type: 'win', foe: 'ox' } : { type: 'sound', on: false });
    book.act({ type: 'voice', on: false });
    expect(await book.saveNow()).toBe(false);
    expect(book.state).toBe('failed');
    expect(await book.saveNow()).toBe(true);
    expect(sent.map(b => b.actions.length)).toEqual([200, 200, 200, 1]);
    expect(sent[1]!.id).toBe(sent[2]!.id);
    expect([book.save.dragon.xp, book.save.settings.voice]).toEqual([30, false]);
    expect(book.save).toEqual(parseSave(row));
    book.close();
  });
  test('同一批重送不重複給獎勵；前端不能送排程專用動作；沒有存檔要先開檔', () => {
    const batch: Batch = { id: 'b1', actions: [{ type: 'win', foe: 'ox' }, { type: 'evolve', hearts: ['fire'] }], fresh: { name: '測試', grade: 3 } };
    const one = settleBatch(null, batch, T0, content), two = settleBatch(one.save, batch, T0, content);
    expect([one.save.dragon.xp, one.save.sync.rev, one.refused]).toEqual([30, 1, [null, 'not-ready']]);
    expect(two.save).toEqual(one.save);
    for (const actions of [[{ type: 'work', source: 'x', events: ['taskDone'] }], [{ type: 'roam', room: 'ai-kou', line: 'x' }], [{ type: 'win' }]]) expect(() => settleBatch(s, { id: 'x', actions }, T0, content)).toThrow();
    expect(() => settleBatch(null, { id: 'x', actions: [] }, T0, content)).toThrow('找不到');
  });
  test('走過大地圖的存檔，經過伺服器結算還讀得回來；以前漏記的位置補 0', () => {
    const road = { region: 'windcut', x: 120, max: 300, depths: Array<number>(10).fill(0) };
    const { save } = settleBatch(s, { id: 'r1', actions: [{ type: 'move', zone: 'kingdom', at: [10, 10], road }] }, T0, content);
    expect(parseSave(JSON.parse(JSON.stringify(save))).progress.roads.windcut?.x).toBe(120);
    const old = JSON.parse(JSON.stringify(save)) as { progress: { roads: Record<string, { x?: number }> } };
    delete old.progress.roads.windcut!.x;
    expect(parseSave(old).progress.roads.windcut?.x).toBe(0);
  });
  test('夥伴預設會出招，手動選擇隨存檔保留，舊檔與其他孩子獨立', () => {
    const old = JSON.parse(JSON.stringify(s));
    delete old.settings.autoSkills;
    expect(s.settings.autoSkills).toBe(true);
    expect(parseSave(old).settings.autoSkills).toBe(true);
    const off = { type: 'autoSkills', on: false } as const;
    const local = apply(s, off, T0, content).save;
    const batch = { id: 'manual', actions: [off] };
    const manual = settleBatch(old, batch, T0, content).save;
    expect(local.settings.autoSkills).toBe(false);
    expect(parseSave(JSON.parse(JSON.stringify(manual))).settings).toEqual(local.settings);
    expect(settleBatch(manual, batch, T0, content).save.settings.autoSkills).toBe(false);
    const back = settleBatch(manual, { id: 'back', actions: [{ type: 'autoSkills', on: true }] }, T0, content).save;
    expect(back.settings).toEqual(s.settings);
    expect(manual.settings.autoSkills).toBe(false);
    expect(defaultSave().settings.autoSkills).toBe(true);
    expect([manual.player.coins, manual.dragon.xp]).toEqual([s.player.coins, s.dragon.xp]);
    expect(() => settleBatch(s, { id: 'bad', actions: [{ type: 'autoSkills', on: 'false' }] }, T0, content)).toThrow();
  });
  test('作答時間與聲音可以改；格式不對整批退回，其他進度不變', () => {
    const { save } = settleBatch(s, { id: 'set', actions: [{ type: 'sound', on: false }, { type: 'time', mode: 'relaxed' }] }, T0, content);
    expect(save.settings).toEqual({ ...s.settings, sound: false, time: 'relaxed' });
    expect([save.dragon.xp, save.player.coins]).toEqual([s.dragon.xp, s.player.coins]);
    expect(() => settleBatch(s, { id: 'bad', actions: [{ type: 'sound', on: 'yes' }] }, T0, content)).toThrow();
  });
  test('排程與孩子同時改存檔不衝突；逾時重送不漏也不重複', async () => {
    let row: unknown = null, lost = true;
    const backend: Backend = { where: 'cloud', aside: null, read: async () => row, write: async () => { throw new Error('不該整份寫入'); }, remove: async () => {},
      send: async (_, b) => { row = JSON.parse(JSON.stringify(settleBatch(row, b, T0, content).save)); if (lost) { lost = false; throw new Error('逾時'); } return row; } };
    const book = new Book(backend, 0, s, content, () => {}, () => T0, 60_000);
    book.act({ type: 'win', foe: 'ox' }); await book.flush();
    expect(book.state).toBe('failed');
    row = roamTick(row, later(0.5), content, () => 0.5);
    book.act({ type: 'feed' }); await book.flush(); await book.flush();
    const end = parseSave(row);
    expect([book.state, end.dragon.xp, berries(end), end.dragon.location === s.dragon.location]).toEqual(['saved', 30, 4, false]);
    expect(book.save).toEqual(end);
    book.close();
  });
  test('牠餓了會去交誼廳、停太久會換房、睡著不亂跑；查詢不洩漏位置', () => {
    const at = (needs: Partial<SaveData['dragon']['needs']>, sleeping = false) => ({ ...s, dragon: { ...s.dragon, sleeping, needs: { ...s.dragon.needs, ...needs } } });
    expect(roamTick(at({ hunger: 20 }), T0, content, () => 0.1).dragon.location).toBe('jiao-yi-ting');
    expect(roamTick(at({}), T0, content, () => 0.9).dragon.location).toBe(s.dragon.location);
    expect(roamTick(at({}), later(1.5), content, () => 0.9).dragon.location).not.toBe(s.dragon.location);
    expect(roamTick(at({ energy: 10 }, true), later(1.5), content, () => 0.1).dragon.location).toBe(s.dragon.location);
    expect(dragonIn(s, s.dragon.location === 'ai-kou' ? 'mo-fa-ta' : 'ai-kou')).toEqual({ here: false });
  });
  test('工作經驗只進希爾薇；舊龍巢資料搬得進來，缺欄位也不壞', () => {
    expect(workTick(s, '議事廳', ['councilDecision'], T0, content)).toMatchObject({ dragon: { xp: 0 }, sylvie: { knightXp: 15 }, sync: { rev: 1 } });
    const moved = adoptPet(s, { name: '小傢伙', hunger: 41, energy: 62, mood: 88, bond: 37, born: null, lastAction: 'x' });
    expect(parseSave(JSON.parse(JSON.stringify(moved))).dragon).toMatchObject({ name: '小傢伙', needs: { hunger: 41, bond: 37 }, xp: 0 });
  });
});

describe('smoke：聽寫與字幕設定', () => {
  const words: Content = { ...content, question: (id) => (id === 'listen:ch/n1' ? { subject: 'english', difficulty: 1, answer: -1, word: 'cold' } : content.question(id)) };
  const go = (save: SaveData, a: GameAction) => apply(save, a, new Date('2026-12-25T02:00:00Z'), words);
  test('大小寫與空白不影響；第一次聽對給一顆星莓；不能拿選項矇混', () => {
    const s = defaultSave(), good = go(s, { type: 'dictate', id: 'listen:ch/n1', text: ' Cold ' });
    expect([good.gains.berries, good.gains.xp > 0, good.save.progress.subjects.english.correct]).toEqual([1, true, 1]);
    expect(go(good.save, { type: 'dictate', id: 'listen:ch/n1', text: 'cold' }).gains.berries).toBe(0);
    expect(go(s, { type: 'dictate', id: 'listen:ch/n1', text: 'code' }).save.progress.wrongBook).toEqual(['listen:ch/n1']);
    expect(go(s, { type: 'answer', id: 'listen:ch/n1', choice: 0 }).refused).toBe('unknown');
  });
  test('舊存檔沒有配音設定時補上預設值', () => {
    const { voice: _v, subtitle: _s, ...settings } = defaultSave().settings;
    expect(parseSave({ ...defaultSave(), settings }).settings).toMatchObject({ voice: true, subtitle: 'zh' });
  });
});

describe('smoke：詛咒物品', () => {
  const ring = { id: 'ring', name: '戒指', kind: 'gear', slot: 'charm', price: null, text: '重。', perk: { kind: 'time', amount: 0.2 }, curse: { side: { kind: 'pace', amount: 0.15 }, name: '墨影', intro: '一', inscription: '路遠慢慢走我等你', trueName: '真戒指', restored: '二', text: '三' } } as Item;
  const plain = { id: 'plain', name: '羅盤', kind: 'gear', slot: 'charm', price: 80, text: '舊。', perk: { kind: 'pace', amount: 0.1 } } as Item;
  const world: Content = { ...content, item: (id) => ({ ring, plain })[id] ?? content.item(id) };
  const go = (save: SaveData, a: GameAction) => apply(save, a, new Date('2026-12-25T02:00:00Z'), world);
  test('戴上有副作用、脫不下來也換不掉；贏了解咒戰才恢復，而且只給一次獎勵', () => {
    let s = defaultSave(); s.inventory.push({ item: 'ring', count: 1 }, { item: 'plain', count: 1 });
    s = go(s, { type: 'equip', item: 'ring' }).save;
    expect(perksOf(s.equipment, world.item, s.progress.lifted)).toMatchObject({ time: 0.2, pace: -0.15 });
    for (const item of ['ring', 'plain']) expect([go(s, { type: 'equip', item }).refused, s.equipment.charm]).toEqual(['cursed', 'ring']);
    const free = go(s, { type: 'lift', item: 'ring' });
    expect([free.gains.xp > 0, perksOf(free.save.equipment, world.item, free.save.progress.lifted).pace]).toEqual([true, 0]);
    expect(go(free.save, { type: 'lift', item: 'ring' }).refused).toBe('unknown');
    expect(go(free.save, { type: 'equip', item: 'plain' }).save.equipment.charm).toBe('plain');
    expect(go(defaultSave(), { type: 'lift', item: 'ring' }).refused).toBe('unknown');
  });
  test('舊存檔沒有解咒紀錄時補成空的', () => {
    const d = defaultSave(), { lifted: _l, ...progress } = d.progress;
    expect(parseSave({ ...d, progress }).progress.lifted).toEqual([]);
  });
});

test('存檔頁的時間：寫入成功才更新，失敗時保留上一次', async () => {
  let ok = true, now = new Date('2026-12-25T01:00:00Z');
  const book = new Book({ where: 'device', read: async () => null, write: async () => { if (!ok) throw new Error('滿了'); }, remove: async () => {}, aside: null }, 0, defaultSave('測試'), content, () => {}, () => now);
  const first = book.savedAt;
  expect(await book.saveNow()).toBe(true);
  expect(book.savedAt).toBe(now.toISOString()); expect(book.savedAt).not.toBe(first);
  ok = false; now = new Date('2026-12-25T02:00:00Z');
  expect(await book.saveNow()).toBe(false);
  expect(book.savedAt).toBe('2026-12-25T01:00:00.000Z');
  book.close();
});

test('edge：失名禮甲可重試，復名只結算一次，穿別件鎧甲時不疊加', () => {
  const act = (s: SaveData, a: GameAction) => apply(s, a, T0, content);
  const lift = { type: 'lift', item: REGALIA } as const, key = 'curse:' + REGALIA;
  const fresh = defaultSave('旅人', 3, T0);
  expect(act(fresh, lift).refused).toBe('unknown');
  const open = act(fresh, { type: 'flag', flag: GATE }).save;
  expect(act(act(open, { type: 'flag', flag: FINALE }).save, lift).refused).toBe('unknown');
  const retry = act(open, { type: 'lose', foe: key, back: .6 }).save;
  expect(retry.progress.losses[key]?.times).toBe(1);
  expect(perksOf(retry.equipment, content.item, retry.progress.lifted)).toEqual(NO_PERKS);
  const won = parseSave(act(retry, lift).save);
  expect(won.progress.losses[key]).toBeUndefined();
  expect(act(won, lift).refused).toBe('unknown');
  expect(perksOf(won.equipment, content.item, won.progress.lifted).guard).toBe(GUARD);
  expect(perksOf({ ...won.equipment, armor: 'coat' }, content.item, won.progress.lifted).guard).toBe(0);
});

test('所有人都從第一卷讀起：序章兩張紙不改程度，翻到下一卷不動其他進度', () => {
  const { nodes } = storyChapterSchema.parse(JSON.parse(readFileSync('src/content/story/ch-g0-last-line.json', 'utf-8')));
  const picks = Object.values(nodes).flatMap((n) => (n.type === 'choice' ? n.options.flatMap((o) => (o.effects ?? []).flatMap((e) => (e.kind === 'grade' ? [e.grade] : []))) : []));
  expect(picks).toEqual([]);
  const before = defaultSave('測試', 3, T0), r = apply(before, { type: 'grade', grade: 5 }, T0, content);
  expect(r.refused).toBeNull();
  expect(r.save.player.grade).toBe(5);
  expect(r.save.progress.story).toEqual(before.progress.story);
  expect(() => settleBatch(before, { id: 'g', actions: [{ type: 'grade', grade: 8 }] }, T0, content)).toThrow();
  // 結尾頁從前不分卷，搬過來記成讀的那一卷
  expect(parseSave({ ...before, player: { ...before.player, grade: 5 }, progress: { ...before.progress, flags: ['part-one-read'] } }).progress.flags.sort()).toEqual(['part-one-read-5', 'volume-5']);
});

test('手札練習只記學習紀錄，伺服器重算不會多送銅幣與經驗，喚名仍照常結算', () => {
  const s = defaultSave('旅人', 3, T0);
  const practice: GameAction[] = [
    { type: 'answer', id: 'warmup', choice: 1, drill: true },
    { type: 'answer', id: 'miss', choice: 0, drill: true },
  ];
  const local = run(s, T0, ...practice);
  const remote = settleBatch(s, { id: 'practice', actions: practice }, T0, content).save;
  expect(remote.progress).toEqual(local.progress);
  expect(remote.progress.wrongBook).toContain('miss');
  expect(remote.player.coins).toBe(s.player.coins);
  expect(remote.dragon.xp).toBe(s.dragon.xp);
  const round = { id: 'round', actions: [{ type: 'answer', id: 'round-q', choice: 1 }] };
  const won = settleBatch(remote, round, T0, content).save;
  expect(won.player.coins).toBe(s.player.coins + 1);
  expect(won.dragon.xp).toBeGreaterThan(s.dragon.xp);
  expect(settleBatch(won, round, T0, content).save.player.coins).toBe(won.player.coins);
});
