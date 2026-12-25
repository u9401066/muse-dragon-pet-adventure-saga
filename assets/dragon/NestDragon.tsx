/** 龍巢與進化頁的靜態圖。舊階段沿用原有表情圖，失敗時保留銀白底圖。 */
import { useEffect, useState } from 'react';
import type { DragonStage } from '../../src/save/types.ts';
import { grown, paintScales, scaleColors, stageTextures } from './battle.ts';

export function NestDragon({ stage, look, fallback, alt, className }: {
  stage: DragonStage; look?: string; fallback: string; alt: string; className?: string;
}) {
  const src = stageTextures(stage)[0]?.[1] ?? fallback;
  const [result, setResult] = useState<{ src: string; look: string; url: string }>();
  useEffect(() => {
    if (!look || !grown(stage)) return;
    const colors = scaleColors(look);
    if (!colors.length) return;
    const image = new Image();
    image.onload = () => {
      const sheet = document.createElement('canvas');
      sheet.width = 600;
      sheet.height = 512;
      const g = sheet.getContext('2d');
      if (!g) return;
      paintScales(g, image, colors);
      setResult({ src, look, url: sheet.toDataURL('image/webp', .92) });
    };
    image.src = src;
    return () => { image.onload = null; };
  }, [stage, src, look]);
  const url = result?.src === src && result.look === look ? result.url : src;
  return <img className={className} src={url} alt={alt} onError={e => {
    if (e.currentTarget.getAttribute('src') !== fallback) e.currentTarget.src = fallback;
  }} />;
}
