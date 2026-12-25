import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { shore } from './shore.ts';

test('戶外動態依正式地圖落位，橋板上沒有水紋，崖邊不生海浪', () => {
  for (const file of files) {
    const zone = zoneSchema.parse(file);
    const marks = shore(zone);
    if (!zone.rows.some(row => row.includes('~'))) continue;
    const wet = marks.filter(m => m.kind !== 'snow' && m.kind !== 'grass');
    expect(wet.length).toBeGreaterThan(0);
    const rows = zone.rows;
    const wrong = wet.filter(({kind,x,y}) => {
      const c = Math.max(0,Math.min(rows[0]!.length-1,Math.floor(x/TILE)));
      const r = Math.min(rows.length-1, Math.floor(y/TILE));
      return rows[r]![c] !== '~' || (zone.water === 'mist') !== (kind === 'mist')
        || (zone.water === 'sea') !== (kind === 'sea');
    });
    expect(wrong).toEqual([]);
  }
});
