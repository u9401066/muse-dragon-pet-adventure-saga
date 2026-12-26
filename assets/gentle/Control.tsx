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
    <p className="soft" id={hint}>開啟以後，對手會換上比較溫和的樣子，動作和聲音也輕一點。有幾張故事插圖會換成風景，有些題目不會出現。戰鬥一樣難，隨時都能換回來。</p>
    {temporary && <p className="soft" role="status">這次已經改好了。瀏覽器沒能記住你的選擇，下次開啟遊戲時請再選一次。</p>}
  </>;
}
