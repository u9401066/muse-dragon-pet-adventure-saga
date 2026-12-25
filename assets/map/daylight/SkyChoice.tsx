import { useState } from 'react';
import { skies, sun } from './sun.ts';

export function SkyChoice() {
  const [selected, choose] = useState(sun.mode);
  return <>
    <fieldset className="wrap"><legend>路上的天色</legend>
      {skies.map(([value, label]) => <label key={value}>
        <input type="radio" name="sky" checked={value === selected}
          onChange={() => { sun.mode = value; choose(value); }} />{label}
      </label>)}
    </fieldset>
    <p className="soft">隨旅程走，約五分鐘過一天。減少動態時維持白晝。也能選喜歡的天色，直到重新開啟遊戲。找人、解任務，隨時都行。</p>
  </>;
}
