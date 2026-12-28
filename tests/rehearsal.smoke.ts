/** Smoke：封面底下先編著色器的那個場景，收掉以後不留貼圖；留著的話，大地圖第一次畫出來的雲影就不會動（docs/audit-engine.md 四之三） */
import { afterEach, expect, mock, test } from 'bun:test';
import { createRequire } from 'node:module';
import type Phaser from 'phaser';
import { Clouds } from '../src/ui/world/fx/clouds.ts';
import { setRich } from '../src/ui/world/fx/level.ts';
import type { Pack } from '../src/ui/world/skies.ts';

// 引擎要有瀏覽器才跑得起來，這裡只借它管場景的那兩個檔：停掉、拿掉時各發什麼，以它為準
const from = createRequire(import.meta.url), SceneManager = from('../node_modules/phaser/src/scene/SceneManager.js'), Systems = from('../node_modules/phaser/src/scene/Systems.js'), EventEmitter = from('../node_modules/phaser/src/events/EventEmitter.js');
mock.module('phaser', () => ({ default: { Scene: class { constructor(key: string) { return Object.assign(this, { sys: new Systems(this, { key }) }); } } } }));
afterEach(() => { setRich('auto'); });

const BASE = ['__WHITE', 'fx-noise'];
async function set(pack: Promise<Pack> | undefined = import('../src/ui/world/fx/weather.ts')) {
  const { REHEARSAL, Rehearsal, strikeRehearsal } = await import('../src/ui/world/rehearsal.ts'), kept = new Set(BASE), clash: string[] = [];
  const textures = { exists: (k: string) => kept.has(k), remove: (k: string) => { kept.delete(k); }, createCanvas: (k: string) => { if (kept.has(k)) clash.push(k); kept.add(k); return { context: { createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }, refresh() {} }; } };
  const thing = (more: object = {}): unknown => { const t: unknown = new Proxy(more, { get: (o, k) => (k in o ? o[k as never] : () => t), set: () => true }); return t; };
  const shader = () => thing({ width: 0, height: 0, setRenderToTexture(key: string) { if (kept.has(key)) clash.push(key); kept.add(key); } });
  const put = () => {
    const scene = new Rehearsal(() => strikeRehearsal(scenes), pack) as unknown as Phaser.Scene & { sys: { settings: { status: number }; renderer: object } }, events = new EventEmitter(), main = { worldView: { x: 0, y: 0, right: 390, bottom: 844, width: 390, height: 844 }, width: 390, height: 844, zoom: 1, setBackgroundColor() {} };
    // 同一批的別支測試可能先換過 Phaser.Scene，那時身上沒有 sys
    scene.sys ??= new Systems(scene, { key: REHEARSAL });
    Object.assign(scene.sys, { events, renderer: { gl: {}, on() {}, off() {} }, scenePlugin: { _target: null } });
    Object.assign(scene, { events, textures, cameras: { main }, time: { now: 0 }, add: { image: () => thing(), graphics: () => thing() }, make: { shader } });
    scenes.scenes.push(scene); scenes.keys[REHEARSAL] = scene; scene.sys.settings.status = 5;
    return scene;
  };
  const scenes = Object.assign(Object.create(SceneManager.prototype), { scenes: [], keys: {}, _queue: [], _pending: [], _start: [], isProcessing: false });
  await pack?.catch(() => undefined);
  return { kept, clash, put, scenes, strike: () => strikeRehearsal(scenes) };
}

test('七步都編完、自己收掉：雲影、夜燈、霧和雲海的貼圖都還了，場景也不在了，大地圖建得起自己的雲影', async () => {
  const { kept, clash, put, scenes } = await set(), scene = put() as unknown as { update(t: number): void };
  await Promise.resolve(); let most = 0;
  // 和引擎一樣：在一格的途中叫停，下一格開始才真的拿掉
  for (let t = 0; t < 20 && scenes.scenes.length; t++) { scenes.isProcessing = true; scene.update(t * 40); scenes.isProcessing = false; most = Math.max(most, kept.size); scenes.processQueue(); }
  expect(most).toBe(BASE.length + 6); expect(scenes.scenes).toEqual([]); expect([...kept]).toEqual(BASE);
  expect(clash).toEqual([]); Clouds.make(put(), 1); expect(clash).toEqual([]); expect(kept.has('fx-clouds')).toBe(true);
});
test('編到一半世界就要用了：停在哪一步都收得乾淨；再叫一次也沒事', async () => {
  for (let n = 0; n <= 7; n++) {
    const { kept, put, scenes, strike } = await set(), scene = put() as unknown as { update(t: number): void };
    await Promise.resolve(); for (let t = 0; t < n; t++) scene.update(t * 40);
    strike(); strike(); expect([n, scenes.scenes.length, ...kept]).toEqual([n, 0, ...BASE]);
  }
});
test('天氣那一包不給抓、或沒抓到：編完前面幾步就收掉，不會一直等', async () => {
  for (const pack of [undefined, Promise.reject<Pack>(new Error('斷線'))]) {
    pack?.catch(() => undefined);
    const { kept, put, scenes } = await set(pack ?? null as never), scene = put() as unknown as { update(t: number): void };
    await Promise.resolve();
    for (let t = 0; t < 20 && scenes.scenes.length; t++) scene.update(t * 40);
    expect(scenes.scenes).toEqual([]); expect([...kept]).toEqual(BASE);
  }
});
