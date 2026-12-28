/** 野外的失名者在畫面這一邊：什麼時候下載、有沒有一隻正在過來、旁邊有沒有住下來的。規則在 roaming.ts，大地圖自己畫 */
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Arrival } from '../engine/roam/index.ts';
import type { Book } from '../save/book.ts';
import { sound } from './audio.ts';
import type { Wilds } from './roaming.ts';
import { on } from './world/link.ts';

export function useWild(book: RefObject<Book | null>) {
  const wild = useRef<Wilds | null>(null), loading = useRef<Promise<void> | null>(null);
  /** 正在過來的那一隻：旅伴先不說話，觀察的按鈕收起來 */
  const [chasing, setChasing] = useState(false);
  /** 站在旁邊的那一隻，可以找牠練習 */
  const [friend, setFriend] = useState<string | null>(null);
  /** 到了大地圖上。第一次才下載，地圖不等它；沒下載到，下次進場再試 */
  const arrive = (why: Arrival) => {
    if (wild.current) return wild.current.arrive(why);
    const mine = book.current;
    if (!mine || loading.current || why === 'tab') return;
    const job = loading.current = import('./roaming.ts').then(({ Wilds }) => { if (loading.current === job && book.current === mine) wild.current = new Wilds(() => book.current?.save); })
      .catch((e: unknown) => console.warn('野外的失名者暫時沒有載到', e)).finally(() => { if (loading.current === job) loading.current = null; });
  };
  useEffect(() => {
    const back = () => { if (!document.hidden) wild.current?.arrive('tab'); };
    document.addEventListener('visibilitychange', back);
    const off = [on('chase', setChasing), on('friend', setFriend), on('cue', (what) => (what === 'notice' ? sound.play('combo', 0, 0.5) : sound.play('bell', 0, 0.3)))];
    return () => { document.removeEventListener('visibilitychange', back); off.forEach((f) => f()); };
  }, []);
  return { wild, chasing, friend, arrive, /** 換一本書：從頭排過 */ reset: () => { wild.current = null; loading.current = null; } };
}
