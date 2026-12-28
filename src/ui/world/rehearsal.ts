/**
 * 封面底下先把著色器編好，進場第一格才不必現編（docs/audit-engine.md 四之三）。封面蓋著，看不到。
 * 一格只做一種，中間隔一下，封面不會頓住；世界要用了就停，沒編到的照舊現場編。
 * 地圖上加了新的著色器或新的畫法，在 STEPS 多寫一步。
 */
import Phaser from 'phaser';
import { Clouds } from './fx/clouds.ts';
import { lively } from './fx/level.ts';
import { NightLight } from './fx/night.ts';

type Step = (scene: Phaser.Scene) => { destroy(): void } | null;
const STEPS: readonly Step[] = [
  // 鏡頭的底色，和一般的圖
  (s) => { s.cameras.main.setBackgroundColor('#22748a'); return s.add.image(1, 1, '__WHITE').setDisplaySize(1, 1); },
  (s) => s.add.graphics().fillStyle(0xffffff, 1).fillCircle(1, 1, 1).lineStyle(1, 0xffffff, 1).strokeCircle(1, 1, 1),
  // 岸邊的水色（tides.ts）
  (s) => s.add.graphics().fillLinearGradient(0, 0, 4, 0, [{ color: 0x8ecfbb, alpha: 0.9 }, { color: 0x26798b, alpha: 0 }]).beginPath().moveTo(0, 0).lineTo(4, 0).lineTo(4, 4).closePath().fillPath(),
  // 省電時不畫這兩種。它們聽到 shutdown 會自己放掉貼圖，所以收掉場景一定要經過 strikeRehearsal
  (s) => { if (lively()) Clouds.make(s, 1)?.update(16, false, { night: 0 } as Parameters<Clouds['update']>[2]); return null; },
  (s) => { if (lively()) NightLight.make(s, '__WHITE', 2)?.update([], 1, 0, { x: 0, y: 0 }, true); return null; },
];
const GAP = 30;
export const REHEARSAL = 'rehearsal';

/**
 * 收掉這個場景。Phaser 的 remove 只發 destroy，不發 shutdown，而雲影、夜燈和其他效果都是聽到 shutdown 才放掉貼圖；
 * 所以先停再拿掉。貼圖留著的話，大地圖再建同名的會撞名，畫面就一直用封面那張不會動的。
 */
export function strikeRehearsal(scenes: Phaser.Scenes.SceneManager): void {
  if (!scenes.getScene(REHEARSAL)) return;
  scenes.stop(REHEARSAL); scenes.remove(REHEARSAL);
}

export class Rehearsal extends Phaser.Scene {
  private at = 0;
  private next = 0;
  private last: { destroy(): void } | null = null;
  constructor(private readonly done: () => void) { super(REHEARSAL); }
  update(time: number): void {
    if (time < this.next) return;
    this.last?.destroy();
    const step = STEPS[this.at++];
    if (!step) return this.done();
    this.last = step(this);
    this.next = time + GAP;
  }
}
