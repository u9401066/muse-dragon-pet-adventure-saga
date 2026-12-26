import { useId, useState } from 'react';
import { gentle, setGentle } from './mode.ts';

/** 封面與設定共用。只改這臺裝置的顯示偏好，不寫入任何一本存檔。 */
export function GentleChoice() {
  const hint = useId();
  const [on, select] = useState(gentle);
  const [temporary, warn] = useState(false);

  function change(next: boolean) {
    warn(!setGentle(next));
    select(next);
  }

  return <>
    <fieldset aria-describedby={hint}>
      <legend>安心顯示</legend>
      {([[true, '開啟'], [false, '關閉']] as const).map(([value, label]) => (
        <label key={label}>
          <input type="radio" name="gentle" checked={on === value} onChange={() => change(value)} />{label}
        </label>
      ))}
    </fieldset>
    <p className="soft" id={hint}>對手的模樣和動作會溫和些。有些故事會改看風景，練習時會略過少數題目。戰鬥難度不變。</p>
    {temporary && <p className="soft" role="status">這次已經改好了。瀏覽器沒能記住你的選擇，下次開啟遊戲時請再選一次。</p>}
  </>;
}
