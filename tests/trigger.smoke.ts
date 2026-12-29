/** Smoke：同一件事不會演兩次（docs/trigger.md）。整部作品每一段都走過，走完馬上再碰一次同一個地方 */
import { describe, expect, test } from 'bun:test';
import { objectsOf } from '../src/engine/map.ts';
import { apart } from '../src/engine/company.ts';
import { departure, has, nextTale, stateOf, trackedOf } from '../src/engine/quest.ts';
import { land, turnOf } from '../src/engine/retell.ts';
import { calmedIn, mayEnd, mayMark, momentsOf, playable, scriptAt } from '../src/engine/trigger.ts';
import { apply, type GameAction } from '../src/save/actions.ts';
import { defaultSave, type SaveData } from '../src/save/types.ts';
import { tabsOf } from '../src/ui/panels.ts';
import { aimsOf, boardOf, gateHint, viewOf } from '../src/ui/aims.ts';
import { content, quests, scriptOf, zones } from '../src/ui/content.ts';
import '../src/ui/packs-all.ts';
import { plainCopies } from './kit/plain.ts';

const NOW = new Date('2026-12-26T04:00:00Z');
let save: SaveData, foes: string[] = [];
const act = (a: GameAction) => { const r = apply(save, a, NOW, content); if (r.refused) throw new Error(`${a.type} ${JSON.stringify(a)} 被擋下：${r.refused}`); save = r.save; };

/** 走完一份劇本的目前這一段；選擇題每次遇到就換下一個選項，免得繞圈 */
function play(id: string): void {
  const script = scriptOf(id), beat = save.progress.story[id]?.beat ?? 0, b = script.beats[beat]!, seen = new Map<string, number>(), holds = (f: string) => has(save.progress, f), turns: string[] = [];
  foes = [];
  for (let step = land(script.nodes, b.at, b.until, holds), n = 0; n < 900; n++) {
    turns.push(...step.turns);
    if (step.id === b.until) return act({ type: 'story', chapter: id, beat: beat + 1, at: null, turns });
    const node = script.nodes[step.id]!;
    if (node.type === 'ending') { act({ type: 'story', chapter: id, beat, at: step.id, turns }); return act({ type: 'ending', chapter: id, ending: node.endingId }); }
    if (node.type === 'battle') { act({ type: 'win', foe: node.foe, ...(node.tune?.part && { road: true }) }); if (!node.tune?.part) foes.push(node.foe); }
    if (node.type === 'choice') {
      const nth = seen.get(step.id) ?? 0, i = nth % node.options.length, o = node.options[i]!;
      seen.set(step.id, nth + 1);
      for (const e of o.effects ?? []) if (e.kind === 'flag') act({ type: 'flag', flag: e.flag });
      const next = land(script.nodes, o.next, b.until, holds);
      step = { id: next.id, turns: [turnOf(o.next, i), ...next.turns] };
    } else step = land(script.nodes, (node as { next: string }).next, b.until, holds);
  }
  throw new Error(`${id} 第 ${beat + 1} 段走不完`);
}

const done = new Set<string>();
/** 在這個地方碰一次，走完，再檢查會不會重來 */
function touch(zone: (typeof zones)[number], object: string, want: string): void {
  const beat = save.progress.story[want]?.beat ?? 0, key = `${want}#${beat}`;
  expect(done.has(key), `${key} 演了第二次`).toBe(false);
  done.add(key);
  play(want);
  // 走完馬上再碰一次：可以是下一段，或別的事，不能是同一段
  const again = scriptAt(quests, zone, object, save.progress, zones);
  if (again === want) expect(save.progress.story[want]!.beat, `${key} 還在原地`).toBe(beat + 1);
  // 晚到的第二次「走完了」：進度不動
  // 只看這一份劇本的紀錄，不必每次把整本存檔都抄一遍
  const before = save.progress.story[want]!, own: SaveData = { ...save, progress: { ...save.progress, story: { [want]: before } } }, late = apply(own, { type: 'story', chapter: want, beat: beat + 1, at: null }, NOW, content);
  if (!before.ending) expect(late.save.progress.story[want]!.beat).toBe(before.beat);
  expect(apply(own, { type: 'story', chapter: want, beat, at: null }, NOW, content).refused, `${key} 倒退`).toBe('unknown');
  // 結尾頁連點兩下：第二下不算數，經驗和銅幣也不會再給
  if (before.ending) expect(apply(own, { type: 'ending', chapter: want, ending: before.ending }, NOW, content).refused, `${key} 完成兩次`).toBe('unknown');
  // 故事裡喚回名字的對手，鎮上那一隻也要跟著變
  if (!foes.length) return;
  const objects = objectsOf(viewOf(zone, save.progress)), calm = calmedIn(objects, save.progress);
  for (const o of objects) if (o.foe && foes.includes(o.foe)) expect(calm, `${key} 的 ${o.id}`).toContain(o.id);
}

