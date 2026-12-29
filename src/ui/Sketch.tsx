import { gentleText } from '../../assets/gentle/display.ts';
import marksJson from '../../assets/notes/marks.json';
import { NOTE } from './art-list.ts';
import { Plate } from './Plate.tsx';
const MARKS: Readonly<Record<string, readonly (readonly number[])[]>> = marksJson;

/** 手稿圖。圖還沒畫好就不放，小註照樣能讀 */
export function Sketch({ id, labels }: { id: string; labels: readonly string[] }) {
  const art = NOTE[id], at = MARKS[id];
  if (!art) return null;
  const pinned = at?.length === labels.length;
  return <figure className="sketch"><div><Plate src={art} />
    {pinned && labels.map((t, i) => <span key={t} style={{ left: `${at[i]![0]}%`, top: `${at[i]![1]}%` }}>{gentleText(t)}</span>)}</div>
    {!pinned && <figcaption>{labels.map(gentleText).join('、')}</figcaption>}</figure>;
}
