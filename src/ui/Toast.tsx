/** 畫面上方的提示：任務的蠟封橫幅，或一句話。封面和書裡都用這一個 */
import { gentleText } from '../../assets/gentle/display.ts';
import { QuestBanner } from '../../assets/ui/kit.tsx';
import type { Overlay } from './flow.ts';
import type { Notice } from './useNotice.ts';
import { covering } from './world/link.ts';

export function Toast({ notice: { toast }, overlay: o, free }: { notice: Notice; overlay: Overlay | null; free: boolean }) {
  return toast && o?.kind !== 'battle' && o?.kind !== 'meet' && !(toast.town && !free) && (toast.quest
    ? <div key={toast.id} ref={covering} className="sealed"><QuestBanner state={toast.quest} title={gentleText(toast.text)} /></div>
    : <p key={toast.id} ref={covering} className={free ? 'toast under' : 'toast'} role="status">{gentleText(toast.text)}</p>);
}
