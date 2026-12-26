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
    <p className="soft">天色會跟著旅程變，大約五分鐘過一天。開啟「減少動態」時，一直都是白天。也可以自己選喜歡的天色，重新開啟遊戲後會恢復。選「跟著真正的時間」，外面天黑，遊戲裡也會天黑。什麼時候都可以找人、解任務。</p>
  </>;
}
