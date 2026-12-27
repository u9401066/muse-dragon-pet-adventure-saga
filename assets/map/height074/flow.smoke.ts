import { expect, test } from 'bun:test';
import { realm } from '../../../src/ui/realm.ts';
import { HALF, Lines } from '../../../src/engine/realm.ts';
import { heights } from '../../../src/engine/landform/index.ts';
import { lakeLevel } from '../../../src/engine/landform/valleys.ts';

test('實際行走河道逐段四等分驗坡，分流點連續，三河入海、一河入湖', () => {
  const { elevation } = heights();
  const lines = realm().rivers.lines;
  expect(lines).toHaveLength(5);
  expect(lines[0]!).toContainEqual(lines[3]![0]!);
  for (const [i,line] of lines.entries()) {
    const outlet = i < 3 ? 0 : lakeLevel;
    let h = elevation(...line[0]!);
    if (i < 4) expect(h).toBeGreaterThan(outlet);
    else expect(h).toBe(lakeLevel);
    for (let j=1;j<line.length;j++) {
      const [x,y] = line[j-1]!, [u,v] = line[j]!;
      for (let k=1;k<=4;k++) {
        const z = elevation(x+(u-x)*k/4,y+(v-y)*k/4);
        expect(z,`水系 ${i} 第 ${j} 段，${k}/4`).toBeLessThanOrEqual(h+.00001);
        expect(z).toBeGreaterThanOrEqual(outlet-.00001);
        h = z;
      }
    }
    expect(h).toBeCloseTo(outlet,5);
  }
});

test('沿河兩岸都高於河床，入海和入湖的灘地可微幅低於水面', () => {
  const { elevation } = heights();
  const world = realm();
  const lake = new Lines([world.rivers.lines[4]!]);
  for (const [i,line] of world.rivers.lines.slice(0,4).entries()) {
    let inland = 0;
    for (let j=1;j<line.length;j++) {
      const [x,y] = line[j-1]!, [u,v] = line[j]!;
      const len = Math.hypot(u-x,v-y);
      for (const d of [-6,-3,-2,2,3,6]) {
        const a = (x+u)/2-(v-y)*d/len, b = (y+v)/2+(u-x)*d/len;
        const hit = world.rivers.near(a,b,7);
        // 彎道的法線可能穿過另一段河。在岸邊重新找最近的河心。
        if (!hit || hit.line!==i || hit.d<=HALF.river || !world.isLand(a,b) || world.isLake(a,b)) continue;
        const z = elevation(...hit.at);
        const delta = i===3 ? lake.near(a,b,18) : world.coast.near(a,b,14);
        if (!delta) inland++;
        expect(elevation(a,b),`水系 ${i} 第 ${j} 段，岸距 ${d}`).toBeGreaterThanOrEqual(z-(delta ? .3 : .001));
      }
    }
    expect(inland).toBeGreaterThan(line.length);
  }
});
