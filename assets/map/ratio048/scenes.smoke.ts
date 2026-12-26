import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { objectsOf, TILE } from '../../../src/engine/map.ts';
import { bodyOf, SHEETS, spriteOf, zoneSheets } from '../../../src/ui/world/props.ts';
import { sceneryKeys, towns } from '../millstone/scenery.ts';
import { facade, sizes } from './facades.ts';

const zones = files.map(f => zoneSchema.parse(f));
const towers = ['book','scale','star','road','tide'];
test('五座塔各有外觀，屋舍、船艙與坑口不共用木斗', () => {
  const houses = towers.map(id => towns[id+'-tower']!.houses);
  expect(houses.map(h => h['tower-door'] ?? h['lamp-stairs'])).toEqual(towers.map(t => t+'Tower'));
  expect(new Set(towers.map(t => SHEETS['town-'+t+'Tower']?.url)).size).toBe(5);
  for (const z of zones) {
    const buildings = z.objects.filter(o => o.kind==='building');
    for (const id of Object.keys(towns[z.id]!.houses)) expect(buildings.some(b => b.id===id),z.id+'/'+id).toBe(true);
  }
});

test('區域與室內都能預載建物和線索，入口校尺不超出兩側路肩', () => {
  const errors: string[] = [];
  for (const z of zones) {
    const all = objectsOf(z), loaded = new Set(zoneSheets([...sceneryKeys(z.id), ...all.map(bodyOf)]));
    for (const o of all) {
      if (o.kind !== 'building' && o.kind !== 'clue') continue;
      const house = o.kind === 'building' && towns[z.id]!.houses[o.id];
      const key = house ? 'town-'+house : spriteOf(o);
      if (/-(?:blank|restored)$/.test(key)) continue;
      const sheet = SHEETS[key], label = z.id+'/'+o.id+' '+key;
      if (!sheet || !loaded.has(key)) { errors.push('缺圖 '+label); continue; }
      if (o.kind !== 'building') continue;
      if (key === 'bin') errors.push('用錯圖 '+label);
      const bytes = readFileSync(sheet.url);
      if (bytes.toString('ascii',8,16) !== 'WEBPVP8X') { errors.push('檢查透明通道 '+label); continue; }
      const width = bytes.readUIntLE(24,3)+1, height = bytes.readUIntLE(27,3)+1;
      const source = {width,height} as HTMLImageElement;
      const plan = facade(key,key,sheet,source,k=>k);
      const output = plan.key.endsWith('~entry') ? Math.min(width, Math.ceil(width*(sizes[key]??sheet.scale??.25)*2)) : width;
      // 外框含透明留白，左右各准許 8 像素，馬廄兩側各有 8 像素透明邊。
      if (!(plan.foot > .9 && plan.foot <= 1 && plan.scale > 0 && output*plan.scale <= (o.size?.[0]??1)*TILE+16)) {
        errors.push('尺寸 '+label);
      }
    }
  }
  expect(errors).toEqual([]);
});
