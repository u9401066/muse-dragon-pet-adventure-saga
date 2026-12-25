/** 得到了什麼、長大了多少：把 Codex 的介面元件（assets/ui/kit.md）接上遊戲資料 */
import { useEffect, useRef, useState } from 'react';
import { LevelUp, LootCard, XPBar } from '../../assets/ui/kit.tsx';
import type { DragonStage } from '../save/types.ts';
import { levelOf, RULES, STAGE_NAME, STAGES, xpAt } from '../engine/growth.ts';
import { portraitOf } from './art.ts';
import { urlNow, urlOf } from './bundle.ts';
import { itemById } from './content.ts';
import { iconOf } from './item-art.ts';

/** 這個數字上一次是多少，讓量條從舊的位置流到新的位置 */
export function useWas(value: number): number {
  const seen = useRef({ now: value, was: value });
  if (seen.current.now !== value) seen.current = { now: value, was: seen.current.now };
  return seen.current.was;
}

/** 分包版的圖要先下載；還沒到的先不放，拿到再補上 */
export function useUrls(list: readonly string[]): (string | undefined)[] {
  const [, redraw] = useState(0), key = list.join();
  useEffect(() => {
    let live = true;
    for (const src of list) if (!urlNow(src)) void urlOf(src).then(() => { if (live) redraw((n) => n + 1); }, () => { /* 沒有圖也看得到名字 */ });
    return () => { live = false; };
  }, [key]);
  return list.map(urlNow);
}

/** 這一級走了多少 */
export const inLevel = (xp: number) => { const level = levelOf(xp), from = xpAt(level); return { level, value: xp - from, max: xpAt(level + 1) - from }; };

/** 幼龍的經驗條：xp 是現在的累計，before 是剛才的 */
export function DragonXP({ xp, before, size }: { xp: number; before: number; size: 'party' | 'result' | 'companion' }) {
  const now = inLevel(xp), then = inLevel(before);
  return <XPBar size={size} value={now.value} max={now.max} before={then.value} beforeMax={then.max} leveled={now.level > then.level} />;
}

/** 升級的好處，只說孩子接下來做得到的事 */
export function nextStep(stage: DragonStage, level: number): string {
  const next = STAGES[STAGES.indexOf(stage) + 1], rule = next && RULES[next];
  if (!next || !rule) return '牠的步子更穩了';
  return level < rule.level ? `再 ${rule.level - level} 級，就有機會長成${STAGE_NAME[next]}` : `等級夠長成${STAGE_NAME[next]}了，去龍巢看看`;
}

const DRAGON_FACE = portraitOf('dragon', 'excited')!;
export function Grown({ name, stage, level }: { name: string; stage: DragonStage; level: number }) {
  const [url] = useUrls([DRAGON_FACE]);
  return url ? <LevelUp name={name} portrait={url} level={level} gain={nextStep(stage, level)} /> : null;
}

/** 得到的東西：同樣的合在一起。金幣不是物品，寫在下面那一行 */
export function Loot({ items }: { items: readonly string[] }) {
  const ids = [...new Set(items)].filter((id) => itemById(id)), urls = useUrls(ids.map((id) => iconOf(itemById(id)!)));
  return <LootCard items={ids.flatMap((id, i) => (urls[i] ? [{ image: urls[i], name: itemById(id)!.name, quantity: items.filter((x) => x === id).length }] : []))} />;
}
