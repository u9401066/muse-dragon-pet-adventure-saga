/** 僅在建置時執行。待機圖直接供龍巢、行囊顯示，其餘按同時使用的姿勢收圖。 */
import { resolve } from 'node:path';
import { FORM, LIFE, LOOK, WORN } from '../../../src/ui/art-list.ts';
import { ACTOR_ART } from '../../../src/ui/battle-art.ts';
import { stageTextures } from '../../dragon/battle.ts';

export function addArtGroups(put: (name: string, file: string) => void) {
  for (const file of Object.values(FORM)) put('lineage', resolve(file));
  // 開場已用到的船和鯨也歸這裡，避免為兩張圖下載整條長路。
  for (const file of Object.values(LIFE)) put('world-life', resolve(file));
  for (const [who, actor] of Object.entries(ACTOR_ART)) {
    for (const [pose, file] of Object.entries(actor.poses)) {
      if (pose !== 'idle') put('motion-' + who, resolve(file));
    }
  }
  for (const stage of ['young', 'adult', 'ancient'] as const) {
    for (const [key, file] of stageTextures(stage)) if (!key.endsWith('-idle')) put('motion-' + stage, resolve(file));
  }
  for (const [id, file] of Object.entries(WORN)) {
    if (id.startsWith('detail-')) put('worn-parts', resolve(file));
  }
  for (const group of [WORN, LOOK]) {
    for (const [id, file] of Object.entries(group)) {
      const suit = /^(.*)-(?:breath|attack|windup|guard|hurt)$/.exec(id)?.[1];
      if (suit && !id.startsWith('detail-')) put('motion-' + suit, resolve(file));
    }
  }
}
