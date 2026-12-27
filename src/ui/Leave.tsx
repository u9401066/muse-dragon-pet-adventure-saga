/**
 * 先離開：每個出題的畫面左上角都有，位置和字都一樣（docs/leave.md）。
 * 放在那一張 .sheet 的前面，紙張會自己讓出位置（game.css 的 .leave）。
 */
import { useState, type ReactNode } from 'react';

/** 沒有關閉鈕的畫面，也讓手機的返回和 Esc 關得掉（back.ts） */
export const Back = ({ to }: { to: () => void }) => <i hidden data-back onClick={to} />;

/** say：離開以前先說清楚東西留在哪裡、怎麼回來；沒有寫就是沒有東西會少，直接離開 */
export function Leave({ title = '先停在這裡嗎？', say, stay = '繼續', onLeave }: { title?: string; say?: ReactNode; stay?: string; onLeave: () => void }) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button type="button" className="leave" data-back onClick={() => (say ? setAsking(true) : onLeave())}>先離開</button>
      {asking && <div className="leave-ask"><section className="sheet low" role="dialog" aria-modal="true" aria-labelledby="leave">
        <h2 id="leave">{title}</h2>{say}
        <div className="row"><button type="button" className="quiet" onClick={onLeave}>先離開</button><button type="button" data-back className="go" onClick={() => setAsking(false)}>{stay}</button></div>
      </section></div>}
    </>
  );
}
