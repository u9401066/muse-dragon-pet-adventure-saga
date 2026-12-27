import { expect, test } from 'bun:test';
import { resolve } from 'node:path';
import { artPacks } from '../../../scripts/art-packs.ts';
import { quests } from '../../../src/ui/content.ts';
import { bodyOf, SHEETS, zoneSheets } from '../../../src/ui/world/props.ts';
import { detailOf } from '../details.ts';

test('第七批線索隨地區載入，任務完成原地換圖，封面此時才寫字', () => {
  const packs = artPacks();
  for (const id of ['roof-mound', 'keeper-book', 'glow-grass', 'snail-books', 'writes-sheets', 'lm-cover']) {
    const q = quests.find((q) => q.adds?.some((o) => o.id === id))!;
    const obj = q.adds!.find((o) => o.id === id)!;
    const key = 'detail-' + id;
    const changed = ['roof-mound', 'glow-grass', 'lm-cover'].includes(id);
    const after = changed ? key + '-after' : key;
    expect(bodyOf(obj)).toBe(key);
    expect(detailOf(obj, ['other-quest'])).toBe(key);
    expect(detailOf(obj, [q.questId])).toBe(after);
    const loaded = zoneSheets([bodyOf(obj)]);
    for (const phase of new Set([key, after])) {
      expect(loaded).toContain(phase);
      // 別的地方也用得到的圖（例如世界的痕跡借用），會收進大家共用的包
      expect([...packs['map-' + q.zone]!, ...packs['map-common']!, ...packs['map-shared']!, ...packs['map-marks']!]).toContain(resolve(SHEETS[phase]!.url));
    }
    if (id === 'lm-cover') {
      expect(SHEETS[key]!.words).toBeUndefined();
      expect(SHEETS[after]!.words?.text).toBe('不');
    }
  }
});
