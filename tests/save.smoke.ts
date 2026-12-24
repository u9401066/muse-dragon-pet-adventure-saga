/** Smoke／edge：存檔載入、遷移、結算、寫入衝突（SPEC §2.17、§6） */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { levelOf, nextStage, xpAt } from '../src/engine/growth.ts';
import { apply, berries, taipeiDate, type Content, type GameAction } from '../src/save/actions.ts';
import { Book, type Backend } from '../src/save/book.ts';
import { parseSave } from '../src/save/schema.ts';
import { adoptPet, dragonIn, roamTick, settleBatch, workTick, type Batch } from '../src/save/server.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';

const read = (name: string): unknown => JSON.parse(readFileSync(`dev-saves/${name}.json`, 'utf-8'));
const T0 = new Date('2026-12-24T12:00:00Z');
const later = (hours: number) => new Date(T0.getTime() + hours * 3600_000);
const content: Content = {
  question: (id) => (id === 'none' ? undefined : { subject: 'math', difficulty: 2, answer: 1 }),
  foeLevel: (id) => (id === 'ox' ? 3 : undefined),
  endingCoins: (_, e) => (e === 'good' ? 30 : undefined),
};
const run = (s: SaveData, now: Date, ...list: GameAction[]) => list.reduce((a, x) => apply(a, x, now, content).save, s);

describe('smoke：存檔', () => {
  test('dev-saves 都能載入；v1 遷移後原有進度不變', () => {
    for (const n of ['newbie', 'midgame', 'guest']) expect(parseSave(read(n)).version).toBe(2);
    const old = read('legacy/v1-midgame') as SaveData, now = parseSave(old);
    expect(now).toMatchObject({ version: 2, dragon: old.dragon, sylvie: old.sylvie, inventory: old.inventory, player: { coins: 640, mapPos: null }, progress: { lighthouses: 1, seen: {}, wrongBook: old.progress.wrongBook } });
  });
  test('壞檔與較新版本會丟出錯誤，不會變成空白存檔', () => {
    for (const bad of [null, {}, 'x', { version: 2 }, { version: 3 }, { ...defaultSave(), dragon: null }]) expect(() => parseSave(bad)).toThrow();
  });
  test('答題 → 勝利 → 餵龍 → 升級', () => {
    const s = defaultSave('測試', 3, T0);
    const a = apply(s, { type: 'answer', id: 'q1', choice: 1 }, T0, content);
    expect(a.gains.xp).toBe(10);
    const w = apply(a.save, { type: 'win', foe: 'ox' }, T0, content);
    expect(w.gains).toMatchObject({ xp: 30, berries: 2, level: 2 });
    expect([berries(w.save), w.save.sylvie.battleXp]).toEqual([5, 30]);
    const f = apply(w.save, { type: 'feed' }, T0, content);
    expect([f.save.dragon.needs.hunger, berries(f.save), f.save.dragon.xp]).toEqual([100, 4, 45]);
    expect(parseSave(JSON.parse(JSON.stringify(f.save)))).toEqual(f.save);
    expect(s).toEqual(defaultSave('測試', 3, T0));
  });
});

