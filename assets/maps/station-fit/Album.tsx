import { useEffect, useState } from 'react';
import { media } from '../../runtime/media.ts';
import { stops } from './measure.ts';

type Index = Readonly<Record<string, string>>;
type Stamp = { id: string; name: string };

function Print({ source, size }: { source: string; size: number }) {
  const [url, show] = useState(() => media.urlNow(source));
  useEffect(() => {
    let live = true;
    void media.urlOf(source).then(u => { if (live) show(u); }, () => {});
    return () => { live = false; };
  }, [source]);
  return url ? <img src={url} alt="" style={{ objectFit: 'contain', width: '100%', height: size, display: 'block' }} />
    : <i aria-hidden="true" style={{ height: size, display: 'block' }} />;
}

/** 使用手札已解鎖的清單。展開一枚才讀取該位住民與兩件小物，圖包離線仍可看站名。 */
export function StationAlbum({ stamps, art, portraits }: { stamps: readonly Stamp[]; art: Index; portraits: Index }) {
  const [open, select] = useState('');
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(76px,1fr))', gap: 6 }}>
    {stamps.map(({ id, name }) => {
      const mark = art[id + '-stamp'], entry = stops[id], active = open === id;
      const details = [[portraits['st-' + id + '-neutral'], entry?.resident], [art[id + '-a'], entry?.items[0]], [art[id + '-b'], entry?.items[1]]] as const;
      return <div key={id} style={{ gridColumn: active ? '1 / -1' : 'auto', textAlign: 'center' }}>
        <button type="button" aria-expanded={active} onClick={() => select(active ? '' : id)}
          style={{ width: '100%', minHeight: 72, borderRadius: 6, padding: 4, background: active ? '#99672f16' : 'transparent', color: '#763b25', border: '1px solid #89582f44', fontSize: 15 }}>
          {mark && <Print source={mark} size={active ? 94 : 52} />}
          {name}{active ? '　收起' : ''}
        </button>
        {active && <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, paddingBlock: 10 }}>
          {details.map(([src, caption], i) => src && <figure key={src} style={{ gridColumn: i ? 'auto' : '1 / -1', margin: 0, fontSize: 15 }}>
            <Print source={src} size={i ? 94 : 164} />
            <figcaption>{caption}</figcaption>
          </figure>)}
        </div>}
      </div>;
    })}
  </div>;
}
