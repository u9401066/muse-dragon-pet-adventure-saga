import { expect, test } from 'bun:test';
import { closings, shutOn, TABLE, tableAt } from '../src/engine/closing.ts';
import { retell, turnOf } from '../src/engine/retell.ts';
import { apply, type GameAction } from '../src/save/actions.ts';
import { defaultSave } from '../src/save/types.ts';
import { batchSchema } from '../src/save/server.ts';
import { aimsOf, boardOf } from '../src/ui/aims.ts';
import { content, quests, scriptOf, zoneById, zones } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';

const Q = TABLE.quest, script = scriptOf(Q), square = zoneById('tower-square');
/** 走到桌邊以前經過的岔路，一律選第一個 */
const early = () => {
  const out: string[] = [];
  for (const { at, until } of script.beats) for (let id: string | undefined = at; id && id !== until && id !== TABLE.at;) {
    const n: (typeof script.nodes)[string] = script.nodes[id]!;
    if (n.type === 'ending') break;
    if (n.type === 'choice') out.push(turnOf(n.options[0]!.next, 0));
    if (n.type === 'branch') out.push(n.else);
    id = n.type === 'choice' ? n.options[0]!.next : n.type === 'branch' ? n.else : n.next;
  }
  return out;
};
/** 讀到國一暑假桌邊的存檔 */
const atTable = () => {
  const s = defaultSave('測', 7), done = { beat: 9, at: null, ending: 'x', turns: [] };
  s.player.grade = 7;
  for (const z of zones) if (z.id !== 'x') s.progress.story[z.story] = { ...done };
  for (const q of quests) if (q.thread === 'main' && !(q.zone === square.id && (q.act ?? 0) >= 5)) s.progress.story[q.questId] = { ...done };
  s.progress.story[Q] = { beat: 1, at: 'z01', ending: null, turns: early() };
  return s;
};
const at = (id: string, ...turns: string[]): GameAction => ({ type: 'story', chapter: Q, beat: 1, at: id, turns });
const go = (s = atTable(), ...list: GameAction[]) => list.reduce((x, a) => apply(x, a, new Date(), content).save, s);

test('桌子的代號和劇本對得上，兩條路都停在可以闔書的那一頁', () => {
  const table = script.nodes[TABLE.at]!;
  if (table.type !== 'choice') throw Error('桌邊不是選擇');
  expect(table.table).toBe(true);
  expect(table.options.map((o) => o.next)).toEqual(Object.values(TABLE.roads).map((r) => r.pick));
  for (const [road, { close, back }] of Object.entries(TABLE.roads)) if (close) expect(script.nodes[close]).toMatchObject({ type: 'close', road, next: back });
  expect(script.nodes.z08).toMatchObject({ next: 'z01' });
});
test('先選哪一樣、讀完哪幾條，從走過的路推算；讀到一半不算讀完', () => {
  const half = go(atTable(), at('r01', 'r01/0'));
  expect(closings(half.progress)).toEqual({ first: 'recopy', read: [], coda: false });
  expect(tableAt(half.progress)).toBe('r01');
  const shut = go(half, at('y08'));
  expect([closings(shut.progress).read, shutOn(shut.progress)]).toEqual([['recopy'], 'recopy']);
  const second = go(shut, at('z08'), at('z01'), at('u01', 'u01/1'));
  expect([closings(second.progress), shutOn(second.progress)]).toEqual([{ first: 'recopy', read: ['recopy'], coda: false }, undefined]);
  expect(closings(go(second, at('y18')).progress).read).toEqual(['recopy', 'unbind']);
  // 只拿起寬邊的紙，還沒讀到一百年後
  const paper = go(atTable(), at('w01', 'w01/2'), { type: 'ending', chapter: Q, ending: 'margin' });
  expect(closings(paper.progress)).toEqual({ first: 'margin', read: [], coda: false });
  paper.progress.story[TABLE.coda] = { beat: 1, at: null, ending: 'x', turns: [] };
  expect(closings(paper.progress)).toEqual({ first: 'margin', read: ['margin'], coda: true });
  expect(closings(defaultSave().progress)).toEqual({ first: undefined, read: [], coda: false });
});
test('把書闔上以後，畫面不再催他回桌邊；想回去時手札找得到', () => {
  const open = aimsOf(atTable(), square);
  expect(open.pins.some((p) => p.id === 'nine-table')).toBe(true);
  const s = go(atTable(), at('r01', 'r01/0'), at('y08')), a = aimsOf(s, square), b = boardOf(s, square.id);
  expect([a.aim, a.heading, a.pins.filter((p) => p.kind === 'main')]).toEqual([undefined, undefined, []]);
  expect([b.main, b.halfway, b.table, b.shut]).toEqual([undefined, [], Q, true]);
  expect(a.onward).not.toContain('接下來去');
  expect(s.progress.story['m7-last-shift']).toBeUndefined();
  expect(retell(script, s.progress.story[Q]).at(-1)?.id).toBe('y08');
});
test('讀完全書再回桌邊重讀：第一次選的、結局、錢都不變', () => {
  const before = go(atTable(), at('w01', 'w01/2'), { type: 'ending', chapter: Q, ending: 'margin' }), told = retell(script, before.progress.story[Q]).map((t) => t.id);
  const beat = before.progress.story[Q]!.beat, again = go(before, { type: 'story', chapter: Q, beat, at: 'z01' }, { type: 'story', chapter: Q, beat, at: 'r01', turns: ['r01/0'] }, { type: 'story', chapter: Q, beat, at: 'y08' }, { type: 'story', chapter: Q, beat, at: null });
  expect(closings(again.progress)).toMatchObject({ first: 'margin', read: ['recopy'] });
  expect([again.progress.story[Q]!.ending, again.player.coins, retell(script, again.progress.story[Q]).map((t) => t.id)]).toEqual(['margin', before.player.coins, told]);
  expect(go(again, { type: 'ending', chapter: Q, ending: 'margin' }).player.coins).toEqual(before.player.coins);
  expect(batchSchema.shape.actions.safeParse([at('y08')]).success).toBe(true);
});
