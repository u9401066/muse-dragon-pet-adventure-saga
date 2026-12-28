/** 分包下載：走到哪一區才下載哪一區（docs/packs.md） */
import { questZones, roadTales } from '../content/catalog.ts';
import type { Pack } from '../content/pack.ts';
import type { SaveData } from '../save/types.ts';
import { levelAt, shares } from '../engine/reach.ts';
import { Unread } from '../../assets/runtime/steady.ts';
import { addPack, towns, zones } from './content.ts';
import { parcel } from './part.ts';

type Source = (id: string) => Promise<Pack>;
let source: Source | null = null;
/** 單一檔案版不設定來源，內容早已全部在裡面（packs-all.ts） */
export const packsFrom = (s: Source | null, tools: (() => Promise<void>) | null = null): void => { source = s; makers = tools && parcel('出題程式', tools); jobs.clear(); };
/** 出題程式另外一包，有題庫的時候才需要 */
let makers: (() => Promise<void>) | null = null;

/** 內容和這一版的程式對不上時，說清楚是讀不懂，不是連不上 */
const put = (id: string, p: Pack): void => { try { addPack(p); } catch (e) { console.error(`${id} 讀不懂`, e); throw new Unread(`讀不懂 ${id}`); } };
const jobs = new Map<string, Promise<void>>();
const one = (id: string): Promise<void> => {
  let job = jobs.get(id);
  // 失敗的不留著，下次可以再試
  if (!job) jobs.set(id, (job = source!(id).then((p) => put(id, p)).catch((e: unknown) => { jobs.delete(id); throw e; })));
  return job;
};
export const needPacks = async (ids: readonly string[]): Promise<void> => { if (source) await Promise.all([...[...new Set(ids)].map(one), ...(makers && ids.some((id) => id.startsWith('grade-')) ? [makers()] : [])]); };

/** 主線的來龍去脈、線索、想一想：讀完一幕、前情提要、任務和手札都要，翻開哪一本都帶上（docs/packs.md） */
export const NOTES = 'notes';
/** 一條長路的路邊故事 */
export const roadPack = (region: string): string => `road-${region}`;
/** 走上長路前要有的；還沒有故事的路不必下載 */
export const roadPacks = (region: string): string[] => (roadTales.some((t) => t.region === region) ? [roadPack(region)] : []);
export const bankOf = (grade: number): string => `grade-${grade}`;
/** 照各科程度，現在抽得到哪幾個年級的題 */
export const nearGrades = (p: Pick<SaveData['progress'], 'subjects'>): number[] => [...new Set(Object.values(p.subjects).flatMap((s) => [...shares(s.reach).map((x) => x.grade), levelAt(s.reach)]))].sort();
/** 開戰與解咒用的題庫，以及這個地區的劇本。城區要先有那座城的劇本，才知道霧散了沒 */
export const zonePacks = (id: string): string[] => { const z = zones.find((e) => e.id === id); return z ? (z.home ? [id] : [...(z.ward ? [z.ward] : []), id, bankOf(z.grade)]) : []; };
/** 翻開一本存檔前要有的：自己年級、走過的地區、錯題本裡的題目 */
export function savePacks({ player, progress }: SaveData): string[] {
  const been = [...towns.filter((z) => progress.story[z.story]).map((z) => z.id), ...questZones.filter((q) => progress.story[q.id]).map((q) => q.zone), ...(player.mapPos ? [player.mapPos.zone] : [])];
  const grades = [player.grade, ...nearGrades(progress), ...[...progress.wrongBook, ...Object.keys(progress.review)].flatMap((id) => { const g = /(?:-g|^r|^e|^read-[res])([3-7])-/.exec(id)?.[1]; return g ? [Number(g)] : []; })]; // 序章的題是 g0，隨長明城下載，沒有自己的題庫
  const roads = roadTales.filter((t) => progress.story[t.id]).map((t) => roadPack(t.region));
  return [...new Set([NOTES, ...grades.map(bankOf), ...been.flatMap(zonePacks), ...roads])];
}