describe('整部作品走一遍', () => {
  test('「帶路」帶去的地方，按下去就是上面寫的那件事；每一段只演一次，主線和委託都是', () => plainCopies(() => {
    save = defaultSave('測', 3, NOW);
    let zone = zones.find((z) => z.home)!, mains = 0;
    for (let i = 0; i < 1200; i++) {
      const a = aimsOf(save, zone);
      if (a.turn) { act({ type: 'grade', grade: a.turn as 3 }); continue; }
      if (a.unread) { act({ type: 'flag', flag: a.unread.flag }); continue; }
      const next = a.aim ? momentsOf(quests, zone, save.progress, zones)[0] : undefined;
      if (next && a.about && !a.about.side) {
        expect(next.object, `${zone.name}：${a.aim!.objective}`).toBe(a.aim!.object);
        expect(scriptAt(quests, zone, a.aim!.object, save.progress, zones)).toBe(next.script);
        touch(zone, next.object, next.script); mains++;
        continue;
      }
      if (!a.heading || a.heading.id === zone.id) break;
      zone = a.heading;
    }
    expect(mains).toBeGreaterThan(700);
    // 主線走完，再把每個地方的委託做完
    let sides = 0;
    for (const z of zones) for (let m; (m = momentsOf(quests, z, save.progress, zones).find((x) => !['m7-last-shift'].includes(x.script))) && sides < 3000; sides++) touch(z, m.object, m.script);
    expect(sides).toBeGreaterThan(500);
  }));
});

test('跟著委託時，「帶路」和按下去的是同一件；同一個人身上有主線也不會搶走', () => {
  const p = defaultSave('測', 3, NOW).progress, zone = { id: 'z', story: 'ch', beats: [{ object: 'a', at: 'n', objective: '主章' }], objects: [] } as unknown as (typeof zones)[number];
  const side = { questId: 'q', zone: 'z', beats: [{ object: 'a', at: 'n', until: 'm', objective: '一' }, { object: 'a', at: 'm', objective: '二' }] } as unknown as (typeof quests)[number];
  p.story.q = { beat: 1, at: null, ending: null, turns: [] };
  expect(scriptAt([side], zone, 'a', p, [])).toBe('ch');
  p.tracked = 'q';
  expect(scriptAt([side], zone, 'a', p, [])).toBe('q');
  p.story.q = { beat: 2, at: null, ending: 'x', turns: [] };
  expect(scriptAt([side], zone, 'a', p, [])).toBe('ch');
});

test('進度只能停在這一段或往前一段；走完的不再從頭演', () => {
  const at = (beat: number, ending: string | null = null) => ({ beat, at: null, ending });
  expect([0, 1, 2, 3, 4].map((b) => mayMark(at(2), b))).toEqual([false, false, true, true, false]);
  expect([mayMark(undefined, 0), mayMark(undefined, 1), mayMark(undefined, 2)]).toEqual([true, true, false]);
  expect([1, 2, 3].map((b) => mayMark(at(2, 'x'), b))).toEqual([false, true, false]);
  expect([mayEnd(undefined), mayEnd(at(2)), mayEnd(at(2, 'x')), mayEnd({ ...at(2, 'x'), at: 'z01' }), mayEnd({ ...at(2, 'x'), again: {} })]).toEqual([true, true, false, true, true]);
  expect([playable(undefined), playable(at(2)), playable(at(2, 'x'))]).toEqual([true, true, false]);
});

