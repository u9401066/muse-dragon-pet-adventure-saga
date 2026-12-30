import { test, expect } from 'bun:test';
import { atlasFraction, groundDensity, lens, objectScale, sites, span, stops } from './scale.ts';
import { SHEET_SCALE } from '../../map/scale.ts';
import { regions } from '../../../src/content/maps/kingdom.json';

test('角色與門高共用城鎮尺標，轉向及換裝置時僅調整鏡頭',()=>{
  for(const [w,h] of [[320,568],[390,800],[812,375],[1440,900]] as const){
    const z=lens(w,h);
    expect(z).toBeLessThanOrEqual(1);
    expect(205*SHEET_SCALE*z/(span(2)*z)).toBeCloseTo(.80);
    expect(90*SHEET_SCALE*z/(span(2)*z)).toBeCloseTo(.35);
    expect(objectScale('mill',736)*214*z/(span(2)*z)).toBeCloseTo(.95);
  }
  expect(atlasFraction(50)).toBeCloseTo(1/6);
});
test('二十個驛站與五十個探訪點都有近景比例',()=>{
  for(const [r,z] of regions.entries()){
    expect(stops[r]).toHaveLength(z.stops.length);
    expect(sites[r]).toHaveLength(10);
    for(const id of [...stops[r]!.flat(),...sites[r]!])expect(objectScale(id,350)).toBeGreaterThan(0);
  }
});

test('手機直幅和電腦寬螢幕回到原尺標，窄螢幕維持拉遠，畫布密度不改取景', () => {
  for (const [w,h] of [[390,844],[430,932],[480,945]] as const) expect(lens(w,h)).toBe(1);
  for (const [dpr,ram,density] of [[1,8,1],[2,2,1],[1.5,4,1.5],[2,undefined,1.5],[3,8,1.5]] as const) {
    expect(groundDensity(dpr,ram)).toBe(density);
  }
  expect(lens(320,568)).toBeCloseTo(418 / 545);
  expect(lens(812,375)).toBe(.66);
});
