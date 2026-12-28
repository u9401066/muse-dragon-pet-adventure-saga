/** 失名者的小圖：把復名以後的樣子縮小、去掉透明邊，畫進圓框裡。安心版用安心版的圖。圖還沒到，先畫一間小窩 */
import { useEffect, useRef, useState } from 'react';
import { again } from '../../assets/runtime/steady.ts';
import { FOES, foeSkin, gentleUrl } from './battle-art.ts';
import { thumbnail } from './world/foe-map.ts';

/** 圓框裡的圖多大（像素，兩倍解析度） */
const SIZE = 72;
const kept = new Map<string, HTMLCanvasElement>();
/** 原圖一張一兩 MB，一次只解一張，手機的記憶體才不會一下子滿掉 */
let line: Promise<unknown> = Promise.resolve();
function faceOf(id: string): Promise<HTMLCanvasElement | null> {
  const skin = foeSkin(id, 'kingdom'), url = skin.startsWith('gentle-') ? gentleUrl(skin) : FOES[id]?.restored;
  if (!url) return Promise.resolve(null);
  const job = line.then(async () => {
    const had = kept.get(url);
    if (had) return had;
    const img = await again(() => thumbnail(url)), el = document.createElement('canvas'), k = SIZE / Math.max(img.width, img.height);
    el.width = el.height = SIZE;
    const g = el.getContext('2d')!; g.imageSmoothingQuality = 'high';
    g.drawImage(img, (SIZE - img.width * k) / 2, (SIZE - img.height * k) / 2, img.width * k, img.height * k);
    kept.set(url, el); return el;
  });
  line = job.catch(() => null);
  return job.catch(() => null);
}

export function FoeFace({ id }: { id: string }) {
  const paper = useRef<HTMLCanvasElement>(null), [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true; setReady(false);
    void faceOf(id).then((img) => { const g = live && img && paper.current?.getContext('2d'); if (!g) return; g.clearRect(0, 0, SIZE, SIZE); g.drawImage(img, 0, 0); setReady(true); });
    return () => { live = false; };
  }, [id]);
  return <span className="foe-face" aria-hidden="true">
    {!ready && <svg viewBox="0 0 24 24"><path d="M4 12.5 12 5l8 7.5M6.5 11v8h11v-8M10 19v-4.5a2 2 0 0 1 4 0V19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
    <canvas ref={paper} width={SIZE} height={SIZE} hidden={!ready} /></span>;
}
