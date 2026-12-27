/** 「離開・重來」：打到一半想停下來時問一次。沙漏停著，選完去哪裡在 useBattle.ts */
import { Outfit } from './Outfit.tsx';
import { gentleName } from '../../../assets/gentle/display.ts';
import type { Bout } from './useBout.ts';
import { companionOf } from './words.ts';

export function Leave({ bout }: { bout: Bout }) {
  const { props: { foe, road, rite, onQuit }, round } = bout;
  const { intro, over, ended, calling, leaving, known, setLeaving } = round;
  return (
    <>
      {!intro && !over && !ended && !calling && <button type="button" className="quit" onClick={() => setLeaving(true)}>離開・重來</button>}
      {leaving && !over && !ended && <section className="desk ask-quit" role="dialog" aria-modal="true" aria-labelledby="quit">
        <h2 id="quit">先不打了嗎？</h2>
        <div className="scroll">
          <p>{road ? '影子會退回霧裡，你們留在原地，不用回城鎮。' : rite ? '這一場就當作沒打過，隨時可以再來。'
            : known ? `${companionOf(foe)}說沒關係，想練習的時候再來。` : `${gentleName(foe.id, foe.name)}會留在這裡等你們，這一場就當作沒打過。`}</p>
          <p className="soft">行囊裡的東西一樣都不會少。答過的題還是會記著。</p><Outfit bout={bout} /></div>
        <button type="button" className="go" onClick={() => setLeaving(false)}>繼續打</button>
        <div className="row"><button type="button" className="quiet" onClick={() => onQuit(false)}>先離開</button>
          <button type="button" className="quiet" onClick={() => onQuit(true)}>從頭再打</button></div>
      </section>}
    </>
  );
}
