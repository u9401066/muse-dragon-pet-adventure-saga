/** 依場景物件分辨任務狀態。米洛回到廚房後是 salt-milo-after，照常站立、轉身。 */
type Gesture = {
  base: string;
  idle: string;
  action: string;
  /** 平時做的動作在玩家靠近時收起。 */
  pauseNear?: boolean;
  /** 反覆動作的週期和維持時間，單位為毫秒。 */
  rhythm?: readonly [cycle: number, duration: number];
};

const gestures: Readonly<Record<string, Gesture | undefined>> = {
  'straw-rupert': { base: 'npc-rupert', idle: 'npc-rupert-wait', action: 'npc-rupert-offer' },
  'salt-milo': { base: 'npc-milo', idle: 'npc-milo-count', action: 'npc-milo-look' },
  father: { base: 'npc-william', idle: 'npc-william', action: 'npc-william-light', pauseNear: true, rhythm: [9000, 3600] },
  'pw-simon': { base: 'npc-simon', idle: 'npc-simon-read', action: 'npc-simon-hide' },
  'md-parker': { base: 'npc-parker', idle: 'npc-parker-study', action: 'npc-parker-yawn', rhythm: [6800, 1450] },
  'reed-maker': { base: 'npc-jarro', idle: 'npc-jarro', action: 'npc-jarro-play', pauseNear: true, rhythm: [7200, 5100] },
};

export const gestureOf = (id: string) => gestures[id];

/** 特殊姿態只畫一張。腳底仍須對準，三向檢查只套用於平時的立牌。 */
export const gestureImages = new Set(Object.values(gestures).flatMap(g => g ? [g.idle, g.action].filter(key => key !== g.base) : []));

/** 分包和遊戲共用同一份清單，只有該角色登場的地區才載入。 */
export function includeGestures(here: Set<string>): void {
  for (const g of Object.values(gestures)) {
    if (!g || !here.has(g.base)) continue;
    here.add(g.idle);
    here.add(g.action);
  }
}

/** 使用場景時間，不另開計時器。減少動態時只留最容易辨認的姿態。 */
export function gestureFrame(id: string, near: boolean, time: number, still: boolean, completed?: readonly string[]): string | undefined {
  const g = gestureOf(id);
  if (!g || (id === 'pw-simon' && completed?.includes('q5-purple-words'))) return undefined;
  if (still) return id === 'salt-milo' ? g.idle : g.action;
  if (!g.rhythm) return near ? g.action : g.idle;
  if (near && g.pauseNear) return g.idle;
  return time % g.rhythm[0] < g.rhythm[1] ? g.action : g.idle;
}
