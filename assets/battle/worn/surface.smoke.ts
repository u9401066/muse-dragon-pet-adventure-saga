/** 對照商品目錄與穿戴圖，加入新裝備時漏登材質會在此報出名稱。 */
import { expect, test } from 'bun:test';
import gear from '../../../src/content/gear.json';
import items from '../../../src/content/items.json';
import { files } from '../../../src/content/goods/index.ts';
import { wardrobe } from '../../../src/ui/battle-art.ts';
import { materialOf, reflects } from './surface.ts';

test('行囊與戰鬥採用相同材質，木盾不產生金屬反光', () => {
  const all = [gear, items, ...files].flatMap(f => f.items.map(i => ({ kind: i.kind, id: i.id })));
  const equipment = all.filter(i => i.kind === 'gear');
  expect(equipment.filter(i => !materialOf(i.id)).map(i => i.id)).toEqual([]);
  expect(all.filter(i => i.kind !== 'gear' && materialOf(i.id))).toEqual([]);
  expect(wardrobe.filter(i => !materialOf(i.id))).toEqual([]);
  expect(wardrobe.filter(i => i.slot === 'shield' && reflects(i.id)).map(i => i.id).sort()).toEqual(['old-pan-shield', 'pot-lid-shield', 'weir-shield']);
  expect(wardrobe.filter(i => i.slot === 'weapon' && !reflects(i.id)).map(i => i.id).sort()).toEqual(['crook-staff', 'hollow-bamboo-sword']);
});
