import { expect, test } from 'bun:test';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { TILE } from '../../../src/engine/map.ts';
import { shore } from './shore.ts';
import { Reflections } from './water.ts';
import type { Brushes } from './brush.ts';
import { sun } from '../daylight/sun.ts';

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


test('港內第三盞倒影只在復名後的夜裡出現，橋頭的漣漪落在水裡', () => {
  const mode = sun.mode;
  try {
    for (const id of ['three-lamps-harbor', 'millstone']) {
      const zone = zoneSchema.parse(files.find(file => file.id === id));
      const view = { left: 0, top: 0, right: 1200, bottom: 1600 };
      const wet = new Reflections(zone);
      const marks: string[] = [];
      const brush: Pick<Brushes, 'put'> = {
        put(frame,x,y,w,h) {
          for (const a of [x-w/2,x+w/2]) for (const b of [y-h/2,y+h/2]) {
            expect(zone.rows[Math.floor(b/TILE)]?.[Math.floor(a/TILE)]).toBe('~');
          }
          marks.push(frame);
        },
      };
      for (const restored of [false,true]) {
        marks.length = 0;
        sun.mode = 'day';
        wet.draw(brush,1,0,0,restored,view);
        expect(marks).toEqual([]);
        sun.mode = 'night';
        wet.draw(brush,2,0,0,restored,view);
        expect(marks.length).toBe(id === 'millstone' ? 0 : restored ? 4 : 2);
      }
      sun.mode = 'day';
      let t = 3;
      for (const [r,row] of zone.rows.entries()) for (const [c,tile] of [...row].entries()) {
        if (tile !== 'B') continue;
        wet.draw(brush,t,(c+.5)*TILE,(r+.5)*TILE,true,view);
        wet.draw(brush,t+.88,(c+.5)*TILE,(r+.5)*TILE,true,view);
        t += 1;
      }
      expect(marks).toContain('ring');
    }
  } finally { sun.mode = mode; }
});
