/**
 * 封面底下先把著色器編好，進場第一格才不必現編（docs/audit-engine.md 四之三）。封面蓋著，看不到。
 * 一格只做一種，中間隔一下，封面不會頓住；世界要用了就停，沒編到的照舊現場編。
 * 地圖上加了新的著色器或新的畫法，在 STEPS 多寫一步；放在天氣那一包的寫在 SKY。
 */
import Phaser from 'phaser';
import type { Light } from '../../../assets/map/daylight/sun.ts';
import type { Weather } from '../../engine/weather.ts';
import { Clouds } from './fx/clouds.ts';
import { able, lively } from './fx/level.ts';
import { NightLight } from './fx/night.ts';
import { LAYER, type Look, type Pack } from './skies.ts';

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
/**
 * 天氣裡有自己著色器的兩種：霧和雲海。那一包不算首載，到了才接著編；沒到就算了。省電時照樣有霧，所以不看 lively。
 * 雪和大風只貼圖，沒有自己的著色器，不必先編。沒有 WebGL 時不編：那時的霧是一張普通的圖，留著會撞名。
 */
const LOOK: Look = { eye: { x: 0, y: 0 }, spots: () => [], hill: 0, leafy: false }, NOON = { night: 0, dawn: 0, dusk: 0, side: 0 };
const sky = (s: Phaser.Scene, { WeatherFx }: Pack, look: Look) => {
  if (able(s)) new WeatherFx(s, true, LAYER.kingdom).update({ fog: 1, snow: 0, rain: 0, wind: { dx: 1, dy: 0, force: 0 } } as Weather, 16, false, 0, NOON as Light, look);
};
const SKY: readonly ((s: Phaser.Scene, pack: Pack) => void)[] = [
  (s, p) => sky(s, p, LOOK),
  (s, p) => sky(s, p, { ...LOOK, shore: { k: 1, at: () => 0, unit: 48, feet: () => [] } }),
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
  private pack: Pack | null | undefined;
  /** 只剩下載天氣，這段時間可以停畫。 */
  get waiting(): boolean { return this.at >= STEPS.length && this.pack === undefined; }
  /** pack：天氣那一包。省流量時不給，就只編前面幾步 */
  constructor(private readonly done: () => void, pack?: Promise<Pack>) {
    super(REHEARSAL);
    if (pack) void pack.then((m) => { this.pack = m; }, () => { this.pack = null; }); else this.pack = null;
  }
  update(time: number): void {
    if (time < this.next) return;
    this.last?.destroy(); this.last = null;
    const step = STEPS[this.at];
    if (step) this.last = step(this);
    else {
      if (this.pack === undefined) return;
      const next = this.pack && SKY[this.at - STEPS.length];
      if (!next) return this.done();
      next(this, this.pack!);
    }
    this.at++;
    this.next = time + GAP;
  }
}
