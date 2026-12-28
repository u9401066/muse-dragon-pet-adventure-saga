/** 在設定裡改了減少動態或華麗效果以後，地圖照新的樣子畫，人留在原地，要去的地方也還在 */
import { afterEach, expect, mock, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import type Phaser from 'phaser';
import { glide, setStill } from '../src/ui/motion.ts';

// 只用場景的規則，不開畫布
mock.module('phaser', () => ({ default: { Scene: class {}, Display: { Color: { ValueToColor: () => ({}) } } } }));
afterEach(() => { setStill(false); });

async function room(more: object = {}) {
  const { ZoneScene } = await import('../src/ui/world/ZoneScene.ts'), asked: Record<string, unknown>[] = [];
  const s = Object.assign(Object.create(ZoneScene.prototype), {
    ready: true, busy: false, passing: false, d: { zone: { id: 'millstone' }, room: 'mill', still: true }, party: { x: 264, y: 401 }, inspection: new Set(),
    scene: { restart: (d: Record<string, unknown>) => asked.push(d) }, ...more,
  }) as InstanceType<typeof ZoneScene>;
  return { s, asked };
}

test('在屋裡改了減少動態，重畫以後還在同一間、同一個位置', async () => {
  const { s, asked } = await room();
  s.redraw(true);
  expect(asked).toEqual([]);
  s.redraw(false);
  expect(asked).toEqual([expect.objectContaining({ room: 'mill', still: false, at: [264, 401], back: true, quiet: true })]);
  // 還沒畫好以前點了地圖上的人：記著，畫好再出發
  s.guideTo('rose', true);
  expect((s as unknown as { wanted: string | null }).wanted).toBe('rose');
  s.redraw(true);
  expect(asked.length).toBe(1);
});

test('人在鎮上時雪開始積或融了，進出房子、落敗回來，地面都不換；換了一座鎮才照那裡的樣子', async () => {
  const mill = { id: 'millstone' }, white = { ...mill, ground: 'snow' }, news = { completed: [], fresh: [], calmed: [] };
  for (const [first, later] of [[mill, white], [white, mill]] as const) {
    const { s, asked } = await room({ d: { zone: first, room: 'mill', still: true } });
    s.refresh({ zone: later, ...news } as never);
    expect((asked[0]!.zone as { ground?: string }).ground).toBe((first as { ground?: string }).ground);
    const back = await room({ d: { zone: first, room: null, still: true } });
    expect(back.s.again(later as never).ground as string | undefined).toBe((first as { ground?: string }).ground);
  }
  const { s } = await room();
  expect(s.again({ id: 'seven-wells', ground: 'snow' } as never).ground).toBe('snow');
});

test('門開到一半不搶著重畫，開好了自然是新的樣子', async () => {
  const { s, asked } = await room({ busy: true });
  s.redraw(false);
  expect(asked).toEqual([]);
  expect((s as unknown as { d: { still: boolean } }).d.still).toBe(false);
});

test('關掉面板先重畫、再出發，路線才不會被清掉', () => {
  const code = readFileSync('src/ui/useTravel.ts', 'utf-8'), at = (s: string) => { const i = code.indexOf(s); expect(i).toBeGreaterThan(0); return i; };
  expect(at('world?.stale')).toBeLessThan(at('bound.current = null; walkTo(to)'));
  expect(at('zoneScene.redraw(still())')).toBeLessThan(at('errand.current = null; world!'));
});

test('減少動態時，頁面直接跳到，不滑過去', () => {
  setStill(true); expect(glide()).toBe('auto');
  setStill(false); expect(glide()).toBe('smooth');
  for (const f of ['StoryPanel.tsx', 'Novel.tsx']) expect(readFileSync(`src/ui/${f}`, 'utf-8')).not.toContain("'smooth'");
});

test('夜裡站著不動，華麗和省電互換時，身邊的光馬上重畫', async () => {
  const { Outdoors } = await import('../assets/map/daylight/outdoors.ts'), drawn: string[] = [];
  const ctx = new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a: unknown[]) => { if (k === 'drawImage') drawn.push('天色'); if (k === 'fillRect') drawn.push('光'); return a; }), set: () => true });
  const image = { setVisible: () => image, setPosition: () => image, setDisplaySize: () => image, setAlpha: () => image };
  let on = true;
  const sky = Object.assign(Object.create(Outdoors.prototype), {
    still: true, scene: { cameras: { main: { width: 390, height: 844, zoom: 1, worldView: { x: 0, y: 0 } } } }, bodies: [], pools: new Map(), last: { x: -999, y: -999, w: 0, h: 0 }, wasRich: false,
    sky: { refresh: () => false, canvas: {}, light: { lamps: 1, night: 1, dawn: 0, dusk: 0 } }, frame: { width: 64, getContext: () => ctx }, texture: { refresh() {} } as unknown as Phaser.Textures.CanvasTexture,
    tint: image, torch: image, rich: { image, get on() { return on; }, cast() {}, update() {}, hide() {} },
  }) as InstanceType<typeof Outdoors>;
  const look = () => { drawn.length = 0; sky.update(16, { x: 195, y: 422 }, true); return [...drawn]; };
  globalThis.document = { hidden: false } as Document;
  try {
    look();
    expect(look()).toEqual([]);
    on = false; expect(look()).toEqual(['天色', '光']);
    expect(look()).toEqual([]);
    on = true; expect(look()).toEqual(['天色']);
  } finally { delete (globalThis as { document?: Document }).document; }
});
