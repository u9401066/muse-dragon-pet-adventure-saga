/** 畫面出錯時的最後一道保護：不讓孩子看到一片白，先存檔再重新打開 */
import { Component, type ReactNode } from 'react';
import { STAMP } from './version.ts';

export class Safe extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  override componentDidCatch(e: unknown) { console.error('畫面出錯', e); }
  override render() { return this.state.broken ? <Broken /> : this.props.children; }
}
/** 也給繪圖資源被手機收走時使用 */
export const Broken = () => (
  <div className="cover"><section className="sheet" role="alert">
    <h2>畫面出了一點問題</h2>
    <p>進度已經存好了。重新打開，就能從剛才的地方繼續。</p>
    <button type="button" className="go" autoFocus onClick={() => location.reload()}>重新打開</button>
    <p className="soft">{STAMP}</p>
  </section></div>
);
