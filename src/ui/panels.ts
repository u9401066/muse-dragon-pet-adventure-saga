/** 走路時打得開的面板：四組分頁加行囊。從地圖點一下開面板，再點一下換分頁，就到得了每個功能（docs/ui-kit.md「走路介面」） */
export const PANELS = {
  mates: { name: '旅伴', tabs: [['party', '狀態'], ['nest', '龍巢'], ['skills', '技能樹'], ['lineage', '進化圖鑑']] },
  notes: { name: '手札', tabs: [['tasks', '任務'], ['finds', '見聞'], ['nature', '自然圖鑑'], ['drill', '練習']] },
  atlas: { name: '地圖', tabs: [['map', '全圖'], ['town', '小鎮圖']] },
  system: { name: '系統', tabs: [['record', '存檔'], ['settings', '設定'], ['report', '學習'], ['help', '說明']] },
} as const;
export type PanelId = keyof typeof PANELS;
export type Tab = (typeof PANELS)[PanelId]['tabs'][number][0];

export const panelOf = (tab: Tab): PanelId => (Object.keys(PANELS) as PanelId[]).find((p) => PANELS[p].tabs.some(([id]) => id === tab))!;

export interface Scene { /** 還沒遇見希爾薇和小龍（在空城堡裡同時遇見） */ alone: boolean; /** 序章：還不能出城，也還沒有龍巢 */ early: boolean; /** 人在城鎮裡 */ town: boolean }
/** 現在看得到哪些分頁；還沒遇見、還去不了的先不洩漏 */
export function tabsOf(panel: PanelId, { alone, early, town }: Scene): (readonly [Tab, string])[] {
  // 自然圖鑑的「猜動物」由小龍陪著猜，沿途對照也寫到牠
  const shut: Partial<Record<Tab, boolean>> = { nest: alone || early, skills: alone, lineage: alone, nature: alone, town: !town, map: town && early };
  return (PANELS[panel].tabs as readonly (readonly [Tab, string])[]).filter(([id]) => !shut[id]);
}
/** 點旅伴時先看哪一頁：有事找你，就直接翻到那一頁。技能點可以一直存著不花，所以排在照顧小龍後面 */
export const calling = ({ learn, care }: { /** 有技能可以學 */ learn: boolean; /** 肚子餓，或可以長大了 */ care: boolean }): Tab => (care ? 'nest' : learn ? 'skills' : 'party');