test('旅伴不在身邊的那幾幕：委託和路邊故事先收著，進度不動，人回來了接著做', () => {
  const s = defaultSave('測', 7, NOW), p = s.progress, side = quests.find((q) => q.thread !== 'main' && q.beats.length > 1)!, end = { beat: 9, at: null, ending: 'x', turns: [] };
  for (const [after, until] of [['m6-fold-corner', 'm6-beside-the-gate'], ['m7-fog-bell-silent', 'm7-read-the-road'], ['m7-close-from-outside', 'm7-pick-up-the-pen']] as const) {
    p.story = { [side.questId]: { beat: 1, at: null, ending: null, turns: [] } }; p.tracked = side.questId;
    expect([apart(p), stateOf(side, p), boardOf(s, 'millstone').resting]).toEqual([false, 'taken', null]);
    p.story[after] = end;
    expect([apart(p), stateOf(side, p), trackedOf(quests, p), nextTale([{ id: 'w3-x' }], p), boardOf(s, 'millstone').resting]).toEqual([true, 'hidden', undefined, null, 1]);
    expect(zones.flatMap((z) => momentsOf(quests, z, p, zones)).some((m) => quests.find((q) => q.questId === m.script)?.thread !== 'main' && !zones.some((z) => z.story === m.script))).toBe(false);
    p.story[until] = end;
    expect([stateOf(side, p), p.story[side.questId]!.beat]).toEqual(['taken', 1]);
  }
});

test('長明城每段的城門、旅伴、主線與帶路一致，重讀不會拆隊', () => {
  const fresh = defaultSave(), home = zones.find(z => z.home)!, p = fresh.progress;
  const before = departure(home, p);
  expect(before.locked && before.alone).toBe(true);
  const meet = home.beats.findIndex(b => b.object === 'sylvie');
  expect(meet).toBeGreaterThan(0);
  const hints = ['鐘聲', '書桌', '長明塔', '空城堡', '爸爸', '老師', '布蘭', '媽媽'];
  expect(home.beats.length).toBe(hints.length);
  for (const [beat, b] of home.beats.entries()) {
    p.story[home.story] = { beat, at: b.at, ending: null, turns: [] };
    const gate = departure(home, p), aim = aimsOf(fresh, home);
    expect(gate.locked).toBe(true);
    expect(gate.alone).toBe(beat <= meet);
    expect(gate.next).toBe(aim.goal);
    expect(gateHint(gate.next)).toContain(hints[beat]!);
    expect(aim.guide).toBe(b.object);
    expect(objectsOf(viewOf(home,p)).some(o => o.id === 'sylvie')).toBe(beat <= meet);
    const scene = { alone:gate.alone, early:gate.locked, town:true };
    expect(tabsOf('atlas', scene).map(([id]) => id)).toEqual(['town']);
    expect(tabsOf('mates', scene).some(([id]) => id === 'nest')).toBe(false);
    const extra = 'q3-error-wall';
    p.story[extra] = { beat:1, at:null, ending:null, turns:[] };
    expect(departure(home,p)).toEqual(gate);
    expect(aimsOf(fresh,home).mainStop?.id).toBe(home.id);
    delete p.story[extra];
  }
  p.story[home.story] = { beat: home.beats.length, at: null, ending:'first-page', turns:[], again:{ beat:0, at:null, turns:[], flags:[] } };
  expect(departure(home,p)).toMatchObject({locked:false,alone:false});
  expect(departure(zones.find(z=>!z.home)!,defaultSave().progress)).toMatchObject({locked:false,alone:false});
});

test('城區入口沿用城門條件，舊版已在石磨鎮走主線的孩子可回城重讀再出門', () => {
  const home = zones.find(z=>z.home)!, market = zones.find(z=>z.ward===home.id)!;
  const p = defaultSave().progress;
  p.story[home.story] = { beat: 4, at: 'd01', ending: null, turns: [] };
  expect(departure(market, p, zones)).toMatchObject({ alone:false, locked:true, next:{object:'father'} });
  p.story[home.story]!.ending='first-page';
  expect(departure(market,p,zones).locked).toBeFalse();
  p.story[home.story]!.ending=null;
  p.story[zones.find(z=>z.id==='millstone')!.story] = { beat: 1, at: null, ending: null, turns: [] };
  expect(departure(home,p,zones).locked).toBeFalse();
});

test('最早一版的書以孵化主線和開放地區一起確認，龍等級或單一委託都不能放行', () => {
  const home = zones.find(z=>z.home)!, p = defaultSave().progress;
  p.questsDone.push('main-01-hatch');
  expect(departure(home,p,zones).locked).toBeTrue();
  p.mapUnlocked.push('text-forest');
  expect(departure(home,p,zones)).toMatchObject({ alone:false, locked:false });
});
