import { expect, test } from 'bun:test';
import { realm } from '../../../src/ui/realm.ts';
import { SCALE } from '../../../src/engine/realm.ts';
import { lens } from '../expedition/scale.ts';
import { bridgeSites } from '../../../src/engine/bridges.ts';
import { storySite } from '../../../src/engine/creeks.ts';
import { nativeSpan, obscures } from './roadside.ts';
import { PlantLayout, spaced } from './planting.ts';

test('五十個支路故事的畫面在路肩外，光圈和互動座標維持原位', () => {
  const r = realm().retreat(0), original = r.spots.map(s => [...s.at]);
  expect(r.spots.length).toBe(50);
  let wet = 0;
  for (const s of r.spots) {
    const site = storySite(r, s);
    expect(storySite(r, s)).toBe(site);
    if (site.dock) wet++;
    expect(Math.abs(site.x-s.at[0]*SCALE)).toBeLessThan(150);
    expect(Math.abs(site.y-s.at[1]*SCALE)).toBeLessThan(90);
    // 以比實作更密的網格複核塔尖、木棧道、岔路轉角。
    let min = Infinity;
    for (let i = 0; i <= 28; i++) for (let j = 0; j <= 24; j++) {
      const x = site.x+site.width*(i/28-.5), y = site.y+4-j*site.width/28;
      min = Math.min(min, r.verge(x/SCALE, y/SCALE, 1)*SCALE);
    }
    expect(min, [s.region,s.fork].join('/')).toBeGreaterThan(8);
  }
  // 湖岸改道後五十處都在陸地上，不能替舊座標保留水上棧道。
  expect(r.spots.every(s=>r.dryGround(...s.at,.15))).toBeTrue();
  expect(wet).toBe(0);
  expect(r.spots.map(s => s.at)).toEqual(original);
});

test('最靠近時不把小圖的冷杉放大超過原尺寸', () => {
  for (const source of [228, 324, 424]) {
    expect(nativeSpan(244, source)*lens(1024,1024)).toBeLessThanOrEqual(source);
    expect(nativeSpan(124, source)).toBe(124);
  }
});

test('路邊物件留空，低草不蓋住主景，跨圖塊兩邊採用同一組落腳點', () => {
  const tree = {x:515, y:30, w:124, h:145, key:'fir', flip:false};
  const fern = {...tree, x:508, y:22, w:25, h:24, key:'fern'};
  expect(obscures(tree,{x:550,y:-40,width:168})).toBe(true);
  expect(obscures(tree,{x:505,y:12,sheet:{}})).toBe(true);
  expect(obscures(tree,{x:550,y:130,width:168})).toBe(false);
  expect(spaced([fern,tree],0,0,512)).toEqual([]);
  expect(spaced([tree,fern],512,0,512)).toEqual([tree]);
});

test('斜跨河流的橋頭對準兩岸的道路中心，不疊加湖岸棧道', () => {
  const r = realm(), bridges = bridgeSites(r).filter(b=>r.rivers.near(b.x/SCALE,b.y/SCALE,.3));
  expect(bridges).toHaveLength(8);
  for (const b of bridges) {
    for (const side of [-1,1]) {
      const x = (b.x + side*b.span/2*Math.cos(b.angle))/SCALE;
      const y = (b.y + side*b.span/2*Math.sin(b.angle))/SCALE;
      expect(r.roads.near(x,y,1)?.d).toBeLessThan(.01);
      expect(r.rivers.near(x,y,4)?.d).toBeGreaterThan(1.8);
    }
    expect(r.roads.near(b.x/SCALE,b.y/SCALE,1)?.d).toBeLessThan(.45);
    expect(r.rivers.near(b.x/SCALE,b.y/SCALE,1)?.d).toBeLessThan(.06);
  }
});

test('折返沿用最近 64 塊的位置，超出範圍或離場則重算', () => {
  const layout = new PlantLayout();
  const plan = (n: number) => layout.get(String(n), () => []);
  const first = plan(0), second = plan(1);
  for (let n=2; n<64; n++) plan(n);
  expect(plan(0)).toBe(first);
  plan(64);
  expect(plan(1)).not.toBe(second);
  expect(plan(0)).toBe(first);
  layout.clear();
  expect(plan(0)).not.toBe(first);
});
