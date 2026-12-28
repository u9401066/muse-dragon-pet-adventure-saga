/** 天氣測試共用的假場景：只記下東西的位置、深淺和看不看得見，不真的畫 */
import type { Pt } from '../src/engine/realm.ts';
import { TerrainAudio } from '../src/ui/audio-terrain.ts';
import { LAYER, type Look } from '../src/ui/world/skies.ts';
import { TownSky } from '../src/ui/world/town-sky.ts';

export interface Thing { key: string; x: number; y: number; alpha: number; visible: boolean; depth: number; frame?: string }
export function stage() {
  const seen = { drawn: 0, shown: false, wide: 0 }, redone = { /** 霧重畫了幾次 */ fogs: 0 }, view = { x: 100, y: 200, width: 390, height: 780, get right() { return this.x + this.width; }, get bottom() { return this.y + this.height; } };
  let lines: [number, number, number, number][] = [];
  const things: Thing[] = [], bobs: Thing[] = [];
  const pen: Record<string, unknown> = new Proxy({}, { get: (_, key) => (...a: unknown[]) => { if (key === 'moveTo') lines.push([a[0] as number, a[1] as number, 0, 0]); if (key === 'lineTo') lines.at(-1)!.splice(2, 2, a[0] as number, a[1] as number); if (key === 'fillRect') seen.wide = a[2] as number; if (key === 'strokePath') { seen.drawn++; seen.shown = true; } if (key === 'clear') { seen.shown = false; lines = []; } return pen; }, set: () => true });
  const thing = (key: string, frame?: string) => {
    const o: Thing & Record<string, unknown> = { key, x: 0, y: 0, alpha: 1, visible: true, depth: 0, scaleX: 1, scaleY: 1, ...(frame && { frame }) };
    const set = (name: string, ...to: string[]) => { o[name] = (...a: unknown[]) => { to.forEach((k, i) => { o[k] = a[i] ?? a[0]; }); return o; }; };
    set('setPosition', 'x', 'y'); set('setAlpha', 'alpha'); set('setVisible', 'visible'); set('setDepth', 'depth'); set('setScale', 'scaleX', 'scaleY'); set('setRotation', 'rotation');
    for (const k of ['setDisplaySize', 'setScrollFactor', 'setTint', 'setFlipX', 'setOrigin', 'setTexture']) set(k);
    o.create = (_x: number, _y: number, f: string) => { const b = thing(key, f); bobs.push(b); return b; };
    return o;
  };
  const add = (_x: number, _y: number, key: string, frame?: string) => { const o = thing(key, frame); things.push(o); return o; };
  const paint = new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : (..._a: unknown[]) => (/Gradient$/.test(String(k)) ? { addColorStop() {} } : undefined)), set: () => true });
  const scene = {
    add: { graphics: () => pen, image: add, blitter: add }, cameras: { main: { worldView: view, width: 390, height: 780, zoom: 1 } }, events: { on() {}, once() {}, off() {} },
    sys: { renderer: {}, settings: { key: 'zone' } }, textures: { exists: () => false, createCanvas: (key: string) => ({ context: paint, add() {}, setSize() {}, refresh() { if (key.startsWith('fx-fog')) redone.fogs++; } }) },
  };
  const shown = (key: RegExp) => things.filter((o) => key.test(o.key) && o.visible && o.alpha > .02);
  return { seen, redone, /** 畫了哪些線：起點和終點 */ lines: () => lines, view, things, bobs, scene: scene as never, fog: () => shown(/^fx-fog/), snow: () => shown(/^fx-snow/), gale: () => shown(/^fx-gale/) };
}
export const look = (view: { x: number; y: number }): Look => ({ eye: { x: view.x + 195, y: view.y + 390 }, spots: () => [], hill: .5, leafy: true });
/** 城裡的天空，放在假場景上 */
export function town(at: Pt, still = false) {
  const s = stage(), sky = new TownSky(s.scene, at, still, true, false, new TerrainAudio(() => null)), { eye, spots } = look(s.view);
  return { ...s, sky: { update: (time: number, held: boolean) => sky.update(time, held, eye, spots) } };
}
export { LAYER };
