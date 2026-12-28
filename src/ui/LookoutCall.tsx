/** 三燈港小山丘上的望海鏡：先看見起霧的鏡片，按「喚名」把名字填回去，填對了霧才散。填錯可以再試，離開就從頭來 */
import { useState, type ReactNode } from 'react';
import instrument from '../../assets/map/height074/optic/instrument.webp';
import { Recall, type Node } from './Coda.tsx';
import { LookoutGlass } from './LookoutSlip.tsx';
import { Plate } from './Plate.tsx';

/** 已經叫得出名字：對準塔，再放大 */
export const Lookout = () => <div className="lookout"><LookoutGlass named /></div>;

export function LookoutCall({ node, back, onDone }: { node: Node<'recall'>; back?: ReactNode; onDone: () => void }) {
  const [step, go] = useState<'mist' | 'call' | 'clear'>('mist'), clear = step === 'clear';
  if (step === 'call') return <Recall node={node} top={<Plate src={instrument} />} back={back} onDone={() => go('clear')} />;
  return (
    <section className="sheet low">
      <h2 className="ask">{clear ? node.answer : '小山丘上的大鏡筒'}</h2>
      {/* 看見塔、塔裡有誰，都留給後面蒂莉說；鏡片下面換成這裡的話，除霧那一頁也先不給放大的按鈕 */}
      <div className={`scroll lookout told${clear ? ' first' : ''}`}><p>{clear ? '鏡片清楚了。很遠很遠的海上，還飄著一點霧。' : '裡面白白的，什麼也看不見。叫叫看它的名字吧！'}</p><LookoutGlass named={clear} /></div>
      {clear ? <button type="button" className="go" onClick={onDone}>繼續</button> : <div className="row">{back}<button type="button" className="go" onClick={() => go('call')}>喚名</button></div>}
    </section>
  );
}
