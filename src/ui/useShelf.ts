/** 書架與打開的那一本：讀寫存檔、列出三個位置 */
import { useEffect, useRef, useState } from 'react';
import type { GameAction, Result } from '../save/actions.ts';
import { Book, type Backend } from '../save/book.ts';
import { parseSave, tagOf } from '../save/schema.ts';
import type { SaveData } from '../save/types.ts';
import { sound } from './audio.ts';
import { content } from './content.ts';
import { held } from './held.ts';
import { settled } from './stale-page.ts';
import { openBackend, SLOTS } from './storage.ts';
import { forgetMissed, tally } from './tally.ts';
import type { Slot } from './Title.tsx';
import { thoughts } from './thoughts.ts';
import { setAside } from './vault.ts';
import { voice } from './voice.ts';

/** 從架上拿掉一本。讀不出來的，先把原文收起來，搬存檔那一頁還拿得到；收不起來就不刪，回傳 false。sure：已經帶走原檔，孩子說還是要刪 */
export async function dropBook(b: Backend, slot: number, s: Slot | undefined, sure = false): Promise<boolean> {
  if (s && 'broken' in s) try { await setAside(slot, s.raw); } catch (e) { console.warn('原文收不起來', e); if (!sure) return false; }
  if (b.commit) {
    const raw = await b.read(slot);
    if (!s || raw == null) return false;
    if ('broken' in s) {
      if (JSON.stringify(s.raw) !== JSON.stringify(raw)) return false;
    } else {
      const latest = parseSave(raw);
      if (latest.sync.rev !== s.save.sync.rev || latest.sync.book !== s.save.sync.book || latest.sync.updatedAt !== s.save.sync.updatedAt) return false;
    }
    return b.commit(slot, raw, null);
  }
  await b.remove(slot);
  return true;
}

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
  // 書正常打開或存好了：下次再遇到更新，從頭請人重新整理
  const state = book.current?.state;
  useEffect(() => { if (state === 'saved') settled(); }, [state]);
  return {
    backend, slots, error, book, save, refresh,
    list: () => void list(backend!),
    /** 沒有刪掉時回傳 false，書還在架上 */
    remove: async (slot: number, sure?: boolean): Promise<boolean> => {
      const s = slots?.[slot];
      try { if (!await dropBook(backend!, slot, s, sure)) return false; } catch (e) { console.warn('刪不掉', e); setError(true); return true; }
      if (s && 'save' in s) { thoughts.forget(s.save.sync.book); forgetMissed(s.save.sync.book); }
      void list(backend!);
      return true;
    },
    /** 把別處搬來的存檔放進空位；由伺服器結算的地方（Muse space）不能這樣放 */
    take: backend && !backend.send ? async (slot: number, data: SaveData): Promise<boolean> => {
      try {
        if (backend.commit) {
          if (!await backend.commit(slot, null, data)) return false;
        } else {
          if (await backend.read(slot)) return false;
          await backend.write(slot, data);
        }
        setSlots((all) => all?.map((x, i) => (i === slot ? { save: data } : x)) ?? null);
        return true;
      } catch (e) { console.warn('搬不進來', e); return false; }
    } : null,
    open: (slot: number, data: SaveData) => { book.current?.close(); book.current = new Book(backend!, slot, data, content, refresh); held.book = book.current; },
    close: () => { book.current?.close(); book.current = null; held.book = null; void list(backend!); },
    act: (a: GameAction): Result => { const before = book.current!.save, r = book.current!.act(a); tally(before, a, r); sound.cue(a.type, r); return r; },
  };
}
export type Shelf = ReturnType<typeof useShelf>;
