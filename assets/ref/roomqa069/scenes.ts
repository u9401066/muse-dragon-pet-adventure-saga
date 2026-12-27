/** 以正式畫面生成場景，包含任務上限、旗標、田地、名字石和任務的痕跡。 */
import { loadWorld } from '../../../scripts/check-quests.ts';
import type { Zone } from '../../../src/content/schema.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { quests, traceFiles } from '../../../src/ui/content.ts';
import { townOf, viewOf } from '../../../src/ui/aims.ts';
import { has } from '../../../src/engine/quest.ts';

export function* scenes(world: ReturnType<typeof loadWorld>, zone: Zone) {
  const own = world.quests.filter(q => q.zone === zone.id);
  const scripts = [...world.stories, ...world.quests.map(q => ({ id: q.questId, nodes: q.nodes }))];
  const endings = new Map(scripts.map(s => [s.id, Object.values(s.nodes).flatMap(n => n.type === 'ending' ? [n.endingId] : [])]));
  const main = [zone.story, ...own.filter(q => q.thread === 'main').sort((a, b) => a.act! - b.act!).map(q => q.questId)];
  const flags = [...new Set([...own.flatMap(q => q.needs ?? []), ...own.flatMap(q => q.adds?.flatMap(a => a.flag ?? []) ?? [])].filter(f => !f.startsWith('done:')))];
  const outside = [...endings.keys()].filter(id => id !== zone.story && !own.some(q => q.questId === id));
  const all = [zone.story, ...own.map(q => q.questId)];
  const p = defaultSave().progress;
  function scene(label: string, done: string[], turn = 0, current?: string, active = flags) {
    p.story = {};
    p.flags = [...active];
    for (const id of done) {
      const variants = endings.get(id)!;
      p.story[id] = { beat: 9, at: null, ending: variants[turn % variants.length]!, turns: [] };
    }
    if (current) p.story[current] = { beat: 0, at: own.find(q => q.questId === current)!.beats[0]!.at, ending: null, turns: [] };
    const open = new Set(zone.objects.flatMap(o => (!o.when || (o.when === 'after') === !!p.story[zone.story]?.ending) && o.door && (!o.door.needs || has(p, o.door.needs)) ? [o.door.to] : []));
    return { label, open, zone: viewOf(zone, p), traces: townOf(zone, p)?.traces ?? [], done: new Set(done) };
  }
  // 只在本機工具執行期間注入資料，離開產生器時復原。
  const previous = quests.splice(0, quests.length, ...world.quests);
  const earlier = traceFiles.splice(0, traceFiles.length, ...world.traces ?? []);
  try {
    yield scene('初訪', [], 0, undefined, []);
    for (let k = 0; k <= main.length; k++) yield scene('主線完成 ' + k + ' 幕', [...outside, ...main.slice(0, k)]);
    // 逐篇留到最後做，特別檢查其他任務添置的東西是否擋住這一篇。
    for (const q of own) {
      const waiting = new Set([q.questId]);
      for (let n = 0; n < waiting.size; n++) {
        for (const other of own) if (other.needs?.some(f => f.startsWith('done:') && waiting.has(f.split(':')[1]!))) waiting.add(other.questId);
      }
      const done = [...outside, ...all.filter(id => !waiting.has(id))];
      yield scene(q.questId + ' 進行中', done, 0, q.questId);
    }
    const full = [...outside, ...all];
    const count = Math.max(1, ...all.map(id => endings.get(id)!.length));
    for (let k = 0; k < count; k++) yield scene('全完成，結局組 ' + (k + 1), full, k);
    for (const f of flags) yield scene('沒有 ' + f, full, 0, undefined, flags.filter(flag => flag !== f));
  } finally {
    quests.splice(0, quests.length, ...previous);
    traceFiles.splice(0, traceFiles.length, ...earlier);
  }
}
