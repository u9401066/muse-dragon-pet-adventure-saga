import { expect, test } from 'bun:test';
import { zones } from '../src/ui/content.ts';
import plots from '../src/content/plots.json';
import { isBlocked, TILE } from '../src/engine/map.ts';
import { aloft, fading, labelSpot, perch, tagCenter } from '../src/ui/world/aloft.ts';
import { Glade } from '../src/ui/world/glade.ts';
import { SCALE } from '../src/engine/realm.ts';
import { TUNE } from '../src/engine/roam/tune.ts';

const person = (x: number, y: number) => ({ x, y, depth: y, visible: true, alpha: 1 });

test('窄螢幕兩側的名牌要讀得完，避開任務記號，不能跟著鏡頭留在場外', () => {
  for (const width of [320,390,412]) {
    const left=235, right=left+width;
    const x=tagCenter(left+10,100,left,width)!;
    expect(x-50).toBe(left+8);
    expect(tagCenter(right-8,100,left,width)!+50).toBe(right-8);
    const mark={left:left+82,right:left+95,top:88,bottom:100};
    expect(perch({left:x-50,right:x+50,top:82,bottom:102},[mark],[]).lift).toBeGreaterThan(0);
    expect(tagCenter(left-1,100,left,width)).toBeNull();
    expect(tagCenter(right+1,100,left,width)).toBeNull();
    expect(tagCenter(left+50,width,left,width)).toBeNull();
  }
});
// 沒有 frame 的立牌只比外框，不必真的有圖
const tree = (x: number, y: number, height = 150) => ({ x, y, depth: y, visible: true, active: true, displayWidth: 120, displayHeight: height, originY: 1 }) as never;

test('擋住人的樹淡掉、走開變回來；站在樹前面、矮草和遠處失名者前面的樹都不變', () => {
  const front = tree(500, 540), behind = tree(500, 480), bush = tree(500, 520, 40), far = tree(500 + TUNE.sense * SCALE + 200, 540);
  const all = [front, behind, bush, far], glade = new Glade(false);
  const child = person(500, 500), foe = person(500 + TUNE.sense * SCALE + 200, 500);
  let asked = 0;
  const run = (who: ReturnType<typeof person>[]) => { for (let i = 0; i < 90; i++) glade.step(16, who, () => (asked++, all)); };
  run([child, foe]);
  expect(all.map((img) => glade.of(img))).toEqual([.38, 1, 1, 1]);
  // 一百毫秒才問一次，不是每一格
  expect(asked).toBeLessThanOrEqual(15);
  run([person(900, 500)]);
  expect(all.map((img) => glade.of(img))).toEqual([1, 1, 1, 1]);
  // 失名者走近了，擋住牠的也讓開
  run([person(800, 500), person(500, 500)]);
  expect(glade.of(front)).toBe(.38);
});

test('沿著樹冠邊緣走，擋住的地方斷斷續續：樹一直是淡的，不會一下深一下淺；真的走開才變回來', () => {
  const img = tree(500, 540), glade = new Glade(true), inside = person(500, 500), outside = person(900, 500);
  const tick = (who: typeof inside) => { glade.step(100, [who], () => [img]); return glade.of(img); };
  expect([inside, outside, inside, outside, outside, inside].map(tick)).toEqual(Array(6).fill(.38));
  expect([outside, outside, outside].map(tick)).toEqual([.38, .38, 1]);
});

test('淡入淡出是慢慢變；關掉動態就直接換', () => {
  const img = tree(500, 540), slow = new Glade(false), still = new Glade(true);
  for (const g of [slow, still]) g.step(16, [person(500, 500)], () => [img]);
  expect(slow.of(img)).toBeGreaterThan(.8);
  expect(still.of(img)).toBe(.38);
});

