/** 同一件事走過的路：世界只有現在，手札留著每一次，龍記得做過的（docs/dragon-lineage.md 第 10 節，issue #33 第十四題 C） */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { habitOf, hasAgain, marksOf, pathsOf } from '../src/engine/paths.ts';
import { changedTalk, has, stateOf } from '../src/engine/quest.ts';
import { land, retell, turnOf } from '../src/engine/retell.ts';
import { activeTraces } from '../src/engine/trace.ts';
import { apply, type GameAction } from '../src/save/actions.ts';
import { parseSave } from '../src/save/schema.ts';
import { settleBatch } from '../src/save/server.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import '../src/ui/packs-all.ts';
import { content, habits, quests, scriptOf, scripts } from '../src/ui/content.ts';
import { Paths } from '../src/ui/Paths.tsx';

const CARD = 'q5-dragon-card', KEYS = 'q5-forty-one-keys', A = 'honest-form', B = 'new-question', NOW = new Date('2026-12-26T04:00:00Z');
const copy = (s: SaveData): SaveData => parseSave(JSON.parse(JSON.stringify(s)));
/** 照畫面的做法把一篇走到 stop（不給就走完），回傳送出去的動作。pick 是選擇題選第幾個，沒寫選第一個 */
function walk(start: SaveData, id: string, pick: Record<string, number>, stop?: string): { save: SaveData; sent: GameAction[] } {
  const script = scriptOf(id), marks = marksOf(script.nodes), sent: GameAction[] = [];
  let save = start;
  const again = save.progress.story[id]?.ending ? true as const : undefined, seen = new Set<string>();
  const act = (a: GameAction) => { const r = apply(save, a, NOW, content); expect(r.refused).toBeNull(); save = r.save; sent.push(a); };
  const holds = (f: string) => (again ? hasAgain(save.progress, id, marks, f) : has(save.progress, f));
  if (again) act({ type: 'story', chapter: id, beat: 0, at: null, again });
  for (const [beat, b] of script.beats.entries()) {
    let step = land(script.nodes, b.at, b.until, holds);
    for (;;) {
      if (step.id === b.until) { act({ type: 'story', chapter: id, beat: beat + 1, at: null, turns: step.turns, again }); break; }
      act({ type: 'story', chapter: id, beat, at: step.id, turns: step.turns, again });
      if (step.id === stop) return { save, sent };
      const node = script.nodes[step.id]!;
      if (node.type === 'ending') { act({ type: 'ending', chapter: id, ending: node.endingId }); return { save, sent }; }
      if (node.type === 'choice') {
        const i = seen.has(step.id) ? node.options.length - 1 : pick[step.id] ?? 0, o = node.options[i]!;
        seen.add(step.id);
        for (const e of o.effects ?? []) if (e.kind === 'flag') act({ type: 'flag', flag: e.flag, chapter: again && id });
        const next = land(script.nodes, o.next, b.until, holds);
        step = { id: next.id, turns: [turnOf(o.next, i), ...next.turns] };
      } else step = land(script.nodes, (node as { next: string }).next, b.until, holds);
    }
  }
  throw new Error(`${id} 沒有走到結局`);
}
const first = () => copy(walk(defaultSave('測', 5, NOW), CARD, { ch01: 2, ch02: 0 }).save);
const percy = (s: SaveData) => changedTalk(quests, 'sealed-library', 'card-percy', s.progress)!.join('');
const habit = (s: SaveData) => habitOf(habits, s.progress);
/** 只有第一次走完才會動的東西 */
const purse = (s: SaveData) => [s.dragon.xp, s.player.coins, s.inventory, s.sylvie, s.progress.questsDone, s.progress.restored];

describe('A → B → A', () => {
  test('走完才換上新的結果；手札兩條都留，標出這一次；獎勵只有第一次', () => {
    const a = first(), half = walk(a, CARD, { ch01: 2, ch02: 1 }, 'h01').save, b = walk(a, CARD, { ch01: 2, ch02: 1 }).save, a2 = walk(b, CARD, { ch01: 2, ch02: 0 }).save;
    expect([a, half, b, a2].map((s) => s.progress.story[CARD]!.ending)).toEqual([A, A, B, A]);
    // 還沒走完：鎮上的人、旗標、手札、往回看、龍都照舊
    expect([percy(half), habit(half), half.progress.flags, half.progress.endings]).toEqual([percy(a), habit(a), a.progress.flags, a.progress.endings]);
    expect([stateOf(quests.find((q) => q.questId === CARD)!, half.progress), half.progress.story[CARD]!.turns]).toEqual(['done', a.progress.story[CARD]!.turns]);
    expect(copy(half).progress.story[CARD]!.again).toMatchObject({ beat: 2, at: 'h01', flags: [] });
    // 走完：旗標跟著換，不會兩邊都亮
    expect([a, b, a2].map((s) => s.progress.flags.includes('card-honest'))).toEqual([true, false, true]);
    expect(percy(b)).not.toBe(percy(a)); expect(percy(a2)).toBe(percy(a));
    expect(pathsOf(b.progress, CARD)).toEqual([{ ending: A, now: false }, { ending: B, now: true }]);
    expect(pathsOf(a2.progress, CARD)).toEqual([{ ending: A, now: true }, { ending: B, now: false }]);
    expect(retell(scriptOf(CARD), b.progress.story[CARD]).at(-1)!.id).toBe('end-b');
    expect(a2.progress.story[CARD]!.again).toBeUndefined();
    for (const s of [half, b, a2]) expect(purse(s)).toEqual(purse(a));
    expect(Object.keys(copy(a2).progress.endings)).toEqual([CARD]);
  });
  test('痕跡跟著現在的結局，互斥的兩樣東西不會同時擺出來', async () => {
    const { traces } = await Bun.file('src/content/traces/sealed-library.json').json() as { traces: { id: string; from: string; ending?: string }[] };
    const shown = (s: SaveData) => activeTraces({ traces }, s.progress, 0).flatMap((t) => (t.from === `done:${KEYS}` ? [t.id] : []));
    const a = walk(defaultSave('測', 5, NOW), KEYS, { ch01: 0 }).save, b = walk(a, KEYS, { ch01: 1 }).save;
    expect([shown(a), shown(b), shown(walk(b, KEYS, { ch01: 0 }).save)]).toEqual([['tr-keys-by-name'], ['tr-keys-by-number'], ['tr-keys-by-name']]);
  });
  test('換一本書、換一篇都互不影響；沒走完過的不能「再走一次」', () => {
    const one = walk(first(), KEYS, { ch01: 0 }).save, other = copy(one), b = walk(one, CARD, { ch01: 2, ch02: 1 }).save;
    expect(other.progress.endings[CARD]).toEqual([A]);
    expect([b.progress.story[KEYS], b.progress.endings[KEYS], b.progress.flags.includes('keys-names')]).toEqual([one.progress.story[KEYS], one.progress.endings[KEYS], true]);
    const fresh = defaultSave('測', 5, NOW);
    expect(apply(fresh, { type: 'story', chapter: CARD, beat: 0, at: null, again: true }, NOW, content).refused).toBe('unknown');
    expect(apply(fresh, { type: 'flag', flag: 'card-honest', chapter: CARD }, NOW, content).refused).toBe('unknown');
  });
});

