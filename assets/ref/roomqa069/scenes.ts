/** 以正式畫面生成場景，包含任務上限、旗標、田地、名字石和任務的痕跡。 */
import { loadWorld } from '../../../scripts/check-quests.ts';
import type { Zone } from '../../../src/content/schema.ts';
import { defaultSave } from '../../../src/save/types.ts';
import { quests, traceFiles } from '../../../src/ui/content.ts';
import { townOf, viewOf } from '../../../src/ui/aims.ts';
import { has } from '../../../src/engine/quest.ts';

export function* scenes(world: ReturnType<typeof loadWorld>, zone: Zone, transitions=false) {
  const own = world.quests.filter(q => q.zone === zone.id);
  const scripts = [...world.stories, ...world.quests.map(q => ({ id: q.questId, nodes: q.nodes }))];
  const endings = new Map(scripts.map(s => [s.id, Object.values(s.nodes).flatMap(n => n.type === 'ending' ? [n.endingId] : [])]));
  const main = [zone.story, ...own.filter(q => q.thread === 'main').sort((a, b) => a.act! - b.act!).map(q => q.questId)];
  const flags = [...new Set([...own.flatMap(q => q.needs ?? []), ...own.flatMap(q => q.adds?.flatMap(a => a.flag ?? []) ?? [])].filter(f => !f.startsWith('done:')))];
  const outside = [...endings.keys()].filter(id => id !== zone.story && !own.some(q => q.questId === id));
  const all = [zone.story, ...own.map(q => q.questId)];
  const p = defaultSave().progress;
  function scene(label: string, done: string[], turn = 0, current?: string, active = flags, beat = 0) {
    p.story = {};
    p.flags = [...active];
    for (const id of done) {
      const variants = endings.get(id)!;
      p.story[id] = { beat: 9, at: null, ending: variants[turn % variants.length]!, turns: [] };
    }
    if (current) p.story[current] = { beat, at: own.find(q => q.questId === current)!.beats[beat]!.at, ending: null, turns: [] };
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
    if(transitions){
      if(all.length===2 && own[0]!.beats.length>1)yield scene("地方任務進行到第二段",[...outside,zone.story],0,own[0]!.questId,flags,1);
      // 一次做完會把前一季的攤位和施工到一半的雪牆直接換掉。沿時間順序逐次看。
      const records=world.traces?.find(t=>t.zone===zone.id);
      const steps=[...new Set(records?.traces.filter(t=>t.from.startsWith("done:")&&t.kind==="swap").map(t=>t.from.slice(5)).filter(id=>outside.includes(id))??[])];
      for(let n=1;n<=steps.length;n++)yield scene("各地消息 "+steps[n-1], [...all,...steps.slice(0,n)]);
      for(const stage of records?.stages??[]){
        const n=Math.ceil(stage.share*all.length);
        if(n>0&&n<all.length)yield scene("地方進度 "+n+" 件",[...outside,...all.slice(0,n)]);
      }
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