test('名字往上讓開記號和按鈕：不疊、不往下、沒碰到就不動，躲太遠才淡掉', () => {
  const name = { left: 100, right: 220, top: 300, bottom: 320 }, mark = { left: 200, right: 238, top: 290, bottom: 330 }, above = { left: 90, right: 130, top: 260, bottom: 285 };
  const clear = (lift: number, o: typeof mark) => name.top - lift >= o.bottom || name.bottom - lift <= o.top || name.right <= o.left || name.left >= o.right;
  expect(aloft(name, [])).toBe(0);
  expect(aloft(name, [{ ...mark, left: 240, right: 278 }])).toBe(0);
  const lift = aloft(name, [mark, above]);
  for (const o of [mark, above]) expect(clear(lift, o)).toBe(true);
  // 按鈕以下全是底部列
  const button = { left: 12, right: 308, top: 310, bottom: Infinity };
  expect(aloft(name, [button])).toBe(13);
  expect([fading(0), fading(13), fading(200)]).toEqual([1, 1, 0]);
});

test('失名者的名牌離不開頭頂：要移很遠才讓得開的記號和菜圃，留在頭上淡掉；躲按鈕照舊', () => {
  const name = { left: 100, right: 220, top: 300, bottom: 320 }, at = (top: number) => ({ left: 140, right: 188, top, bottom: top + 46 });
  expect(perch(name, [], [])).toEqual({ lift: 0, alpha: 1 });
  expect(perch(name, [at(310)], [])).toEqual({ lift: 13, alpha: 1 });
  expect(perch(name, [at(265)], [])).toEqual({ lift: 0, alpha: 0 });
  const button = { left: 12, right: 308, top: 310, bottom: Infinity };
  expect(perch(name, [], [button])).toEqual({ lift: 13, alpha: 1 });
  expect(perch(name, [at(262)], [button])).toEqual({ lift: 13, alpha: 0 });
});

test('失名者徘徊的地方離菜圃夠遠，名牌不會壓在菜圃上', () => {
  const near = plots.places.flatMap((plot) => {
    const map = zones.find((z) => z.id === plot.zone)!, x = (plot.at[0]! + .5) * TILE, y = (plot.at[1]! + 1) * TILE - 3;
    const bed = { left: x - 24, right: x + 24, top: y - 46, bottom: y };
    return map.objects.filter((o) => o.kind === 'foe').flatMap((o) => {
      const hits = [];
      // 和 ZoneScene.ts 的 roam 一樣的範圍。名牌寬約 130、高約 20，離腳底 46 到 80
      for (let dx = -52; dx <= 52; dx += 4) for (let dy = -34; dy <= 34; dy += 4) for (const rise of [46, 62, 80]) {
        const cx = (o.at[0] + .5) * TILE + dx, cy = (o.at[1] + .5) * TILE + dy, foot = cy + TILE / 2 - rise;
        if (!isBlocked(map, Math.floor(cx / TILE), Math.floor(cy / TILE)) && aloft({ left: cx - 65, right: cx + 65, top: foot - 20, bottom: foot }, [bed])) hits.push(1);
      }
      return hits.length ? [`${map.id} ${o.id} ${hits.length}`] : [];
    });
  });
  expect(near).toEqual([]);
});

test('鎮民名牌避開任務記號、先出現的名字和介面，太擠時不移到別人頭上', () => {
  for (const width of [320, 390, 412, 1024]) {
    const view = { left: 340, right: 340 + width, top: 100, bottom: 650 }, x = 340 + width / 2;
    const seal = { left: x - 19, right: x + 19, top: 276, bottom: 320 };
    const spot = labelSpot(x, 320, 62, 20, view, [seal])!;
    expect(spot.left).toBeGreaterThan(seal.right);
    expect(labelSpot(x, 320, 62, 20, view, [seal, spot])!.right).toBeLessThan(seal.left);
    expect(labelSpot(x, 320, 62, 20, view, [view])).toBeNull();
    expect(labelSpot(x, 110, 62, 20, view, [])).toBeNull();
    expect(labelSpot(339, 320, 62, 20, view, [])).toBeNull();
    expect(labelSpot(341, 320, 62, 20, view, [])!.left).toBeGreaterThan(view.left);
  }
});
