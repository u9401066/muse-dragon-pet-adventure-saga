/** 面板最上面的一排分頁：點一下就換頁，不必關掉重開。右邊的叉闔上面板 */
import type { ReactNode } from 'react';
import type { Tab } from './panels.ts';

export function Ribbon({ name, tabs, tab, marks, onTab, onClose }: { name: string; tabs: readonly (readonly [Tab, string])[]; tab: Tab; /** 提醒：數字，或只亮一個紅點 */ marks: Partial<Record<Tab, number | boolean>>; onTab: (t: Tab) => void; onClose: () => void }) {
  return <header className="ribbon">
    <div role="tablist" aria-label={name}>{tabs.map(([id, text]) => <button key={id} type="button" role="tab" aria-selected={id === tab} onClick={() => onTab(id)}>{text}
      {!!marks[id] && <b className="heed">{marks[id] === true ? '' : marks[id]}</b>}</button>)}</div>
    <button type="button" data-back className="shut" aria-label="闔上" onClick={onClose}>×</button>
  </header>;
}
/** 只有一欄可以捲的分頁 */
export const Leaf = ({ head, children }: { head: ReactNode; children: ReactNode }) => <section className="sheet">{head}<div className="scroll">{children}</div></section>;
/** 一頁裡有好幾段時的小標籤：點了就捲到那一段，全部的內容仍在同一頁 */
export const Jumps = ({ list }: { list: readonly (readonly [id: string, text: string, count: number])[] }) => <div className="jumps">{list.map(([id, text, count]) => <button key={id} type="button" onClick={(e) => e.currentTarget.closest('.sheet')!.querySelector(`#to-${id}`)?.scrollIntoView({ block: 'start' })}>{text}{count > 0 && <small>{count}</small>}</button>)}</div>;
