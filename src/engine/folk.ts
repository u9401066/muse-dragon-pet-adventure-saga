/**
 * 認得你的人與順手幫忙（docs/folk.md）。和種地一樣看又答過幾題，不看日期：沒來也不會有人生氣。
 * 純函式，不碰畫面。
 */
import type { Chore, Deed, FolkFile, Zone, ZoneObject } from '../content/schema.ts';
import type { SaveData } from '../save/types.ts';
import { stir, type Task } from './hands-core.ts';
import type { Part } from './heavens.ts';
import { rng } from './mathgen-core.ts';
import { answeredOf } from './plots.ts';

type Progress = SaveData['progress'];
/** 做完一次，再答幾題以後又有得幫；一次的謝禮 */
export const AGAIN = 12, TIP = 6;
/** 幫過幾次忙，鎮上的人就認得你、跟你很熟。只往上，不往下 */
export const KNOWN = 2, DEAR = 5;

export const choreReady = (done: { from: number } | undefined, answered: number): boolean => !done || answered - done.from >= AGAIN;
/** 這樣東西旁邊現在可以幫的忙 */
export const choreAt = (f: FolkFile | undefined, object: string, p: Progress): Chore | undefined => f?.chores.find((c) => c.on === object && choreReady(p.chores[c.id], answeredOf(p)));
/** 三回輪流 */
export const roundOf = (c: Chore, p: Progress) => c.rounds[(p.chores[c.id]?.times ?? 0) % c.rounds.length]!;

/** 剛幫過忙的東西換上新的樣子和說明 */
export function tend(z: Zone, f: FolkFile | undefined, p: Progress): Zone {
  const fresh = new Map((f?.chores ?? []).filter((c) => p.chores[c.id] && !choreReady(p.chores[c.id], answeredOf(p))).map((c) => [c.on, c.after]));
  if (!fresh.size) return z;
  const look = (o: ZoneObject): ZoneObject => { const a = fresh.get(o.id); return a ? { ...o, tended: a.talk, sprite: o.changed ? o.sprite : a.sprite ?? o.sprite } : o; };
  return { ...z, objects: z.objects.map(look), rooms: z.rooms?.map((r) => ({ ...r, objects: r.objects.map(look) })) };
}

/** 打招呼：熟人的話先說，再輪流說這個時候的話。turn 是這次開著遊戲第幾次跟這個人說話 */
export function greeting(f: FolkFile | undefined, npc: string, p: Pick<Progress, 'helped'>, part: Part, turn: number): string | undefined {
  const all = f?.greet[npc], helped = f ? p.helped[f.zone] ?? 0 : 0;
  if (!all) return undefined;
  const say = (w: string) => all.filter((l) => l.when === w), close = helped >= DEAR ? [...say('dear'), ...say('known')] : helped >= KNOWN ? say('known') : [];
  const list = [...close, ...say(part), ...say('any')];
  return list.length ? list[turn % list.length]!.text : undefined;
}

/** 把一件小事變成可以動手做的題目。同一件事、同一次，順序都一樣 */
export function taskOf(d: Deed, key: string): Task & { accept: readonly string[]; shown: string } {
  const r = rng(`folk/${key}`);
  switch (d.kind) {
    case 'number': return { kind: 'number', form: d.answer.includes('/') ? 'fraction' : 'plain', unit: d.unit, accept: [d.answer], shown: `${d.answer}${d.unit ?? ''}` };
    case 'order': { const items = stir(r, d.items); return { kind: 'order', items, accept: [d.items.map((x) => items.indexOf(x)).join()], shown: d.items.join(' → ') }; }
    case 'match': { const right = stir(r, d.pairs.map((x) => x[1])); return { kind: 'match', left: d.pairs.map((x) => x[0]), right, accept: [d.pairs.map((x) => right.indexOf(x[1])).join()], shown: d.pairs.map((x) => x.join('：')).join('\n') }; }
    case 'tiles': { const gap = d.sea ? ' ' as const : '' as const, whole = d.words.join(gap); return { kind: 'tiles', tiles: stir(r, [...d.words, ...d.spare]), gap, end: d.end, slots: d.spare.length ? d.words.length : undefined, accept: [whole, ...d.also], shown: whole + d.end }; }
    case 'typo': { const chars = [...d.text], at = d.fix.map(([x]) => chars.indexOf(x)).sort((a, b) => a - b), right = new Map(d.fix); return { kind: 'typo', text: d.text, many: d.fix.length, accept: [at.join()], shown: chars.map((c) => right.get(c) ?? c).join('') }; }
  }
}
