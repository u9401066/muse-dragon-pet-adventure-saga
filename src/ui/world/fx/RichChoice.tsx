import { useState } from 'react';
import { RICH, rich, setRich } from './level.ts';

/** 「畫面效果」：燈光、水波、雲影和龍息火星要不要畫 */
export function RichChoice() {
  const [selected, choose] = useState(rich);
  return <>
    <fieldset className="wrap"><legend>畫面效果</legend>
      {RICH.map(([value, label]) => <label key={value}>
        <input type="radio" name="rich" checked={value === selected} onChange={() => { setRich(value); choose(value); }} />{label}
      </label>)}
    </fieldset>
    <p className="soft">夜裡的燈光、水波、雲影和龍息的火星。自動：手機跑不順時會自己關掉。省電：一直關著，比較不會發燙。</p>
  </>;
}
