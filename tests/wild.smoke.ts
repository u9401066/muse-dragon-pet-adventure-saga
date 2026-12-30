/** Smoke：野外的失名者——住哪裡、像真的什麼、存檔和獎勵（docs/release-0.8.md） */
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { gentleText } from '../assets/gentle/display.ts';
import approved from '../docs/foe-new14.json';
import { graph, reach } from '../scripts/modules.ts';
import hauntsJson from '../src/content/haunts.json';
import notesJson from '../src/content/foe-notes.json';
import { hauntFileSchema, originFileSchema, PLACES } from '../src/content/haunts.ts';
import sitesJson from '../src/content/sites.json';
import { clueOf, NAME_ROW, newDuel, opening } from '../src/engine/duel.ts';
import { AIR_XP } from '../src/engine/growth.ts';
import { fitted, fresh, TUNE } from '../src/engine/roam/index.ts';
import { habitatAt } from '../src/engine/landform/ecology.ts';
import { HAUNT_IDS, HAUNTS, hauntAt } from '../src/engine/roam/habitat.ts';
import { siteOf, tails } from '../src/engine/truth.ts';
import { apply, countOf, type Content, type GameAction } from '../src/save/actions.ts';
import { flawsOf, parseSave, saveSchema } from '../src/save/schema.ts';
import { settleBatch } from '../src/save/server.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import '../src/ui/packs-all.ts';
import { content, foeById, foes, itemById } from '../src/ui/content.ts';
import { iconOf } from '../src/ui/item-art.ts';
import { FoeBook } from '../src/ui/FoeBook.tsx';
import { FoeOrigin } from '../src/ui/FoeOrigin.tsx';
import { practising, prizeOf } from '../src/ui/flow.ts';
import { realm } from '../src/ui/realm.ts';
import { born, castFor, kinds, namedAtHome, pairs } from '../src/ui/wild.ts';

const { roamers } = hauntFileSchema.parse(hauntsJson), { origins } = originFileSchema.parse(notesJson);
const DAY = new Date('2026-12-28T04:00:00Z'), NEXT = new Date('2026-12-29T04:00:00Z');
/** 真名八個字的，第一次復名和每天第一次練習的氣息加倍 */
const DEEP = foeById('stone-ox').inscription.length === NAME_ROW * 2 ? 2 : 1;
const OX = 'stone-ox', CRAB = 'net-crab', HOME: [number, number] = [600.04, 812.26];
const DUCK = 'decoy-duck';
/** 照順序做；每一件都要做得成 */
function run(save: SaveData, acts: readonly GameAction[], now = DAY, c: Content = content) {
  const all = acts.map((a) => { const r = apply(save, a, now, c); expect(r.refused).toBeNull(); save = r.save; return r.gains; });
  return { save, all, last: all.at(-1)! };
}
const kid = (grade: SaveData['player']['grade'] = 3) => defaultSave('小玩家', grade, DAY);
const road = (foe: string, more: Partial<Extract<GameAction, { type: 'win' }>> = {}): GameAction => ({ type: 'win', foe, road: true, at: HOME, ...more });
/** 每題都不一樣的現場出題：難度二，平常給 10 點、1 枚 */
const made: Content = { ...content, question: (id) => (id.startsWith('m3-gen-') ? { subject: 'math', difficulty: 2, answer: 0 } : content.question(id)) };
const right = (n: number, more: object = { road: true }): GameAction => ({ type: 'answer', id: `m3-gen-${n}`, choice: 0, ...more });
const rights = (from: number, to: number, more?: object) => Array.from({ length: to - from + 1 }, (_, i) => right(from + i, more));

