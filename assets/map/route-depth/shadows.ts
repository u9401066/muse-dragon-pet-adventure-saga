import type Phaser from 'phaser';
import { PERSON_FOOT } from '../scale.ts';
import type { Light } from '../daylight/sun.ts';

type Image = Phaser.GameObjects.Image;
type Kind = 'team' | 'folk' | 'verge' | 'tree' | 'house';
type Slot = { image: Image; ink: Phaser.Textures.CanvasTexture; pose?: Phaser.Textures.Frame; bend?: number; flip?: boolean; owner?: Image };
const LIMIT = 24;
const WIDTH = 144, HEIGHT = 56;

/** 日頭從東邊升起。早晚拉長，接近正午時收回腳邊，夜裡只留原有的接觸陰影。 */
export function cast(light: Light, kind: Kind) {
  const sun = Math.round(light.side * 16) / 16;
  const length = kind === 'house' ? .32 : kind === 'tree' ? .56 : .86;
  return { bend: sun * length, reach: (.28 + .2 * Math.abs(sun)) * length,
    opacity: (1 - light.night) * (kind === 'team' || kind === 'folk' ? .37 : kind === 'tree' ? .21 : .25) };
}

/** 同行者換裝後改用 256 方格。動作裁去的上下留白不該跟著投影到地上。 */
function anchor(body:Image) {
  return body.texture.key.startsWith('party-') ? 226/256 : PERSON_FOOT;
}
export function sole(realHeight:number, top:number, foot:number) {
  return realHeight*foot-top;
}

/** 從目前的步格、衣裝與樹冠取輪廓。投到地面，不在每一格讀回畫素。 */
function imprint(slot: Slot, body: Image, bend: number, reach: number, team: boolean) {
  const f = body.frame, g = slot.ink.context;
  const size = Math.min(HEIGHT / (reach + .16), WIDTH / (f.cutWidth / f.cutHeight + 2 * Math.abs(bend) + .1));
  const scale = size / f.cutHeight;
  g.clearRect(0, 0, WIDTH, HEIGHT);
  g.save();
  g.transform(scale * (body.flipX ? -1 : 1), 0, -scale * bend, -scale * reach, WIDTH / 2, 4);
  g.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight,
    f.x-f.realWidth/2, -sole(f.realHeight,f.y,team ? anchor(body) : body.originY), f.cutWidth, f.cutHeight);
  g.restore();
  g.save();
  g.globalCompositeOperation = 'source-in';
  const wash = g.createLinearGradient(0, 0, 0, 4 + reach * size);
  wash.addColorStop(0, '#281a17');
  wash.addColorStop(1, '#211c2d75');
  g.fillStyle = wash;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  g.restore();
  slot.ink.refresh();
  slot.image.setScale(body.scaleY*f.cutHeight / size);
  slot.pose = f; slot.bend = bend; slot.flip = body.flipX;
}

// 只在持續掉幀時收掉背景投影。換場卡一幀、30 fps 鎖幀都不會切換。
export class ShadowBudget {
  private slow = 0;
  private fast = 0;
  reduced = false;
  scenery = 1;
  tick(ms: number) {
    const dt = Math.min(100, ms);
    this.slow = Math.max(0, this.slow + (ms > 40 ? dt : -dt));
    this.fast = Math.max(0, this.fast + (ms < 31 ? dt : -dt));
    if (this.slow >= 800) { this.reduced = true; this.fast = 0; }
    if (this.fast >= 2000) { this.reduced = false; this.slow = 0; }
    this.slow = Math.min(800, this.slow);
    this.fast = Math.min(2000, this.fast);
    this.scenery = Math.max(0, Math.min(1, this.scenery + dt / (this.reduced ? -600 : 900)));
  }
}

/** 陰影只做視窗內的，超出上限仍保有腳底的暗部。場景休眠由 Phaser 處理。 */
export class Shadows {
  strength = 1;
  private team = new Map<Image, Kind>();
  private subjects = new Map<Image, Kind>();
  private slots: Slot[] = [];
  private active = new Map<Image, Slot>();
  private free: Slot[] = [];
  private next = 0;
  private budget = new ShadowBudget();
  constructor(private scene: Phaser.Scene, private light: () => Light) {
    scene.events.on('postupdate', this.paint, this);
    scene.events.once('shutdown', () => {
      scene.events.off('postupdate', this.paint, this);
      for (const slot of this.slots) scene.textures.remove(slot.ink.key);
      this.team.clear(); this.subjects.clear(); this.active.clear(); this.free.length = this.slots.length = 0;
    });
  }

  track(body: Image, kind: Kind) {
    const group = kind === 'team' ? this.team : this.subjects;
    if (group.has(body)) return;
    group.set(body, kind);
    body.once('destroy', () => {
      group.delete(body);
      this.release(body);
    });
  }

  private release(body: Image) {
    const slot = this.active.get(body);
    if (!slot) return;
    slot.image.setVisible(false);
    delete slot.owner;
    this.active.delete(body);
    this.free.push(slot);
  }

  private take(): Slot | undefined {
    if (this.free.length) return this.free.pop();
    if (this.slots.length >= LIMIT) return;
    const key = 'cast-' + this.scene.sys.settings.key + '-' + this.slots.length;
    const ink = this.scene.textures.createCanvas(key, WIDTH, HEIGHT);
    if (!ink) return;
    const image = this.scene.add.image(0, 0, key).setDepth(-4).setOrigin(.5, 4 / HEIGHT);
    const slot = { image, ink };
    this.slots.push(slot);
    return slot;
  }

  private paint(time: number) {
    if (!this.strength && !this.active.size) return;
    // Phaser 的動畫時間會把慢幀抹平，降載要看兩次畫面之間真正經過的時間。
    this.budget.tick(this.scene.game.loop.rawDelta);
    const view = this.scene.cameras.main.worldView, light = this.light();
    const scan = time >= this.next;
    if (scan) this.next = time + 120;
    this.pass(this.team, true, view, light);
    if (!scan && this.budget.scenery > 0) return;
    if (!this.strength || !this.budget.scenery || light.night >= .99) {
      for (const body of this.active.keys()) if (!this.team.has(body)) this.release(body);
    } else this.pass(this.subjects, false, view, light);
  }

  private pass(group: Map<Image, Kind>, team: boolean, view: Phaser.Geom.Rectangle, light: Light) {
    let budget = 3;
    for (const [body, kind] of group) {
      const pad = team ? 80 : Math.min(230, 32 + body.displayHeight * .72);
      if (this.strength <= 0 || !body.visible || body.alpha <= .02 || light.night >= .99 || body.x < view.x - pad || body.x > view.right + pad ||
          body.y < view.y - pad || body.y > view.bottom + 24) {
        this.release(body); continue;
      }
      let slot = this.active.get(body);
      if (!slot) {
        if (!team && (!budget || this.active.size >= LIMIT - this.team.size)) continue;
        slot = this.take();
        if (!slot) continue;
        this.active.set(body, slot);
      }
      const { bend, reach, opacity } = cast(light, kind);
      if (slot.owner !== body || slot.pose !== body.frame || slot.bend !== bend || slot.flip !== body.flipX) {
        if (!team && !budget) continue;
        if (!team) budget--;
        imprint(slot, body, bend, reach, team);
        slot.owner = body;
      }
      const foot = kind === 'team' ? body.y + (body.originY - anchor(body)) * -body.displayHeight : body.y;
      slot.image.setPosition(body.x + (.5 - body.originX) * body.displayWidth, foot)
        .setVisible(true).setAlpha(opacity * body.alpha * this.strength * (team ? 1 : this.budget.scenery));
    }
  }
}
