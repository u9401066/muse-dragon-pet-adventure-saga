import { gentleText } from '../../assets/gentle/display.ts';
/** 手札：同一件事走過的路。只列真的走完過的，也不說還有沒有別的（docs/dragon-lineage.md 第 10 節） */
import { pathsOf } from '../engine/paths.ts';
import type { SaveData } from '../save/types.ts';
import { scriptOf } from './content.ts';
import { Entry } from './Entry.tsx';

export function Paths({ id, progress }: { id: string; progress: SaveData['progress'] }) {
  const been = pathsOf(progress, id);
  if (been.length < 2) return null;
  const ends = Object.values(scriptOf(id).nodes);
  return <div className="paths"><p className="soft">這件事，你走過這幾條路。</p>
    {been.map(({ ending, now }) => { const n = ends.find((e) => e.type === 'ending' && e.endingId === ending); return n?.type === 'ending' && <section key={ending} className={now ? 'now' : undefined}><p><b>{gentleText(n.title)}</b>{now && <small>這一次</small>}</p><Entry text={n.entry} /></section>; })}</div>;
}
