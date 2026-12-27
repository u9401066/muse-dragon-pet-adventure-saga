/** 戰鬥的火星與光：龍息沿路灑出發亮的碎屑，命中時照亮對手；復名時金光往上升。都疊在原本的演出上，關掉也不缺東西 */
import type Phaser from 'phaser';
import { BREATH, type Breath } from '../../../engine/breath.ts';
import { able, lively } from './level.ts';

type Point = { x: number; y: number };
const GLOW = 'fx-glow', rgb = (hex: string): number => Number.parseInt(hex.slice(1, 7), 16);
/** 每種氣息的飛法：[往上浮（負）或往下掉, 散開角度, 留多久] */
const DRIFT: Record<Breath, readonly [number, number, number]> = { fire: [-260, 13, 620], ice: [120, 9, 700], wood: [90, 17, 820], wind: [-40, 20, 520], earth: [520, 12, 560] };

function glow(scene: Phaser.Scene): string {
  if (scene.textures.exists(GLOW)) return GLOW;
  const el = document.createElement('canvas'); el.width = el.height = 64;
  const g = el.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(.18, '#ffffffc8'); r.addColorStop(.45, '#ffffff40'); r.addColorStop(1, '#fff0');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  scene.textures.addCanvas(GLOW, el);
  return GLOW;
}
/** 四周暗下來一點，光才看得出來。慢慢暗、慢慢回；只暗戰鬥畫面那一塊，不碰底下的題目。
 * 暗過一次要隔一秒才會再暗，連著出招也不會一閃一閃 */
let dimmed = -Infinity;
function dusk(scene: Phaser.Scene, h: number, deep: number, hold: number): void {
  const now = scene.time.now, w = scene.scale.width;
  if (now >= dimmed && now - dimmed < 1000) return;
  dimmed = now;
  const r = scene.add.rectangle(w / 2, h / 2, w, h, 0x0c1026).setDepth(1.4).setAlpha(0);
  scene.tweens.add({ targets: r, alpha: deep, duration: 220, ease: 'Sine.easeOut', yoyo: true, hold, onComplete: () => r.destroy() });
}
/** 手機沒有 WebGL、自動降級或選省電時都不畫，留下原本的演出 */
const ready = (scene: Phaser.Scene) => able(scene) && lively();

/** arena 是戰鬥畫面的高度；飛行 flight 毫秒後命中；last 是最後一口氣離開龍口的時間 */
export function breathe(scene: Phaser.Scene, air: Breath, mouth: () => Point, end: Point, m: number, big: boolean, arena: number, flight = 380, last = 330): void {
  if (!ready(scene)) return;
  const [light, bright, body] = BREATH[air].glow, key = glow(scene), from = mouth(), [pull, wide, life] = DRIFT[air];
  const far = Math.hypot(end.x - from.x, end.y - from.y), toward = Math.atan2(end.y - from.y, end.x - from.x) * 180 / Math.PI, u = m / 320 * (big ? 1.3 : 1);
  const tint = [rgb(light), rgb(bright), rgb(bright), rgb(body)];
  const trail = scene.add.particles(0, 0, key, {
    x: { onEmit: () => mouth().x }, y: { onEmit: () => mouth().y }, angle: { min: toward - wide, max: toward + wide },
    speed: { min: far / flight * 620, max: far / flight * 1080 }, gravityY: pull * u, lifespan: { min: life * .55, max: life },
    scale: { start: .74 * u, end: 0, ease: 'Quad.easeIn' }, alpha: { start: .9, end: 0 }, tint, blendMode: 'ADD', frequency: big ? 7 : 11, maxAliveParticles: 90,
  }).setDepth(6.2);
  const spray = scene.add.particles(end.x, end.y, key, {
    angle: { min: 0, max: 360 }, speed: { min: 60 * u, max: 620 * u }, gravityY: pull * u * 1.6, lifespan: { min: 260, max: life * 1.1 },
    scale: { start: .95 * u, end: 0 }, alpha: { start: 1, end: 0, ease: 'Quad.easeIn' }, tint, blendMode: 'ADD', emitting: false,
  }).setDepth(7.2);
  const flare = scene.add.image(from.x, from.y, key).setTint(rgb(bright)).setBlendMode('ADD').setDepth(6.1).setScale(u * 5).setAlpha(0);
  const wash = scene.add.image(end.x, end.y, key).setTint(rgb(body)).setBlendMode('ADD').setDepth(5.9).setScale(m / 64 * 3.2).setAlpha(0);
  scene.tweens.add({ targets: flare, alpha: .75, duration: 90, yoyo: true, hold: last - 60, onUpdate: () => { const p = mouth(); flare.setPosition(p.x, p.y); } });
  if (!big) dusk(scene, arena, .16, 160);
  // 只亮一次、慢慢退，不一閃一閃
  scene.tweens.add({ targets: wash, alpha: big ? .5 : .4, delay: flight - 60, duration: 130, ease: 'Quad.easeOut', yoyo: true, hold: last * .6 });
  scene.time.delayedCall(last, () => trail.stop());
  scene.time.delayedCall(flight, () => spray.explode(big ? 64 : 40));
  scene.time.delayedCall(flight + last + 1100, () => { for (const o of [trail, spray, flare, wash]) o.destroy(); });
}

/** 復名：腳下亮起來，金色的字屑繞著往上飄 */
export function rise(scene: Phaser.Scene, at: Point, tall: number, arena: number): void {
  if (!ready(scene)) return;
  const key = glow(scene), u = tall / 200;
  dusk(scene, arena, .24, 620);
  const motes = scene.add.particles(at.x, at.y, key, {
    x: { min: -tall * .42, max: tall * .42 }, y: { min: -tall * .1, max: tall * .08 }, speedY: { min: -tall * .95, max: -tall * .35 }, speedX: { min: -24 * u, max: 24 * u },
    lifespan: { min: 900, max: 1900 }, scale: { start: .3 * u, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0xffe9a8, 0xffbf4d, 0xe98a22], blendMode: 'ADD', frequency: 16, maxAliveParticles: 110,
  }).setDepth(7.2);
  const pool = scene.add.image(at.x, at.y, key).setTint(0xe08a22).setBlendMode('ADD').setDepth(1.6).setScale(tall / 64 * 3, tall / 64 * .9).setAlpha(0);
  const halo = scene.add.image(at.x, at.y - tall * .5, key).setTint(0xc87418).setBlendMode('ADD').setDepth(1.6).setScale(tall / 64 * 2.7).setAlpha(0);
  scene.tweens.add({ targets: [pool, halo], alpha: .8, duration: 520, ease: 'Sine.easeOut', yoyo: true, hold: 700 });
  scene.time.delayedCall(1500, () => motes.stop());
  scene.time.delayedCall(3500, () => { for (const o of [motes, pool, halo]) o.destroy(); });
}
