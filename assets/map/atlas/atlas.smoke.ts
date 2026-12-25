import { describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { Mist } from './Mist.ts';
import { pages, seen } from './index.ts';
import { plates } from './plates.ts';
import '../../../src/ui/packs-all.ts';
import { zones } from '../../../src/ui/content.ts';
import { SIGHT } from '../../../src/engine/chart.ts';

describe('七地山海手札', () => {
  test('每幅插圖有一個可探索的觀察點，空白地圖不透露內容', () => {
    expect(new Set(pages.map(p=>p.id)).size).toBe(24);
    expect(Object.keys(plates).sort()).toEqual(pages.map(p=>p.id).sort());
    for (const zone of zones.filter(z=>pages.some(p=>p.zone===z.id))) {
      const region = pages.filter(p=>p.zone===zone.id);
      expect(region.length).toBeGreaterThan(0);
      for (const p of region) {
        expect(existsSync(plates[p.id]!.src)).toBe(true);
        expect(zone.rows[p.r]?.[p.c]).toMatch(/^[.=:B]$/);
        expect(seen(p,[])).toBe(false);
        expect(seen(p,[[p.c,p.r]])).toBe(true);
        expect(seen(p,[[p.c+SIGHT+1,p.r]])).toBe(false);
      }
    }
  });
  test('重走、反向走與回房間再出來都不改變同一路徑的霧', () => {
    const paper=()=>({data:new Uint8ClampedArray(48*64*4),width:48,height:64});
    const a=paper(), b=paper(), old=new Mist(a), reverse=new Mist(b);
    const trace=[[1,1],[14,10],[23,16],[40,20]] as const;
    for(const [x,y] of trace) old.clear(x,y,12);
    const back=new Mist(a,true);
    for(const [x,y] of [...trace].reverse()) {
      expect(back.clear(x,y,12)).toBe(false);
      reverse.clear(x,y,12);
    }
    expect(a.data).toEqual(b.data);
    expect(a.data[3]).toBe(0);
    expect(a.data.at(-1)).toBeGreaterThan(200);
    expect(back.clear(40,20,24)).toBe(true);
  });
});