describe('edge：結算', () => {
  const s = defaultSave('測試', 3, T0);
  test('重複答對遞減；答錯收進正誤錄，答對後劃掉', () => {
    const xp = [1, 2, 3, 4].reduce<{ s: SaveData; got: number[] }>((m) => { const r = apply(m.s, { type: 'answer', id: 'q', choice: 1 }, T0, content); return { s: r.save, got: [...m.got, r.gains.xp] }; }, { s, got: [] });
    expect(xp.got).toEqual([10, 5, 2, 2]);
    const miss = run(s, T0, { type: 'answer', id: 'q', choice: 0 }, { type: 'answer', id: 'q', choice: 0 });
    expect(miss.progress.wrongBook).toEqual(['q']);
    expect(run(miss, T0, { type: 'answer', id: 'q', choice: 1 }).progress.wrongBook).toEqual([]);
  });
  test('獎勵不能重複領；查不到的內容不給獎勵', () => {
    const won = run(s, T0, { type: 'win', foe: 'ox' }, { type: 'survey', place: '甲' }, { type: 'ending', chapter: 'c', ending: 'good' });
    const again: GameAction[] = [{ type: 'survey', place: '甲' }, { type: 'ending', chapter: 'c', ending: 'good' }];
    for (const a of again) expect(apply(won, a, T0, content).gains).toMatchObject({ xp: 0, berries: 0, coins: 0 });
    const p1 = apply(won, { type: 'win', foe: 'ox' }, T0, content), p2 = apply(p1.save, { type: 'win', foe: 'ox' }, T0, content);
    expect([p1.gains.berries, p2.gains.berries, p1.gains.xp]).toEqual([1, 0, 0]);
    expect(apply(p2.save, { type: 'win', foe: 'ox' }, later(24), content).gains.berries).toBe(1);
    expect(apply(s, { type: 'win', foe: '沒有' }, T0, content)).toMatchObject({ refused: 'unknown', save: s });
  });
  test('沒有星莓、吃飽了、條件不足都會拒絕；照顧經驗每日封頂', () => {
    expect(apply({ ...s, inventory: [] }, { type: 'feed' }, T0, content).refused).toBe('no-berry');
    expect(apply(run(s, T0, { type: 'feed' }), { type: 'feed' }, T0, content).refused).toBe('full');
    expect(apply(s, { type: 'evolve' }, T0, content).refused).toBe('not-ready');
    let d = { ...s, daily: { ...s.daily, date: taipeiDate(T0), careXp: 28 } };
    expect(apply(d, { type: 'feed' }, T0, content).gains.xp).toBe(2);
    for (let i = 0; i < 20; i++) d = run(d, T0, { type: 'pet' });
    expect([d.dragon.needs.bond, d.dragon.needs.mood]).toEqual([15, 100]);
  });
  test('離線一個月停在下限；時鐘倒退不扣也不補；每日以臺北時間換日', () => {
    expect(run(s, later(720), { type: 'tick' }).dragon.needs.hunger).toBe(5);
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
    expect(run(nap, later(720), { type: 'tick' }).dragon.needs.energy).toBe(5);
  });
  test('找龍每次停留只領一次、當日首次加倍；工作只進希爾薇且每日封頂', () => {
    const away = run(s, T0, { type: 'roam', room: 'mo-fa-ta', line: '在書架後面探頭' });
    expect(apply(away, { type: 'found', room: 'ai-kou' }, T0, content).refused).toBe('not-here');
    const one = apply(away, { type: 'found', room: 'mo-fa-ta' }, T0, content);
    expect([one.gains.xp, apply(one.save, { type: 'found', room: 'mo-fa-ta' }, T0, content).refused]).toEqual([30, 'not-here']);
    const moved = run(one.save, later(0.1), { type: 'roam', room: 'ai-kou', line: '豎起耳朵' });
    expect(apply(moved, { type: 'found', room: 'ai-kou' }, later(0.1), content).gains.xp).toBe(15);
    const w = run(s, T0, { type: 'work', source: '議事廳', events: ['taskDone', 'taskDone', 'taskDone'] }, { type: 'work', source: '書房', events: ['taskDone'] });
    expect([w.sylvie.knightXp, w.dragon.xp, w.workXpLog.length]).toEqual([60, 0, 1]);
  });
  test('等級換算與少年龍條件臨界', () => {
    expect([levelOf(0), levelOf(xpAt(10) - 1), levelOf(xpAt(10))]).toEqual([1, 9, 10]);
    const ready = structuredClone(s);
    ready.dragon.xp = xpAt(10);
    ready.progress.subjects.math = { answered: 30, correct: 18, mastery: 0, unitsDone: [] };
    expect(nextStage(ready)?.ready).toBe(true);
    expect(run(ready, T0, { type: 'evolve' }).dragon.stage).toBe('juvenile');
    ready.progress.subjects.math.correct = 17;
    expect(nextStage(ready)?.ready).toBe(false);
  });
});

describe('edge：寫入', () => {
  const make = () => {
    const box: { v: unknown; fail: number; ghost: boolean } = { v: null, fail: 0, ghost: false };
    const backend: Backend = {
      where: 'device', read: async () => box.v, remove: async () => { box.v = null; },
      write: async (_, d) => { if (box.ghost) { box.ghost = false; box.v = d; throw new Error('逾時'); } if (box.fail-- > 0) throw new Error('斷線'); box.v = JSON.parse(JSON.stringify(d)); },
    };
    let tick = 0;
    const open = (s: SaveData) => new Book(backend, 0, s, content, () => {}, () => new Date(T0.getTime() + tick++), 60_000);
    return { box, open };
  };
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
  test('同一批重送不重複給獎勵；前端不能送排程專用動作；沒有存檔要先開檔', () => {
    const batch: Batch = { id: 'b1', actions: [{ type: 'win', foe: 'ox' }, { type: 'evolve' }], fresh: { name: '測試', grade: 3 } };
    const one = settleBatch(null, batch, T0, content), two = settleBatch(one.save, batch, T0, content);
    expect([one.save.dragon.xp, one.save.sync.rev, one.refused]).toEqual([30, 1, [null, 'not-ready']]);
    expect(two.save).toEqual(one.save);
    for (const actions of [[{ type: 'work', source: 'x', events: ['taskDone'] }], [{ type: 'roam', room: 'ai-kou', line: 'x' }], [{ type: 'win' }]]) expect(() => settleBatch(s, { id: 'x', actions }, T0, content)).toThrow();
    expect(() => settleBatch(null, { id: 'x', actions: [] }, T0, content)).toThrow('找不到');
  });
  test('排程與孩子同時改存檔不衝突；逾時重送不漏也不重複', async () => {
    let row: unknown = null, lost = true;
    const backend: Backend = { where: 'cloud', read: async () => row, write: async () => { throw new Error('不該整份寫入'); }, remove: async () => {},
      send: async (_, b) => { row = JSON.parse(JSON.stringify(settleBatch(row, b, T0, content).save)); if (lost) { lost = false; throw new Error('逾時'); } return row; } };
    const book = new Book(backend, 0, s, content, () => {}, () => T0, 60_000);
    book.act({ type: 'win', foe: 'ox' }); await book.flush();
    expect(book.state).toBe('failed');
    row = roamTick(row, later(0.5), content, () => 0.5);
    book.act({ type: 'feed' }); await book.flush(); await book.flush();
    const end = parseSave(row);
    expect([book.state, end.dragon.xp, berries(end), end.dragon.location === s.dragon.location]).toEqual(['saved', 35, 4, false]);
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
