import type Phaser from 'phaser';
import type { Party } from '../../../src/ui/world/walker.ts';

/** 靠近地圖盡頭時鏡頭停在邊界。大型螢幕與橫向平板仍須讀到另一面的圖塊。 */
export function streamCenter(x: number, y: number, w: number, h: number, width: number, height: number) {
  const align = (p: number, span: number, size: number) =>
    span >= size ? size / 2 : Math.min(size - span / 2, Math.max(span / 2, p));
  return [align(x, w, width), align(y, h, height)] as const;
}

export interface Label { text: Phaser.GameObjects.Text; y: number }

/** 立牌的圖框大多透明。用腳底往上量身高，避免碰到透明邊就跳字。 */
export function placeTitle({text, y}: Label, party: Party, sailing: boolean) {
  const {hero, dragon, guide} = party;
  const margin = text.y === y ? 0 : 6;
  const blocked = (line: number) => {
    const hits = (actor: Phaser.GameObjects.Image, half: number, height: number, below = 3) =>
      actor.visible && actor.alpha > .1 && Math.abs(text.x - actor.x) < text.width / 2 + half + margin &&
      actor.y + below + margin > line - text.height / 2 && actor.y - height - margin < line + text.height / 2;
    return (sailing ? hits(hero, 36, 50, 24) : hits(hero, 12, 46)) || hits(guide, 15, 53) || hits(dragon, 26, 49);
  };
  // 讓出人物或船頭，若走在隊尾的騎士也經過上方，地名再往上挪。
  text.y = !blocked(y) ? y : !blocked(y - 130) ? y - 130 : y - 224;
}
