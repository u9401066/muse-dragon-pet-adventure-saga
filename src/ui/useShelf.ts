/** 書架與打開的那一本：讀寫存檔、列出三個位置 */
import { useEffect, useRef, useState } from 'react';
import type { GameAction, Result } from '../save/actions.ts';
import { Book, type Backend } from '../save/book.ts';
import { parseSave, tagOf } from '../save/schema.ts';
import type { SaveData } from '../save/types.ts';
import { sound } from './audio.ts';
import { content } from './content.ts';
import { held } from './held.ts';
import { openBackend, SLOTS } from './storage.ts';
import type { Slot } from './Title.tsx';
import { thoughts } from './thoughts.ts';
import { setAside } from './vault.ts';
import { voice } from './voice.ts';

/** given：由外層提供存檔位置（Muse space）；沒有就自動選帳號或瀏覽器 */
export function useShelf(given: Backend | undefined) {
  const [backend, setBackend] = useState<Backend | null>(given ?? null), [slots, setSlots] = useState<Slot[] | null>(null), [error, setError] = useState(false);
  const book = useRef<Book | null>(null), [, redraw] = useState(0);
  const refresh = () => redraw((n) => n + 1);

  const list = async (b: Backend) => {
    setError(false); setSlots(null);
    try {
      const raw = await Promise.all(Array.from({ length: SLOTS }, (_, i) => b.read(i)));
      setSlots(raw.map((r) => { if (!r) return null; try { return { save: parseSave(r) }; } catch (e) { console.warn('存檔讀不出來，保留原檔', e); return { broken: true, raw: r, later: tagOf(r).later }; } }));
    } catch (e) { console.warn('讀不到存檔', e); setSlots([]); setError(true); }
  };
  useEffect(() => {
    let alive = true;
    if (!given) void openBackend().then((b) => { if (alive) setBackend(b); });
    return () => { alive = false; };
  }, []);
  useEffect(() => { if (backend) void list(backend); }, [backend]);

  const save = book.current?.save ?? null;
  useEffect(() => { if (save) sound.enable(save.settings.sound); }, [save?.settings.sound]);
  useEffect(() => { if (save && !save.settings.voice) voice.stop(); }, [save?.settings.voice]);
  return {
    backend, slots, error, book, save, refresh,
    list: () => void list(backend!),
    remove: (slot: number) => { const s = slots?.[slot]; void (async () => {
      // 讀不出來的那一本，刪掉以前先把原文收起來，搬存檔那一頁還拿得到
      if (s && 'broken' in s) await setAside(slot, s.raw).catch((e: unknown) => console.warn('原文收不起來', e));
      await backend!.remove(slot);
    })().then(() => { if (s && 'save' in s) thoughts.forget(s.save.sync.book); return list(backend!); }, () => setError(true)); },
    /** 把別處搬來的存檔放進空位；由伺服器結算的地方（Muse space）不能這樣放 */
    take: backend && !backend.send ? async (slot: number, data: SaveData): Promise<boolean> => {
      try { if (await backend.read(slot)) return false; await backend.write(slot, data); setSlots((all) => all?.map((x, i) => (i === slot ? { save: data } : x)) ?? null); return true; } catch (e) { console.warn('搬不進來', e); return false; }
    } : null,
    open: (slot: number, data: SaveData) => { book.current?.close(); book.current = new Book(backend!, slot, data, content, refresh); held.book = book.current; },
    close: () => { book.current?.close(); book.current = null; held.book = null; void list(backend!); },
    act: (a: GameAction): Result => { const r = book.current!.act(a); sound.cue(a.type, r); return r; },
  };
}
export type Shelf = ReturnType<typeof useShelf>;