describe('住哪裡', () => {
  test('三十五種都能遇到，六組同行的都到齊了', () => {
    expect(roamers).toHaveLength(35); expect(roamers.filter((r) => r.born)).toHaveLength(14);
    expect(roamers.filter((r) => r.wait)).toEqual([]);
    expect(kinds.map((k) => k.id)).toEqual(roamers.map((r) => r.id));
    expect(pairs).toHaveLength(6);
    expect(content.wild!(OX)).toEqual({ born: false }); expect(content.wild!('star-hound')).toBeUndefined();
    expect(content.wild!(DUCK)).toEqual({ born: true });
  });
  test('棲地代號和程式認得的是同一套，地圖上真的量得到', () => {
    expect([...HAUNT_IDS].sort()).toEqual([...PLACES].sort());
    const r = realm(), seen = new Set<string>();
    for (let x = 4; x < 1200; x += 8) for (let y = 4; y < 1680; y += 8) seen.add(hauntAt(r, x, y));
    expect(HAUNT_IDS.filter((id) => !seen.has(id)).map((id) => HAUNTS[id].name)).toEqual([]);
    // 每個地方都有人住
    expect(PLACES.filter((p) => !roamers.some((k) => k.haunts[p]))).toEqual([]);
  });
  test('高山碎石、草澤、泥灘、沙丘、河道淤沙和雨溝都有自己的失名者，不會掉回丘陵或平原', () => {
    const r = realm(), step = r.faded, want = { alpine: ['2'], scrub: ['2'], marsh: ['10'], mudflat: ['10', '11'], silt: ['9c'], badland: ['9c'], dune: ['8c'] } as const;
    const seen = new Map<string, Set<string>>(), over = new Set(['9b', '13', '14', '16']);
    try {
      r.retreat(4);
      for (let x = 3; x < 1200; x += 3) for (let y = 3; y < 1680; y += 3) {
        if (!r.isLand(x, y)) continue;
        const id = habitatAt(r, x, y).id; if (!(id in want)) continue;
        const haunt = hauntAt(r, x, y); if (over.has(haunt)) continue;
        seen.set(id, (seen.get(id) ?? new Set()).add(haunt));
      }
      for (const [id, at] of Object.entries(want)) { expect([id, [...seen.get(id) ?? []].sort()]).toEqual([id, [...at]]); for (const h of at) expect(HAUNTS[h].on as readonly string[]).toContain(id); }
    } finally { r.retreat(step); }
  });
  test('第一次見面留給故事：剛開始只有開局種，故事裡見過的才加進來', () => {
    const at = (grade: SaveData['player']['grade'], more: Partial<SaveData['progress']> = {}) => { const s = kid(grade); return castFor({ ...s, progress: { ...s.progress, ...more } }).kinds.filter((k) => !born(k.id)).map((k) => k.id).sort(); };
    expect(at(3)).toEqual(['old-treant', 'parchment-wyvern']);
    expect(at(5)).toEqual(['grain-measure', 'loose-page', 'old-treant', 'parchment-wyvern']);
    expect(at(3, { restored: [OX, 'star-hound'], losses: { [CRAB]: { times: 1, kept: 0 } } })).toEqual([CRAB, 'old-treant', 'parchment-wyvern', OX].sort());
    // 年級還沒到的，見過也不出來
    expect(at(3, { restored: ['hollow-armor'] })).toEqual(['old-treant', 'parchment-wyvern']);
  });
});

