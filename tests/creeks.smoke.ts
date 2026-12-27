import { expect, test } from 'bun:test';
import { approaches, waterAt } from '../src/engine/creeks.ts';
import { follow } from '../src/engine/kingdom-walk.ts';
import { paceOf, SCALE as S } from '../src/engine/realm.ts';
import { TownPaths } from '../src/engine/walls.ts';
import { realm } from '../src/ui/realm.ts';

test('五十條支路從大道到故事圈都有路，圈到圖腳的步道不跳進溪裡', () => {
  const r=realm().retreat(4), list=approaches(r), wet=waterAt(r);
  expect(list.length).toBe(50);
  for (const [i,q] of list.entries()) {
    const trail=r.trails.lines[i]!, spot=r.spots[i]!;
    expect(trail[0]).toEqual(spot.mouth);
    expect(trail.at(-1)).toEqual(spot.at);
    for (const p of trail) {
      expect(paceOf(r.ground(...p))).toBeGreaterThan(0);
      expect(wet(...p)).toBe(false);
    }
    expect(q.path[0]!.x).toBe(spot.at[0]*S);
    expect(q.path[0]!.y).toBe(spot.at[1]*S);
    if (q.site.dock) continue;
    for (const p of q.path) {
      expect(wet(p.x/S,p.y/S),String(i)).toBe(false);
      expect(paceOf(r.ground(p.x/S,p.y/S)),String(i)).toBeGreaterThan(0);
    }
  }
  r.retreat(0);
});

test('缺板橋下有上、下游，清圳的橋下無水，兩道海灣接海，夥伴轉彎仍在岸邊', () => {
  const r=realm().retreat(4), list=approaches(r), wet=waterAt(r);
  const bridge=list[1]!, arch=bridge.site;
  expect(bridge.bed[0]!.y).toBeLessThan(arch.y-230);
  expect(bridge.bed.at(-1)!.y).toBeGreaterThan(arch.y+350);
  expect(wet(arch.x/S,arch.y/S)).toBe(true);
  const dry=list[37]!.site;
  expect(wet(dry.x/S,dry.y/S)).toBe(false);
  expect(list.filter(q=>q.inlet).length).toBe(2);
  for (const q of list) {
    for (const p of q.bed) {
      expect(r.verge(p.x/S,p.y/S)*S).toBeGreaterThan(p.radius);
      expect(wet(p.x/S,p.y/S)).toBe(!q.ditch);
    }
    if (q.inlet) {
      const p=q.bed.at(-1)!;
      expect(r.coast.near(p.x/S,p.y/S,p.radius/S)).not.toBeNull();
    }
  }
  const friend={x:arch.x+16,y:arch.y};
  expect(wet(friend.x/S,friend.y/S)).toBe(true);
  follow(r,new TownPaths(r),{x:arch.x+47,y:arch.y})(friend);
  expect(wet(friend.x/S,friend.y/S)).toBe(false);
  r.retreat(0);
});
