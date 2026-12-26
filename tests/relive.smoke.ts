/** 重演灰渡那一夜、渡口記得客人、大風那天去敲門（docs/main-g7.md 寒3、寒9、暑4、暑9） */
import { describe, expect, test } from 'bun:test';
import type { StoryNode } from '../src/content/schema.ts';
import { dress, has } from '../src/engine/quest.ts';
import { objectsOf } from '../src/engine/map.ts';
import { land, retell, turnOf } from '../src/engine/retell.ts';
import { parseSave } from '../src/save/schema.ts';
import { defaultSave } from '../src/save/types.ts';
import '../src/ui/packs-all.ts';
import { quests, scriptOf, zones } from '../src/ui/content.ts';

const BEDS = 'm7-beds-and-boats', DAY = 'm7-before-daybreak', POT = 'm7-open-granary', WINTER = 'm7-last-shift';
const COUNT = 'greyford-guest-count';
type Save = ReturnType<typeof defaultSave>;
/** 國一的進度：這一幕以前的都讀完了 */
const fresh = (id: string, ...flags: string[]): Save => {
  const s = defaultSave('測', 7);
  for (const n of quests.find((q) => q.questId === id)!.needs ?? []) if (n.startsWith('done:')) s.progress.story[n.slice(5)] = { beat: 9, at: null, ending: 'end', turns: [] };
  s.progress.flags.push(...flags);
  return s;
};
/** 照選擇走完一幕，邊走邊記岔路與旗標，和畫面做的一樣；pick 沒寫的選第一個 */
function play(id: string, save: Save, pick: Record<string, number[]> = {}): { ids: string[]; flags: string[] } {
  const script = scriptOf(id), s = { beat: 0, at: null as string | null, ending: null as string | null, turns: [] as string[] }, ids: string[] = [], before = new Set(save.progress.flags);
  const todo = structuredClone(pick);
  for (const [beat, b] of script.beats.entries()) {
    s.beat = beat;
    let step = land(script.nodes, b.at, b.until, (f) => has(save.progress, f));
    for (let n = 0; ; n++) {
      if (n > 600) throw new Error(`${id} 繞不出來`);
      s.turns.push(...step.turns);
      if (step.id === b.until) break;
      const node = script.nodes[step.id]!; ids.push(step.id);
      if (node.type === 'ending') { s.ending = node.endingId; break; }
      let to: string, i = -1;
      if (node.type === 'choice') {
        i = todo[step.id]?.shift() ?? 0;
        const o = node.options[i]!; to = o.next;
        for (const e of o.effects ?? []) if (e.kind === 'flag' && !save.progress.flags.includes(e.flag)) save.progress.flags.push(e.flag);
      } else to = (node as { next: string }).next;
      step = land(script.nodes, to, b.until, (f) => has(save.progress, f));
      if (i >= 0) step.turns.unshift(turnOf(to, i));
    }
  }
  s.beat = script.beats.length; save.progress.story[id] = s;
  expect(ids.at(-1)).toMatch(/./); expect(s.ending).toBeTruthy();
  // 讀檔以後往回看，和剛剛走過的一樣
  expect(retell(script, parseSave(JSON.parse(JSON.stringify(save))).progress.story[id]!).map((t) => t.id)).toEqual(ids);
  return { ids, flags: save.progress.flags.filter((f) => !before.has(f)) };
}
const options = (id: string, k: string) => (scriptOf(id).nodes[k] as Extract<StoryNode, { type: 'choice' }>).options;
const words = (id: string, ids: string[]) => ids.map((k) => { const n = scriptOf(id).nodes[k]!; return 'text' in n ? n.text : ''; }).join('');

describe('寒3：重演碼頭那一夜', () => {
  const SAFE = 3;
  test('每一種排法都走得完，最後都回到同樣的紀錄', () => {
    const ends = [[SAFE], [0, SAFE], [1, SAFE], [2, SAFE], [0, 1, 2, SAFE]].flatMap((r05) => [0, 1, 2].map((r09) => play(BEDS, fresh(BEDS), { r05, r09: [r09] })));
    for (const e of ends) {
      expect(e.ids.slice(e.ids.indexOf('r19'))).toEqual(ends[0]!.ids.slice(ends[0]!.ids.indexOf('r19')));
      // 試排只記「試過了」，不碰別的旗標
      expect(e.flags.every((f) => f.startsWith('relive-'))).toBe(true);
    }
    for (const q of quests) for (const n of Object.values(q.nodes)) if (n.type === 'branch') expect(n.if.flag.startsWith('relive-')).toBe(false);
  });
  test('試排的和真的發生過的分得清楚：每一格都標了，史實的數字沒有動', () => {
    const { nodes } = scriptOf(BEDS), mark = (k: string) => (nodes[k] as { mark?: string }).mark;
    expect(['r02', 'r05', 'r06a', 'r07', 'r12', 'r13', 'r17'].map(mark)).toEqual(Array(7).fill('tried'));
    expect(['r21', 'r22', 'r23', 'r27', 'r31', 'c11a', 'c13b'].map(mark)).toEqual(Array(7).fill('record'));
    const all = JSON.stringify(nodes);
    for (const s of ['一百九十一個位子', '真正送走的是一百八十七人', '一百二十一', '讓給磨刀的葛瑞', '這一趟是我', '第十五趟', '紅的，剪剩的']) expect(all).toContain(s);
  });
  test('安全的排法：先載八個、聽撐船的人、可以等到天亮、敲門找沒來排隊的人', () => {
    const said = words(BEDS, play(BEDS, fresh(BEDS), { r05: [SAFE], r09: [1] }).ids);
    for (const s of ['先載八個', '等到天亮也要等', '不要站在水邊等', '一家一家敲', '你們不要學', '就要等到天亮']) expect(said).toContain(s);
  });
  test('葛瑞說的話，是孩子真的讀過的', () => {
    const { nodes } = scriptOf(BEDS), n = nodes.r13 as Extract<StoryNode, { type: 'testify' }>, read = JSON.stringify([nodes.c03, nodes.c06]);
    for (const e of n.evidence) expect(read).toContain(e.quote);
  });
  test('舊存檔往回看走原來的路；停在舊題目前面的，可以選安全的那一條', () => {
    const script = scriptOf(BEDS), told = (turns: string[]) => retell(script, { beat: script.beats.length, at: null, ending: 'end', turns }).map((t) => t.id);
    for (const [i, k] of ['c11a', 'c11b', 'c11c', 'c11d'].entries()) {
      const ids = told([turnOf(k, i)]);
      expect(ids).toContain(k); expect(ids).toContain('c13c'); expect(ids.some((x) => /^r\d/.test(x))).toBe(false);
      expect(script.nodes[ids.at(-1)!]!.type).toBe('ending');
    }
    expect(options(BEDS, 'c10').slice(0, 3).flatMap((o) => o.effects ?? []).map((e) => e.kind === 'flag' && e.flag)).toEqual(['plan-tub', 'plan-piers', 'plan-squeeze']);
  });
});

