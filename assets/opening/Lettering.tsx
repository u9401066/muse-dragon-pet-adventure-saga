import { useEffect, useState, type CSSProperties } from 'react';

/** 先排好真字，讀屏、離線與高對比模式都讀得到。四個字共用一張透明圖。 */
export function Lettering({ name, src }: { name: string; src?: string | undefined }) {
  const [loaded, setLoaded] = useState('');
  useEffect(() => {
    if (!src || name !== '歸名物語' || window.matchMedia?.('(forced-colors: active)').matches) return;
    const image = new Image();
    image.onload = () => setLoaded(src);
    image.src = src;
    return () => { image.onload = null; };
  }, [name, src]);
  const show = src && src === loaded && name === '歸名物語';
  return <>{[...name].map((c, i) => <span key={i} style={{
    '--at': `${0.4 + i * 0.45}s`, display: 'inline-block', width: '1.08em', letterSpacing: 'normal', textIndent: 0,
    ...(show ? {
      color: 'transparent', textShadow: 'none', backgroundImage: `url("${src}")`, backgroundRepeat: 'no-repeat',
      backgroundSize: '200% 200%', backgroundPosition: `${i % 2 * 100}% ${Math.floor(i / 2) * 100}%`,
      filter: 'drop-shadow(0 2px 1px #28180f) drop-shadow(0 0 5px #27130ac9)',
    } : {}),
  } as CSSProperties}>{c}</span>)}</>;
}