describe('存檔', () => {
  test('舊檔只補現在那一個結局，讀進來就能再走一次；沒走完的不補', () => {
    const old = JSON.parse(JSON.stringify(first())) as { progress: Record<string, unknown> & { story: Record<string, unknown> } };
    delete old.progress.endings;
    old.progress.story['q5-half-lullaby'] = { beat: 1, at: null, ending: null, turns: [] };
    const s = parseSave(old);
    expect([s.version, s.progress.endings]).toEqual([3, { [CARD]: [A] }]);
    expect(walk(s, CARD, { ch01: 2, ch02: 1 }).save.progress.endings).toEqual({ [CARD]: [A, B] });
    expect(copy(s)).toEqual(s);
  });
  test('雲端照同樣的動作結算出同樣的結果；同一批重送不會多記', () => {
    const a = first(), { save: b, sent } = walk(a, CARD, { ch01: 2, ch02: 1 }), batch = { id: 'again-1', actions: JSON.parse(JSON.stringify(sent)) as unknown };
    const once = settleBatch(a, batch, NOW, content), twice = settleBatch(JSON.parse(JSON.stringify(once.save)), batch, NOW, content);
    expect(once.refused.every((r) => r === null)).toBe(true);
    expect(once.save.progress).toEqual(b.progress);
    expect(twice.save).toEqual(once.save);
    // 換了批號再送一次，也只是再走一次同樣的路
    const more = settleBatch(once.save, { ...batch, id: 'again-2' }, NOW, content).save;
    expect([more.progress.endings, more.progress.flags, more.progress.story]).toEqual([b.progress.endings, b.progress.flags, b.progress.story]);
    expect(purse(more)).toEqual(purse(a));
  });
});

describe('手札與龍', () => {
  const page = (s: SaveData) => renderToStaticMarkup(createElement(Paths, { id: CARD, progress: s.progress }));
  test('只走過一條時手札不多說；走過兩條才並排，標出這一次，不數還有幾種', () => {
    const a = first(), b = walk(a, CARD, { ch01: 2, ch02: 1 }).save;
    expect(page(a)).toBe('');
    expect(page(b).match(/<section/g)).toHaveLength(2);
    expect(page(b)).toMatch(/class="now"><p><b>珀西把第九欄的問題改了<\/b><small>這一次/);
    expect(page(b)).not.toMatch(/還有(?!一本)|幾種|沒走過|%|／/);
  });
  test('龍只做學過的事：走過哪一條做哪一種，兩條都走過換成合起來的那一句；不在身邊就不說', () => {
    const [h] = habits, a = first(), b = walk(a, CARD, { ch01: 2, ch02: 1 }).save, only = walk(defaultSave('測', 5, NOW), CARD, { ch01: 2, ch02: 1 }).save;
    expect([habit(defaultSave('測', 5, NOW)), habit(a), habit(only), habit(b), habit(walk(b, CARD, { ch01: 2, ch02: 0 }).save)]).toEqual([undefined, h!.after[A], h!.after[B], h!.all, h!.all]);
    a.progress.story['m7-fog-bell-silent'] = { beat: 1, at: null, ending: 'end', turns: [] };
    expect(habit(a)).toBeUndefined();
  });
  test('習慣寫的篇和結局都真的有；委託立的旗標只有自己會用，換結局時不會拿掉別篇的', () => {
    for (const x of habits) expect(Object.keys(x.after).sort()).toEqual(Object.values(scriptOf(x.quest).nodes).flatMap((n) => (n.type === 'ending' ? [n.endingId] : [])).sort());
    const owners = new Map<string, string[]>();
    for (const s of scripts) for (const f of marksOf(s.nodes)) owners.set(f, [...owners.get(f) ?? [], s.title]);
    expect(quests.filter((q) => q.thread !== 'main').flatMap((q) => marksOf(q.nodes).filter((f) => owners.get(f)!.length > 1))).toEqual([]);
  });
});