describe('寒9、暑4、暑9：渡口記得客人', () => {
  const OWN = [['guest-board'], ['guest-knock'], ['guest-board', 'guest-knock']];
  test('冬天想的辦法，存檔再讀，暑假看得到大人照著做', () => {
    for (const [i, own] of OWN.entries()) {
      const save = fresh(DAY);
      expect(play(DAY, save, { v06: [i] }).flags.filter((f) => f === COUNT || f.startsWith('guest-'))).toEqual([COUNT, ...own]);
      const later = parseSave(JSON.parse(JSON.stringify(save)));
      later.progress.story['m7-empty-seat'] = { beat: 9, at: null, ending: 'end', turns: [] };
      const pot = play(POT, later);
      expect(pot.ids).toContain(own.includes('guest-board') ? 'x03' : 'x04');
      expect(pot.ids).toContain('x11'); expect(pot.ids.some((k) => /^y\d/.test(k))).toBe(false);
      expect(pot.flags).not.toContain('guest-late');
      later.progress.story['m7-close-from-outside'] = { beat: 9, at: null, ending: 'end', turns: [] };
      expect(play(WINTER, later).ids).toContain('z03');
    }
  });
  test('冬天沒有參與的，不說他做過；當場可以補做，之後一樣看得到', () => {
    for (const [i, own] of OWN.entries()) {
      const save = fresh(POT), pot = play(POT, save, { y03: [i] });
      expect(pot.flags.filter((f) => f === COUNT || f.startsWith('guest-')).sort()).toEqual([COUNT, ...own, 'guest-late'].sort());
      expect(pot.ids).toContain('x08'); expect(pot.ids).toContain('y10'); expect(pot.ids).not.toContain('x11');
      expect(words(POT, pot.ids)).not.toMatch(/冬天的時候你說|從冬天起/);
      const late = fresh(WINTER), end = play(WINTER, late, { z07: [i] });
      expect(end.ids).toContain('z06'); expect(late.progress.flags).toContain(COUNT);
    }
  });
  test('讀完的舊存檔往回看不會中斷，也不會多出沒讀過的幾格', () => {
    for (const [id, news] of [[DAY, /^v\d/], [POT, /^[xy]\d/], [WINTER, /^z0/]] as const) {
      const script = scriptOf(id), first = Object.values(quests.find((q) => q.questId === id)!.nodes).filter((n) => n.type === 'choice');
      expect(first.length).toBeGreaterThan(0);
      const ids = retell(script, { beat: script.beats.length, at: null, ending: 'end', turns: [] }).map((t) => t.id);
      expect(ids.some((k) => news.test(k))).toBe(false);
      expect(ids).toContain(script.beats[0]!.at);
      // 舊的岔路接在新的 late 後面也算得出來
      const save = fresh(id), played = play(id, save, {}), was = save.progress.story[id]!.turns.filter((t) => !news.test(t) && !/^bk2/.test(t));
      const back = retell(script, { beat: script.beats.length, at: null, ending: 'end', turns: was }).map((t) => t.id);
      expect(back).toEqual(played.ids.filter((k) => !news.test(k)));
    }
  });
  test('渡口的板子和燈、廣場上的薩羅，做過才擺出來', () => {
    const at = (zone: string, ...flags: string[]) => { const s = fresh(DAY, ...flags); s.progress.story[DAY] = s.progress.story[POT] = { beat: 9, at: null, ending: 'end', turns: [] }; return objectsOf(dress(zones.find((z) => z.id === zone)!, quests.filter((q) => q.zone === zone), s.progress)).map((o) => o.id); };
    expect(at('greyford')).not.toContain('guest-post'); expect(at('tower-square')).not.toContain('rope-saro');
    expect(at('greyford', COUNT, 'guest-board')).toContain('guest-post'); expect(at('greyford', COUNT, 'guest-board')).not.toContain('guest-lamps');
    expect(at('greyford', COUNT, 'guest-knock')).toContain('guest-lamps'); expect(at('tower-square', COUNT)).toContain('rope-saro');
  });
});
