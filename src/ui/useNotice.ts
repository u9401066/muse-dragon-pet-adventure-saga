/** 畫面上方的提示，以及內容還在路上時的等待 */
import { useEffect, useRef, useState } from 'react';
import type { Gains } from '../save/actions.ts';
import { gainText } from './flow.ts';
import { faultOf, type Fault } from './edition.ts';

/** 任務的蠟封橫幅 */
export type Seal = 'accepted' | 'progress' | 'completed';

/** fault：為什麼沒送到；why：回報時用得到的原因；tries：在這以前已經連著失敗幾次 */
export type Wait = { retry: (() => void) | null; fault?: Fault; why?: string; tries?: number };

export function useNotice() {
  const [toast, setToast] = useState<{ text: string; id: number; quest?: Seal | undefined; /** 說的是鎮上看得到的事，翻開書頁就收起來 */ town?: boolean } | null>(null);
  /** 正在下載的內容；失敗時留下重試的動作 */
  const [wait, setWait] = useState<Wait | null>(null);
  const tell = (text: string, quest?: Seal) => setToast((t) => ({ text, quest, id: (t?.id ?? 0) + 1 }));
  const point = (text: string) => setToast((t) => ({ text, town: true, id: (t?.id ?? 0) + 1 }));
  /** 說的是鎮上看得到的事，要等手邊沒有書頁蓋著才說（Inside.tsx）。離開那座鎮就不說了 */
  const [aside, setAside] = useState<{ text: string; zone: string } | null>(null);
  const cheer = (g: Gains) => { const text = gainText(g); if (text) tell(text); };
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);

  /** 連著幾次沒送到。按了「等一下再說」又回來的也算，成功一次就重新數 */
  const failed = useRef(0);
  /** 先備好內容與圖再繼續。很快就好的時候不閃出等待畫面 */
  const ready = (job: () => Promise<unknown>, then: () => void) => {
    const slow = setTimeout(() => setWait({ retry: null }), 180);
    void job().then(() => { clearTimeout(slow); failed.current = 0; setWait(null); then(); }, async (e: unknown) => {
      console.error('內容下載失敗', e);
      const fault = await faultOf(e);
      clearTimeout(slow);
      setWait({ fault, tries: failed.current++, why: e instanceof Error ? e.message : String(e), retry: () => { setWait({ retry: null }); ready(job, then); } });
    });
  };
  return { toast, wait, tell, cheer, point, aside, setAside, ready, hush: () => setToast(null), /** 網路斷了，等一下再說 */ later: () => setWait(null) };
}
export type Notice = ReturnType<typeof useNotice>;
