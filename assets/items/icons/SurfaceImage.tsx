import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { finish, materialOf } from '../../battle/worn/surface.ts';

/** 行囊只替放大的單件與試穿圖合成紋理。下面幾十個小格只調色，避免同時解碼第二套圖。 */
export function SurfaceImage({ id, src, alt = '', className, style, fallback }: {
  id: string; src: string; alt?: string; className?: string; style?: CSSProperties; fallback?: string;
}) {
  const image = useRef<HTMLImageElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState<string>();
  const surface = materialOf(id), ready = loaded === src;
  useLayoutEffect(() => {
    const img = image.current, layer = canvas.current, g = layer?.getContext('2d');
    if (!img || !layer || !g || !ready || !img.naturalWidth) return;
    g.clearRect(0, 0, layer.width, layer.height);
    g.drawImage(img, 0, 0, layer.width, layer.height);
    finish(g, id);
    img.hidden = true;
    layer.hidden = false;
    return () => { img.hidden = false; layer.hidden = true; };
  }, [ready, id, src]);
  return <>
    <img ref={image} src={src} className={className} data-material={surface} alt={alt} style={style}
      onLoad={e => {
        const img = e.currentTarget;
        if (surface && img.src !== fallback && img.matches('.pack .focus img, .dressed img')) setLoaded(src);
      }}
      onError={e => {
        if (fallback && e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
      }} />
    {ready && <canvas ref={canvas} hidden width={224} height={224} style={style} className={className}
      aria-label={alt || undefined} aria-hidden={!alt} data-material={surface} />}
  </>;
}
