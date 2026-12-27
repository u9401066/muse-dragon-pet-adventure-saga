import { expect, test } from 'bun:test';
import { files } from '../../../src/content/goods/index.ts';
import gear from '../../../src/content/gear.json';
import items from '../../../src/content/items.json';
import { itemFileSchema } from '../../../src/content/schema.ts';
import { bareSlots, SLOTS } from '../../../src/save/types.ts';
import { bodyPiece, suitOf, wardrobe, wornItems } from '../../../src/ui/battle-art.ts';
import { signature, mapSuit, type Dress } from '../../map/party/appearance.ts';
import { thread } from './thread.ts';

test('全圖鑑逐一穿上，戰鬥、地圖與走路圖都能辨認。貼身件須有對應材質', () => {
  const all = [gear, items, ...files].flatMap(f => itemFileSchema.parse(f).items).filter(i => i.kind === 'gear');
  const start: Dress = {gear:bareSlots(),stage:'juvenile',look:'silver'};
  const keys = new Set([signature(start)]);
  expect(wardrobe.length).toBe(all.length);
  expect(new Set(wardrobe.map(item => item.slot))).toEqual(new Set(SLOTS));
  for (const i of all) {
    const dressed = {...start.gear,[i.slot]:i.id};
    const worn = wornItems(dressed);
    expect(worn.map(w => w.id)).toEqual([i.id]);
    expect(mapSuit(dressed)).toBe(suitOf(worn));
    if (i.slot === 'armor') expect(mapSuit(dressed)).toBe('road-3-coat');
    if (bodyPiece(worn[0]!) && !['rain-brim-helm','wayfarer-quilted-coat'].includes(i.id)) {
      expect(thread[i.id]).toMatch(/^#[0-9a-f]{6}$/);
    }
    keys.add(signature({...start,gear:dressed}));
  }
  expect(keys.size).toBe(all.length+1);
});
