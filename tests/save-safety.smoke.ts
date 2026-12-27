/** 存檔安全：寫錯一格不會毀掉整本、舊頁面不蓋過新存檔、存不進去要說、各版本的舊存檔都讀得進來（docs/save-vault.md） */
import { afterEach, describe, expect, spyOn, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { levelOf } from '../src/engine/growth.ts';
import { stepOf } from '../src/engine/quest.ts';
import { beatNow, placeOf, retell } from '../src/engine/retell.ts';
import { mayMark } from '../src/engine/trigger.ts';
import { packSave, unpackSave } from '../src/save/carry.ts';
import { Book, type Backend } from '../src/save/book.ts';
import type { Content } from '../src/save/actions.ts';
import { EDITION, newer } from '../src/save/edition.ts';
import { flawsOf, parseSave, tagOf } from '../src/save/schema.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { crops, quests, scriptOf, tales, zones } from '../src/ui/content.ts';
import { Recap } from '../src/ui/Recap.tsx';
import { Conflict } from '../src/ui/Sheets.tsx';
import { helloFrom, passingBy, recapDue } from '../src/ui/welcome.ts';
import '../src/ui/packs-all.ts';

const none: Content = { question: () => undefined, foe: () => undefined, ending: () => undefined, item: () => undefined, shop: () => undefined, chest: () => undefined, haggle: () => ({ id: 'h', band: 'low', says: 'Hi', prompt: '？', choices: ['a', 'b'], answer: 1, explanation: '。' }) };
const T0 = Date.UTC(2026, 11, 24, 12);
type Loose = Record<string, unknown>;
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
/** 每一種欄位都有東西的一本書 */
function full(): SaveData {
  const s = defaultSave('測試', 5, new Date(T0));
  Object.assign(s.player, { mapPos: { zone: 'everlight', at: [120, 80] } });
  Object.assign(s.dragon, { breaths: ['fire'], essence: { fire: 3 }, hearts: { fire: 1 }, forms: ['ember'], arts: ['a'], foundSince: '2026-12-24T12:00:00Z' });
  s.sylvie.skills.push('count-beats');
  Object.assign(s.progress, {
    dailyStudy: [{ date: '2026-12-24', answered: 3, correct: 2 }], lampBase: { grade: 5, count: 1 }, questsDone: ['a'], mapUnlocked: ['a'], wrongBook: ['m-g3-1'], units: { u: { n: 2, ok: 1, run: '10' } },
    review: { q: { step: 1, due: '2026-12-25' } }, seen: { q: 1 }, story: { t: { beat: 1, at: 'n1', ending: null, turns: ['n1'], again: { beat: 0, at: 'n0', turns: ['x'], flags: ['f'] } } }, endings: { t: ['e'] },
    flags: ['f'], restored: ['stone-ox'], surveyed: ['p'], walked: [[1, 2]], explored: { z: [[3, 4]] }, roads: { r: { x: 1, off: 0, max: 2, depths: Array(10).fill(0) } }, marks: { m: { q: 1, y: 2 } }, talks: { k: '' },
    opened: ['z/o'], plots: { z: { crop: 'c', from: 1 } }, grown: { c: 1 }, helped: { z: 1 }, chores: { c: { times: 1, from: 2 } }, lifted: ['i'], tempered: { i: 2 }, losses: { ox: { times: 1, kept: 0.2 } },
    trials: { fire: { layer: 1, won: 0, last: '' } }, breathed: { fire: '2026-12-24' }, tracked: 't',
  });
  s.equipment.weapon = 'blade'; s.nest.push('nest-a');
  s.visitorLog.push({ nickname: '訪客', action: 'pet', at: '2026-12-24' }); s.workXpLog.push({ date: '2026-12-24', source: '議事廳', xp: 1 });
  s.daily.practiced.push('math'); s.sync.batches.push('b'); s.sync.book = 'abc123';
  return s;
}
function shelf(start: unknown = null, keepsAside = true) {
  const box = { v: start, fail: 0, writes: 0, aside: [] as unknown[] };
  const backend: Backend = {
    where: 'device', read: async () => box.v, remove: async () => { box.v = null; },
    write: async (_, d) => { if (box.fail-- > 0) throw new Error('滿了'); box.writes++; box.v = copy(d); },
    aside: keepsAside ? async (_, raw) => { box.aside.push(raw); } : null,
  };
  let tick = 1;
  const open = (s: SaveData) => new Book(backend, 0, s, none, () => {}, () => new Date(T0 + 1000 * tick++), 60_000);
  return { box, open };
}
let quiet = spyOn(console, 'warn');
afterEach(() => { quiet.mockRestore(); });
const hush = () => { quiet = spyOn(console, 'warn').mockImplementation(() => {}); return quiet; };

/** 每一格的位置與現在的值；清單和對照表看第一項就代表全部 */
const leaves = (v: unknown, path: (string | number)[] = []): (string | number)[][] =>
  v && typeof v === 'object' ? [path, ...Object.keys(v).flatMap((k) => leaves((v as Loose)[k], [...path, Array.isArray(v) ? Number(k) : k]))] : [path];
const put = (root: unknown, path: readonly (string | number)[], change: (old: unknown) => unknown) => {
  const last = path.at(-1)!, home = path.slice(0, -1).reduce((o, k) => (o as Loose)[k], root) as Loose;
  home[last] = change(home[last]);
};
const spoil = (old: unknown): unknown => (typeof old === 'number' ? NaN : 7);

describe('寫進去以前先檢查', () => {
  test('每一種欄位各弄壞一次：都不蓋掉上一次存好的，主控台說得出是哪一格，修好以後照樣存得進去', async () => {
    const good = full(), all = leaves(good).filter((p) => p.length > 0 && p[0] !== 'version' && !(p[0] === 'sync' && ['rev', 'updatedAt', 'app'].includes(String(p[1]))));
    expect(flawsOf(good)).toEqual([]);
    expect(all.length).toBeGreaterThan(200);
    const said = hush();
    for (const path of all) {
      const { box, open } = shelf(), book = open(copy(good));
      await book.saveNow();
      const kept = JSON.stringify(box.v), bad = copy(good);
      put(bad, path, spoil); book.save = bad; said.mockClear();
      expect([path.join('.'), await book.saveNow(), book.state, JSON.stringify(box.v) === kept]).toEqual([path.join('.'), false, 'failed', true]);
      expect(book.flaws.join()).toContain(path.join('.'));
      expect(String(said.mock.calls[0]?.[1])).toContain(path.join('.'));
      book.save = { ...copy(good), nest: ['修好了'] };
      expect([path.join('.'), await book.saveNow(), parseSave(box.v).nest, book.flaws]).toEqual([path.join('.'), true, ['修好了'], []]);
      book.close();
    }
  });
  test('存著的那一份壞了：原文先另外收好，手上這份好的照樣存得進去', async () => {
    hush();
    for (const path of leaves(full()).filter((p) => p.length > 0 && String(p[0]) !== 'version')) {
      const old = copy(full()); put(old, path, (v) => (typeof v === 'number' ? 'x' : 7));
      const { box, open } = shelf(old), book = open(full());
      expect([path.join('.'), await book.saveNow(), box.aside.length, box.aside[0] === old, parseSave(box.v).player.name]).toEqual([path.join('.'), true, 1, true, '測試']);
      await book.saveNow();
      expect(box.aside.length).toBe(1);
      book.close();
    }
    const torn = shelf('{"player":'), book = torn.open(full());
    expect([await book.saveNow(), torn.box.aside]).toEqual([true, ['{"player":']]);
    book.close();
  });
  test('原文收不好，就不蓋過去', async () => {
    hush();
    const { box, open } = shelf('{"player":', false), book = open(full());
    expect([await book.saveNow(), box.v]).toEqual([false, '{"player":']);
    book.close();
  });
});

describe('最後由哪一版寫的', () => {
  test('版本一段一段比：0.6.9 比 0.6.10 舊；沒有記的不算新', () => {
    expect([newer('0.6.10', '0.6.9'), newer('0.6.9', '0.6.10'), newer('0.6.9', '0.6.9'), newer('1.0', '0.9.9'), newer('0.7', '0.7.0'), newer('', '0.0.1'), newer('亂寫', '0.6.1')]).toEqual([true, false, false, true, false, false, false]);
  });
  test('存進去就記下這一版；舊存檔沒有這一格也讀得進來', async () => {
    const { box, open } = shelf(), old = copy(full()) as unknown as { sync: Loose };
    delete old.sync.app;
    const s = parseSave(old), book = open(s);
    expect([s.sync.app, book.state]).toEqual(['', 'saved']);
    await book.saveNow(); book.close();
    expect(parseSave(box.v).sync.app).toBe(EDITION);
  });
  test('舊頁面遇到較新的存檔：不寫入，也不自動再試；孩子決定接著寫時，較新的那一份先收好', async () => {
    const { box, open } = shelf(), book = open(full());
    await book.saveNow();
    const later = copy(box.v) as SaveData; later.sync = { ...later.sync, app: '99.0.0' }; Object.assign(later, { future: '新東西' }); box.v = later;
    book.act({ type: 'sound', on: false });
    expect([await book.saveNow(), book.state, book.stuck, box.v === later, tagOf(later).later]).toEqual([false, 'newer', false, true, true]);
    await book.goOn();
    expect([book.state, box.aside, parseSave(box.v).settings.sound, parseSave(box.v).sync.app]).toEqual(['saved', [later], false, EDITION]);
    book.close();
  });
  test('一打開就是較新的存檔，也先不寫；連格式都換了的更要擋', async () => {
    const s = full(); s.sync.app = '99.0.0';
    const { box, open } = shelf(copy(s)), book = open(s);
    book.act({ type: 'sound', on: false }); await book.flush();
    expect([book.state, box.writes]).toEqual(['newer', 0]);
    book.close();
    const four = shelf({ version: 4 }), old = four.open(full());
    expect([await old.saveNow(), old.state, four.box.v]).toEqual([false, 'newer', { version: 4 }]);
    old.close();
  });
  test('把較新的存檔搬進舊頁面，會請人先重新整理，不會默默丟掉新東西', async () => {
    const s = full(); s.sync.app = '99.0.0';
    await expect(unpackSave(await packSave(s))).rejects.toThrow('重新整理');
  });
  test('帶走的原檔，修好以後可以再搬回來', async () => {
    const s = full(); expect(await unpackSave(JSON.stringify(s))).toEqual(parseSave(copy(s)));
    hush(); await expect(unpackSave('{"player":')).rejects.toThrow('打不開');
  });
});

describe('同一格換成另一本書', () => {
  /** 分頁甲刪掉第 1 本再開新的一本，分頁乙還開著原來那本 */
  const swap = async () => {
    const { box, open } = shelf(), old = open(full());
    for (let i = 0; i < 5; i++) { old.act({ type: 'tick' }); await old.saveNow(); }
    box.v = null;
    const fresh = open(defaultSave('新書', 3, new Date(T0))); await fresh.saveNow();
    return { box, old, fresh };
  };
  test('舊分頁再存：不管 rev 誰大，都先問，新書還在；選了才蓋過去，換新書那一頁來問', async () => {
    const { box, old, fresh } = await swap();
    old.act({ type: 'sound', on: false });
    expect([await old.saveNow(), old.state, old.replaced(old.other!), old.again, parseSave(box.v).player.name, parseSave(box.v).sync.rev]).toEqual([false, 'conflict', true, false, '新書', 1]);
    await old.keepMine();
    expect([old.state, parseSave(box.v).player.name]).toEqual(['saved', '測試']);
    expect([await fresh.saveNow(), fresh.state]).toEqual([false, 'conflict']);
    // 上次答應過的不算數：又換成新書，要再問一次
    await fresh.keepMine();
    expect([await old.saveNow(), old.state]).toEqual([false, 'conflict']);
    old.close(); fresh.close();
  });
  test('答應蓋過以後一時寫不進去：再試的時候不重問', async () => {
    hush();
    const { box, old, fresh } = await swap();
    await old.saveNow(); box.fail = 1; await old.keepMine();
    expect([old.state, await old.saveNow(), parseSave(box.v).player.name]).toEqual(['failed', true, '測試']);
    old.close(); fresh.close();
  });
});

test('按「用這裡的」以前另一份又往後翻：先不蓋過去，說清楚請再選一次；紙條寫得出兩份各在哪裡、什麼時候存的', async () => {
  const { box, open } = shelf(copy(full())), mine = open(full()), theirs = open(full());
  await theirs.saveNow(); await mine.saveNow();
  const page = () => renderToStaticMarkup(h(Conflict, { book: mine, here: '石磨鎮', onOther: () => {} }));
  expect([mine.state, mine.again]).toEqual(['conflict', false]);
  expect(page()).not.toContain('請再選一次');
  expect(page()).toMatch(/這裡：\d+ 級，在石磨鎮，.*12月24日.*存的.*另一份：\d+ 級，在長明城，.*12月24日.*存的/);
  await theirs.saveNow(); await mine.keepMine();
  expect([mine.state, mine.again, parseSave(box.v).sync.rev]).toEqual(['conflict', true, 2]);
  expect(page()).toContain('另一份剛剛又往後翻了，請再選一次');
  await mine.keepMine();
  expect([mine.state, parseSave(box.v).sync.rev]).toEqual(['saved', 3]);
  mine.close(); theirs.close();
});

test('連續三次存不進去才算卡住，一存成功就解除', async () => {
  hush();
  const { box, open } = shelf(), book = open(full());
  box.fail = 3;
  const seen: boolean[] = [];
  for (let i = 0; i < 4; i++) { await book.saveNow(); seen.push(book.stuck); }
  expect([seen, book.state]).toEqual([[false, false, true, false], 'saved']);
  book.close();
});

describe('劇本改版後，停在哪裡都讀得下去', () => {
  const line = (next?: string) => ({ type: 'line' as const, speaker: '阿嬤', text: '嗯。', ...(next ? { next } : {}) }) as never;
  const script = { nodes: { a: line('b'), b: line('c'), c: line('d'), d: line() }, beats: [{ object: 'x', objective: '一', at: 'a', until: 'c' }, { object: 'y', objective: '二', at: 'c' }] as never };
  test('那一頁不見了，退回這一段的開頭；還在的照原來的位置', () => {
    expect(placeOf(script, { beat: 0, at: 'b' })).toEqual({ at: 'b', until: 'c' });
    expect(placeOf(script, { beat: 0, at: '刪掉了' })).toEqual({ at: 'a', until: 'c' });
    expect(placeOf(script, { beat: 1, at: null }, '也刪掉了')).toEqual({ at: 'c', until: undefined });
  });
  test('那一段不見了，從最後一段讀起；帶路、手札和往回看說的是同一段', () => {
    const s = { beat: 5, at: '刪掉了', ending: null, turns: [] };
    expect(placeOf(script, s)?.at).toBe('c');
    expect((stepOf('t', script.beats as { object: string }[], { story: { t: s } }))?.object).toBe('y');
    expect(retell(script, s).map((t) => t.id)).toEqual(['a', 'b']);
    // 從這裡接著記，不會被當成跳段
    expect(mayMark(s, 5)).toBe(true);
  });
  test('走完的不受影響：後來才加的段落，不會說成讀過', () => {
    const s = { beat: 1, at: null, ending: 'd', turns: [] };
    expect([beatNow(2, s), stepOf('t', script.beats, { story: { t: s } }), retell(script, s).map((t) => t.id)]).toEqual([1, undefined, ['a', 'b']]);
  });
  test('每一份正式劇本：停在刪掉的頁、超出的段，都找得到地方接著讀', () => {
    for (const id of [...zones.map((z) => z.story), ...quests.map((q) => q.questId), ...tales.map((t) => t.taleId)]) {
      const t = scriptOf(id);
      for (const beat of [...t.beats.keys(), 98]) { const spot = placeOf(t, { beat, at: '沒有這一頁' }); expect([id, beat, !!spot && !!t.nodes[spot.at]]).toEqual([id, beat, true]); }
    }
  });
});

describe('出版過的版本留下來的存檔', () => {
  const files = readdirSync('dev-saves/legacy').filter((f) => /^\d/.test(f)).sort();
  test('0.4、0.5、0.6 都有樣本', () => { for (const v of ['0.4.', '0.5.', '0.6.']) expect(files.some((f) => f.startsWith(v))).toBe(true); });
  for (const f of files) test(`${f}：讀得進來，每一項都還在，存回去不變`, async () => {
    const old = JSON.parse(readFileSync(`dev-saves/legacy/${f}`, 'utf-8')) as SaveData, s = parseSave(copy(old)), lost: string[] = [];
    const walk = (was: unknown, is: unknown, at: string): void => {
      if (was && typeof was === 'object') for (const [k, v] of Object.entries(was)) walk(v, (is as Loose | undefined)?.[k], `${at}.${k}`);
      else if (was !== is) lost.push(at);
    };
    walk(old, s, '');
    expect(lost).toEqual([]);
    expect([s.player.name, levelOf(s.dragon.xp) > 5, Object.values(s.progress.story).filter((x) => x.ending).length > 20, Object.keys(s.progress.tempered).length > 0, s.inventory.length > 10]).toEqual(['測試冒險者', true, true, true, true]);
    // 讀到一半的，現在的劇本裡還接得下去
    const half = Object.entries(s.progress.story).filter(([, x]) => !x.ending || x.again);
    expect(half.length).toBeGreaterThan(1);
    for (const [id, x] of half) expect(placeOf(scriptOf(id), x.again ?? x)?.at).toBe((x.again ?? x).at!);
    const { box, open } = shelf(copy(old)), book = open(s);
    expect([await book.saveNow(), box.aside]).toEqual([true, []]);
    book.close();
    const { sync: _a, ...kept } = parseSave(box.v), { sync: _b, ...was } = s;
    expect(kept).toEqual(was);
  });
  for (const f of files) test(`${f}：隔天打開，前情提要畫得出來`, () => {
    const s = parseSave(JSON.parse(readFileSync(`dev-saves/legacy/${f}`, 'utf-8'))), now = new Date(Date.parse(s.sync.updatedAt) + 86_400_000);
    for (const { crop } of Object.values(s.progress.plots)) expect(crops.map((c) => c.id)).toContain(crop);
    expect([recapDue(s, now), !!helloFrom(s, now)]).toEqual([true, true]);
    const news = passingBy(s, null, now), page = renderToStaticMarkup(h(Recap, { save: s, hello: helloFrom(s, now), here: null, place: '路上', next: '四處走走', onClose: () => {} }));
    expect(page).toContain('你們停在路上');
    for (const line of news) expect(page).toContain(line);
    if (Object.keys(s.progress.plots).length) expect(news[0]).toContain('可以收了');
  });
});
