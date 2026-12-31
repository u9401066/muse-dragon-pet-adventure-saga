import { afterEach, expect, test } from 'bun:test';
import { giveBack, lend } from '../../../tests/kit/borrow.ts';
import { files } from '../../../src/content/maps/index.ts';
import { zoneSchema } from '../../../src/content/schema.ts';
import { outcrop } from '../../map/horizon/terrain.ts';
import { townFeet, streetRoot } from '../../map/millstone/contact.ts';
import { cleared } from '../../map/streets/index.ts';
import { mountForest, ROOTS } from './forest.ts';

afterEach(giveBack);
type Rect = [number,number,number,number];
function brush(marks: Rect[]) {
  const ink = { globalAlpha: 1, createRadialGradient: () => ({addColorStop() {}}),
    drawImage(_: unknown, ...args: number[]) { marks.push(args.slice(-4) as Rect); } };
  return new Proxy(ink, { get: (o, k) => Reflect.get(o,k) ?? (() => {}) }) as unknown as CanvasRenderingContext2D;
}
const paper = () => ({ marks: [] as Rect[], width: 0, height: 0, getContext() { return brush(this.marks); } });

test('讀檔與入場交錯只掛一張森林圖集，落葉與根心壓在同格並留透明邊', () => {
  lend('document', { createElement: paper });
  const frames = new Map<string,Rect>(), uploads: ReturnType<typeof paper>[] = [];
  const page = { add(name: string, _: number, ...area: Rect) { frames.set(name,area); } };
  const textures = {
    exists: (name: string) => name === ROOTS && uploads.length > 0, get: () => page,
    create(name: string, c: ReturnType<typeof paper>) { expect(name).toBe(ROOTS); uploads.push(c); return page; },
  } as unknown as Parameters<typeof mountForest>[0];
  const load = () => mountForest(textures, { width: 768, height: 512 } as HTMLImageElement);
  const pending = load();
  pending.next();
  Array.from(load());
  Array.from(pending);
  expect(uploads).toHaveLength(1);
  const {width, height, marks} = uploads[0]!;
  expect(width * height).toBeLessThanOrEqual(624 * 560);
  frames.delete('__BASE');
  expect(frames.size).toBe(36);
  expect(marks.length).toBe(48);
  for (const [key, [x,y,w,h]] of frames) {
    expect(x+w <= width && y+h <= height).toBeTrue();
    const cell = marks.filter(([a,b,c,d]) => a>=x+2 && b>=y+2 && a+c<=x+w-2 && b+d<=y+h-2);
    const bed = key.startsWith('bed/');
    expect(cell,key).toHaveLength(bed ? 2 : 1);
    const [a,b,c,d] = cell.at(-1)!;
    expect(a+c/2).toBeCloseTo(x+w/2);
    expect(b+d/2).toBeCloseTo(y+h*(bed ? .75 : .5));
  }
});

test('鎮內樟樹翻面後腳影仍對準樹根，積雪時也跟著原圖尺寸走', () => {
  lend('document',{createElement:paper});
  const textures = {
    exists: (id: string) => id === 'town-camphor' || id === 'town-camphor~snow',
    get: () => ({ getSourceImage: () => ({width:648, height:632}) }),
  } as unknown as Parameters<typeof townFeet>[5];
  const found = new Set<string>();
  for (const raw of files) {
    const zone = zoneSchema.parse(raw);
    for (const snowy of [false, true]) {
      if (snowy) zone.ground = 'snow';
      else delete zone.ground;
      const map = cleared(zone), marks: Rect[] = [];
      townFeet(brush(marks),zone,()=>true,()=>false,()=>false,textures);
      for (const [r,row] of map.rows.entries()) for (const [c,cell] of [...row].entries()) {
        if (cell !== 'T' && cell !== '#') continue;
        const base = outcrop(map,c,r)!;
        expect(streetRoot(base.id)[0],base.id).not.toBe('prop');
        if (base.id !== 'camphor' || row[c+1] !== '.') continue;
        const x = base.x + (.432-.5)*base.width*(base.flip ? -1 : 1);
        const y = base.y + (.945-.96)*base.width*632/648;
        expect(marks.some(([a,b,w,h])=>Math.abs(a+w/2-x)<.001 && Math.abs(b+h/2-y)<.001),map.id).toBeTrue();
        found.add(String(snowy)+'/'+base.flip);
      }
    }
  }
  expect(found.size).toBe(4);
});
