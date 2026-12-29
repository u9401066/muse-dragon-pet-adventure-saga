import { practiceSet } from '../../assets/gentle/quiz.ts';
/** 面板與分頁：現在看得到哪些、該提醒什麼、翻到哪一頁。分頁的名單在 panels.ts */
import { absent } from '../engine/company.ts';
import { fought } from '../engine/first.ts';
import { nextStage } from '../engine/growth.ts';
import { canLearn } from '../engine/skilltree.ts';
import type { SaveData } from '../save/types.ts';
import { missedIn, mistOf, zones } from './content.ts';
import { realm } from './realm.ts';
import type { DockKey } from './Dock.tsx';
import type { Overlay } from './flow.ts';
import { departure, unmet } from '../engine/quest.ts';
import { calling, panelOf, PANELS, tabsOf, type PanelId, type Tab } from './panels.ts';
import type { Shelf } from './useShelf.ts';
import type { Travel } from './useTravel.ts';
import type { Walk } from './useWalk.ts';

type Reader = { shelf: Shelf; walk: Walk; trip: Travel; overlay: Overlay | null; show: (o: Overlay | null) => void };

/** 寫錯的題還有幾題。第一場戰鬥以前先不數，免得故事裡答錯一題就亮紅字 */
export const missedCount = (save: SaveData | null | undefined): number => (save && fought(save) ? practiceSet(missedIn(save.progress.wrongBook)).length : 0);

export function pagesOf({ shelf: { save, act }, walk: { where, zone }, trip, overlay: o, show }: Reader) {
  /** 底部列要提醒的事 */
  const town = where === 'zone', gate = town && save ? departure(zone, save.progress, zones) : null, alone = town && save ? unmet(zone, save.progress, zones) : !save;
  const heed = save && {
    // 還沒遇見她以前，不提她
    sylvie: !alone && !absent('sylvie', save.progress) && canLearn(save, 'sylvie'), dragon: canLearn(save, 'dragon'),
    hungry: save.dragon.needs.hunger < 30, grow: !!nextStage(save)?.ready,
  };
  const scene = { alone, early: !!gate?.locked, town };
  const learn = !!heed && (heed.sylvie || (!scene.alone && heed.dragon)), care = !!heed && !scene.alone && !scene.early && (heed.hungry || heed.grow);
  const missed = missedCount(save);
  const panel = o?.kind === 'panel' ? panelOf(o.tab) : null;
  /** 打開面板的一頁。面板開著時也用它換頁 */
  const turn = (tab: Tab, say?: string) => {
    if (!tabsOf(panelOf(tab), scene).some(([id]) => id === tab)) return;
    if (tab === 'nest') act({ type: 'tick' }); else if (panelOf(tab) === 'atlas') trip.mark();
    // 在鎮裡讀檔或推進故事後，還沒有走出城就能開全圖。
    if (tab === 'map' && save) {
      const step = mistOf(save.progress);
      if (realm().mistStep !== step) realm().retreat(step);
    }
    show({ kind: 'panel', tab, ...(say ? { say } : {}) });
  };
  /** 底部列：開著的再點一次就闔上 */
  const openPanel = (id: PanelId) => {
    if (panel === id) return show(null);
    turn(id === 'mates' ? calling({ learn, care }) : id === 'atlas' ? (scene.town ? 'town' : 'map') : PANELS[id].tabs[0][0]);
  };
  const press = (key: DockKey) => {
    if (key === 'leave') trip.goKingdom(); else if (key !== 'bag') openPanel(key); else show(o?.kind === 'bag' ? null : { kind: 'bag' });
  };
  return { heed, scene, learn, care, missed, panel, turn, openPanel, press };
}
export type Pages = ReturnType<typeof pagesOf>;
