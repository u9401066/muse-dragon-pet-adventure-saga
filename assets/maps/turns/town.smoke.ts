import { expect, test } from 'bun:test';
import { gatesOf, isBlocked, nearest, present, reachable, roomZone, step, TILE } from '../../../src/engine/map.ts';
import { zones, zoneById } from '../../../src/ui/content.ts';
import { besideChest, cornerStep } from './step.ts';
import { vergeOf } from './shoulder.ts';

test('各鎮與室內解謎前後，沿內側擦牆兩像素也能轉彎，沒有瞬移或穿牆', () => {
  let trials = 0, stuck = 0;
  for (const z of zones) for (const solved of [false, true]) {
    const town = present(z, solved);
    for (const map of [town, ...(town.rooms ?? []).map(room => roomZone(town, room.id))]) {
      const cells = reachable(map);
      const free = (x: number, y: number) => cells.has(x+','+y);
      for (const key of cells) {
        const [c,r] = key.split(',').map(Number) as [number,number];
        for (const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]] as const) {
          if (!free(c+u,r+v)) continue;
          for (const side of [-1,1]) {
            if (!free(c+side*v,r+side*u) || free(c+u+side*v,r+v+side*u)) continue;
            let x = (c+.5)*TILE + side*v*(TILE/2-11+2);
            let y = (r+.5)*TILE + side*u*(TILE/2-5.5+2);
            const speed = 136/30;
            for (let k=0; k<13; k++) {
              const next = cornerStep(map,x,y,u*speed,v*speed);
              if (Math.hypot(next.x-x,next.y-y) > speed+1e-6) throw new Error('單步超速 '+map.id+' '+key);
              x = next.x; y = next.y;
            }
            if (Math.floor(x/TILE) !== c+u || Math.floor(y/TILE) !== r+v) stuck++;
            trials++;
          }
        }
      }
    }
  }
  expect(trials).toBeGreaterThan(10000);
  expect(stuck).toBe(0);
}, 30000);

test('直推牆壁維持原本碰撞，門前與橋頭不隨機長草', () => {
  for (const town of zones) {
    const limit = vergeOf(town);
    expect(limit(...town.spawn)).toBe(0);
    for (const o of town.objects) for (const [c,r] of o.path ?? []) expect(limit(c,r)).toBe(0);
    for (const key of reachable(town)) {
      const [c,r] = key.split(',').map(Number) as [number,number];
      if (town.rows[r-1]?.[c] === 'B' || town.rows[r+1]?.[c] === 'B') expect(limit(c,r)).toBe(0);
      if (isBlocked(town,c+1,r)) {
        const x = (c+1)*TILE-12, y = (r+.5)*TILE;
        expect(cornerStep(town,x,y,4,0)).toEqual(step(town,x,y,4,0));
      }
    }
  }
});

test('三燈港魚架旁能開箱，開過、埋藏或有明確目標則維持原互動', () => {
  const town = present(zoneById('three-lamps-harbor'),false), x=888, y=456;
  const rack = nearest(town.objects,gatesOf(town,null),x,y,new Set());
  expect(rack?.id).toBe('fishrack');
  expect(besideChest(rack,town,x,y,new Set(),[])?.id).toBe('chest-shed');
  expect(besideChest(rack,town,x,y,new Set(['fishrack']),[])).toBe(rack);
  expect(besideChest(rack,town,x,y,new Set(),['chest-shed'])).toBe(rack);
  const buried = {...town, objects:town.objects.map(o=>o.kind==='chest' ? {...o,buried:true} : o)};
  expect(besideChest(rack,buried,x,y,new Set(),[])).toBe(rack);
});
