/** 畫面上方的提示，以及內容還在路上時的等待 */
import { useEffect, useState } from 'react';
import type { Gains } from '../save/actions.ts';
import { gainText } from './flow.ts';

/** 任務的蠟封橫幅 */
export type Seal = 'accepted' | 'progress' | 'completed';

export function useNotice() {
  const [toast, setToast] = useState<{ text: string; id: number; quest?: Seal | undefined } | null>(null);
  /** 正在下載的內容；失敗時留下重試的動作 */
  const [wait, setWait] = useState<{ retry: (() => void) | null } | null>(null);
  const tell = (text: string, quest?: Seal) => setToast((t) => ({ text, quest, id: (t?.id ?? 0) + 1 }));
  const cheer = (g: Gains) => { const text = gainText(g); if (text) tell(text); };
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);

  /** 先備好內容與圖再繼續。很快就好的時候不閃出等待畫面 */
  const ready = (job: () => Promise<unknown>, then: () => void) => {
    const slow = setTimeout(() => setWait({ retry: null }), 180);
    void job().then(() => { clearTimeout(slow); setWait(null); then(); }, (e: unknown) => {
      clearTimeout(slow); console.error('內容下載失敗', e);
      setWait({ retry: () => { setWait({ retry: null }); ready(job, then); } });
    });
  };
  return { toast, wait, tell, cheer, ready, hush: () => setToast(null), /** 網路斷了，等一下再說 */ later: () => setWait(null) };
}
export type Notice = ReturnType<typeof useNotice>;
