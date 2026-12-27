/** 僅在建置時執行。待機圖直接供龍巢、行囊顯示，其餘按同時使用的姿勢收圖。 */
import { armors } from '../../battle/worn/armor/atlas.ts';
import { resolve } from 'node:path';
import { cycles } from '../../map/party/frames/files.ts';
import { FORM, LIFE, LOOK, WORN } from '../../../src/ui/art-list.ts';
import { ACTOR_ART } from '../../../src/ui/battle-art.ts';
import { crestTextures } from '../../dragon/crest/index.ts';
import { stageTextures } from '../../dragon/battle.ts';

export function addArtGroups(put: (name: string, file: string) => void) {
  // 分包版把旅裝與起始隊伍分開。原圖網站按角色和朝向讀取。
  for (const {url} of Object.values(armors)) put('knight-armor',resolve(url));
  for (const [id, views] of Object.entries(cycles)) {
    for (const file of views) put(id.startsWith('road-') ? 'walk-suit' : 'walk-party', resolve(file));
  }
  // 認名後才下載。待機與戰鬥都從圖包讀取，避免試玩頁多出十五份檔案。
  for (const stage of ['hatchling', 'juvenile', 'young', 'adult', 'ancient'] as const) {
    for (const [, file] of crestTextures(stage, stage === 'ancient' ? 'full' : 'part')) put('dragon-crest', resolve(file));
  }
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
