/** 在 LINE、Facebook、Instagram 裡打開時，封面上的一行小字：書存在哪個瀏覽器，就只有那個瀏覽器找得到（docs/save-vault.md） */
import { useRef, useState } from 'react';

/** 是不是在別的 App 裡打開的。認不出來就當作不是，不多嘴 */
export const insideApp = (agent: string): boolean => /\bLine\/|\bFBAN\/|\bFBAV\/|\bFB_IAB\/|\bInstagram\b/i.test(agent);
/** 帶著 openExternalBrowser=1 的網址，從 LINE 點開會直接用手機的瀏覽器；對別的 App 沒有作用，也沒有壞處 */
export const outsideUrl = (href: string): string => { const u = new URL(href); u.search = '?openExternalBrowser=1'; u.hash = ''; return u.href; };

export function Outside({ used, agent = navigator.userAgent }: { /** 這裡已經有書了 */ used: boolean; agent?: string }) {
  const [said, setSaid] = useState<'copied' | 'by-hand' | null>(null), box = useRef<HTMLInputElement>(null);
  if (!insideApp(agent)) return null;
  const url = outsideUrl(location.href);
  // 有些 App 不准網頁複製，這時把網址整段反白，讓人自己按複製
  const copy = () => void (navigator.clipboard?.writeText(url) ?? Promise.reject(new Error('不能複製'))).then(() => setSaid('copied'), () => { setSaid('by-hand'); setTimeout(() => box.current?.select()); });
  return <aside className="renewed outside"><p>用手機的瀏覽器打開，書才會一直在。{used && '這裡的書，可以用「選單」裡的「搬存檔與備份」帶過去。'}</p>
    <div><button type="button" className="quiet" onClick={copy}>{said === 'copied' ? '複製好了' : '複製網址'}</button></div>
    {said === 'by-hand' && <input ref={box} readOnly value={url} aria-label="網址" onFocus={(e) => e.currentTarget.select()} />}
    {said && <p role="status">{said === 'copied' ? '貼到瀏覽器上面的網址列，就能打開。' : '長按上面的網址，選「複製」，再貼到瀏覽器。'}</p>}</aside>;
}
