/** 遊戲裡附了哪些來源網址，各用在哪裡：手札小註、名字石、「真的有這種事」。檢查網址與測試共用 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dir, '../src/content');
interface Loose { status?: string; remark?: { sources: string[] }; chapterId?: string; questId?: string; taleId?: string; readingId?: string }
/** 網址 → 用到它的故事代號 */
export function citedIn(): Map<string, string[]> {
  const out = new Map<string, string[]>(), add = (url: string, from: string) => { const at = out.get(url); if (at) at.push(from); else out.set(url, [from]); };
  for (const dir of ['story', 'quests', 'roads', 'readings']) for (const f of readdirSync(`${root}/${dir}`).filter((e) => e.endsWith('.json')).sort()) {
    const s = JSON.parse(readFileSync(`${root}/${dir}/${f}`, 'utf-8')) as Loose;
    for (const u of s.remark?.sources ?? []) add(u, s.chapterId ?? s.questId ?? s.taleId ?? s.readingId!);
  }
  for (const s of (JSON.parse(readFileSync(`${root}/stones.json`, 'utf-8')) as { stones: { id: string; note: { sources: string[] } }[] }).stones) for (const u of s.note.sources) add(u, `名字石 ${s.id}`);
  if (existsSync(`${root}/truth.json`)) for (const t of (JSON.parse(readFileSync(`${root}/truth.json`, 'utf-8')) as { truths: { id: string; sources: { url: string }[] }[] }).truths) for (const s of t.sources) add(s.url, `真的有這種事 ${t.id}`);
  return out;
}
