/** 手札「世界變了的地方」：每件事做完以後，留下了什麼（docs/traces.md） */
import { objectsOf } from '../engine/map.ts';
import type { SaveData } from '../save/types.ts';
import { townOf, tracesAt, viewOf } from './aims.ts';
import { scripts, zones } from './content.ts';

const titleOf = (id: string): string | undefined => scripts.find((s) => ('questId' in s ? s.questId : 'taleId' in s ? s.taleId : s.chapterId) === id)?.title;

export function Changes({ progress, here, onGo }: { progress: SaveData['progress']; here: string; onGo: (id: string) => void }) {
  const towns = zones.flatMap((z) => {
    const town = townOf(z, progress);
    if (!town?.traces.length) return [];
    const spots = objectsOf(viewOf(z, progress)), at = new Map(spots.flatMap((o) => tracesAt(o).map((t) => [t, o.id] as const)));
    return [{ z, town, rows: town.traces.filter((t) => t.from.startsWith('done:')).reverse().map((t) => ({ t, name: t.name ?? spots.find((o) => o.id === t.replaces)?.name, title: titleOf(t.from.slice(5)), object: at.get(t.id) ?? t.replaces })) }];
  }).sort((a, b) => Number(b.z.id === here) - Number(a.z.id === here));
  if (!towns.length) return null;
  return <details className="changes" open={towns[0]!.z.id === here}>
    <summary><b>世界變了的地方</b>　{towns.reduce((n, t) => n + t.rows.length, 0)} 處</summary>
    {towns.map(({ z, town, rows }) => <article key={z.id}>
      <p><b>{z.name}</b></p><p>{town.text}</p>
      {rows.map(({ t, name, title, object }) => name && <div key={t.id} className="row"><span><b>{name}</b>{title && <small>〈{title}〉之後</small>}</span>{z.id === here && object && <button type="button" className="quiet small" onClick={() => onGo(object)}>去看看</button>}</div>)}
    </article>)}
  </details>;
}
