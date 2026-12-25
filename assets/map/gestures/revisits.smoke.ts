import { expect, test } from 'bun:test';
import '../../../src/ui/packs-all.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { viewOf } from '../../../src/ui/aims.ts';
import { quests, traceFiles, zoneById } from '../../../src/ui/content.ts';
import { CYCLE, errand, routines, turnTo } from './revisits.ts';

function complete(...ids: string[]) {
  const p = defaultSave().progress;
  for (const key of ids) {
    const [id, ending] = key.split(':');
    p.story[id!] = { beat: 1, at: null, ending: ending ?? 'end', turns: [] };
  }
  return p;
}

test('對照六鎮實際存檔狀態，沒看見物件就不轉頭，走太遠也不回頭', () => {
  for (const [id, rules] of Object.entries(routines)) {
    const zone = zoneById(id), before = viewOf(zone, complete());
    for (const [who, trace, action] of rules) {
      const t = traceFiles.find(f => f.zone === id)!.traces.find(e => e.id === trace)!;
      const done = t.from.startsWith('stage:')
        ? quests.filter(q => q.zone === id).map(q => q.questId)
        : [t.from.slice(5) + (t.ending ? ':' + t.ending : '')];
      if (trace === 'tr-salt-bell') done.push('q5-kole-went-east');
      const after = viewOf(zone, complete(...done)), at = after.objects.find(o => o.id === who)!.at;
      expect(errand(before, who, ...at, 0), trace).toBeUndefined();
      const cue = errand(after, who, ...at, 0);
      expect(cue?.trace, trace).toBe(trace);
      expect(cue?.action).toBe(action);
      expect(errand(after, who, 0, 0, 0)).toBeUndefined();
      const pose = { dx: 0, dy: 0, rotation: 0 };
      let peak = 0;
      for (let ms = 0; ms <= 3300; ms += 50) {
        turnTo(pose, cue!, ...at, ms);
        peak = Math.max(peak, Math.abs(pose.rotation));
      }
      expect(peak).toBeGreaterThan(.04);
      expect(peak).toBeLessThan(.13);
      expect(pose).toEqual({ dx: 0, dy: 1, rotation: 0 });
    }
  }
});

test('鹽桶還沒送來時，巴特不會朝空地找銅鈴', () => {
  const zone = viewOf(zoneById('silent-granary'), complete('q5-that-salt'));
  expect(errand(zone, 'bart', 5, 17, 0)).toBeUndefined();
});

test('湯瑪輪流看牆和桌子，讀回另一個結局時換成炭字', () => {
  const mill = zoneById('millstone');
  const first = viewOf(mill, complete(mill.story + ':seventy-six', 'm3-growing-granary:long-table'));
  const next = viewOf(mill, complete(mill.story + ':fourth-count'));
  expect([0, CYCLE, 2 * CYCLE].map(t => errand(first, 'thomas', 9, 5, t)?.trace))
    .toEqual(['tr-wall-76', 'tr-long-table', 'tr-wall-76']);
  expect(errand(next, 'thomas', 9, 5, CYCLE)?.trace).toBe('tr-wall-charcoal');
});