describe('牠像真的什麼', () => {
  test('現有的每一種和十四種新的都有一則；來源的網站都有名字，看起來不會一樣', () => {
    expect(origins.map((o) => o.id).sort()).toEqual(foes.map((f) => f.id).sort());
    const { sites } = sitesJson;
    for (const o of origins) {
      const urls = o.sources.map((s) => s.url), more = tails(urls, sites), names = urls.map((u, i) => { const s = siteOf(u, sites); return `${s?.name}${s?.lang}${more[i]}`; });
      expect(urls.filter((u) => !siteOf(u, sites))).toEqual([]); expect([o.id, new Set(names).size]).toEqual([o.id, names.length]);
      // 寫的語言和登記的一樣，離開前才說得對
      expect(o.sources.map((s) => [s.url, siteOf(s.url, sites)?.lang])).toEqual(o.sources.map((s) => [s.url, s.lang]));
    }
  });
  test('喚回過的才看得到，輸過的只有交手線索；文字照安心顯示換', () => {
    const ox = origins.find((o) => o.id === OX)!, slip = renderToStaticMarkup(h(FoeOrigin, { id: OX }));
    expect(slip).toContain('牠像真的什麼'); expect(slip).toContain(gentleText(ox.note).slice(0, 20)); expect(slip).toContain('這是真的嗎？');
    const page = readFileSync('src/ui/FoeBook.tsx', 'utf-8');
    expect(page).toMatch(/\{named && <>.*<Origin id=\{foe\.id\} \/><\/>\}/);
    // 還沒翻開以前，什麼都不先說
    const s = kid(); s.progress.restored = [OX];
    expect(renderToStaticMarkup(h(FoeBook, { progress: s.progress }))).not.toContain('牠像真的什麼');
  });
  test('打開網頁不必等：住處和小註都不在一開始就下載的那一份裡', () => {
    // 只跟著一開頭就要的引用走，按了才下載的 import() 不算
    const files = graph(), scan = { ts: new Bun.Transpiler({ loader: 'ts' }), tsx: new Bun.Transpiler({ loader: 'tsx' }) };
    const first = new Map([...files.keys()].filter((f) => /\.tsx?$/.test(f)).map((f) => [f, scan[f.endsWith('x') ? 'tsx' : 'ts'].scanImports(readFileSync(f, 'utf-8').replace(/^#!.*/, '')).filter((i) => i.kind === 'import-statement' && i.path.startsWith('.')).map((i) => join(dirname(f), i.path))]));
    const eager = reach(first, ['src/ui/main-packs.ts']);
    expect(eager.has('src/save/actions.ts')).toBe(true);
    expect([...eager].filter((f) => /content\/(haunts|foe-notes)|ui\/(wild\.ts|FoeOrigin)|roam\/(habitat|index|roam)/.test(f))).toEqual([]);
    const users = [...files.keys()].filter((f) => f.startsWith('src/') && /(foe-notes|haunts)\.json'/.test(readFileSync(f, 'utf-8'))).sort();
    expect(users).toEqual(['src/ui/FoeOrigin.tsx', 'src/ui/wild.ts']);
    expect(readFileSync('src/ui/FoeBook.tsx', 'utf-8')).not.toMatch(/^import .*FoeOrigin/m);
  });
});

describe('存檔', () => {
  const old = readdirSync('dev-saves/legacy').filter((f) => f.endsWith('.json')).map((f) => `legacy/${f}`).concat('midgame.json', 'guest.json', 'newbie.json');
  for (const f of old) test(`${f}：保留野外紀錄，還沒有的從零開始`, () => {
    const raw = JSON.parse(readFileSync(`dev-saves/${f}`, 'utf-8')) as { progress: Partial<SaveData['progress']>; daily?: Partial<SaveData['daily']> };
    // 0.8.0 起，出版版存檔已經有野外紀錄。v1 等是更早的格式範例。
    if (f.startsWith('legacy/')) {
      const early = /^legacy\/(v|0\.[0-7]\.)/.test(f);
      expect(Object.hasOwn(raw.progress, 'settled')).toBe(!early);
      expect(Object.hasOwn(raw.daily ?? {}, 'wild')).toBe(!early);
    }
    const settled = structuredClone(raw.progress.settled ?? {}), wild = structuredClone(raw.daily?.wild ?? fresh());
    const save = parseSave(raw);
    expect(save.progress.settled).toEqual(settled); expect(save.daily.wild).toEqual(wild); expect(flawsOf(save)).toEqual([]);
    // 新增一位住客不會改掉其他紀錄
    expect(run(save, [road(OX)]).save.progress.settled).toEqual({ ...settled, [OX]: { at: [600, 812.3], on: '2026-12-28', wet: false } });
  });
  test('存進去再讀出來一樣；少一格的補預設，多一格的不擋', () => {
    const { save } = run(kid(), [road(OX), road('prow-siren', { at: [100, 900], wet: true }), { type: 'lose', foe: OX, back: 0, road: true }]);
    expect(parseSave(JSON.parse(JSON.stringify(save)))).toEqual(save);
    const raw = JSON.parse(JSON.stringify(save)) as { daily: { wild: object }; progress: { settled: Record<string, object> } };
    raw.daily.wild = { right: 7, later: 1 }; raw.progress.settled = { [OX]: { at: [1, 2], on: '2026-12-01', later: true } };
    const back = parseSave(raw);
    expect(back.daily.wild).toEqual({ ...fresh(), right: 7 }); expect(back.progress.settled).toEqual({ [OX]: { at: [1, 2], on: '2026-12-01', wet: false } });
  });
  test('退回舊版再回來：舊版會丟掉不認得的格子，別的進度都還在', () => {
    const { save } = run(kid(), [{ type: 'win', foe: OX }, road(CRAB)]);
    // 舊版的 schema 不認得這兩格，讀進來就拿掉，存回去就沒有了
    const { settled: _, ...progress } = save.progress, { wild: __, ...daily } = save.daily, back = saveSchema.parse(JSON.parse(JSON.stringify({ ...save, progress, daily })));
    expect(back).toEqual({ ...save, progress: { ...save.progress, settled: {} }, daily: { ...save.daily, wild: fresh() } });
  });
  test('換日整份重設；住下來的不會不見', () => {
    const { save } = run(kid(), [...rights(1, 5), road(OX), { type: 'lose', foe: OX, back: 0, road: true }, { type: 'lose', foe: OX, back: 0, road: true }, { type: 'ease', pick: 'small' }], DAY, made);
    expect(save.daily.wild).toEqual({ right: 5, wins: 1, lost: 2, easy: true, calm: false });
    const next = run(save, [{ type: 'pet' }], NEXT).save;
    expect(next.daily.wild).toEqual(fresh()); expect(next.progress.settled).toEqual(save.progress.settled);
  });
  test('伺服器照同一套結算：帶記號的收得下，同一批重送不多給，亂寫的整批退回', () => {
    const actions = [right(1), { type: 'hand', id: '沒有這題', text: '3', duel: true, practice: true }, road(CRAB, { wet: true }), { type: 'win', foe: CRAB, practice: true }, { type: 'lose', foe: OX, back: 0.5, road: true }, { type: 'lose', foe: OX, back: 0.5 }, { type: 'ember' }, { type: 'kindle' }] as const;
    const one = settleBatch(kid(), { id: 'b1', actions }, DAY, made), two = settleBatch(JSON.parse(JSON.stringify(one.save)), { id: 'b1', actions }, DAY, made);
    expect(one.refused).toEqual([null, 'unknown', null, null, null, null, null, null]); expect(two.save).toEqual(one.save);
    expect(one.save.daily.wild).toEqual({ ...fresh(), right: 1, wins: 1, lost: 1 }); expect(one.save.progress.settled[CRAB]).toEqual({ at: [600, 812.3], on: '2026-12-28', wet: true });
    for (const bad of [{ type: 'win', foe: OX, road: false }, { type: 'win', foe: OX, road: true, at: [1] }, { type: 'answer', id: 'x', choice: 0, practice: 1 }, { type: 'ease', pick: 'all' }]) expect(() => settleBatch(kid(), { id: 'b2', actions: [bad] }, DAY, made)).toThrow();
  });
});

describe('獎勵：野外和練習算同一個數字', () => {
  test('答對 40 題全額，到 80 題一半，再來四分之一；第 41 題說一次', () => {
    const { save, all } = run(kid(), rights(1, 82), DAY, made), at = (n: number) => { const { xp, coins, tired } = all[n - 1]!; return [xp, coins, !!tired]; };
    expect([at(1), at(40), at(41), at(42), at(80), at(81)]).toEqual([[10, 1, false], [10, 1, false], [5, 0, true], [5, 0, false], [5, 0, false], [2, 0, false]]);
    expect(save.daily.wild.right).toBe(82); expect(save.progress.subjects.math.correct).toBe(82);
  });
  test('兩邊輪著答也躲不掉；動手題一樣算；故事和課業的題不算、也不打折', () => {
    const { save } = run(kid(), [...rights(1, 20), ...rights(21, 40, { practice: true })], DAY, made);
    expect(run(save, [right(41, { practice: true })], DAY, made).last).toMatchObject({ xp: 5, coins: 0, tired: true });
    expect(run(save, [right(42, {})], DAY, made)).toMatchObject({ last: { xp: 10, coins: 1 }, save: { daily: { wild: { right: 40 } } } });
    const hand: Content = { ...made, question: () => ({ subject: 'math', difficulty: 2, answer: 0, judge: (t) => t === '3' }) }, drew = (more: object): GameAction => ({ type: 'hand', id: 'm3-gen-h', text: '3', ...more });
    expect(run(save, [drew({ duel: true, practice: true })], DAY, hand)).toMatchObject({ last: { xp: 5, coins: 0 }, save: { daily: { wild: { right: 41 } } } });
    // 學科練習本來就不給經驗，不會用掉野外的份
    expect(run(save, [drew({ road: true })], DAY, hand)).toMatchObject({ last: { xp: 0, coins: 0 }, save: { daily: { wild: { right: 40 } } } });
  });
  test('答錯不算；看過的題照原本的折扣再打折，至少 1 點，也不會多給銅幣', () => {
    const { save, last } = run(kid(), [{ type: 'answer', id: 'm3-gen-1', choice: 1, road: true }], DAY, made);
    expect(last.xp).toBe(0); expect(save.daily.wild.right).toBe(0); expect(save.progress.wrongBook).toEqual(['m3-gen-1']);
    const easy: Content = { ...made, question: () => ({ subject: 'math', difficulty: 1, answer: 0 }) }, same: GameAction = { type: 'answer', id: 'q-1', choice: 0, road: true };
    expect(run(kid(), [same, same, same, same], DAY, easy).all.map((g) => [g.xp, g.coins])).toEqual([[5, 1], [2, 0], [1, 0], [1, 0]]);
  });
  test('氣息：3 場 10、到 10 場 5、到 20 場 2、再來 1；練習第二次起一起算', () => {
    const { all, save } = run(kid(), Array.from({ length: 21 }, () => road(OX))), air = (n: number) => all[n - 1]!.air!.xp;
    expect([1, 3, 4, 10, 11, 20, 21].map(air)).toEqual([10, 10, 5, 5, 2, 2, 1]);
    // 只給氣息，不當成故事裡的第一次
    expect(all.every((g) => !g.xp && !g.coins && !g.berries && !g.items.length)).toBe(true); expect(save.progress.restored).toEqual([]);
    const pal: GameAction = { type: 'win', foe: OX, practice: true };
    const mixed = run(kid(), [road(OX), pal, pal, road(OX), pal]);
    expect(mixed.all.map((g) => g.air!.xp)).toEqual([10, AIR_XP.practice * DEEP, 10, 10, 5]); expect(mixed.save.daily.wild.wins).toBe(4);
  });
  test('重開遊戲不會重算', () => {
    let save = run(kid(), [...rights(1, 40), road(OX), road(OX), road(OX)], DAY, made).save;
    save = parseSave(JSON.parse(JSON.stringify(save)));
    expect(run(save, [right(41), road(OX)], DAY, made).all.map((g) => [g.xp, g.air?.xp])).toEqual([[5, undefined], [0, 5]]);
  });
  test('每一種只有第一隻住下來，後來的不搬家；住處不在地圖上的不收', () => {
    const { save } = run(kid(), [road(OX), road(OX, { at: [300, 300] }), road(CRAB, { at: [310, 300] })]);
    expect(Object.entries(save.progress.settled).map(([id, s]) => [id, s.at])).toEqual([[OX, [600, 812.3]], [CRAB, [310, 300]]]);
    for (const bad of [road(OX, { at: [-1, 5] }), road(OX, { at: [5, Number.NaN] }), road('star-hound'), road('沒有這種'), road(OX, { practice: true })]) expect(apply(save, bad, DAY, content)).toMatchObject({ refused: 'unknown', save });
  });
  test('故事裡分段打的那一場照舊：10 點，不算場數，也不住下來', () => {
    const { save, last } = run(kid(), [{ type: 'win', foe: OX, road: true }]);
    expect(last.air!.xp).toBe(AIR_XP.road); expect(save.daily.wild).toEqual(fresh()); expect(save.progress.settled).toEqual({});
  });
});

describe('只在野外遇見的新種', () => {
  test('十四種對手的破綻和各自的提示一致，蓄力、大招和出招後也算', () => {
    expect(approved.notes.map((n) => n.id).sort()).toEqual(kinds.filter((k) => born(k.id)).map((k) => k.id).sort());
    for (const { id, flaw } of approved.notes) {
      const foe = foeById(id), duel = newDuel(foe.hp);
      expect(clueOf(id)).toBe(flaw.text);
      let opened = false;
      for (let turn = 0; turn <= 2 * foe.period; turn++) for (const streak of [0, 1, 2]) for (const shield of [false, true]) {
        const d = { ...duel, turn, streak, shield };
        const actual = opening(d, foe), model = opening(d, { id: flaw.sameRuleAs, period: foe.period });
        expect([actual?.effect, actual?.amount]).toEqual([model?.effect, model?.amount]);
        if (actual) opened = true;
      }
      expect(opened).toBe(true);
    }
  });
  test('年級到了才相遇，喚名後記得住處，練習和首次獎勵分開算', () => {
    for (const { id, from } of roamers.filter((r) => r.born)) {
      const foe = foeById(id), grade = from as SaveData['player']['grade'];
      expect(castFor(kid(grade)).kinds.map((k) => k.id)).toContain(id);
      if (from > 3) expect(castFor(kid((from - 1) as typeof grade)).kinds.map((k) => k.id)).not.toContain(id);
      const material = itemById(content.leaves!(id)!)!;
      expect(material).toMatchObject({ kind: 'material', from: foe.kind });
      expect(iconOf(material)).toEndWith('.webp');
      const first = run(kid(grade), [road(id)]);
      expect(first.last).toMatchObject({ xp: 10 * foe.level, coins: 5 * foe.level, items: [material.id], air: { xp: AIR_XP.first } });
      const back = parseSave(JSON.parse(JSON.stringify(first.save)));
      expect(back.progress.settled[id]).toBeDefined();
      expect(back.progress.restored).toEqual([id]);
      const pal: GameAction = { type: 'win', foe: id, practice: true };
      const practice = run(back, [pal, pal]);
      expect(practice.all[0]).toMatchObject({ coins: 5, xp: 0, items: [material.id], air: { xp: AIR_XP.practice } });
      expect(practice.last).toMatchObject({ coins: 0, xp: 0, items: [] });
    }
  });
  test('第一次照正式的復名給一次；之後和別種一樣，隔天也不再給', () => {
    const first = run(kid(), [road(DUCK)], DAY);
    expect(first.last).toMatchObject({ xp: 30, coins: 15, items: [content.leaves!(DUCK)!], air: { xp: AIR_XP.first } }); expect(first.last.berries).toBeGreaterThanOrEqual(2);
    expect(first.save.progress.restored).toEqual([DUCK]); expect(first.save.progress.settled[DUCK]).toBeDefined(); expect(first.save.daily.wild.wins).toBe(1);
    for (const day of [DAY, NEXT]) { const again = run(first.save, [road(DUCK)], day); expect(again.last).toMatchObject({ xp: 0, coins: 0, items: [], air: { xp: 10 } }); expect(again.save.progress.restored).toEqual([DUCK]); }
  });
  test('喚回幾種只數故事和鎮上的，對手才不會突然變難', () => {
    expect(namedAtHome([OX, CRAB, ...kinds.filter((k) => born(k.id)).map((k) => k.id)])).toBe(2);
    const ox = foeById(OX);
    expect(fitted(ox, 3, 2)).toMatchObject({ hp: Math.min(ox.hp, TUNE.might.usual.hp), power: Math.min(ox.power, TUNE.might.usual.power) });
  });
});

describe('找牠練習', () => {
  const pal: GameAction = { type: 'win', foe: OX, practice: true };
  test('住下來的可以練習，不會用掉故事裡的第一次；圖鑑和落敗紀錄都不動', () => {
    const lost: GameAction = { type: 'lose', foe: OX, back: 0.9 }, { save, last } = run(kid(), [lost, road(OX), pal]);
    expect(last).toMatchObject({ berries: 1, coins: 5, xp: 0, items: [content.leaves!(OX)!], air: { xp: AIR_XP.practice * DEEP } });
    expect(save.progress.restored).toEqual([]); expect(save.progress.losses[OX]).toMatchObject({ times: 1 });
    expect(run(save, [{ type: 'win', foe: OX }]).last.air!.xp).toBe(AIR_XP.first * DEEP);
  });
  test('一天只給一次，在龍巢練過就不再給；沒見過的不能練', () => {
    const { save } = run(kid(), [{ type: 'win', foe: OX }, road(OX), pal]);
    for (const s of [run(save, [pal]), run(run(kid(), [{ type: 'win', foe: OX }, { type: 'win', foe: OX }]).save, [pal])]) expect(s.last).toMatchObject({ berries: 0, coins: 0, items: [] });
    expect(countOf(run(save, [pal], NEXT).save, 'star-berry')).toBeGreaterThan(countOf(save, 'star-berry'));
    expect(apply(kid(), pal, DAY, content).refused).toBe('unknown');
  });
  test('龍巢的「找夥伴練習」有帶記號，鎮上和故事裡的沒有', () => {
    const nest = { foe: OX, object: null, next: null, script: null };
    expect(practising(nest)).toBe(true); expect(prizeOf(nest)).toEqual(pal);
    for (const f of [{ ...nest, object: 'ox' }, { ...nest, script: 'q3-x' }, { ...nest, curse: 'x' }]) expect(practising(f)).toBe(false);
  });
});

describe('輸了', () => {
  const lose: GameAction = { type: 'lose', foe: OX, back: 0.9, road: true };
  test('只記今天連輸幾場，不混進故事的紀錄；贏一場歸零', () => {
    const { save } = run(kid(), [lose, lose]);
    expect(save.daily.wild.lost).toBe(2); expect(save.progress.losses).toEqual({});
    expect(run(save, [{ type: 'ease', pick: 'small' }, road(OX)]).save.daily.wild).toEqual({ ...fresh(), wins: 1 });
  });
  test('連輸兩場才能選小一點的，三場才能請牠們先別過來；進了下一座城鎮就恢復', () => {
    const one = run(kid(), [lose]).save, two = run(one, [lose]).save, three = run(two, [lose]).save;
    expect([one, two, three].map((s) => (['small', 'truce'] as const).map((pick) => apply(s, { type: 'ease', pick }, DAY, content).refused))).toEqual([['not-ready', 'not-ready'], [null, 'not-ready'], [null, null]]);
    const walk = (zone: string): GameAction => ({ type: 'move', zone, at: [10, 10] }), calm = (s: SaveData) => s.daily.wild.calm;
    const out = run(three, [walk('kingdom'), { type: 'ease', pick: 'truce' }]).save;
    expect([calm(out), calm(run(out, [walk('kingdom')]).save), calm(run(out, [walk('millstone')]).save)]).toEqual([true, true, false]);
    // 在城裡的營火邊選的，出了城還算
    expect(calm(run(three, [walk('kingdom'), walk('millstone'), { type: 'ease', pick: 'truce' }, walk('millstone'), walk('kingdom')]).save)).toBe(true);
  });
  test('選了「先別讓牠們過來」再從營火邊回城：出了城還算，下次自己走進城才恢復；伺服器也收', () => {
    const walk = (zone: string, more = {}): GameAction => ({ type: 'move', zone, at: [10, 10], ...more }), calm = (s: SaveData) => s.daily.wild.calm;
    const home = walk('millstone', { rest: true }), out = run(kid(), [lose, lose, lose, walk('kingdom'), { type: 'ease', pick: 'truce' }, home, walk('millstone'), walk('kingdom')]).save;
    expect([calm(out), out.player.mapPos?.zone, calm(run(out, [walk('millstone')]).save)]).toEqual([true, 'kingdom', false]);
    expect(out.daily.wild.lost).toBe(3);
    const picked = run(kid(), [lose, lose, lose, walk('kingdom'), { type: 'ease', pick: 'truce' }]).save, sent = settleBatch(picked, { id: 'b1', actions: [home, walk('kingdom')] }, DAY, made);
    expect([sent.refused, calm(sent.save)]).toEqual([[null, null], true]);
  });
});
