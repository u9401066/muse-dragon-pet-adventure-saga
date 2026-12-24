/** 走進一個地方時浮現的地名與題辭，像翻到新的一章。只是看的，不擋操作 */
import { useEffect, useState } from 'react';
import { on } from './world/link.ts';

export function Arrive({ show }: { show: boolean }) {
  const [page, setPage] = useState<{ name: string; line: string; id: number } | null>(null);
  useEffect(() => on('arrive', (p) => setPage((old) => ({ ...p, id: (old?.id ?? 0) + 1 }))), []);
  useEffect(() => { if (!page) return; const t = setTimeout(() => setPage(null), 2800); return () => clearTimeout(t); }, [page]);
  if (!page || !show) return null;
  return <div key={page.id} className={page.line ? 'arrive' : 'arrive room'} role="status"><h2>{page.name}</h2><i aria-hidden="true" />{page.line && <p>{page.line}</p>}</div>;
}
