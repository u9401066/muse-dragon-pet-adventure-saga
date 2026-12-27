import { useState } from 'react';
import { always, setStill } from './motion.ts';

/** 「減少動態」的選擇。地圖在關掉面板以後換過來 */
export function StillChoice() {
  const [on, choose] = useState(always), [kept, keep] = useState(true);
  return <>
    <fieldset><legend>減少動態</legend>
      {([[false, '跟著手機'], [true, '一律減少']] as const).map(([value, label]) => <label key={label}>
        <input type="radio" name="still" checked={on === value} onChange={() => { keep(setStill(value)); choose(value); }} />{label}
      </label>)}
    </fieldset>
    <p className="soft">看畫面動會頭暈，就選「一律減少」：水和雲停下來，戰鬥不搖晃，換頁也不滑動。{!kept && '瀏覽器沒能記住這個選擇，下次開啟時請再選一次。'}</p>
  </>;
}
