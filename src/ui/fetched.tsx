/** 按了才下載的一塊畫面。拿不到就在原地說，可以再試一次；不用 React.lazy，它失敗一次就一直失敗，還會把整個遊戲換成「畫面出了一點問題」 */
import { useEffect, useState, type ComponentType } from 'react';
import { again } from '../../assets/runtime/steady.ts';

export function fetched<P extends object>(get: () => Promise<ComponentType<P>>, wait: string): ComponentType<P> {
  let Page: ComponentType<P> | null = null;
  return function Fetched(props: P) {
    const [state, setState] = useState<'wait' | 'lost' | 'ready'>(Page ? 'ready' : 'wait'), [tries, setTries] = useState(0);
    useEffect(() => {
      if (Page) return;
      let live = true; setState('wait');
      again(get).then((page) => { Page = page; if (live) setState('ready'); }, () => { if (live) setState('lost'); });
      return () => { live = false; };
    }, [tries]);
    if (state === 'ready' && Page) return <Page {...props} />;
    return <span className="fetched"><span role="status">{state === 'lost' ? '現在拿不到。看看網路有沒有連上，再試一次。' : wait}</span>
      {state === 'lost' && <button type="button" className="quiet small" onClick={() => setTries((n) => n + 1)}>再試一次</button>}</span>;
  };
}
