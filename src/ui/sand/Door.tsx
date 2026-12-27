/** 沙盤〈水往哪裡流〉的門：點開才下載（docs/sand.md） */
import { useEffect, useState, type ComponentType } from 'react';
import { again } from '../../../assets/runtime/steady.ts';
import './sand.css';

type Props = { /** 要減少動態：手機的設定，或遊戲裡選了一律減少 */ still: boolean; onClose: () => void };
let Table: ComponentType<Props> | null = null;

export function Sand(props: Props) {
  const [state, setState] = useState<'wait' | 'lost' | 'ready'>(Table ? 'ready' : 'wait'), [tries, setTries] = useState(0);
  useEffect(() => {
    if (Table) return;
    let live = true; setState('wait');
    again(() => import('./SandTable.tsx')).then((m) => { Table = m.SandTable; if (live) setState('ready'); }, () => { if (live) setState('lost'); });
    return () => { live = false; };
  }, [tries]);
  if (state === 'ready' && Table) return <Table {...props} />;
  return <section className="sheet sand"><header><h2>水往哪裡流</h2><button type="button" className="shut" data-back aria-label="闔上" autoFocus onClick={props.onClose}>×</button></header>
    <p role="status">{state === 'lost' ? '沙盤還沒送到。看看網路有沒有連上，再試一次。' : '正在把沙倒進盤子裡……'}</p>
    {state === 'lost' && <button type="button" className="go" onClick={() => setTries((n) => n + 1)}>再試一次</button>}</section>;
}
