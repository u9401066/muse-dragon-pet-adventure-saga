/** 整合後在分包版執行，檢查實際上線的圖包和技能樹、龍息、原圖是否一致。 */
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { artPacks } from '../../../scripts/art-packs.ts';
import { BREATHS } from '../../../src/engine/breath.ts';
import { TREE } from '../../../src/engine/skilltree.ts';
import { SKILL_ART } from '../../../src/ui/art-list.ts';
import { sheets } from './paint.ts';

test('五系龍息各對到自己的六格透明圖，打包後仍能讀到同一份圖', () => {
  const packs = artPacks();
  for (const air of BREATHS) {
    const file = resolve(sheets[air]);
    expect(basename(file)).toBe(air + '.webp');
    const data = readFileSync(file);
    expect(data.toString('ascii', 8, 16)).toBe('WEBPVP8X');
    expect(data[20]! & 16).toBe(16);
    expect(data.readUIntLE(24, 3) + 1).toBe(6 * 256);
    expect(data.readUIntLE(27, 3) + 1).toBe(256);
    if (packs.spells) expect(packs.spells).toContain(file);
  }
  if (packs.spells) expect(packs.spells).toHaveLength(BREATHS.length);
});

test('分包後每個可學技能都對到自己的圖示，兩頁共用一包', () => {
  const packs = artPacks();
  if (!packs.skills) {
    expect(Object.keys(SKILL_ART)).toHaveLength(0);
    return;
  }
  const ids = Object.values(TREE).flatMap(branches => branches.flatMap(b => b.skills.map(s => s.id)));
  expect(packs.skills).toHaveLength(ids.length);
  for (const id of ids) {
    const file = resolve(SKILL_ART[id]!);
    expect(basename(file)).toBe(id + '.webp');
    expect(packs.skills).toContain(file);
  }
});
