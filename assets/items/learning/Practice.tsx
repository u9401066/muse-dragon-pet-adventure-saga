import { useState } from 'react';
import { ItemIcon } from '../icons/ItemIcon.tsx';
import type { Item } from '../../../src/content/schema.ts';
import { headings, loaves, step, trails, type Heading } from './trails.ts';
import peak from '../../maps/stamps/mountain-1.webp';
import inn from '../../maps/stamps/crossroads-inn.webp';
import './practice.css';

type Props = { advanced: boolean; index: number; next: () => void };

function Loaf({ parts, take }: { parts: number; take: number }) {
  return <div className="loaf" aria-hidden="true">
    {Array.from({ length: parts }, (_, i) => <i key={i} className={i < take ? 'taken' : ''} />)}
  </div>;
}

function Share({ advanced, index, next }: Props) {
  const { take, parts, split } = loaves[index % loaves.length]!;
  const pieces = advanced ? parts * split : parts;
  const [given, give] = useState(0);
  const [checked, check] = useState(false);
  const [shown, reveal] = useState(advanced);
  const compare = given * parts - take * pieces;
  const done = checked && compare === 0;
  function change(n: number) {
    give(n);
    check(false);
  }
  return <>
    <p>兩條麥餅一樣大。希爾薇留了 <strong>{take}/{parts}</strong> 條。分給幼龍一樣多，要拿幾塊？</p>
    {shown && <><small>希爾薇　平分成 {parts} 塊，拿了 {take} 塊</small>
      <Loaf parts={parts} take={take} /></>}
    <small>幼龍　平分成 {pieces} 塊，拿了 {given} 塊</small>
    <Loaf parts={pieces} take={given} />
    <div className="actions">
      <button type="button" disabled={!given || done} onClick={() => change(given - 1)}>放回一塊</button>
      <button type="button" disabled={given === pieces || done} onClick={() => change(given + 1)}>拿一塊</button>
    </div>
    <p className="compare" role="status">{!shown ? '分數下方的數字告訴你整條平分成幾塊，上方的數字告訴你拿幾塊。' : !checked ? '金色是拿出來的麥餅。比比看，兩排金色一樣長嗎？'
      : !done ? '幼龍的那一排' + (compare < 0 ? '短了，還不夠。' : '長了，分得太多了。') + (advanced ? '看看上面一塊能切成下面幾塊。' : '數一數兩排的金色方塊。')
      : <><strong>分得一樣多了！</strong>{advanced ? `每一大塊都切成 ${split} 小塊，${take}/${parts} 和 ${given}/${pieces} 一樣多。` : `一條平分成 ${pieces} 塊，拿 ${given} 塊就是 ${given}/${pieces} 條。`}</>}</p>
    <button type="button" className="slab red" onClick={done ? next : () => {reveal(true); check(true);}}>{done ? '再分一次' : '比一比'}</button>
  </>;
}

function Wayfind({ advanced, index, next }: Props) {
  const trail = trails[index % trails.length]!;
  const [path, walk] = useState([trail.start]);
  const [notice, say] = useState('紅針指北。往哪邊走，才到得了旅店？');
  const [meters, estimate] = useState('');
  const [checked, check] = useState(false);
  const at = path[path.length - 1]!, count = path.length - 1, total = count * trail.meters;
  const arrived = at === trail.inn, done = arrived && (!advanced || (checked && Number(meters) === total));
  function move(h: Heading) {
    const to = step(trail, at, h);
    if (to === 'peak') return say(`往${h}是山壁，繞路走走看。`);
    if (to === 'edge') return say(`往${h}就走出地圖了，換個方向吧。`);
    walk([...path, to]);
    say(`往${h}走了一格，共走了 ${count + 1} 格。`);
  }
  return <>
    <p>帶幼龍從「起」繞過山壁，到旅店休息。{advanced && <strong>每格代表 {trail.meters} 公尺。</strong>}</p>
    <div className="hike" role="img" aria-label={`上北下南，左西右東。${Array.from({length: 20}, (_, i) => (i === at ? '你' : i === trail.inn ? '店' : trail.peaks.includes(i) ? '山' : '路') + (i % 5 === 4 ? '。' : '')).join('')}`}>
      {Array.from({ length: 20 }, (_, i) => <div key={i} className={i === at ? 'here' : path.includes(i) ? 'walked' : ''}>
        {i === trail.inn ? <img src={inn} alt="" /> : trail.peaks.includes(i) ? <img src={peak} alt="" /> : i === trail.start ? '起' : null}
      </div>)}
    </div>
    <p className="compare" role="status">{!arrived ? notice
      : done ? <><strong>旅店的燈亮了！</strong>走了 {count} 格{advanced && `，${count} × ${trail.meters} ＝ ${total} 公尺`}。</>
      : checked ? `再想想，${meters} 公尺${Number(meters) < total ? '太短' : '太長'}了。走了 ${count} 格，每格都要算進去。`
      : `到了！走了 ${count} 格，這條路有多長？`}</p>
    {!arrived && <div className="actions">{headings.map((h, i) => <button type="button" key={h} onClick={() => move(h)}>{['←','↑','↓','→'][i]} {h}</button>)}</div>}
    {arrived && !done && <form className="actions" onSubmit={e => {e.preventDefault(); check(true);}}>
      <label><input aria-label="路程" inputMode="numeric" value={meters} maxLength={8} required pattern="[0-9]+" onChange={e => {estimate(e.target.value); check(false);}} /> 公尺</label>
      <button type="submit">量一量</button>
    </form>}
    {done ? <button type="button" className="slab red" onClick={next}>換一條山路</button> :
      <button type="button" className="slab" disabled={!count} onClick={() => { walk([trail.start]); say('回到起點，這次想走哪條路？'); estimate(''); check(false); }}>回到起點</button>}
  </>;
}

const lessons: Record<string, { title: string; play: typeof Share } | undefined> = {
  'grain-share-ring': { title: '一起分麥餅', play: Share },
  'ridge-wayfinder': { title: '循著紅針走', play: Wayfind },
};

/** 由行囊提供已持有的物品。試用手藝不改變存檔或發放獎勵。 */
export function Practice({ item, grade, children }: { item: Item; grade: number; children: React.ReactNode }) {
  const [index, setIndex] = useState<number | null>(null);
  const lesson = lessons[item.id];
  if (!lesson || item.kind !== 'gear') return children;
  if (index === null) return <>{children}<div className="actions">
    <button type="button" className="slab" onClick={() => setIndex(0)}>{lesson.title}</button>
  </div></>;
  const Play = lesson.play;
  return <div className="gear-practice">
    <div className="focus"><ItemIcon item={item} /><div><small>{item.name}</small><h2>{lesson.title}</h2></div></div>
    <Play key={index} advanced={grade >= 5} index={index} next={() => setIndex(index + 1)} />
    <button type="button" className="back" onClick={() => setIndex(null)}>回到裝備</button>
  </div>;
}
