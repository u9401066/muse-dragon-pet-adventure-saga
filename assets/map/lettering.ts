/** Canvas 不會跟著 CSS 的字型載入重畫。沿用遊戲實際登記的名稱，地名用芫荽，小標籤跟介面。 */
const fallback = { kai: "'Kai Game', 'BiauKai', 'DFKai-SB', serif", sans: "system-ui, 'PingFang TC', 'Microsoft JhengHei', sans-serif" };
export function mapFont(role: keyof typeof fallback) {
  if (typeof document === 'undefined') return fallback[role];
  return getComputedStyle(document.documentElement).getPropertyValue('--' + role).trim() || fallback[role];
}

/** 只處理新建且尚缺字型的標籤。先讓玩家走，字型沒下載完就換地圖也安全。 */
export function lettered<T extends { active: boolean; text: string; style: { fontFamily: string }; updateText(): unknown }>(label: T): T {
  if (typeof document === 'undefined' || !document.fonts) return label;
  const font = '16px ' + label.style.fontFamily;
  if (!document.fonts.check(font, label.text)) {
    void document.fonts.load(font, label.text).then(() => {
      if (label.active) label.updateText();
    }, () => { /* 離線繼續使用系統字型 */ });
  }
  return label;
}
