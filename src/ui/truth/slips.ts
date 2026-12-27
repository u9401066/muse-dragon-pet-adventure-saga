/** 手札小註照年級和地方排好。只整理已經下載的內容；還沒下載的由呼叫的人先拿（docs/packs.md） */
import { roadTales } from '../../content/catalog.ts';
import { finished } from '../../engine/library.ts';
import { pieced } from '../../engine/stones.ts';
import type { SaveData } from '../../save/types.ts';
import { kingdom, readings, scripts, stones, zones } from '../content.ts';
import { bankOf, roadPack } from '../packs.ts';

export interface Slip { id: string; from: string; title: string; text: string; sources: readonly string[] }
export interface Place { id: string; name: string; grade: number; /** 要先下載哪一包 */ pack: string }
type Progress = SaveData['progress'];

const GRADES = [3, 4, 5, 6, 7];
/** 書庫短文有小註的年級；多了別的年級，tests/truth.smoke.ts 會提醒 */
const BOOKS = [3, 5];
/** crown 是王城四周，王國地圖沒有替它取名字 */
const regionName = (id: string) => kingdom.regions.find((r) => r.id === id)?.name ?? '長明城外';
/** 會夾出小註的地方：城鎮、長路、書庫。序章沒有小註 */
export const places: readonly Place[] = GRADES.flatMap((grade) => [
  ...zones.filter((z) => z.grade === grade && !z.home).map((z) => ({ id: z.id, name: z.name, grade, pack: z.id })),
  ...[...new Set(roadTales.filter((t) => t.grade === grade).map((t) => t.region))].map((r) => ({ id: `road-${r}-${grade}`, name: `${regionName(r)}的路上`, grade, pack: roadPack(r) })),
  ...(BOOKS.includes(grade) ? [{ id: `books-${grade}`, name: '書庫的短文', grade, pack: bankOf(grade) }] : []),
]);

/** p 是 null 就全部都給（家長看的） */
export function slipsAt(place: Place, p: Progress | null): Slip[] {
  const done = (id: string) => !p || !!p.story[id]?.ending, out: Slip[] = [];
  if (place.id.startsWith('books-')) return readings.flatMap((r) => (r.grade === place.grade && r.remark && (!p || finished(r, p)) ? [{ id: r.readingId, from: r.title, ...r.remark }] : []));
  for (const s of scripts) {
    if (!s.remark) continue;
    const [id, at] = 'chapterId' in s ? [s.chapterId, zones.find((z) => z.story === s.chapterId)?.id] : 'questId' in s ? [s.questId, s.zone] : [s.taleId, `road-${s.region}-${s.grade}`];
    if (at === place.id && done(id)) out.push({ id, from: s.title, ...s.remark });
  }
  for (const s of stones) if (s.zone === place.id && (!p || p.flags.includes(pieced(s.id)))) out.push({ id: s.id, from: '名字石', ...s.note });
  return out;
}
