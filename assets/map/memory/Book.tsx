import type { Zone } from '../../../src/content/schema.ts';
import type { SaveData } from '../../../src/save/types.ts';
import { echoes, icons } from './echoes.ts';
import art from './traces.webp';

type Props = { progress: SaveData['progress']; zones: Zone[]; here: string; onGo: (id: string) => void };

export function EchoBook({progress, zones, here, onGo}: Props) {
  const pages = zones.flatMap(z => echoes(z,progress).map(e => ({e,z})));
  if (!pages.length) return null;
  const score = (p:typeof pages[number]) => (p.e.read ? 2 : 0) + Number(p.z.id !== here);
  pages.sort((a,b) => score(a)-score(b));
  const unread = pages.filter(p => !p.e.read).length;
  return <details className="echo-book">
    <summary style={{padding:'0.7em 0',cursor:'pointer'}}><b>遠方的回音</b>　{unread ? unread+' 處有新變化' : '翻翻以前的事'}</summary>
    {pages.map(({z,e}) => {
      const i = icons.indexOf(e.icon);
      return <article key={e.flag}>
        <p>{e.read && <span aria-hidden style={{float:'right',width:52,height:52,marginLeft:6,backgroundImage:'url('+art+')',backgroundSize:'400% 300%',backgroundPosition:(i%4)*100/3+'% '+Math.floor(i/4)*50+'%'}} />}
          <b>{z.name}</b>　{z.objects.find(o=>o.id===e.object)?.name}</p>
        {e.read ? <p>{e.text}</p> : here === z.id
          ? <button type="button" className="quiet small" onClick={()=>onGo(e.object)}>帶我去看看</button>
          : <p className="soft">下次經過時，去看看吧。</p>}
      </article>;
    })}
  </details>;
}
