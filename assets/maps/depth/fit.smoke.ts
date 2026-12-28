import { test, expect } from 'bun:test';
import map from '../../../src/content/maps/kingdom.json';
import terrain from '../../../src/content/maps/kingdom-terrain.json';
import layout from './layout.ts';
import { streamCenter } from './fit.ts';

test('王國行走圖的入口、橋和指路物各在對的地貌上', () => {
  const at = (x: number, y: number) => terrain.terrain[Math.floor(y/terrain.cell)]![Math.floor(x/terrain.cell)]!;
  const sites = [map.center, map.practice, ...map.villages, ...map.regions.flatMap(r => r.stops)];
  expect(Object.keys(layout.places).sort()).toEqual(sites.map(p => p.name).sort());
  for (const site of sites) expect('=b').toContain(at(site.at[0]!, site.at[1]!));
  for (const [,x,y] of layout.crossings) expect(at(Number(x),Number(y))).toBe('=');
  for (const [,x,y] of layout.roads) expect('.t').toContain(at(Number(x),Number(y)));
});

test('海岸和高山靠邊的地點在寬螢幕也載入整個可見範圍', () => {
  const width=map.size[0]!*2.2, height=map.size[1]!*2.2;
  for (const [w,h] of [[320,680],[844,390],[1366,1024],[1440,900]] as const) {
    for (const site of map.regions.flatMap(r => r.stops)) {
      const x=site.at[0]!*2.2, y=site.at[1]!*2.2;
      const [u,v]=streamCenter(x,y,w,h,width,height);
      expect(u-w/2>=0 && u+w/2<=width && Math.abs(x-u)<=w/2).toBe(true);
      expect(v-h/2>=0 && v+h/2<=height && Math.abs(y-v)<=h/2).toBe(true);
    }
  }
});
