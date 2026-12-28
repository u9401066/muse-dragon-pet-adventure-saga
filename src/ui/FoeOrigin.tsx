/** 圖鑑裡「牠像真的什麼」：這一種失名者是從哪個傳說、哪樣真東西想出來的。文字和來源翻開那一種才下載（docs/notes.md） */
import type { Origin } from '../content/haunts.ts';
import notesJson from '../content/foe-notes.json';
import { Remark } from './Notes.tsx';

const origins = notesJson.origins as readonly Origin[];
export function FoeOrigin({ id }: { id: string }) {
  const o = origins.find((e) => e.id === id);
  return o ? <Remark of={{ title: '牠像真的什麼', text: o.note, sources: o.sources.map((s) => s.url) }} /> : null;
}
