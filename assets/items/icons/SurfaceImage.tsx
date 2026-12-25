import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useArt } from '../../../src/ui/Opening.tsx';
import { finish, materialOf } from '../../battle/worn/surface.ts';

/** 行囊只替放大的單件與試穿圖合成紋理。下面幾十個小格只調色，避免同時解碼第二套圖。 */
type Props = {
  id: string; src: string; alt?: string; className?: string; style?: CSSProperties; fallback?: string;
};

/** 同件物品在清單用原圖，試穿時才取側面圖。換件就卸下舊圖，避免慢回應蓋回來。 */
export function SurfaceImage(props: Props) {
  return props.src.startsWith('pack:') ? <Packed key={props.src} {...props} /> : <Surface {...props} />;
}

function Packed(props: Props) {
  const src = useArt(props.src);
  return src ? <Surface {...props} src={src} /> : null;
}

function Surface({ id, src, alt = '', className, style, fallback }: Props) {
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
