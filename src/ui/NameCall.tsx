/** 喊出真名：名字補回一半以後，點空格把剩下的字填滿。喊錯會直接挨打（docs/battle.md） */
import { useState } from 'react';
import type { Foe } from '../content/schema.ts';
import { inscriptionOf, NAME_ROW } from '../engine/duel.ts';
import { Old } from './battle/Old.tsx';

export function NameCall({ foe, name, text, foeHp, max, clue, tiles, onCall, onBack }: {
  foe: Pick<Foe, 'id' | 'kind'>; /** 對手復名後的稱呼 */ name: string; /** 完整的真名 */ text: string; foeHp: number; max: number; clue: string; tiles: readonly string[];
  onCall: (said: string) => void; onBack: () => void;
}) {
  const slots = inscriptionOf(text, foeHp, max), gaps = slots.flatMap((c, i) => (c.known ? [] : [i]));
  // 空格 → 字牌的位置；打字的字直接記字
  const [put, setPut] = useState<Record<number, { char: string; tile: number | null }>>({}), [at, setAt] = useState(gaps[0]!), [typed, setTyped] = useState('');
  const fill = (chars: readonly { char: string; tile: number | null }[]) => {
    const now = { ...put }, order = [...gaps.filter((g) => g >= at), ...gaps.filter((g) => g < at)];
    let spot = at;
    for (const [i, c] of chars.entries()) { const g = i === 0 ? at : order.slice(1).find((x) => !now[x]); if (g === undefined) break; now[g] = c; spot = g; }
    setPut(now);
    setAt([...gaps.filter((g) => g > spot), ...gaps].find((g) => !now[g]) ?? spot);
  };
  const used = new Set(Object.values(put).map((p) => p.tile)), ready = gaps.every((g) => put[g]);
  const type = () => { const chars = [...typed.replace(/[^\p{Script=Han}]/gu, '')]; if (chars.length) fill(chars.map((char) => ({ char, tile: null }))); setTyped(''); };
  return <>
    <h2>喊出{name}的真名</h2>
    <p className="soft">{clue}</p>
    <div className="name-grid" aria-label="真名">{slots.map((c, i) => c.known
      ? <b key={i} className="known">{c.char}</b>
      : <button type="button" key={i} className={put[i] ? 'put' : ''} aria-pressed={at === i} aria-label={`第 ${i + 1} 個字${put[i] ? `，現在是${put[i]!.char}` : '，空白'}`}
        onClick={() => { if (at === i && put[i]) { const { [i]: _, ...rest } = put; setPut(rest); } setAt(i); }}>{put[i]?.char ?? <Old foe={foe} char={c.char} at={i} />}</button>)}</div>
    <div className="tiles">{tiles.map((char, tile) => <button type="button" key={tile} disabled={used.has(tile)} onClick={() => fill([{ char, tile }])}>{char}</button>)}</div>
    <form className="typed" onSubmit={(e) => { e.preventDefault(); type(); }}><input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="自己打字" placeholder="也可以自己打字" autoComplete="off" maxLength={NAME_ROW * 2} />
      <button type="submit" className="quiet" disabled={!typed}>填進去</button></form>
    <p className="soft risk">要全部填對才行。喊錯了，牠會馬上攻擊。</p>
    <div className="row last"><button type="button" data-back className="quiet" onClick={onBack}>先不要</button>
      <button type="button" className="go" disabled={!ready} onClick={() => onCall(slots.map((c, i) => (c.known ? c.char : put[i]!.char)).join(''))}>大聲喊出來</button></div>
  </>;
}
